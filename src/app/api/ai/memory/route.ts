import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import db from '@/lib/db'
import { AudienceMemoryEngine } from '@/lib/ai/memory'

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

    const audienceMemberId = request.nextUrl.searchParams.get('audienceMemberId')

    if (!audienceMemberId) {
      return NextResponse.json(
        { error: 'audienceMemberId is required' },
        { status: 400 }
      )
    }

    const memberExists = await db.audienceMember.findFirst({
      where: { id: audienceMemberId, creatorId: profile.id },
    })
    if (!memberExists) {
      return NextResponse.json(
        { error: 'Audience member not found' },
        { status: 404 }
      )
    }

    const memoryEngine = new AudienceMemoryEngine()
    const memory = await memoryEngine.getMemory(audienceMemberId)

    return NextResponse.json({
      success: true,
      data: memory,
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

    if (!body.audienceMemberId) {
      return NextResponse.json(
        { error: 'audienceMemberId is required' },
        { status: 400 }
      )
    }

    const member = await db.audienceMember.findFirst({
      where: { id: body.audienceMemberId, creatorId: profile.id },
      include: {
        interactions: {
          orderBy: { platformTimestamp: 'desc' },
          take: 50,
        },
        memories: {
          orderBy: { version: 'desc' },
          take: 1,
        },
      },
    })

    if (!member) {
      return NextResponse.json(
        { error: 'Audience member not found' },
        { status: 404 }
      )
    }

    const memoryEngine = new AudienceMemoryEngine()

    let memory
    if (member.memories.length > 0) {
      memory = await memoryEngine.updateMemory(member.id)
    } else {
      memory = await memoryEngine.generateMemory(member.id)
    }

    return NextResponse.json(
      { success: true, data: memory },
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
