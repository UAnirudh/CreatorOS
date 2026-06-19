import {
  PlatformAdapter,
  type NormalizedInteraction,
  type PlatformProfile,
  type SyncResult,
} from './adapter';

/**
 * Email adapter stub for future IMAP / Gmail API integration.
 *
 * All data methods return graceful "not implemented" errors so consumers
 * can detect the adapter exists but is not yet functional.
 */
export class EmailAdapter extends PlatformAdapter {
  readonly platform = 'EMAIL';

  async connect(accessToken: string, refreshToken?: string): Promise<void> {
    await super.connect(accessToken, refreshToken);
    // Future: validate IMAP credentials or Gmail OAuth token here
  }

  async syncInteractions(
    _since: Date,
    _cursor?: string
  ): Promise<SyncResult> {
    this.ensureConnected();
    throw new EmailAdapterNotImplementedError(
      'syncInteractions',
      'Email sync is not yet available. IMAP and Gmail API integration is planned.'
    );
  }

  async getProfile(): Promise<PlatformProfile> {
    this.ensureConnected();
    throw new EmailAdapterNotImplementedError(
      'getProfile',
      'Email profile retrieval is not yet available.'
    );
  }
}

export class EmailAdapterNotImplementedError extends Error {
  readonly method: string;

  constructor(method: string, message: string) {
    super(message);
    this.name = 'EmailAdapterNotImplementedError';
    this.method = method;
  }
}
