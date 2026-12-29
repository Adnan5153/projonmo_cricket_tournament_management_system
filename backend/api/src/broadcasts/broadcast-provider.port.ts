export interface CreatedStreamSession {
  provider: string;
  providerStreamId: string;
  playbackUrl: string | null;
  liveStreamingConfigured: boolean;
}

export interface BroadcastProviderPort {
  createStream(params: { matchId: string; title?: string }): Promise<CreatedStreamSession>;
  endStream(params: { providerStreamId: string }): Promise<void>;
}

export const BROADCAST_PROVIDER = Symbol('BROADCAST_PROVIDER');

/**
 * Default placeholder adapter used until a live streaming vendor (e.g. Mux /
 * Cloudflare Stream) is approved in ADR_PHASE_1.md. Never claims real media
 * streaming is operational.
 */
export class UnconfiguredBroadcastProvider implements BroadcastProviderPort {
  async createStream(params: { matchId: string }): Promise<CreatedStreamSession> {
    return {
      provider: 'unconfigured',
      providerStreamId: `pending-${params.matchId}-${Date.now()}`,
      playbackUrl: null,
      liveStreamingConfigured: false,
    };
  }

  async endStream(): Promise<void> {
    // No external provider call until a vendor adapter is approved and bound.
  }
}
