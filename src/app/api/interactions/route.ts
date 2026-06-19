import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import db from '@/lib/db'
import { InteractionService } from '@/lib/services/interaction'
import type { Platform, InteractionType } from '@prisma/client'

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
    const platform = searchParams.get('platform') ?? undefined
    const type = searchParams.get('type') ?? undefined
    const memberId = searchParams.get('memberId') ?? undefined

    const interactionService = new InteractionService()

    let result
    if (memberId) {
      result = await interactionService.findByAudienceMember(memberId, {
        page,
        limit,
      })
    } else {
      result = await interactionService.findByCreator(
        profile.id,
        {
          platform: platform as Platform | undefined,
          interactionType: type as InteractionType | undefined,
        },
        { page, limit }
      )
    }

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

    if (!body.audienceMemberId || !body.platform || !body.interactionType) {
      return NextResponse.json(
        { error: 'audienceMemberId, platform, and interactionType are required' },
        { status: 400 }
      )
    }

    const memberExists = await db.audienceMember.findFirst({
      where: { id: body.audienceMemberId, creatorId: profile.id },
    })
    if (!memberExists) {
      return NextResponse.json(
        { error: 'Audience member not found' },
        { status: 404 }
      )
    }

    const interactionService = new InteractionService()
    const interaction = await interactionService.create({
      creatorId: profile.id,
      audienceMemberId: body.audienceMemberId,
      connectionId: body.connectionId ?? undefined,
      platform: body.platform,
      interactionType: body.interactionType,
      platformMessageId: body.platformMessageId ?? undefined,
      content: body.content ?? undefined,
      contentUrl: body.contentUrl ?? undefined,
      parentId: body.parentId ?? undefined,
      isCreatorResponse: body.isCreatorResponse ?? false,
      sentiment: body.sentiment ?? undefined,
      metadata: body.metadata ?? undefined,
      platformTimestamp: body.platformTimestamp
        ? new Date(body.platformTimestamp)
        : new Date(),
    })

    return NextResponse.json(
      { success: true, data: interaction },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
