import {
  PlatformAdapter,
  type NormalizedInteraction,
  type PlatformProfile,
  type SyncResult,
} from './adapter';

const YOUTUBE_API_BASE = 'https://www.googleapis.com/youtube/v3';

interface YouTubeComment {
  id: string;
  snippet: {
    topLevelComment?: {
      id: string;
      snippet: YouTubeCommentSnippet;
    };
    // present for reply-level comments
    authorDisplayName?: string;
    authorProfileImageUrl?: string;
    authorChannelId?: { value: string };
    textDisplay?: string;
    textOriginal?: string;
    publishedAt?: string;
    videoId?: string;
    parentId?: string;
    totalReplyCount?: number;
  };
}

interface YouTubeCommentSnippet {
  authorDisplayName: string;
  authorProfileImageUrl: string;
  authorChannelId: { value: string };
  textDisplay: string;
  textOriginal: string;
  publishedAt: string;
  videoId: string;
}

interface YouTubeListResponse<T> {
  nextPageToken?: string;
  pageInfo: { totalResults: number; resultsPerPage: number };
  items: T[];
}

interface YouTubeChannel {
  id: string;
  snippet: {
    title: string;
    customUrl: string;
    thumbnails: { default: { url: string } };
  };
  statistics: {
    subscriberCount: string;
    videoCount: string;
    viewCount: string;
  };
}

export class YouTubeAdapter extends PlatformAdapter {
  readonly platform = 'YOUTUBE';

  private channelId: string | null = null;

  /**
   * Fetch data from the YouTube Data API v3.
   */
  private async fetchApi<T>(
    endpoint: string,
    params: Record<string, string>
  ): Promise<T> {
    this.ensureConnected();

    const url = new URL(`${YOUTUBE_API_BASE}/${endpoint}`);
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        Accept: 'application/json',
      },
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(
        `YouTube API error ${response.status}: ${body}`
      );
    }

    return response.json() as Promise<T>;
  }

  /**
   * Resolve the authenticated user's channel ID.
   */
  private async resolveChannelId(): Promise<string> {
    if (this.channelId) return this.channelId;

    const data = await this.fetchApi<YouTubeListResponse<YouTubeChannel>>(
      'channels',
      { part: 'id', mine: 'true' }
    );

    if (!data.items.length) {
      throw new Error('No YouTube channel found for this account');
    }

    this.channelId = data.items[0].id;
    return this.channelId;
  }

  async getProfile(): Promise<PlatformProfile> {
    this.ensureConnected();

    const data = await this.fetchApi<YouTubeListResponse<YouTubeChannel>>(
      'channels',
      { part: 'snippet,statistics', mine: 'true' }
    );

    if (!data.items.length) {
      throw new Error('No YouTube channel found');
    }

    const channel = data.items[0];
    return {
      platformUserId: channel.id,
      username: channel.snippet.customUrl ?? channel.id,
      displayName: channel.snippet.title,
      avatarUrl: channel.snippet.thumbnails.default.url,
      subscriberCount: parseInt(channel.statistics.subscriberCount, 10) || null,
      metadata: {
        videoCount: parseInt(channel.statistics.videoCount, 10),
        viewCount: parseInt(channel.statistics.viewCount, 10),
      },
    };
  }

  async syncInteractions(
    since: Date,
    cursor?: string
  ): Promise<SyncResult> {
    this.ensureConnected();
    const channelId = await this.resolveChannelId();

    const params: Record<string, string> = {
      part: 'snippet',
      allThreadsRelatedToChannelId: channelId,
      maxResults: '100',
      order: 'time',
      textFormat: 'plainText',
    };

    if (cursor) {
      params.pageToken = cursor;
    }

    const data = await this.fetchApi<YouTubeListResponse<YouTubeComment>>(
      'commentThreads',
      params
    );

    const interactions: NormalizedInteraction[] = [];

    for (const thread of data.items) {
      const topComment = thread.snippet.topLevelComment;
      if (!topComment) continue;

      const snippet = topComment.snippet;
      const publishedAt = new Date(snippet.publishedAt);

      if (publishedAt < since) continue;

      const isCreator =
        snippet.authorChannelId.value === channelId;

      interactions.push({
        platformMessageId: topComment.id,
        platform: 'YOUTUBE',
        interactionType: 'COMMENT',
        content: snippet.textOriginal,
        contentUrl: `https://www.youtube.com/watch?v=${snippet.videoId}`,
        platformTimestamp: publishedAt,
        authorUsername: snippet.authorChannelId.value,
        authorDisplayName: snippet.authorDisplayName,
        authorAvatarUrl: snippet.authorProfileImageUrl,
        parentId: null,
        isCreatorResponse: isCreator,
        sentiment: null,
        metadata: {
          videoId: snippet.videoId,
          replyCount: thread.snippet.totalReplyCount ?? 0,
        },
      });
    }

    return {
      interactions,
      nextCursor: data.nextPageToken ?? null,
    };
  }
}
