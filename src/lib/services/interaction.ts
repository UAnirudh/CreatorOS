import db from '@/lib/db';
import type { Prisma, Platform, InteractionType } from '@prisma/client';
import type { InteractionWithMember, PaginatedResponse } from '@/types';
import type { PaginationParams } from '@/lib/validators/audience';

interface InteractionFilters {
  platform?: Platform;
  interactionType?: InteractionType;
  audienceMemberId?: string;
  since?: Date;
  until?: Date;
  isCreatorResponse?: boolean;
}

interface InteractionCreateData {
  creatorId: string;
  audienceMemberId: string;
  connectionId?: string;
  platform: Platform;
  interactionType: InteractionType;
  platformMessageId?: string;
  content?: string;
  contentUrl?: string;
  parentId?: string;
  isCreatorResponse?: boolean;
  sentiment?: number;
  metadata?: Record<string, unknown>;
  platformTimestamp: Date;
}

export class InteractionService {
  /**
   * Create a new interaction and bump the audience member's counters.
   */
  async create(data: InteractionCreateData): Promise<InteractionWithMember> {
    const interaction = await db.$transaction(async (tx) => {
      const created = await tx.interaction.create({
        data: {
          creatorId: data.creatorId,
          audienceMemberId: data.audienceMemberId,
          connectionId: data.connectionId,
          platform: data.platform,
          interactionType: data.interactionType,
          platformMessageId: data.platformMessageId,
          content: data.content,
          contentUrl: data.contentUrl,
          parentId: data.parentId,
          isCreatorResponse: data.isCreatorResponse ?? false,
          sentiment: data.sentiment,
          metadata: (data.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
          platformTimestamp: data.platformTimestamp,
        },
        include: { audienceMember: true },
      });

      await tx.audienceMember.update({
        where: { id: data.audienceMemberId },
        data: {
          lastSeenAt: data.platformTimestamp,
          totalInteractions: { increment: 1 },
        },
      });

      return created;
    });

    return interaction as unknown as InteractionWithMember;
  }

  /**
   * Find interactions for a creator with optional filters and pagination.
   */
  async findByCreator(
    creatorId: string,
    filters: InteractionFilters = {},
    pagination: PaginationParams = { page: 1, limit: 20 }
  ): Promise<PaginatedResponse<InteractionWithMember>> {
    const { page, limit } = pagination;
    const skip = (page - 1) * limit;

    const where: Prisma.InteractionWhereInput = { creatorId };

    if (filters.platform) {
      where.platform = filters.platform;
    }
    if (filters.interactionType) {
      where.interactionType = filters.interactionType;
    }
    if (filters.audienceMemberId) {
      where.audienceMemberId = filters.audienceMemberId;
    }
    if (filters.isCreatorResponse !== undefined) {
      where.isCreatorResponse = filters.isCreatorResponse;
    }
    if (filters.since || filters.until) {
      where.platformTimestamp = {};
      if (filters.since) {
        where.platformTimestamp.gte = filters.since;
      }
      if (filters.until) {
        where.platformTimestamp.lte = filters.until;
      }
    }

    const [data, total] = await Promise.all([
      db.interaction.findMany({
        where,
        orderBy: { platformTimestamp: 'desc' },
        skip,
        take: limit,
        include: { audienceMember: true },
      }),
      db.interaction.count({ where }),
    ]);

    return {
      data: data as unknown as InteractionWithMember[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find all interactions for a specific audience member.
   */
  async findByAudienceMember(
    audienceMemberId: string,
    pagination: PaginationParams = { page: 1, limit: 20 }
  ): Promise<PaginatedResponse<InteractionWithMember>> {
    const { page, limit } = pagination;
    const skip = (page - 1) * limit;

    const where: Prisma.InteractionWhereInput = { audienceMemberId };

    const [data, total] = await Promise.all([
      db.interaction.findMany({
        where,
        orderBy: { platformTimestamp: 'desc' },
        skip,
        take: limit,
        include: { audienceMember: true },
      }),
      db.interaction.count({ where }),
    ]);

    return {
      data: data as unknown as InteractionWithMember[],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Find interactions that have no creator response (reply where isCreatorResponse is true).
   */
  async getUnresponded(
    creatorId: string
  ): Promise<InteractionWithMember[]> {
    const interactions = await db.interaction.findMany({
      where: {
        creatorId,
        isCreatorResponse: false,
        replies: { none: { isCreatorResponse: true } },
      },
      orderBy: { platformTimestamp: 'desc' },
      take: 100,
      include: { audienceMember: true },
    });

    return interactions as unknown as InteractionWithMember[];
  }

  /**
   * Mark an interaction as responded by creating a system-level creator response record.
   */
  async markAsResponded(interactionId: string): Promise<void> {
    const interaction = await db.interaction.findUnique({
      where: { id: interactionId },
    });

    if (!interaction) {
      throw new Error(`Interaction ${interactionId} not found`);
    }

    await db.interaction.create({
      data: {
        creatorId: interaction.creatorId,
        audienceMemberId: interaction.audienceMemberId,
        connectionId: interaction.connectionId,
        platform: interaction.platform,
        interactionType: 'REPLY',
        parentId: interactionId,
        isCreatorResponse: true,
        content: '[Marked as responded]',
        platformTimestamp: new Date(),
      },
    });
  }
}

export const interactionService = new InteractionService();
