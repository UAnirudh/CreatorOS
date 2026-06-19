import db from '@/lib/db';
import type { Prisma } from '@prisma/client';
import type { NormalizedInteraction } from '@/lib/platform/adapter';
import type {
  AudienceMemberWithRelations,
  PaginatedResponse,
  DashboardStats,
  InteractionWithMember,
} from '@/types';
import type { PaginationParams } from '@/lib/validators/audience';

interface AudienceFilters {
  platform?: string;
  tier?: string;
  tagId?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export class AudienceService {
  /**
   * Retrieve all audience members for a creator with filtering, sorting, and pagination.
   */
  async findAll(
    creatorId: string,
    filters: AudienceFilters = {},
    pagination: PaginationParams = { page: 1, limit: 20 }
  ): Promise<PaginatedResponse<AudienceMemberWithRelations>> {
    const { platform, tier, tagId, sortBy = 'lastSeenAt', sortOrder = 'desc' } = filters;
    const { page, limit } = pagination;
    const skip = (page - 1) * limit;

    const where: Prisma.AudienceMemberWhereInput = { creatorId };

    if (platform) {
      where.platforms = { array_contains: [platform] };
    }

    if (tier) {
      where.relationshipScore = { tier: tier as Prisma.EnumRelationshipTierFilter['equals'] };
    }

    if (tagId) {
      where.tags = { some: { tagId } };
    }

    const orderBy: Prisma.AudienceMemberOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [data, total] = await Promise.all([
      db.audienceMember.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          interactions: { take: 5, orderBy: { platformTimestamp: 'desc' } },
          memories: { take: 1, orderBy: { version: 'desc' } },
          tags: { include: { tag: true } },
          relationshipScore: true,
        },
      }),
      db.audienceMember.count({ where }),
    ]);

    return {
      data: data as unknown as AudienceMemberWithRelations[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find a single audience member by ID, scoped to a creator.
   */
  async findById(
    creatorId: string,
    audienceMemberId: string
  ): Promise<AudienceMemberWithRelations | null> {
    const member = await db.audienceMember.findFirst({
      where: { id: audienceMemberId, creatorId },
      include: {
        interactions: { orderBy: { platformTimestamp: 'desc' }, take: 50 },
        memories: { orderBy: { version: 'desc' } },
        tags: { include: { tag: true } },
        relationshipScore: true,
      },
    });

    return member as unknown as AudienceMemberWithRelations | null;
  }

  /**
   * Upsert an audience member from a normalized platform interaction.
   * If the member exists (matched by canonicalUsername), update last seen;
   * otherwise create a new record.
   */
  async upsertFromInteraction(
    creatorId: string,
    interaction: NormalizedInteraction
  ): Promise<string> {
    const existing = await db.audienceMember.findFirst({
      where: {
        creatorId,
        canonicalUsername: interaction.authorUsername,
      },
    });

    if (existing) {
      const currentPlatforms = (existing.platforms as string[]) ?? [];
      const platforms = currentPlatforms.includes(interaction.platform)
        ? currentPlatforms
        : [...currentPlatforms, interaction.platform];

      await db.audienceMember.update({
        where: { id: existing.id },
        data: {
          lastSeenAt: interaction.platformTimestamp,
          totalInteractions: { increment: 1 },
          displayName: interaction.authorDisplayName ?? existing.displayName,
          avatarUrl: interaction.authorAvatarUrl ?? existing.avatarUrl,
          platforms,
        },
      });

      return existing.id;
    }

    const created = await db.audienceMember.create({
      data: {
        creatorId,
        canonicalUsername: interaction.authorUsername,
        displayName: interaction.authorDisplayName,
        avatarUrl: interaction.authorAvatarUrl,
        firstSeenAt: interaction.platformTimestamp,
        lastSeenAt: interaction.platformTimestamp,
        totalInteractions: 1,
        platforms: [interaction.platform],
      },
    });

    return created.id;
  }

  /**
   * Replace all tags on an audience member.
   */
  async updateTags(audienceMemberId: string, tagIds: string[]): Promise<void> {
    await db.$transaction([
      db.audienceTagLink.deleteMany({ where: { audienceMemberId } }),
      ...tagIds.map((tagId) =>
        db.audienceTagLink.create({
          data: { tagId, audienceMemberId },
        })
      ),
    ]);
  }

  /**
   * Full-text search on username and display name.
   */
  async search(
    creatorId: string,
    query: string
  ): Promise<AudienceMemberWithRelations[]> {
    const results = await db.audienceMember.findMany({
      where: {
        creatorId,
        OR: [
          { canonicalUsername: { contains: query, mode: 'insensitive' } },
          { displayName: { contains: query, mode: 'insensitive' } },
        ],
      },
      take: 25,
      include: {
        interactions: { take: 3, orderBy: { platformTimestamp: 'desc' } },
        memories: { take: 1, orderBy: { version: 'desc' } },
        tags: { include: { tag: true } },
        relationshipScore: true,
      },
    });

    return results as unknown as AudienceMemberWithRelations[];
  }

  /**
   * Retrieve the top supporters by relationship score.
   */
  async getTopSupporters(
    creatorId: string,
    limit = 10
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

  /**
   * Aggregate dashboard statistics for a creator.
   */
  async getStats(creatorId: string): Promise<DashboardStats> {
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);

    const [
      totalAudience,
      newThisWeek,
      totalInteractions,
      interactionsThisWeek,
      unrespondedCount,
      tierBreakdownRaw,
      topPlatformsRaw,
      recentInteractions,
    ] = await Promise.all([
      db.audienceMember.count({ where: { creatorId } }),
      db.audienceMember.count({
        where: { creatorId, firstSeenAt: { gte: oneWeekAgo } },
      }),
      db.interaction.count({ where: { creatorId } }),
      db.interaction.count({
        where: { creatorId, platformTimestamp: { gte: oneWeekAgo } },
      }),
      db.interaction.count({
        where: {
          creatorId,
          isCreatorResponse: false,
          replies: { none: { isCreatorResponse: true } },
        },
      }),
      db.relationshipScore.groupBy({
        by: ['tier'],
        where: { audienceMember: { creatorId } },
        _count: true,
      }),
      db.interaction.groupBy({
        by: ['platform'],
        where: { creatorId },
        _count: true,
        orderBy: { _count: { platform: 'desc' } },
        take: 5,
      }),
      db.interaction.findMany({
        where: { creatorId },
        orderBy: { platformTimestamp: 'desc' },
        take: 10,
        include: { audienceMember: true },
      }),
    ]);

    const tierBreakdown: Record<string, number> = {};
    for (const row of tierBreakdownRaw) {
      tierBreakdown[row.tier] = row._count;
    }

    const topPlatforms = topPlatformsRaw.map((row) => ({
      platform: row.platform,
      count: row._count,
    }));

    return {
      totalAudience,
      newThisWeek,
      totalInteractions,
      interactionsThisWeek,
      unrespondedCount,
      tierBreakdown,
      topPlatforms,
      recentInteractions: recentInteractions as unknown as InteractionWithMember[],
    };
  }
}

export const audienceService = new AudienceService();
