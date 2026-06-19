import OpenAI from 'openai';
import db from '@/lib/db';
import { Prisma } from '@prisma/client';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY ?? '' });
}

interface SemanticSearchResult {
  id: string;
  creatorId: string;
  canonicalUsername: string | null;
  displayName: string | null;
  avatarUrl: string | null;
  email: string | null;
  firstSeenAt: Date;
  lastSeenAt: Date;
  totalInteractions: number;
  platforms: Prisma.JsonValue;
  similarity: number;
}

export class EmbeddingService {
  async generateEmbedding(text: string): Promise<number[]> {
    const response = await getOpenAI().embeddings.create({
      model: 'text-embedding-3-small',
      input: text,
    });
    return response.data[0].embedding;
  }

  async updateMemberEmbedding(audienceMemberId: string): Promise<void> {
    const member = await db.audienceMember.findUnique({
      where: { id: audienceMemberId },
      include: {
        memories: {
          orderBy: { version: 'desc' },
          take: 1,
        },
        interactions: {
          orderBy: { platformTimestamp: 'desc' },
          take: 20,
          select: {
            content: true,
            interactionType: true,
            platform: true,
          },
        },
      },
    });

    if (!member) {
      throw new Error(`Audience member ${audienceMemberId} not found`);
    }

    const textParts: string[] = [];

    if (member.displayName) {
      textParts.push(`Name: ${member.displayName}`);
    }

    if (member.canonicalUsername) {
      textParts.push(`Username: ${member.canonicalUsername}`);
    }

    const latestMemory = member.memories[0];
    if (latestMemory) {
      textParts.push(`Profile: ${latestMemory.summary}`);
      if (latestMemory.interests.length > 0) {
        textParts.push(`Interests: ${latestMemory.interests.join(', ')}`);
      }
      if (latestMemory.traits.length > 0) {
        textParts.push(`Traits: ${latestMemory.traits.join(', ')}`);
      }
    }

    const interactionTexts = member.interactions
      .filter((i) => i.content)
      .map((i) => i.content as string)
      .slice(0, 10);

    if (interactionTexts.length > 0) {
      textParts.push(
        `Recent messages: ${interactionTexts.join(' | ').slice(0, 2000)}`
      );
    }

    const combinedText = textParts.join('\n');
    if (combinedText.trim().length === 0) {
      return;
    }

    const embedding = await this.generateEmbedding(combinedText);
    const vectorString = `[${embedding.join(',')}]`;

    await db.$executeRawUnsafe(
      `UPDATE audience_members SET embedding = $1::vector WHERE id = $2`,
      vectorString,
      audienceMemberId
    );
  }

  async semanticSearch(
    creatorId: string,
    query: string,
    limit = 10
  ): Promise<SemanticSearchResult[]> {
    const queryEmbedding = await this.generateEmbedding(query);
    const vectorString = `[${queryEmbedding.join(',')}]`;

    const results = await db.$queryRawUnsafe<SemanticSearchResult[]>(
      `SELECT
        id,
        creator_id AS "creatorId",
        canonical_username AS "canonicalUsername",
        display_name AS "displayName",
        avatar_url AS "avatarUrl",
        email,
        first_seen_at AS "firstSeenAt",
        last_seen_at AS "lastSeenAt",
        total_interactions AS "totalInteractions",
        platforms,
        1 - (embedding <=> $1::vector) AS similarity
      FROM audience_members
      WHERE creator_id = $2
        AND embedding IS NOT NULL
      ORDER BY similarity DESC
      LIMIT $3`,
      vectorString,
      creatorId,
      limit
    );

    return results;
  }

  async batchUpdateEmbeddings(
    creatorId: string,
    batchSize = 50
  ): Promise<number> {
    const members = await db.audienceMember.findMany({
      where: { creatorId },
      select: { id: true },
      take: batchSize,
    });

    let updated = 0;
    for (const member of members) {
      try {
        await this.updateMemberEmbedding(member.id);
        updated++;
      } catch {
        // Skip members that fail embedding generation
      }
    }

    return updated;
  }
}

export const embeddingService = new EmbeddingService();
