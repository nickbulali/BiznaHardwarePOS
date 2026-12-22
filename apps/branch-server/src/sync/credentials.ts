import type { Authenticator } from '@powersync/node';

/**
 * Source of the device JWT. PowerSync downloads and the upload Edge Function both
 * authenticate with it (AGENTS.md rule 20).
 */
export interface DeviceCredentials {
  getToken(signal?: AbortSignal): Promise<string>;
  /** Called when a token was rejected, so the next call fetches a fresh one. */
  invalidate(): void;
}

/**
 * Phase 0 only: a static development JWT from `pnpm powersync:token`.
 * TODO(phase-1): replace with the device account issued by `device-register`, kept in the
 * OS credential store and refreshed through Supabase Auth.
 */
export class StaticDevCredentials implements DeviceCredentials {
  constructor(private readonly token: string) {}

  async getToken(): Promise<string> {
    return this.token;
  }

  invalidate(): void {
    // A static token cannot be refreshed; PowerSync will keep retrying with backoff.
  }
}

export class DeviceAuthenticator implements Authenticator {
  constructor(private readonly credentials: DeviceCredentials) {}

  resolveCredentials({ abort }: { abort?: AbortSignal } = {}): Promise<string> {
    return this.credentials.getToken(abort);
  }

  invalidateCredentials(): void {
    this.credentials.invalidate();
  }
}
