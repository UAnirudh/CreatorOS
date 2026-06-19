import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import db from '@/lib/db'
import { InteractionService } from '@/lib/services/interaction'
import { AudienceService } from '@/lib/services/audience'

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

    if (!body.connectionId) {
      return NextResponse.json(
        { error: 'connectionId is required' },
        { status: 400 }
      )
    }

    const connection = await db.platformConnection.findFirst({
      where: {
        id: body.connectionId,
        creatorId: profile.id,
        isActive: true,
      },
    })

    if (!connection) {
      return NextResponse.json(
        { error: 'Platform connection not found or inactive' },
        { status: 404 }
      )
    }

    await db.platformConnection.update({
      where: { id: connection.id },
      data: { lastSyncAt: new Date() },
    })

    return NextResponse.json({
      success: true,
      data: {
        connectionId: connection.id,
        platform: connection.platform,
        syncStartedAt: new Date().toISOString(),
        status: 'sync_initiated',
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
