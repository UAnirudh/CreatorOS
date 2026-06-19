import { z } from 'zod';

export const audienceMemberCreateSchema = z.object({
  canonicalUsername: z.string().min(1).max(100).optional(),
  displayName: z.string().min(1).max(200).optional(),
  avatarUrl: z.string().url().optional(),
  email: z.string().email().optional(),
  platforms: z.array(z.string()).default([]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type AudienceMemberCreate = z.infer<typeof audienceMemberCreateSchema>;

export const audienceMemberUpdateSchema = z.object({
  canonicalUsername: z.string().min(1).max(100).optional(),
  displayName: z.string().min(1).max(200).optional(),
  avatarUrl: z.string().url().optional(),
  email: z.string().email().optional(),
  platforms: z.array(z.string()).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export type AudienceMemberUpdate = z.infer<typeof audienceMemberUpdateSchema>;

export const interactionCreateSchema = z.object({
  audienceMemberId: z.string().cuid(),
  connectionId: z.string().cuid().optional(),
  platform: z.enum([
    'YOUTUBE',
    'TIKTOK',
    'INSTAGRAM',
    'THREADS',
    'X',
    'DISCORD',
    'EMAIL',
    'LINKEDIN',
  ]),
  interactionType: z.enum([
    'COMMENT',
    'REPLY',
    'DIRECT_MESSAGE',
    'EMAIL',
    'MENTION',
    'SUPER_CHAT',
    'MEMBERSHIP',
    'PURCHASE',
    'FOLLOW',
    'LIKE',
  ]),
  platformMessageId: z.string().optional(),
  content: z.string().max(10000).optional(),
  contentUrl: z.string().url().optional(),
  parentId: z.string().cuid().optional(),
  isCreatorResponse: z.boolean().default(false),
  sentiment: z.number().min(-1).max(1).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
  platformTimestamp: z.coerce.date(),
});

export type InteractionCreate = z.infer<typeof interactionCreateSchema>;

export const audienceSearchSchema = z.object({
  query: z.string().min(1).max(200),
  platform: z
    .enum([
      'YOUTUBE',
      'TIKTOK',
      'INSTAGRAM',
      'THREADS',
      'X',
      'DISCORD',
      'EMAIL',
      'LINKEDIN',
    ])
    .optional(),
  tier: z
    .enum([
      'CASUAL_VIEWER',
      'ENGAGED_SUPPORTER',
      'CORE_COMMUNITY',
      'SUPERFAN',
    ])
    .optional(),
  tagId: z.string().cuid().optional(),
  sortBy: z
    .enum([
      'lastSeenAt',
      'totalInteractions',
      'createdAt',
      'displayName',
    ])
    .default('lastSeenAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type AudienceSearch = z.infer<typeof audienceSearchSchema>;

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationParams = z.infer<typeof paginationSchema>;
