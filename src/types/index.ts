import type {
  AudienceMember,
  Interaction,
  AudienceMemory,
  AudienceTagLink,
  AudienceTag,
  RelationshipScore,
  Insight,
  PlatformConnection,
} from '@prisma/client';

/* ------------------------------------------------------------------ */
/*  Composite types with relations                                    */
/* ------------------------------------------------------------------ */

export type AudienceMemberWithRelations = AudienceMember & {
  interactions: Interaction[];
  memories: AudienceMemory[];
  tags: (AudienceTagLink & { tag: AudienceTag })[];
  relationshipScore: RelationshipScore | null;
};

export type InteractionWithMember = Interaction & {
  audienceMember: AudienceMember;
};

export type InsightWithData = Insight & {
  data: Record<string, unknown> | null;
};

/* ------------------------------------------------------------------ */
/*  Relationship tiers                                                */
/* ------------------------------------------------------------------ */

export interface RelationshipTierInfo {
  tier: 'CASUAL_VIEWER' | 'ENGAGED_SUPPORTER' | 'CORE_COMMUNITY' | 'SUPERFAN';
  label: string;
  color: string;
  minScore: number;
}

export const RELATIONSHIP_TIERS: ReadonlyArray<RelationshipTierInfo> = [
  { tier: 'CASUAL_VIEWER', label: 'Casual Viewer', color: '#94a3b8', minScore: 0 },
  { tier: 'ENGAGED_SUPPORTER', label: 'Engaged Supporter', color: '#3b82f6', minScore: 25 },
  { tier: 'CORE_COMMUNITY', label: 'Core Community', color: '#8b5cf6', minScore: 55 },
  { tier: 'SUPERFAN', label: 'Superfan', color: '#f59e0b', minScore: 80 },
] as const;

/* ------------------------------------------------------------------ */
/*  API response wrappers                                             */
/* ------------------------------------------------------------------ */

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T | null;
  error: string | null;
}

/* ------------------------------------------------------------------ */
/*  Dashboard                                                          */
/* ------------------------------------------------------------------ */

export interface DashboardStats {
  totalAudience: number;
  newThisWeek: number;
  totalInteractions: number;
  interactionsThisWeek: number;
  unrespondedCount: number;
  tierBreakdown: Record<string, number>;
  topPlatforms: { platform: string; count: number }[];
  recentInteractions: InteractionWithMember[];
}

/* ------------------------------------------------------------------ */
/*  Platform adapter interface                                        */
/* ------------------------------------------------------------------ */

export interface NormalizedInteraction {
  platformMessageId: string;
  platform: string;
  interactionType: string;
  content: string | null;
  contentUrl: string | null;
  platformTimestamp: Date;
  authorUsername: string;
  authorDisplayName: string | null;
  authorAvatarUrl: string | null;
  parentId: string | null;
  isCreatorResponse: boolean;
  sentiment: number | null;
  metadata: Record<string, unknown> | null;
}

export interface PlatformProfile {
  platformUserId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  subscriberCount: number | null;
  metadata: Record<string, unknown> | null;
}

export interface PlatformAdapterInterface {
  readonly platform: string;
  connect(accessToken: string, refreshToken?: string): Promise<void>;
  disconnect(): Promise<void>;
  syncInteractions(
    since: Date,
    cursor?: string
  ): Promise<{
    interactions: NormalizedInteraction[];
    nextCursor: string | null;
  }>;
  getProfile(): Promise<PlatformProfile>;
}
