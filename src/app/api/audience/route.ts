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

    const searchParams = request.nextUrl.searchParams
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10)))
    const tier = searchParams.get('tier') ?? undefined
    const platform = searchParams.get('platform') ?? undefined
    const tag = searchParams.get('tag') ?? undefined
    const sortBy = searchParams.get('sortBy') ?? 'lastSeenAt'
    const sortOrder = (searchParams.get('sortOrder') ?? 'desc') as 'asc' | 'desc'

    const audienceService = new AudienceService()
    const result = await audienceService.findAll(
      profile.id,
      {
        platform,
        tier,
        tagId: tag,
        sortBy,
        sortOrder,
      },
      { page, limit }
    )

    return NextResponse.json({
      success: true,
      data: result.data,
      meta: result.pagination,
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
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

    const body = await request.json()

    const member = await db.audienceMember.create({
      data: {
        creatorId: profile.id,
        canonicalUsername: body.canonicalUsername ?? null,
        displayName: body.displayName ?? null,
        avatarUrl: body.avatarUrl ?? null,
        email: body.email ?? null,
        platforms: body.platforms ?? [],
        metadata: body.metadata ?? null,
      },
    })

    if (body.tags && Array.isArray(body.tags)) {
      const audienceService = new AudienceService()
      await audienceService.updateTags(member.id, body.tags)
    }

    return NextResponse.json(
      { success: true, data: member },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
