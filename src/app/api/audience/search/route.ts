import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/lib/auth'
import db from '@/lib/db'
import { AudienceService } from '@/lib/services/audience'
import { EmbeddingService } from '@/lib/ai/embeddings'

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
    const query = searchParams.get('q')
    const page = Math.max(1, parseInt(searchParams.get('page') ?? '1', 10))
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get('limit') ?? '20', 10)))

    if (!query || query.trim().length === 0) {
      return NextResponse.json(
        { error: 'Search query is required' },
        { status: 400 }
      )
    }

    let results
    try {
      const embeddingService = new EmbeddingService()
      results = await embeddingService.semanticSearch(
        profile.id,
        query.trim(),
        limit
      )
    } catch {
      const audienceService = new AudienceService()
      results = await audienceService.search(profile.id, query.trim())
    }

    return NextResponse.json({
      success: true,
      data: results,
      meta: {
        total: results.length,
        page,
        limit,
        query: query.trim(),
      },
    })
  } catch (error) {
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
