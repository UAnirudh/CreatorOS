import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import db from '@/lib/db'
import { AudienceService } from '@/lib/services/audience'

export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const profile = await db.creatorProfile.findUnique({
      where: { userId: session.user.id },
    })
    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    const [
      totalAudience,
      totalInteractions,
      tierCounts,
      recentInteractions,
      platformBreakdown,
      unreadInsightsCount,
    ] = await Promise.all([
      db.audienceMember.count({
        where: { creatorId: profile.id },
      }),

      db.interaction.count({
        where: { creatorId: profile.id },
      }),

      db.relationshipScore.groupBy({
        by: ['tier'],
        where: {
          audienceMember: { creatorId: profile.id },
        },
        _count: { tier: true },
      }),

      db.interaction.findMany({
        where: { creatorId: profile.id },
        orderBy: { platformTimestamp: 'desc' },
        take: 10,
        include: {
          audienceMember: {
            select: {
              id: true,
              displayName: true,
              canonicalUsername: true,
              avatarUrl: true,
            },
          },
        },
      }),

      db.interaction.groupBy({
        by: ['platform'],
        where: { creatorId: profile.id },
        _count: { platform: true },
      }),

      db.insight.count({
        where: {
          creatorId: profile.id,
          isRead: false,
          isDismissed: false,
        },
      }),
    ])

    const tierMap: Record<string, number> = {}
    for (const tier of tierCounts) {
      tierMap[tier.tier] = tier._count.tier
    }

    const platformMap: Record<string, number> = {}
    for (const platform of platformBreakdown) {
      platformMap[platform.platform] = platform._count.platform
    }

    return NextResponse.json({
      success: true,
      data: {
        totalAudience,
        totalInteractions,
        unreadInsightsCount,
        tierBreakdown: {
          SUPERFAN: tierMap.SUPERFAN ?? 0,
          CORE_COMMUNITY: tierMap.CORE_COMMUNITY ?? 0,
          ENGAGED_SUPPORTER: tierMap.ENGAGED_SUPPORTER ?? 0,
          CASUAL_VIEWER: tierMap.CASUAL_VIEWER ?? 0,
        },
        platformBreakdown: platformMap,
        recentActivity: recentInteractions,
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
