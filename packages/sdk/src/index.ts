import type {
  FingerprintData,
  FingerprintResult,
  CollectorSummary,
  CollectorTimings,
  CollectorCoverage,
} from '@creepjs/core';

export interface SDKConfig {
  token: string;
  endpoint?: string;
  cache?: boolean;
  /**
   * Cache lifetime in seconds. Default 86400 (24 hours), capped at 7 days;
   * `0` turns caching off.
   */
  cacheTtl?: number;
  timeoutMs?: number;
  fullBundleUrl?: string;
}

export interface SDKResponse {
  fingerprintId: string;
  data: FingerprintData;
  timestamp: number;
  confidence: number;
  coverage: CollectorCoverage;
  collectors?: Record<string, CollectorSummary>;
  timings?: CollectorTimings;
  cached?: boolean;
}

export interface IpIntelligenceResponse {
  data: Record<string, unknown>;
  cached: boolean;
  highRisk: boolean;
  rateLimit: {
    limit: number | null;
    remaining: number | null;
    reset: number | null;
    tier: string | null;
  };
}

type CoreModule = {
  collectFingerprint: () => Promise<FingerprintResult>;
};

type GlobalWithCore = typeof globalThis & {
  __CREEPJS_CORE__?: CoreModule;
};

const CACHE_KEY_PREFIX = 'creepjs_fingerprint';

/**
 * Tracks `IDENTITY_SCHEMA_VERSION` in @creepjs/core. Duplicated as a literal
 * rather than imported so the thin bundle keeps no runtime dependency on the
 * collector package. Bumping it retires every stored ID, which matters because
 * a cache hit skips the API entirely and would otherwise keep serving IDs from
 * a retired projection for a full TTL.
 */
const CACHE_SCHEMA_VERSION = 3;

/**
 * Partition label so two tokens on one origin do not read each other's cached
 * ID. FNV-1a over the token: lossy and one-way enough for a localStorage key,
 * and it is a partition, not a security boundary.
 */
function cachePartition(token: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < token.length; i++) {
    hash ^= token.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(36);
}

/**
 * `localStorage` is a getter that throws SecurityError when site data is
 * blocked or inside a sandboxed iframe, and `typeof localStorage` still runs
 * that getter. Every cache path goes through here so a blocked store degrades
 * to "no cache" instead of rejecting `getFingerprint()`.
 */
function getStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch (_error) {
    void _error;
    return null;
  }
}
const DEFAULT_ENDPOINT = 'https://api.creepjs.org/v1/fingerprint';
const DEFAULT_CACHE_TTL_SECONDS = 24 * 60 * 60; // 24 hours
/**
 * Longest cache lifetime. Earlier docs gave `cacheTtl` in milliseconds, so a
 * value written for those (3_600_000 for an hour) is capped here instead of
 * caching for six weeks.
 */
const MAX_CACHE_TTL_SECONDS = 7 * 24 * 60 * 60;

/** Normalise `cacheTtl` to whole seconds; anything not positive means off. */
function cacheTtlSeconds(ttl: number | undefined): number {
  const seconds = ttl ?? DEFAULT_CACHE_TTL_SECONDS;
  if (!Number.isFinite(seconds) || seconds <= 0) return 0;
  return Math.min(seconds, MAX_CACHE_TTL_SECONDS);
}
/**
 * The fingerprint as kept in localStorage: WebRTC addresses (local/public IPs)
 * and media device labels/group IDs are blanked. Neither feeds the ID, and
 * both outlive the visit in a store any script on the origin can read.
 */
function toStoredFingerprintData(data: FingerprintData): FingerprintData {
  const { webrtc, media } = data;
  return {
    ...data,
    ...(webrtc && {
      webrtc: {
        ...webrtc,
        candidates: { local: [], public: [], ipv4: [], ipv6: [] },
      },
    }),
    ...(media && {
      media: {
        ...media,
        devices: media.devices.map(({ kind }) => ({
          kind,
          label: '',
          groupId: '',
        })),
      },
    }),
  };
}

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_FULL_ESM_SPECIFIER = './creepjs.full.esm.js';
const DEFAULT_FULL_BROWSER_FILENAME = 'sdk.full.js';

let coreModulePromise: Promise<CoreModule> | null = null;
const scriptSrcAtLoad =
  typeof document !== 'undefined' &&
  document.currentScript instanceof HTMLScriptElement
    ? document.currentScript.src
    : '';

export class CreepJSSDKError extends Error {
  readonly code:
    | 'core_load_failed'
    | 'api_error'
    | 'request_timeout'
    | 'invalid_response';
  readonly status?: number;

  constructor(
    code: CreepJSSDKError['code'],
    message: string,
    options?: { status?: number }
  ) {
    super(message);
    this.name = 'CreepJSSDKError';
    this.code = code;
    this.status = options?.status;
  }
}

function getGlobalCore(): CoreModule | null {
  return (globalThis as GlobalWithCore).__CREEPJS_CORE__ ?? null;
}

function getWindowLocationOrigin() {
  return typeof window !== 'undefined' ? window.location.origin : '';
}

function resolveFullBundleUrl(customUrl?: string) {
  if (customUrl) return customUrl;

  if (scriptSrcAtLoad) {
    return scriptSrcAtLoad.replace(
      /(creepjs\.umd\.js|sdk\.js)$/u,
      DEFAULT_FULL_BROWSER_FILENAME
    );
  }

  return `${getWindowLocationOrigin()}/${DEFAULT_FULL_BROWSER_FILENAME}`;
}

async function loadCoreFromScript(fullBundleUrl?: string): Promise<CoreModule> {
  const existing = getGlobalCore();
  if (existing) return existing;

  if (typeof document === 'undefined') {
    throw new CreepJSSDKError(
      'core_load_failed',
      'Browser bundle loader is unavailable outside the browser.'
    );
  }

  const src = resolveFullBundleUrl(fullBundleUrl);

  await new Promise<void>((resolve, reject) => {
    const existingScript = document.querySelector<HTMLScriptElement>(
      `script[data-creepjs-full-sdk="true"][src="${src}"]`
    );

    if (existingScript) {
      if (existingScript.dataset.loaded === 'true') {
        resolve();
        return;
      }
      existingScript.addEventListener('load', () => resolve(), { once: true });
      existingScript.addEventListener(
        'error',
        () =>
          reject(
            new CreepJSSDKError(
              'core_load_failed',
              `Failed to load SDK full bundle from ${src}`
            )
          ),
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.dataset.creepjsFullSdk = 'true';
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true';
        resolve();
      },
      { once: true }
    );
    script.addEventListener(
      'error',
      () =>
        reject(
          new CreepJSSDKError(
            'core_load_failed',
            `Failed to load SDK full bundle from ${src}`
          )
        ),
      { once: true }
    );
    document.head.appendChild(script);
  });

  const loaded = getGlobalCore();
  if (!loaded) {
    throw new CreepJSSDKError(
      'core_load_failed',
      'SDK full bundle loaded but did not register collectFingerprint.'
    );
  }

  return loaded;
}

async function loadCoreFromModule(): Promise<CoreModule> {
  try {
    const mod = (await import(DEFAULT_FULL_ESM_SPECIFIER)) as CoreModule;
    return mod;
  } catch (error) {
    throw new CreepJSSDKError(
      'core_load_failed',
      error instanceof Error
        ? error.message
        : 'Failed to import the SDK full module.'
    );
  }
}

async function loadCoreModule(fullBundleUrl?: string): Promise<CoreModule> {
  const existing = getGlobalCore();
  if (existing) return existing;

  if (!coreModulePromise) {
    coreModulePromise =
      typeof window !== 'undefined'
        ? loadCoreFromScript(fullBundleUrl)
        : loadCoreFromModule();
  }

  try {
    const mod = await coreModulePromise;
    return mod;
  } catch (error) {
    coreModulePromise = null;
    throw error;
  }
}

/**
 * CreepJS SDK Client
 */
export class CreepJS {
  private config: Required<SDKConfig>;
  private readonly cacheKey: string;

  constructor(config: SDKConfig) {
    const cacheTtl = cacheTtlSeconds(config.cacheTtl);
    this.config = {
      token: config.token,
      endpoint: config.endpoint || DEFAULT_ENDPOINT,
      cache: (config.cache ?? true) && cacheTtl > 0,
      cacheTtl,
      timeoutMs: config.timeoutMs || DEFAULT_TIMEOUT_MS,
      fullBundleUrl: config.fullBundleUrl || '',
    };
    this.cacheKey = `${CACHE_KEY_PREFIX}:v${CACHE_SCHEMA_VERSION}:${cachePartition(
      this.config.token
    )}`;
  }

  /**
   * Get fingerprint from cache if available
   */
  private getCachedFingerprint(): SDKResponse | null {
    const storage = this.config.cache ? getStorage() : null;
    if (!storage) {
      return null;
    }

    try {
      const cached = storage.getItem(this.cacheKey);
      if (!cached) return null;

      const data = JSON.parse(cached) as {
        fingerprint: Omit<SDKResponse, 'coverage'> & {
          coverage?: CollectorCoverage;
        };
        expiry: number;
      };

      if (Date.now() > data.expiry || !data.fingerprint.data) {
        storage.removeItem(this.cacheKey);
        return null;
      }

      return { ...this.ensureCoverage(data.fingerprint), cached: true };
    } catch (_error) {
      void _error;
      return null;
    }
  }

  /**
   * Cache fingerprint in localStorage
   */
  private cacheFingerprint(fingerprint: SDKResponse): void {
    const storage = this.config.cache ? getStorage() : null;
    if (!storage) {
      return;
    }

    try {
      const stored = this.ensureCoverage(fingerprint);
      const data = toStoredFingerprintData(stored.data);
      const collectors = stored.collectors && { ...stored.collectors };
      // Reuse only the sanitized copy, even when the API omitted the primary value.
      for (const key of ['webrtc', 'media'] as const) {
        const summary = collectors?.[key];
        if (collectors && summary?.value !== undefined) {
          collectors[key] = { ...summary, value: data[key] };
        }
      }
      const entry = {
        fingerprint: { ...stored, data, collectors },
        expiry: Date.now() + this.config.cacheTtl * 1000,
      };
      storage.setItem(this.cacheKey, JSON.stringify(entry));
    } catch (_error) {
      void _error;
    }
  }

  private async fetchWithTimeout(
    input: string,
    init: RequestInit = {}
  ): Promise<Response> {
    const controller = new AbortController();
    const timeoutId = globalThis.setTimeout(
      () => controller.abort(),
      this.config.timeoutMs
    );

    try {
      const response = await fetch(input, {
        ...init,
        signal: controller.signal,
      });
      return response;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw new CreepJSSDKError(
          'request_timeout',
          `Request timed out after ${this.config.timeoutMs}ms`
        );
      }
      throw error;
    } finally {
      globalThis.clearTimeout(timeoutId);
    }
  }

  /**
   * Send fingerprint to API
   */
  private async sendToAPI(
    fingerprintData: FingerprintResult
  ): Promise<SDKResponse> {
    const response = await this.fetchWithTimeout(this.config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Token': this.config.token,
      },
      body: JSON.stringify(fingerprintData),
    });

    if (!response.ok) {
      throw new CreepJSSDKError(
        'api_error',
        `API error: ${response.status} ${response.statusText}`,
        { status: response.status }
      );
    }

    const result = (await response.json()) as {
      fingerprintId: string;
      data?: FingerprintData;
      timestamp: number;
      confidence?: number;
      coverage?: CollectorCoverage;
      collectors?: Record<string, CollectorSummary>;
      timings?: CollectorTimings;
    };

    if (!result.fingerprintId || !result.timestamp) {
      throw new CreepJSSDKError(
        'invalid_response',
        'Fingerprint API returned an invalid response payload.'
      );
    }

    return this.ensureCoverage({
      fingerprintId: result.fingerprintId,
      data: result.data ?? fingerprintData.data,
      timestamp: result.timestamp,
      confidence: result.confidence ?? fingerprintData.confidence,
      coverage: result.coverage ?? fingerprintData.coverage,
      collectors: result.collectors ?? fingerprintData.collectors,
      timings: result.timings ?? fingerprintData.timings,
      cached: false,
    });
  }

  /**
   * Get browser fingerprint
   */
  async getFingerprint(): Promise<SDKResponse> {
    const cached = this.getCachedFingerprint();
    if (cached) {
      return cached;
    }

    const core = await loadCoreModule(this.config.fullBundleUrl || undefined);
    const fingerprintData = await core.collectFingerprint();
    const response = await this.sendToAPI(fingerprintData);

    this.cacheFingerprint(response);

    return response;
  }

  async getIpIntelligence(ip: string): Promise<IpIntelligenceResponse> {
    const base = this.config.endpoint.replace(/\/v1\/fingerprint$/u, '');
    const response = await this.fetchWithTimeout(
      `${base}/v1/ip/${encodeURIComponent(ip)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-API-Token': this.config.token,
        },
      }
    );

    if (!response.ok) {
      throw new CreepJSSDKError(
        'api_error',
        `API error: ${response.status} ${response.statusText}`,
        { status: response.status }
      );
    }

    return (await response.json()) as IpIntelligenceResponse;
  }

  /**
   * Clear cached fingerprint
   */
  clearCache(): void {
    getStorage()?.removeItem(this.cacheKey);
  }

  private ensureCoverage(
    response: Omit<SDKResponse, 'coverage'> & { coverage?: CollectorCoverage }
  ): SDKResponse {
    return {
      ...response,
      coverage: response.coverage ?? {
        ratio: response.confidence,
        successful: 0,
        failed: 0,
        skipped: 0,
      },
    };
  }
}

/**
 * Convenience function to get fingerprint
 */
export async function getFingerprint(config: SDKConfig): Promise<SDKResponse> {
  const sdk = new CreepJS(config);
  return sdk.getFingerprint();
}

export async function getIpIntelligence(
  ip: string,
  config: SDKConfig
): Promise<IpIntelligenceResponse> {
  const sdk = new CreepJS(config);
  return sdk.getIpIntelligence(ip);
}

export default CreepJS;
