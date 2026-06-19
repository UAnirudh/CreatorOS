/**
 * Abstract Platform Adapter
 *
 * Defines the contract every platform integration must fulfill.
 * Adapters are stateful: call `connect()` before any data method.
 */

export interface NormalizedInteraction {
  platformMessageId: string;
  platform: string;
  interactionType: string;
  content: string | null;
  contentUrl: string | null;
  platformTimestamp: Date;
  authorUsername: string;
  authorDisplayName: string | null;
  authorAvatarUrl: string | null;
  parentId: string | null;
  isCreatorResponse: boolean;
  sentiment: number | null;
  metadata: Record<string, unknown> | null;
}

export interface PlatformProfile {
  platformUserId: string;
  username: string;
  displayName: string;
  avatarUrl: string | null;
  subscriberCount: number | null;
  metadata: Record<string, unknown> | null;
}

export interface SyncResult {
  interactions: NormalizedInteraction[];
  nextCursor: string | null;
}

export abstract class PlatformAdapter {
  abstract readonly platform: string;

  protected accessToken: string | null = null;
  protected refreshToken: string | null = null;
  protected connected = false;

  /**
   * Establish a connection to the platform using OAuth tokens.
   */
  async connect(accessToken: string, refreshToken?: string): Promise<void> {
    this.accessToken = accessToken;
    this.refreshToken = refreshToken ?? null;
    this.connected = true;
  }

  /**
   * Tear down the platform connection.
   */
  async disconnect(): Promise<void> {
    this.accessToken = null;
    this.refreshToken = null;
    this.connected = false;
  }

  /**
   * Fetch interactions created after `since`.
   * Returns a cursor for pagination; pass it back to continue.
   */
  abstract syncInteractions(
    since: Date,
    cursor?: string
  ): Promise<SyncResult>;

  /**
   * Retrieve the authenticated user's profile on this platform.
   */
  abstract getProfile(): Promise<PlatformProfile>;

  /**
   * Guard: throw if the adapter has not been connected.
   */
  protected ensureConnected(): void {
    if (!this.connected || !this.accessToken) {
      throw new Error(
        `${this.platform} adapter is not connected. Call connect() first.`
      );
    }
  }
}
