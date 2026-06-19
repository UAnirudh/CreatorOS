import db from '@/lib/db';
import type { RelationshipTier } from '@prisma/client';
import type { AudienceMemberWithRelations } from '@/types';

interface ScoreFactors {
  interactionCount: number;
  recencyBoost: number;
  engagementDepth: number;
  creatorResponses: number;
  purchaseCount: number;
}

export class RelationshipService {
  /**
   * Calculate the relationship score for a single audience member.
   * Score is 0-100 based on multiple weighted factors.
   */
  async calculateScore(audienceMemberId: string): Promise<number> {
    const member = await db.audienceMember.findUnique({
      where: { id: audienceMemberId },
      include: {
        interactions: {
          orderBy: { platformTimestamp: 'desc' },
        },
      },
    });

    if (!member) {
      throw new Error(`Audience member ${audienceMemberId} not found`);
    }

    const interactions = member.interactions;
    const now = new Date();

    // Factor 1: Interaction count (max 25 points)
    const interactionCount = Math.min(interactions.length / 20, 1) * 25;

    // Factor 2: Recency boost (max 25 points)
    const lastInteraction = interactions[0];
    let recencyBoost = 0;
    if (lastInteraction) {
      const daysSinceLast =
        (now.getTime() - lastInteraction.platformTimestamp.getTime()) /
        (1000 * 60 * 60 * 24);
      if (daysSinceLast <= 1) recencyBoost = 25;
      else if (daysSinceLast <= 7) recencyBoost = 20;
      else if (daysSinceLast <= 14) recencyBoost = 15;
      else if (daysSinceLast <= 30) recencyBoost = 10;
      else if (daysSinceLast <= 90) recencyBoost = 5;
    }

    // Factor 3: Engagement depth (max 25 points)
    const highValueTypes = new Set([
      'SUPER_CHAT',
      'MEMBERSHIP',
      'PURCHASE',
      'DIRECT_MESSAGE',
    ]);
    const mediumValueTypes = new Set(['COMMENT', 'REPLY', 'EMAIL']);

    let depthScore = 0;
    for (const interaction of interactions) {
      if (highValueTypes.has(interaction.interactionType)) {
        depthScore += 3;
      } else if (mediumValueTypes.has(interaction.interactionType)) {
        depthScore += 1.5;
      } else {
        depthScore += 0.5;
      }
    }
    const engagementDepth = Math.min(depthScore / 30, 1) * 25;

    // Factor 4: Creator responses (max 15 points)
    const creatorResponseCount = interactions.filter(
      (i) => i.isCreatorResponse
    ).length;
    const creatorResponses = Math.min(creatorResponseCount / 5, 1) * 15;

    // Factor 5: Purchase signals (max 10 points)
    const purchaseTypes = new Set(['SUPER_CHAT', 'MEMBERSHIP', 'PURCHASE']);
    const purchaseCount = interactions.filter((i) =>
      purchaseTypes.has(i.interactionType)
    ).length;
    const purchaseScore = Math.min(purchaseCount / 3, 1) * 10;

    const totalScore = Math.round(
      interactionCount +
        recencyBoost +
        engagementDepth +
        creatorResponses +
        purchaseScore
    );

    const clampedScore = Math.max(0, Math.min(100, totalScore));
    const tier = this.determineTier(clampedScore);

    const factors: ScoreFactors = {
      interactionCount: Math.round(interactionCount),
      recencyBoost: Math.round(recencyBoost),
      engagementDepth: Math.round(engagementDepth),
      creatorResponses: Math.round(creatorResponses),
      purchaseCount: Math.round(purchaseScore),
    };

    await db.relationshipScore.upsert({
      where: { audienceMemberId },
      create: {
        audienceMemberId,
        score: clampedScore,
        tier,
        interactionCount: interactions.length,
        recencyBoost: factors.recencyBoost,
        engagementDepth: factors.engagementDepth,
        creatorResponses: creatorResponseCount,
        purchaseCount,
        calculatedAt: now,
      },
      update: {
        score: clampedScore,
        tier,
        interactionCount: interactions.length,
        recencyBoost: factors.recencyBoost,
        engagementDepth: factors.engagementDepth,
        creatorResponses: creatorResponseCount,
        purchaseCount,
        calculatedAt: now,
      },
    });

    return clampedScore;
  }

  /**
   * Map a numeric score to a relationship tier.
   */
  determineTier(score: number): RelationshipTier {
    if (score >= 80) return 'SUPERFAN';
    if (score >= 55) return 'CORE_COMMUNITY';
    if (score >= 25) return 'ENGAGED_SUPPORTER';
    return 'CASUAL_VIEWER';
  }

  /**
   * Recalculate scores for all audience members belonging to a creator.
   * Processes in batches to avoid memory pressure.
   */
  async recalculateAll(creatorId: string): Promise<number> {
    const batchSize = 50;
    let processed = 0;
    let skip = 0;

    while (true) {
      const members = await db.audienceMember.findMany({
        where: { creatorId },
        select: { id: true },
        skip,
        take: batchSize,
      });

      if (members.length === 0) break;

      await Promise.all(
        members.map((m) => this.calculateScore(m.id))
      );

      processed += members.length;
      skip += batchSize;
    }

    return processed;
  }

  /**
   * Get the leaderboard of top audience members by score.
   */
  async getLeaderboard(
    creatorId: string,
    limit = 20
  ): Promise<AudienceMemberWithRelations[]> {
    const scores = await db.relationshipScore.findMany({
      where: { audienceMember: { creatorId } },
      orderBy: { score: 'desc' },
      take: limit,
      include: {
        audienceMember: {
          include: {
            interactions: { take: 3, orderBy: { platformTimestamp: 'desc' } },
            memories: { take: 1, orderBy: { version: 'desc' } },
            tags: { include: { tag: true } },
            relationshipScore: true,
          },
        },
      },
    });

    return scores.map(
      (s) => s.audienceMember
    ) as unknown as AudienceMemberWithRelations[];
  }
}

export const relationshipService = new RelationshipService();
