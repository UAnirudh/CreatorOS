import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import db from '@/lib/db'
import { AudienceService } from '@/lib/services/audience'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params

    const audienceService = new AudienceService()
    const member = await audienceService.findById(profile.id, id)

    if (!member) {
      return NextResponse.json(
        { error: 'Audience member not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true, data: member })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params
    const body = await request.json()

    const existing = await db.audienceMember.findFirst({
      where: { id, creatorId: profile.id },
    })
    if (!existing) {
      return NextResponse.json(
        { error: 'Audience member not found' },
        { status: 404 }
      )
    }

    const updated = await db.audienceMember.update({
      where: { id },
      data: {
        canonicalUsername: body.canonicalUsername ?? existing.canonicalUsername,
        displayName: body.displayName ?? existing.displayName,
        avatarUrl: body.avatarUrl ?? existing.avatarUrl,
        email: body.email ?? existing.email,
        platforms: body.platforms ?? existing.platforms,
        metadata: body.metadata ?? existing.metadata,
      },
    })

    if (body.tags && Array.isArray(body.tags)) {
      const audienceService = new AudienceService()
      await audienceService.updateTags(id, body.tags)
    }

    return NextResponse.json({ success: true, data: updated })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

    const { id } = await params

    const existing = await db.audienceMember.findFirst({
      where: { id, creatorId: profile.id },
    })
    if (!existing) {
      return NextResponse.json(
        { error: 'Audience member not found' },
        { status: 404 }
      )
    }

    await db.audienceMember.delete({ where: { id } })

    return NextResponse.json({ success: true, data: { id } })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
