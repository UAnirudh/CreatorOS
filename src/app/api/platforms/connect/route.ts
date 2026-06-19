import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import db from '@/lib/db'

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

    if (!body.platform || !body.accessToken || !body.platformUserId) {
      return NextResponse.json(
        { error: 'platform, accessToken, and platformUserId are required' },
        { status: 400 }
      )
    }

    const existingConnection = await db.platformConnection.findUnique({
      where: {
        creatorId_platform_platformUserId: {
          creatorId: profile.id,
          platform: body.platform,
          platformUserId: body.platformUserId,
        },
      },
    })

    let connection
    if (existingConnection) {
      connection = await db.platformConnection.update({
        where: { id: existingConnection.id },
        data: {
          accessToken: body.accessToken,
          refreshToken: body.refreshToken ?? existingConnection.refreshToken,
          platformUsername: body.platformUsername ?? existingConnection.platformUsername,
          isActive: true,
          tokenExpiresAt: body.tokenExpiresAt
            ? new Date(body.tokenExpiresAt)
            : existingConnection.tokenExpiresAt,
        },
      })
    } else {
      connection = await db.platformConnection.create({
        data: {
          creatorId: profile.id,
          platform: body.platform,
          platformUserId: body.platformUserId,
          platformUsername: body.platformUsername ?? null,
          accessToken: body.accessToken,
          refreshToken: body.refreshToken ?? null,
          tokenExpiresAt: body.tokenExpiresAt
            ? new Date(body.tokenExpiresAt)
            : null,
          scopes: body.scopes ?? [],
          metadata: body.metadata ?? null,
        },
      })
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          id: connection.id,
          platform: connection.platform,
          platformUserId: connection.platformUserId,
          platformUsername: connection.platformUsername,
          isActive: connection.isActive,
          createdAt: connection.createdAt,
        },
      },
      { status: existingConnection ? 200 : 201 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
