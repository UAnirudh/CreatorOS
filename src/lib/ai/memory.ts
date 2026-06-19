import OpenAI from 'openai';
import db from '@/lib/db';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY ?? '' });
}

const MEMORY_SYSTEM_PROMPT = `You are an audience relationship analyst for a content creator.
Given a list of interactions between a creator and an audience member, produce a structured memory profile.

Return a JSON object with:
- summary: A 2-4 sentence personality and relationship summary
- interests: An array of topic interests inferred from their messages
- traits: An array of personality traits or behavioral patterns
- confidenceScore: A float 0-1 indicating how confident you are in this profile

Be specific and evidence-based. Only include things directly supported by the interaction data.`;

export class AudienceMemoryEngine {
  /**
   * Generate a memory profile for an audience member by analyzing all their interactions.
   */
  async generateMemory(
    audienceMemberId: string
  ): Promise<{ summary: string; interests: string[]; traits: string[] }> {
    const member = await db.audienceMember.findUnique({
      where: { id: audienceMemberId },
      include: {
        interactions: {
          orderBy: { platformTimestamp: 'desc' },
          take: 100,
        },
      },
    });

    if (!member) {
      throw new Error(`Audience member ${audienceMemberId} not found`);
    }

    if (member.interactions.length === 0) {
      const emptyMemory = {
        summary: 'No interactions recorded yet.',
        interests: [],
        traits: [],
      };

      await db.audienceMemory.create({
        data: {
          audienceMemberId,
          summary: emptyMemory.summary,
          interests: emptyMemory.interests,
          traits: emptyMemory.traits,
          confidenceScore: 0,
          version: 1,
        },
      });

      return emptyMemory;
    }

    const interactionSummaries = member.interactions.map((i) => ({
      type: i.interactionType,
      platform: i.platform,
      content: i.content?.slice(0, 500),
      date: i.platformTimestamp.toISOString(),
      isCreatorResponse: i.isCreatorResponse,
    }));

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: MEMORY_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Audience member: ${member.displayName ?? member.canonicalUsername ?? 'Unknown'}

Interactions (${member.interactions.length} total):
${JSON.stringify(interactionSummaries, null, 2)}`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 1000,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const parsed = JSON.parse(content) as {
      summary: string;
      interests: string[];
      traits: string[];
      confidenceScore: number;
    };

    const latestMemory = await db.audienceMemory.findFirst({
      where: { audienceMemberId },
      orderBy: { version: 'desc' },
    });

    const nextVersion = (latestMemory?.version ?? 0) + 1;

    await db.audienceMemory.create({
      data: {
        audienceMemberId,
        summary: parsed.summary,
        interests: parsed.interests,
        traits: parsed.traits,
        confidenceScore: parsed.confidenceScore ?? 0.5,
        version: nextVersion,
      },
    });

    return {
      summary: parsed.summary,
      interests: parsed.interests,
      traits: parsed.traits,
    };
  }

  /**
   * Incrementally update memory by analyzing only new interactions since the last memory version.
   */
  async updateMemory(
    audienceMemberId: string
  ): Promise<{ summary: string; interests: string[]; traits: string[] }> {
    const latestMemory = await db.audienceMemory.findFirst({
      where: { audienceMemberId },
      orderBy: { version: 'desc' },
    });

    if (!latestMemory) {
      return this.generateMemory(audienceMemberId);
    }

    const newInteractions = await db.interaction.findMany({
      where: {
        audienceMemberId,
        createdAt: { gt: latestMemory.updatedAt },
      },
      orderBy: { platformTimestamp: 'desc' },
      take: 50,
    });

    if (newInteractions.length === 0) {
      return {
        summary: latestMemory.summary,
        interests: latestMemory.interests,
        traits: latestMemory.traits,
      };
    }

    const interactionSummaries = newInteractions.map((i) => ({
      type: i.interactionType,
      platform: i.platform,
      content: i.content?.slice(0, 500),
      date: i.platformTimestamp.toISOString(),
      isCreatorResponse: i.isCreatorResponse,
    }));

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: MEMORY_SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Existing memory profile:
Summary: ${latestMemory.summary}
Interests: ${latestMemory.interests.join(', ')}
Traits: ${latestMemory.traits.join(', ')}

New interactions since last update (${newInteractions.length}):
${JSON.stringify(interactionSummaries, null, 2)}

Update the profile, merging new information with existing knowledge.`,
        },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.3,
      max_tokens: 1000,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const parsed = JSON.parse(content) as {
      summary: string;
      interests: string[];
      traits: string[];
      confidenceScore: number;
    };

    await db.audienceMemory.create({
      data: {
        audienceMemberId,
        summary: parsed.summary,
        interests: parsed.interests,
        traits: parsed.traits,
        confidenceScore: parsed.confidenceScore ?? latestMemory.confidenceScore,
        version: latestMemory.version + 1,
      },
    });

    return {
      summary: parsed.summary,
      interests: parsed.interests,
      traits: parsed.traits,
    };
  }

  /**
   * Retrieve the latest memory for an audience member without regenerating.
   */
  async getMemory(
    audienceMemberId: string
  ): Promise<{
    summary: string;
    interests: string[];
    traits: string[];
    confidenceScore: number;
    version: number;
  } | null> {
    const memory = await db.audienceMemory.findFirst({
      where: { audienceMemberId },
      orderBy: { version: 'desc' },
    });

    if (!memory) return null;

    return {
      summary: memory.summary,
      interests: memory.interests,
      traits: memory.traits,
      confidenceScore: memory.confidenceScore,
      version: memory.version,
    };
  }
}

export const audienceMemoryEngine = new AudienceMemoryEngine();
