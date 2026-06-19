import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import db from '@/lib/db'
import { ReplyAssistant } from '@/lib/ai/reply'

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

    if (!body.interactionId) {
      return NextResponse.json(
        { error: 'interactionId is required' },
        { status: 400 }
      )
    }

    const interaction = await db.interaction.findFirst({
      where: {
        id: body.interactionId,
        creatorId: profile.id,
      },
      include: {
        audienceMember: {
          include: {
            memories: {
              orderBy: { version: 'desc' },
              take: 1,
            },
            relationshipScore: true,
          },
        },
      },
    })

    if (!interaction) {
      return NextResponse.json(
        { error: 'Interaction not found' },
        { status: 404 }
      )
    }

    const replyAssistant = new ReplyAssistant()
    const replies = await replyAssistant.generateReplies(interaction.id)

    await db.aiSuggestion.create({
      data: {
        creatorId: profile.id,
        interactionId: interaction.id,
        audienceMemberId: interaction.audienceMemberId,
        quickReply: replies.quickReply ?? null,
        detailedReply: replies.detailedReply ?? null,
        personalizedReply: replies.personalizedReply ?? null,
      },
    })

    return NextResponse.json({
      success: true,
      data: replies,
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
