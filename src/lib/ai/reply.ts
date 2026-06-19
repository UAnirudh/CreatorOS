import OpenAI from 'openai';
import db from '@/lib/db';
import { audienceMemoryEngine } from './memory';

function getOpenAI() {
  return new OpenAI({ apiKey: process.env.OPENAI_API_KEY ?? '' });
}

interface GeneratedReplies {
  quickReply: string;
  detailedReply: string;
  personalizedReply: string;
}

const REPLY_SYSTEM_PROMPT = `You are a reply assistant for a content creator.
Generate three reply options for an incoming message from an audience member.

Return a JSON object with exactly these keys:
- quickReply: A short, friendly 1-2 sentence response
- detailedReply: A longer, thoughtful 2-4 sentence response that engages with the content
- personalizedReply: A response that references what you know about this person from their memory profile

Keep the tone warm, authentic, and matching the creator's voice. Never be generic.
Do not use excessive exclamation marks or emojis.`;

export class ReplyAssistant {
  /**
   * Generate three reply options for an interaction, personalized with audience memory.
   */
  async generateReplies(interactionId: string): Promise<GeneratedReplies> {
    const interaction = await db.interaction.findUnique({
      where: { id: interactionId },
      include: {
        audienceMember: {
          include: {
            relationshipScore: true,
          },
        },
      },
    });

    if (!interaction) {
      throw new Error(`Interaction ${interactionId} not found`);
    }

    if (!interaction.content) {
      throw new Error('Interaction has no content to reply to');
    }

    const memory = await audienceMemoryEngine.getMemory(
      interaction.audienceMemberId
    );

    const recentInteractions = await db.interaction.findMany({
      where: {
        audienceMemberId: interaction.audienceMemberId,
        id: { not: interactionId },
      },
      orderBy: { platformTimestamp: 'desc' },
      take: 5,
    });

    const contextParts: string[] = [
      `Platform: ${interaction.platform}`,
      `Message type: ${interaction.interactionType}`,
      `Message: "${interaction.content}"`,
    ];

    const member = interaction.audienceMember;
    if (member.displayName) {
      contextParts.push(`From: ${member.displayName}`);
    }
    if (member.relationshipScore) {
      contextParts.push(
        `Relationship: ${member.relationshipScore.tier} (score: ${member.relationshipScore.score}/100)`
      );
    }

    if (memory) {
      contextParts.push(`\nAudience Memory:`);
      contextParts.push(`Summary: ${memory.summary}`);
      if (memory.interests.length > 0) {
        contextParts.push(`Interests: ${memory.interests.join(', ')}`);
      }
      if (memory.traits.length > 0) {
        contextParts.push(`Traits: ${memory.traits.join(', ')}`);
      }
    }

    if (recentInteractions.length > 0) {
      contextParts.push(`\nRecent interaction history:`);
      for (const ri of recentInteractions) {
        const snippet = ri.content?.slice(0, 200) ?? '[no content]';
        contextParts.push(
          `- ${ri.interactionType} on ${ri.platform}: "${snippet}"`
        );
      }
    }

    const completion = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: REPLY_SYSTEM_PROMPT },
        { role: 'user', content: contextParts.join('\n') },
      ],
      response_format: { type: 'json_object' },
      temperature: 0.7,
      max_tokens: 800,
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) {
      throw new Error('Empty response from OpenAI');
    }

    const replies = JSON.parse(content) as GeneratedReplies;

    await db.aiSuggestion.create({
      data: {
        creatorId: interaction.creatorId,
        interactionId: interaction.id,
        audienceMemberId: interaction.audienceMemberId,
        quickReply: replies.quickReply,
        detailedReply: replies.detailedReply,
        personalizedReply: replies.personalizedReply,
        context: {
          hasMemory: !!memory,
          tier: member.relationshipScore?.tier ?? null,
        },
      },
    });

    return replies;
  }
}

export const replyAssistant = new ReplyAssistant();
