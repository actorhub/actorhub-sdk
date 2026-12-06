/**
 * ACTORHUB API Client
 *
 * Official JavaScript/TypeScript client for the ACTORHUB platform API.
 * Every method here authenticates with an API key (X-API-Key).
 */

import {
  ActorHubConfig,
  WebhookEventType,
  ShopLink,
  ShopLinkList,
  ShopLinkBudgetCheckout,
  SalesKey,
  SalesKeyCreated,
  ShopifyWebhookSetup,
  SdkUpdate,
  EmbedSessionRequest,
  EmbedSession,
  EmbedTheme,
  EmbedThemeResult,
  EmbedOrigins,
  PlatformLicense,
  PlatformLicenseList,
  PlatformLicenseListRequest,
  RevenueReport,
  RevenuePayout,
  PayoutRequest,
  LicensePackageStatus,
  LicensePackageLink,
  VerifyRequest,
  VerifyResponse,
  ConsentCheckRequest,
  ConsentCheckResponse,
  MarketplaceListRequest,
  MarketplaceListingResponse,
  ListTalentRequest,
  TalentListResponse,
  QuoteRequest,
  QuoteResponse,
  WalletResponse,
  TopUpResponse,
  LicenseRequest,
  LicenseOptions,
  LicenseCreatedResponse,
  ActorPackAssets,
  ProfilesResponse,
  PullProfileResponse,
  SpeechRequest,
  SpeechResponse,
  DeliverRequest,
  DeliverResponse,
  LicenseVerification,
  ConsentTokenVerifyRequest,
  ConsentTokenVerifyResponse,
  WebhookCreateRequest,
  WebhookUpdateRequest,
  Webhook,
  WebhookListResponse,
  ResolvedProduct,
  CreateImageRequest,
  CreateTalentVideoRequest,
  CreateAdRequest,
  CreationJob,
  CreationListResponse,
  Creation,
  WaitForCreationOptions,
  WebhookDeliveryListResponse,
  WebhookDeliveryLogResponse,
  WebhookDeliveryLogOptions,
  WebhookDelivery,
  WebhookTestResult,
  CustomProfileRequest,
  CustomProfileResponse,
  OpenNegotiationRequest,
  Negotiation,
  NegotiationListResponse,
  NegotiationListOptions,
  ApiKeyStatus,
  VerifyNonce,
  AuditEventsRequest,
  AuditEventsResponse,
  OnboardingSessionRequest,
  OnboardingSession,
  PartnerTalent,
  PartnerTalentSummary,
  TalentHomeLink,
} from './types';
import {
  ActorHubError,
  AuthenticationError,
  PaymentRequiredError,
  PermissionDeniedError,
  ConflictError,
  RateLimitError,
  ValidationError,
  NotFoundError,
  ServerError,
  InvalidResponseError,
  CreationTimeoutError,
} from './errors';

export const SDK_VERSION = '0.10.1';

/** Parse "1.2.3" (a suffix after the third number is ignored). */
function versionParts(v: string | null | undefined): [number, number, number] | null {
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(v || '');
  return m ? [Number(m[1]), Number(m[2]), Number(m[3])] : null;
}

/** true when a is older than b; unparseable versions are never older. */
export function isOlderVersion(a: string | null | undefined, b: string | null | undefined): boolean {
  const pa = versionParts(a);
  const pb = versionParts(b);
  if (!pa || !pb) return false;
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pa[i] < pb[i];
  }
  return false;
}

const DEFAULT_BASE_URL = 'https://api.actorhub.ai';
const DEFAULT_TIMEOUT = 30000;
const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_RETRY_BASE_DELAY = 500;
const DEFAULT_RETRY_MAX_DELAY = 10000;
/** The longest a server-sent Retry-After is honoured, in milliseconds. */
const MAX_RETRY_AFTER = 30000;

/**
 * Milliseconds to wait before the next attempt. A Retry-After from the server
 * wins (capped). Otherwise full jitter: a random wait up to base * 2^attempt,
 * capped, so many clients that failed together do not retry together.
 */
export function backoffDelay(
  error: unknown,
  attempt: number,
  base = DEFAULT_RETRY_BASE_DELAY,
  cap = DEFAULT_RETRY_MAX_DELAY
): number {
  const after = (error as { retryAfter?: number } | null)?.retryAfter;
  if (after) return Math.min(after * 1000, MAX_RETRY_AFTER);
  return Math.random() * Math.min(cap, base * Math.pow(2, attempt));
}

/** fetch rejects with a TypeError when the network fails before any answer. */
function isNetworkError(error: unknown): boolean {
  return error instanceof TypeError || (error instanceof Error && error.name === 'AbortError');
}

function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Recursively rename object keys. Arrays are mapped element by element, so a
 * top-level JSON array stays an array.
 */
function transformKeys(value: unknown, rename: (key: string) => string): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => transformKeys(item, rename));
  }
  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
      result[rename(key)] = transformKeys(inner, rename);
    }
    return result;
  }
  return value;
}

/** Retry-After in seconds, given as seconds or as an HTTP date. */
function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const seconds = Number(value);
  if (Number.isFinite(seconds)) return Math.max(0, seconds);
  const at = Date.parse(value);
  return Number.isNaN(at) ? undefined : Math.max(0, Math.ceil((at - Date.now()) / 1000));
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function newIdempotencyKey(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c && typeof c.randomUUID === 'function') {
    return c.randomUUID();
  }
  return `ahk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * Pull `code` and `message` out of an error body. The API answers
 * `{"success": false, "error": {"code", "message"}}`; older routes answer
 * `{"detail": "..."}` or `{"detail": {"code"|"error", "message"}}`.
 */
export function parseError(data: Record<string, unknown>): { code?: string; message?: string } {
  const err = data.error;
  // The rate limiter and the CSRF guard answer flat: {"error": "<code>", "message": "..."}.
  if (typeof err === 'string') {
    return { code: err, message: typeof data.message === 'string' ? data.message : undefined };
  }
  if (err && typeof err === 'object') {
    const e = err as Record<string, unknown>;
    return {
      code: typeof e.code === 'string' ? e.code : undefined,
      message: typeof e.message === 'string' ? e.message : undefined,
    };
  }
  const detail = data.detail;
  if (typeof detail === 'string') {
    return { message: detail };
  }
  if (detail && typeof detail === 'object' && !Array.isArray(detail)) {
    const d = detail as Record<string, unknown>;
    const code = typeof d.code === 'string' ? d.code : typeof d.error === 'string' ? d.error : undefined;
    return { code, message: typeof d.message === 'string' ? d.message : undefined };
  }
  if (Array.isArray(detail)) {
    return { message: 'Validation error' };
  }
  return {};
}

interface RequestOptions {
  body?: Record<string, unknown>;
  params?: Record<string, unknown>;
  headers?: Record<string, string>;
  /**
   * Retry on 5xx and timeouts. Off for calls that spend money or start work
   * and have no idempotency key, so a retry never runs them twice.
   */
  retry?: boolean;
  /** Return the successful body as text or bytes instead of parsed JSON. */
  raw?: 'text' | 'bytes';
}

/**
 * ACTORHUB API Client
 *
 * @example
 * ```typescript
 * const client = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY! });
 * const { identities } = await client.listTalent({ query: 'chef' });
 * ```
 */
export class ActorHub {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeout: number;
  private readonly maxRetries: number;
  private readonly retryBaseDelay: number;
  private readonly retryMaxDelay: number;
  private readonly onUpdateAvailable?: (update: SdkUpdate) => void;
  private updateNoticed = false;

  constructor(config: ActorHubConfig) {
    if (!config.apiKey) {
      throw new ActorHubError('ACTORHUB: apiKey is missing. Pass your server key (for example process.env.ACTORHUB_API_KEY).', {
        code: 'missing_api_key',
      });
    }
    this.apiKey = config.apiKey;
    this.baseUrl = (config.baseUrl || DEFAULT_BASE_URL).replace(/\/$/, '');
    this.timeout = config.timeout || DEFAULT_TIMEOUT;
    // ?? and not ||: maxRetries 1 (no retries) must be honoured as given.
    this.maxRetries = Math.max(1, Math.floor(config.maxRetries ?? DEFAULT_MAX_RETRIES));
    this.retryBaseDelay = Math.max(0, config.retryBaseDelay ?? DEFAULT_RETRY_BASE_DELAY);
    this.retryMaxDelay = Math.max(0, config.retryMaxDelay ?? DEFAULT_RETRY_MAX_DELAY);
    this.onUpdateAvailable = config.onUpdateAvailable;
  }

  /**
   * The API names the newest SDK on every answer to it. Once per client, when
   * that is newer than this one: onUpdateAvailable, or one console.warn.
   */
  private noteVersion(response: Response): void {
    if (this.updateNoticed) return;
    const latest = response.headers.get('X-ActorHub-SDK-Latest');
    if (!isOlderVersion(SDK_VERSION, latest)) return;
    this.updateNoticed = true;
    const minimum = response.headers.get('X-ActorHub-SDK-Minimum') || undefined;
    const update: SdkUpdate = {
      current: SDK_VERSION,
      latest: latest as string,
      minimum,
      required: isOlderVersion(SDK_VERSION, minimum),
    };
    try {
      if (this.onUpdateAvailable) {
        this.onUpdateAvailable(update);
      } else {
        console.warn(
          `[actorhub] SDK ${update.latest} is available (installed ${update.current})` +
            (update.required ? `; ${update.current} is no longer supported, update now.` : '.') +
            ' Releases: https://github.com/actorhub/actorhub-sdk/releases'
        );
      }
    } catch {
      // A partner's callback never breaks the call that noticed the update.
    }
  }

  private getHeaders(extra?: Record<string, string>): Record<string, string> {
    return {
      'X-API-Key': this.apiKey,
      'Content-Type': 'application/json',
      'User-Agent': `actorhub-js/${SDK_VERSION}`,
      ...(extra || {}),
    };
  }

  private async handleResponse<T>(response: Response): Promise<T> {
    const requestId = response.headers.get('X-Request-ID') || undefined;

    if (response.status >= 400) {
      const data = await this.errorBody(response);
      const { code, message } = parseError(data);
      const details = { responseData: data, requestId, code };

      switch (response.status) {
        case 401:
          throw new AuthenticationError(message || 'Invalid or missing API key', details);
        case 402:
          throw new PaymentRequiredError(message || 'Insufficient balance', details);
        case 403:
          throw new PermissionDeniedError(message || 'Permission denied', details);
        case 404:
          throw new NotFoundError(message || 'Resource not found', details);
        case 400:
        case 422: {
          const errObj = data.error as Record<string, unknown> | undefined;
          const fieldErrors =
            (errObj?.details as Record<string, unknown> | undefined) ||
            (data.errors as Record<string, unknown> | undefined) ||
            (Array.isArray(data.detail) ? (data.detail as unknown as Record<string, unknown>) : undefined);
          throw new ValidationError(message || 'Validation error', fieldErrors, {
            ...details,
            statusCode: response.status,
          });
        }
        case 409:
          throw new ConflictError(message || 'Conflict', details);
        case 429: {
          const retryAfter = response.headers.get('Retry-After');
          throw new RateLimitError(
            message || 'Rate limit exceeded',
            parseRetryAfter(retryAfter),
            details
          );
        }
        default:
          if (response.status >= 500) {
            throw new ServerError(
              message || `Server error: ${response.status}`,
              { ...details, statusCode: response.status },
              parseRetryAfter(response.headers.get('Retry-After'))
            );
          }
          throw new ActorHubError(message || `API error: ${response.status}`, {
            ...details,
            statusCode: response.status,
          });
      }
    }

    const text = await response.text();
    if (!text) return {} as T;
    let data: unknown;
    try {
      data = JSON.parse(text);
    } catch {
      throw new InvalidResponseError(undefined, { statusCode: response.status, requestId });
    }
    return transformKeys(data, toCamelCase) as T;
  }

  // Error bodies are read leniently: a gateway's HTML 502 must still become a
  // ServerError with the right status, not a parse failure.
  private async errorBody(response: Response): Promise<Record<string, unknown>> {
    try {
      const data: unknown = await response.json();
      return data && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  /** Retries 5xx, timeouts and network failures unless retry is false, and 429 except daily_limit. */
  private async request<T>(method: string, path: string, options?: RequestOptions): Promise<T> {
    let lastError: Error | undefined;
    const allowRetry = options?.retry !== false;

    for (let attempt = 0; attempt < this.maxRetries; attempt++) {
      try {
        let url = `${this.baseUrl}${path}`;

        if (options?.params) {
          const searchParams = new URLSearchParams();
          for (const [key, value] of Object.entries(options.params)) {
            if (value !== undefined && value !== null) {
              searchParams.append(toSnakeCase(key), String(value));
            }
          }
          const paramString = searchParams.toString();
          if (paramString) {
            url += `?${paramString}`;
          }
        }

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeout);

        try {
          const response = await fetch(url, {
            method,
            headers: this.getHeaders(options?.headers),
            body: options?.body
              ? JSON.stringify(transformKeys(options.body, toSnakeCase))
              : undefined,
            signal: controller.signal,
          });

          clearTimeout(timeoutId);
          this.noteVersion(response);
          if (options?.raw && response.status < 400) {
            return (options.raw === 'text'
              ? await response.text()
              : new Uint8Array(await response.arrayBuffer())) as unknown as T;
          }
          return await this.handleResponse<T>(response);
        } catch (error) {
          clearTimeout(timeoutId);
          throw error;
        }
      } catch (error) {
        lastError = error as Error;

        // A 429 means the request was refused, so retrying is always safe,
        // except daily_limit, which no retry within minutes can clear.
        const retryableRateLimit =
          error instanceof RateLimitError && error.code !== 'daily_limit';
        const retryableFailure =
          allowRetry &&
          (error instanceof ServerError || isNetworkError(error));

        if ((retryableRateLimit || retryableFailure) && attempt < this.maxRetries - 1) {
          await sleep(backoffDelay(error, attempt, this.retryBaseDelay, this.retryMaxDelay));
          continue;
        }

        throw error;
      }
    }

    throw lastError || new ActorHubError('Request failed after retries');
  }


  /**
   * Check whether an image shows a verified person.
   *
   * @example
   * ```typescript
   * const result = await client.verify({ imageUrl: 'https://example.com/image.jpg' });
   * console.log(`Protected: ${result.protected}`);
   * ```
   */
  async verify(options: VerifyRequest): Promise<VerifyResponse> {
    if (!options.imageUrl && !options.imageBase64) {
      throw new ValidationError('Must provide imageUrl or imageBase64');
    }

    return this.request<VerifyResponse>('POST', '/api/v1/identity/verify', {
      body: {
        imageUrl: options.imageUrl,
        imageBase64: options.imageBase64,
        includeLicenseOptions: options.includeLicenseOptions || false,
        nonce: options.nonce,
      },
    });
  }

  /**
   * A single-use nonce for verify(). Pass it as `nonce` so a captured
   * request cannot be replayed.
   */
  async verifyNonce(): Promise<VerifyNonce> {
    return this.request<VerifyNonce>('GET', '/api/v1/identity/verify/nonce');
  }

  /**
   * Check consent status for a face before AI generation.
   *
   * @example
   * ```typescript
   * const result = await client.checkConsent({
   *   imageUrl: 'https://example.com/face.jpg',
   *   platform: 'my-platform',
   *   intendedUse: 'video'
   * });
   * ```
   */
  async checkConsent(options: ConsentCheckRequest): Promise<ConsentCheckResponse> {
    if (!options.imageUrl && !options.imageBase64 && !options.faceEmbedding) {
      throw new ValidationError('Must provide imageUrl, imageBase64, or faceEmbedding');
    }

    return this.request<ConsentCheckResponse>('POST', '/api/v1/consent/check', {
      body: {
        imageUrl: options.imageUrl,
        imageBase64: options.imageBase64,
        faceEmbedding: options.faceEmbedding,
        platform: options.platform,
        intendedUse: options.intendedUse,
        region: options.region,
      },
    });
  }

  /**
   * Verify a consent token a person issued (full token or 8-character short code).
   */
  async verifyConsentToken(options: ConsentTokenVerifyRequest): Promise<ConsentTokenVerifyResponse> {
    if (!options.token && !options.shortCode) {
      throw new ValidationError('Must provide token or shortCode');
    }
    return this.request<ConsentTokenVerifyResponse>('POST', '/api/v1/consent-tokens/verify', {
      body: { ...options },
    });
  }

  /**
   * Verify a consent token by the 8-character code the person reads out.
   * The same check as verifyConsentToken({ shortCode }), as one GET.
   */
  async verifyConsentCode(
    shortCode: string,
    options: { platform: string; useType?: string }
  ): Promise<ConsentTokenVerifyResponse> {
    if (!shortCode) {
      throw new ValidationError('Must provide shortCode');
    }
    return this.request<ConsentTokenVerifyResponse>(
      'GET',
      `/api/v1/consent-tokens/verify/${encodeURIComponent(shortCode)}`,
      { params: { platform: options.platform, useType: options.useType } }
    );
  }

  /** This API key: its tier, its limits and how much of today's quota is left. */
  async keyStatus(): Promise<ApiKeyStatus> {
    return this.request<ApiKeyStatus>('GET', '/api/v1/consent/status');
  }

  /**
   * The audit and security events recorded for this API key, oldest first,
   * for a SIEM. Page with `cursor` until `nextCursor` is null.
   */
  async auditEvents(options?: AuditEventsRequest): Promise<AuditEventsResponse> {
    return this.request<AuditEventsResponse>('GET', '/api/v1/audit/events', {
      params: { ...(options || {}) },
    });
  }


  /**
   * Search marketplace listings (public).
   */
  async listMarketplace(options?: MarketplaceListRequest): Promise<MarketplaceListingResponse[]> {
    const params: Record<string, unknown> = {
      sortBy: options?.sortBy || 'popular',
      page: options?.page || 1,
      limit: options?.limit || 20,
    };

    if (options?.query) params.query = options.query;
    if (options?.category) params.category = options.category;
    if (options?.tags) params.tags = options.tags.join(',');
    if (options?.featured !== undefined) params.featured = options.featured;
    if (options?.minPrice !== undefined) params.minPrice = options.minPrice;
    if (options?.maxPrice !== undefined) params.maxPrice = options.maxPrice;
    if (options?.country) params.country = options.country;
    if (options?.language) params.language = options.language;
    if (options?.gender) params.gender = options.gender;
    if (options?.agency) params.agency = options.agency;

    return this.request<MarketplaceListingResponse[]>('GET', '/api/v1/marketplace/listings', {
      params,
    });
  }

  /**
   * List verified people available for licensing (public).
   *
   * @example
   * ```typescript
   * const { identities, total } = await client.listTalent({ query: 'chef', limit: 10 });
   * ```
   */
  async listTalent(options?: ListTalentRequest): Promise<TalentListResponse> {
    return this.request<TalentListResponse>('GET', '/api/v1/marketplace/identities', {
      params: {
        query: options?.query,
        category: options?.category,
        page: options?.page || 1,
        limit: options?.limit || 20,
      },
    });
  }

  /**
   * Price a use of a person's likeness before licensing it (public).
   * `match` is false when the person has no price for that scope.
   */
  async quote(options: QuoteRequest): Promise<QuoteResponse> {
    return this.request<QuoteResponse>('POST', '/api/v1/pricing/quote', {
      body: {
        territory: ['WW'],
        exclusivity: false,
        ...options,
      },
    });
  }


  /** The platform wallet balance and its last 20 transactions. */
  async wallet(): Promise<WalletResponse> {
    return this.request<WalletResponse>('GET', '/api/v1/agent/wallet');
  }

  /**
   * Start a wallet top-up. Returns a hosted checkout URL; the wallet is
   * credited once the payment completes.
   */
  async topUpWallet(amountUsd: number): Promise<TopUpResponse> {
    if (!(amountUsd > 0)) {
      throw new ValidationError('amountUsd must be positive');
    }
    return this.request<TopUpResponse>('POST', '/api/v1/agent/wallet/topup', {
      body: { amountUsd },
      retry: false,
    });
  }

  /**
   * License a person. The price is charged to the platform wallet.
   * Throws PaymentRequiredError (HTTP 402) when the wallet balance is too low.
   * Retries are safe: every call carries an Idempotency-Key.
   *
   * @example
   * ```typescript
   * const lic = await client.license({
   *   identityId,
   *   licenseType: 'single_use',
   *   usageType: 'social',
   *   durationUnit: 'month',
   *   durationValue: 1,
   * });
   *
   * // Several uses in one licence: one charge, one certificate.
   * const both = await client.license({
   *   identityId,
   *   licenseType: 'single_use',
   *   usageTypes: ['tv', 'social'],
   *   durationDays: 30,
   * });
   * both.scope.usages; // [{ usageType: 'tv', priceUsd: '500.00' }, ...]
   * ```
   */
  async license(options: LicenseRequest, opts?: LicenseOptions): Promise<LicenseCreatedResponse> {
    if (!options.usageType && !(options.usageTypes && options.usageTypes.length > 0)) {
      throw new ValidationError('usageType or usageTypes is required');
    }
    return this.request<LicenseCreatedResponse>('POST', '/api/v1/agent/license', {
      body: { ...options },
      headers: { 'Idempotency-Key': opts?.idempotencyKey || newIdempotencyKey() },
    });
  }

  /**
   * Check a licence by id (public). Anyone holding the id can verify it.
   */
  async verifyLicense(licenseId: string): Promise<LicenseVerification> {
    return this.request<LicenseVerification>(
      'GET',
      `/api/v1/marketplace/licenses/${encodeURIComponent(licenseId)}/verify`
    );
  }

  /**
   * Hand a finished video or image to the licensed person's gallery.
   */
  async deliver(licenseId: string, options: DeliverRequest): Promise<DeliverResponse> {
    return this.request<DeliverResponse>(
      'POST',
      `/api/v1/agent/license/${encodeURIComponent(licenseId)}/deliverable`,
      { body: { kind: 'video', ...options }, retry: false }
    );
  }

  // ActorPack (needs an active licence for the person)

  /** Pull the trained ActorPack: signed download URLs plus the licence proof. */
  async actorPack(identityId: string): Promise<ActorPackAssets> {
    return this.request<ActorPackAssets>(
      'GET',
      `/api/v1/agent/actorpack/${encodeURIComponent(identityId)}`
    );
  }

  /** List the person's performance profiles and their training status. */
  async profiles(identityId: string): Promise<ProfilesResponse> {
    return this.request<ProfilesResponse>(
      'GET',
      `/api/v1/agent/actorpack/${encodeURIComponent(identityId)}/profiles`
    );
  }

  /**
   * Pull one performance profile. Status is ready, training, failed or
   * awaiting_footage; poll again while it is training.
   */
  async pullProfile(identityId: string, profileKey: string): Promise<PullProfileResponse> {
    return this.request<PullProfileResponse>(
      'POST',
      `/api/v1/agent/actorpack/${encodeURIComponent(identityId)}/profiles/${encodeURIComponent(profileKey)}/pull`,
      { retry: false }
    );
  }

  /**
   * Ask for a custom performance profile: a register you describe in words.
   * It trains in the background; follow it in profiles() under `custom`.
   * One at a time per person, and a small daily limit.
   */
  async requestCustomProfile(
    identityId: string,
    options: CustomProfileRequest
  ): Promise<CustomProfileResponse> {
    return this.request<CustomProfileResponse>(
      'POST',
      `/api/v1/agent/actorpack/${encodeURIComponent(identityId)}/profiles/custom`,
      { body: { ...options }, retry: false }
    );
  }

  /** Speak text in the person's licensed voice. */
  async speech(identityId: string, options: SpeechRequest | string): Promise<SpeechResponse> {
    const body = typeof options === 'string' ? { text: options } : { ...options };
    return this.request<SpeechResponse>(
      'POST',
      `/api/v1/agent/actorpack/${encodeURIComponent(identityId)}/speech`,
      { body, retry: false }
    );
  }

  // Creation (spends the account's credits)

  /** Turn a shop link into a product image, title and description. */
  async resolveProduct(url: string): Promise<ResolvedProduct> {
    return this.request<ResolvedProduct>('POST', '/api/v1/agent/products/resolve', {
      body: { url },
    });
  }

  /** Start an image. Returns a job; follow it with waitForCreation. */
  async createImage(options: CreateImageRequest): Promise<CreationJob> {
    return this.request<CreationJob>('POST', '/api/v1/agent/create/image', {
      body: { ...options },
      retry: false,
    });
  }

  /**
   * Start a video of a licensed person. Requires an active licence for them;
   * otherwise throws PermissionDeniedError with code `licence_required`.
   */
  async createTalentVideo(options: CreateTalentVideoRequest): Promise<CreationJob> {
    return this.request<CreationJob>('POST', '/api/v1/agent/create/talent-video', {
      body: { ...options },
      retry: false,
    });
  }

  /** Start an ad built around a product, optionally with a licensed person. */
  async createAd(options: CreateAdRequest): Promise<CreationJob> {
    return this.request<CreationJob>('POST', '/api/v1/agent/create/ad', {
      body: { ...options },
      retry: false,
    });
  }

  /** The account's recent creations. */
  async listCreations(options?: { limit?: number }): Promise<CreationListResponse> {
    return this.request<CreationListResponse>('GET', '/api/v1/agent/creations', {
      params: { limit: options?.limit },
    });
  }

  /** One creation's status and, once COMPLETED, its result URL. */
  async getCreation(jobId: string): Promise<Creation> {
    return this.request<Creation>('GET', `/api/v1/agent/creations/${encodeURIComponent(jobId)}`);
  }

  /**
   * Poll a creation until it is COMPLETED or FAILED and return it. Check
   * `status` on the result. Throws CreationTimeoutError if it takes longer
   * than `timeout`.
   */
  async waitForCreation(jobId: string, options?: WaitForCreationOptions): Promise<Creation> {
    const interval = options?.interval ?? 5000;
    const timeout = options?.timeout ?? 900000;
    const deadline = Date.now() + timeout;

    for (;;) {
      const creation = await this.getCreation(jobId);
      const status = String(creation.status).toUpperCase();
      if (status === 'COMPLETED' || status === 'FAILED') {
        return creation;
      }
      if (Date.now() + interval > deadline) {
        throw new CreationTimeoutError(jobId, timeout);
      }
      await sleep(interval);
    }
  }

  // Negotiation (the agreed price is charged to the platform wallet)

  /**
   * Negotiate a licence price. The person's own rules answer each offer at
   * once: a counter, an acceptance or a refusal. Nothing is charged until
   * accept(), and then only when the person approves (or their rules approve
   * for them).
   *
   * @example
   * ```typescript
   * let deal = await client.negotiations.open({ identityId, priceUsd: 400 });
   * if (deal.nextStep === 'accept_or_counter') {
   *   deal = await client.negotiations.accept(deal.negotiationId);
   * }
   * ```
   */
  readonly negotiations = {
    open: (options: OpenNegotiationRequest): Promise<Negotiation> =>
      this.request<Negotiation>('POST', '/api/v1/agent/negotiations', {
        body: { ...options },
        retry: false,
      }),
    /**
     * Your negotiations, newest first: 50 by default, up to 200 with `limit`.
     * Pass `nextCursor` back as `cursor` for the next page; it is null on the last.
     */
    list: (options?: NegotiationListOptions): Promise<NegotiationListResponse> =>
      this.request<NegotiationListResponse>('GET', '/api/v1/agent/negotiations', {
        params: { limit: options?.limit, cursor: options?.cursor },
      }),
    get: (negotiationId: string): Promise<Negotiation> =>
      this.request<Negotiation>(
        'GET',
        `/api/v1/agent/negotiations/${encodeURIComponent(negotiationId)}`
      ),
    /** Send a new price. Only while the person's offer is the one on the table. */
    offer: (
      negotiationId: string,
      options: { priceUsd: number; message?: string }
    ): Promise<Negotiation> =>
      this.request<Negotiation>(
        'POST',
        `/api/v1/agent/negotiations/${encodeURIComponent(negotiationId)}/offer`,
        { body: { ...options }, retry: false }
      ),
    /**
     * Take the person's standing offer. `nextStep` is `licensed` when the
     * licence was issued, or `awaiting_talent_approval`. Throws
     * PaymentRequiredError when the wallet cannot cover the price.
     */
    accept: (negotiationId: string): Promise<Negotiation> =>
      this.request<Negotiation>(
        'POST',
        `/api/v1/agent/negotiations/${encodeURIComponent(negotiationId)}/accept`,
        { retry: false }
      ),
  };

  // Bringing your own creators (needs a partner key issued by ACTORHUB)

  /**
   * Creators your platform brought to ACTORHUB. A key made on the developers
   * page is refused here with PermissionDeniedError; ask ACTORHUB for a
   * partner key.
   */
  readonly partnerTalent = {
    /** A hosted onboarding link for one creator. They register there themselves. */
    createSession: (options?: OnboardingSessionRequest): Promise<OnboardingSession> =>
      this.request<OnboardingSession>('POST', '/api/v1/agent/talents/sessions', {
        body: { ...(options || {}) },
        retry: false,
      }),
    /** The creators you brought in, newest first. */
    list: (options?: { limit?: number; offset?: number }): Promise<PartnerTalent[]> =>
      this.request<PartnerTalent[]>('GET', '/api/v1/agent/talents', {
        params: { limit: options?.limit, offset: options?.offset },
      }),
    get: (identityId: string): Promise<PartnerTalent> =>
      this.request<PartnerTalent>('GET', `/api/v1/agent/talents/${encodeURIComponent(identityId)}`),
    /** Open requests, licences in force and this month's earnings for one creator. */
    summary: (identityId: string): Promise<PartnerTalentSummary> =>
      this.request<PartnerTalentSummary>(
        'GET',
        `/api/v1/agent/talents/${encodeURIComponent(identityId)}/summary`
      ),
    /** A link to the creator's own home page, to show inside your product. */
    homeLink: (identityId: string): Promise<TalentHomeLink> =>
      this.request<TalentHomeLink>(
        'POST',
        `/api/v1/agent/talents/${encodeURIComponent(identityId)}/home-link`,
        { retry: false }
      ),
  };


  /**
   * Embed sessions, theme and framing origins. Call from your server only:
   * a request that carries a browser Origin header is refused.
   *
   * @example
   * ```typescript
   * const { url } = await client.embed.createSession({
   *   role: 'client',
   *   endUser: { ref: user.id, name: user.name, email: user.email },
   *   screens: ['marketplace', 'talent', 'checkout', 'licenses'],
   * });
   * ```
   */
  readonly embed = {
    /**
     * A session for one person: `client` (one of your users, needs
     * `endUser.ref`) or `admin` (your staff). Mint one each time the screens
     * open and put `url` in an iframe with `allow="payment; clipboard-write; camera; microphone"`.
     */
    createSession: async (options: EmbedSessionRequest): Promise<EmbedSession> => {
      if (options.role !== 'client' && options.role !== 'admin') {
        throw new ValidationError("role must be 'client' or 'admin'");
      }
      if (options.role === 'client' && !options.endUser?.ref?.trim()) {
        throw new ValidationError('A client session needs endUser.ref: your own id for the person.');
      }
      return this.request<EmbedSession>('POST', '/api/v1/agent/embed/sessions', {
        body: { ...options },
        retry: false,
      });
    },
    getTheme: (): Promise<EmbedThemeResult> =>
      this.request<EmbedThemeResult>('GET', '/api/v1/agent/embed/theme'),
    /**
     * Save a theme: logo, brand name, colors, font, radius, mode. Saved unless
     * `save: false`. Changes account settings: only with the developer's
     * explicit go-ahead.
     */
    setTheme: (theme: EmbedTheme & { save?: boolean }): Promise<EmbedThemeResult> =>
      this.request<EmbedThemeResult>('PUT', '/api/v1/agent/embed/theme', { body: { ...theme } }),
    /**
     * Read your site and propose a theme from it. Saved only with
     * `save: true`; fields in `overrides` win over what was read.
     */
    fromSite: (siteUrl: string, save = false, overrides?: EmbedTheme): Promise<EmbedThemeResult> =>
      this.request<EmbedThemeResult>('PUT', '/api/v1/agent/embed/theme', {
        body: { ...(overrides || {}), siteUrl, save },
      }),
    getOrigins: (): Promise<EmbedOrigins> =>
      this.request<EmbedOrigins>('GET', '/api/v1/agent/embed/origins'),
    /**
     * The pages that may frame the screens, like `https://app.example.com`.
     * In a live account it replaces the list; an empty list means no page may
     * frame them. In test mode it only adds, and only local origins
     * (`http://localhost:<port>`, `http://127.0.0.1:<port>`); an HTTPS origin
     * answers 409 `demo_mode` there.
     */
    setOrigins: (origins: string[]): Promise<EmbedOrigins> =>
      this.request<EmbedOrigins>('PUT', '/api/v1/agent/embed/origins', { body: { origins } }),
  };

  /**
   * Shop links (0.7.7): her post links your user's product and she earns a
   * commission on each sale, paid from a budget your user prepays. Your users
   * add one in the embedded checkout; here you read and manage them. Pass
   * `endUserRef` for one of your users.
   */
  readonly shopLinks = {
    list: (options?: { endUserRef?: string }): Promise<ShopLinkList> =>
      this.request<ShopLinkList>('GET', '/api/v1/agent/shop-links', { params: { ...(options || {}) } }),
    /** A PayMe page that adds to the budget, $50 to $50,000. Only after she approved. */
    fundBudget: (
      shopLinkId: string,
      amountUsd: number,
      options?: { endUserRef?: string }
    ): Promise<ShopLinkBudgetCheckout> =>
      this.request<ShopLinkBudgetCheckout>(
        'POST',
        `/api/v1/agent/shop-links/${encodeURIComponent(shopLinkId)}/budget`,
        { body: { amountUsd }, params: { ...(options || {}) }, retry: false }
      ),
    /** Close it. What is left of the budget is refunded. */
    end: (shopLinkId: string, options?: { endUserRef?: string }): Promise<ShopLink> =>
      this.request<ShopLink>('POST', `/api/v1/agent/shop-links/${encodeURIComponent(shopLinkId)}/end`, {
        params: { ...(options || {}) },
        retry: false,
      }),
    /** The keys a store reports its sales with (see `reportShopLinkSale`). */
    salesKeys: {
      list: (options?: { endUserRef?: string }): Promise<{ keys: SalesKey[] }> =>
        this.request<{ keys: SalesKey[] }>('GET', '/api/v1/agent/shop-links/sales-keys', {
          params: { ...(options || {}) },
        }),
      /**
       * The key is returned only here: hand it to the store, do not store it in a browser.
       * In test mode it is a TEST key (`test: true`, with `sampleCode`): not saved, not
       * listed, and good only for reporting a sample sale.
       */
      create: (options?: { endUserRef?: string }): Promise<SalesKeyCreated> =>
        this.request<SalesKeyCreated>('POST', '/api/v1/agent/shop-links/sales-keys', {
          params: { ...(options || {}) },
          retry: false,
        }),
      /** A Shopify store: its webhook signing secret. Returns the webhook address to create. */
      setShopifySecret: (
        keyId: string,
        secret: string,
        options?: { endUserRef?: string }
      ): Promise<ShopifyWebhookSetup> =>
        this.request<ShopifyWebhookSetup>(
          'PUT',
          `/api/v1/agent/shop-links/sales-keys/${encodeURIComponent(keyId)}/shopify`,
          { body: { secret }, params: { ...(options || {}) } }
        ),
      revoke: (keyId: string, options?: { endUserRef?: string }): Promise<{ id: string; revoked: boolean }> =>
        this.request<{ id: string; revoked: boolean }>(
          'DELETE',
          `/api/v1/agent/shop-links/sales-keys/${encodeURIComponent(keyId)}`,
          { params: { ...(options || {}) } }
        ),
    },
  };

  /** The licences your account holds, including those your users bought in the embedded checkout. */
  readonly licenses = {
    list: (options?: PlatformLicenseListRequest): Promise<PlatformLicenseList> =>
      this.request<PlatformLicenseList>('GET', '/api/v1/agent/licenses', {
        params: { ...(options || {}) },
      }),
    get: (licenseId: string): Promise<PlatformLicense> =>
      this.request<PlatformLicense>('GET', `/api/v1/agent/licenses/${encodeURIComponent(licenseId)}`),
    /** The licence certificate as PDF bytes. */
    pdf: (licenseId: string): Promise<Uint8Array> =>
      this.request<Uint8Array>(
        'GET',
        `/api/v1/agent/licenses/${encodeURIComponent(licenseId)}/pdf`,
        { raw: 'bytes' }
      ),
  };

  /** What the account earned on licences of talent and buyers it brought, and its payouts. */
  readonly revenue = {
    get: (): Promise<RevenueReport> => this.request<RevenueReport>('GET', '/api/v1/agent/revenue'),
    /** Every revenue entry as CSV text. */
    csv: (): Promise<string> =>
      this.request<string>('GET', '/api/v1/agent/revenue', { params: { format: 'csv' }, raw: 'text' }),
    /** Ask for a payout: minimum $50, up to what is available. ACTORHUB pays it by hand. */
    requestPayout: (options?: PayoutRequest): Promise<RevenuePayout> =>
      this.request<RevenuePayout>('POST', '/api/v1/agent/revenue/payouts', {
        body: { ...(options || {}) },
        retry: false,
      }),
  };

  /**
   * The ZIP package of a licence: the talent's photos and clips, voice,
   * certificate and guides. `start`, poll `status` until `ready`, then `link`.
   */
  readonly licensePackage = {
    start: (licenseId: string): Promise<LicensePackageStatus> =>
      this.request<LicensePackageStatus>(
        'POST',
        `/api/v1/agent/license/${encodeURIComponent(licenseId)}/package`,
        { retry: false }
      ),
    status: (licenseId: string): Promise<LicensePackageStatus> =>
      this.request<LicensePackageStatus>(
        'GET',
        `/api/v1/agent/license/${encodeURIComponent(licenseId)}/package`
      ),
    /** A fresh 24-hour download link. Throws a 409 error while it is not ready. */
    link: (licenseId: string): Promise<LicensePackageLink> =>
      this.request<LicensePackageLink>(
        'POST',
        `/api/v1/agent/license/${encodeURIComponent(licenseId)}/package/link`,
        { retry: false }
      ),
  };


  /** Webhook subscriptions: signed events sent to your URL. */
  readonly webhooks = {
    /** Subscribe a URL. The `secret` is only returned here, so store it. */
    create: (options: WebhookCreateRequest): Promise<Webhook> =>
      this.request<Webhook>('POST', '/api/v1/webhooks/subscriptions', {
        body: { ...options },
        retry: false,
      }),
    list: (options?: { page?: number; pageSize?: number }): Promise<WebhookListResponse> =>
      this.request<WebhookListResponse>('GET', '/api/v1/webhooks/subscriptions', {
        params: { page: options?.page, pageSize: options?.pageSize },
      }),
    get: (webhookId: string): Promise<Webhook> =>
      this.request<Webhook>(
        'GET',
        `/api/v1/webhooks/subscriptions/${encodeURIComponent(webhookId)}`
      ),
    update: (webhookId: string, options: WebhookUpdateRequest): Promise<Webhook> =>
      this.request<Webhook>(
        'PATCH',
        `/api/v1/webhooks/subscriptions/${encodeURIComponent(webhookId)}`,
        { body: { ...options } }
      ),
    delete: async (webhookId: string): Promise<void> => {
      await this.request<unknown>(
        'DELETE',
        `/api/v1/webhooks/subscriptions/${encodeURIComponent(webhookId)}`
      );
    },
    /** Delivery attempts for one subscription, to see what failed and why. */
    deliveries: (
      webhookId: string,
      options?: { page?: number; pageSize?: number; status?: string }
    ): Promise<WebhookDeliveryListResponse> =>
      this.request<WebhookDeliveryListResponse>(
        'GET',
        `/api/v1/webhooks/subscriptions/${encodeURIComponent(webhookId)}/deliveries`,
        { params: { page: options?.page, pageSize: options?.pageSize, status: options?.status } }
      ),
    /**
     * The deliveries of every subscription of this account, newest first, to
     * see what your endpoint answered. Filter by `eventId`, `status` or
     * `subscriptionId`.
     */
    allDeliveries: (options?: WebhookDeliveryLogOptions): Promise<WebhookDeliveryLogResponse> =>
      this.request<WebhookDeliveryLogResponse>('GET', '/api/v1/webhooks/deliveries', {
        params: {
          limit: options?.limit,
          eventId: options?.eventId,
          status: options?.status,
          subscriptionId: options?.subscriptionId,
        },
      }),
    /** Send a failed delivery again. */
    retryDelivery: (webhookId: string, deliveryId: string): Promise<WebhookDelivery> =>
      this.request<WebhookDelivery>(
        'POST',
        `/api/v1/webhooks/subscriptions/${encodeURIComponent(webhookId)}/deliveries/${encodeURIComponent(deliveryId)}/retry`,
        { retry: false }
      ),
    /**
     * Send a test event to the subscription's URL and report how it answered.
     * A test subscription (made in test mode) gets a sample of a real event:
     * `eventType`, default `license.created`, otherwise one it listens to.
     */
    test: (webhookId: string, options?: { eventType?: WebhookEventType }): Promise<WebhookTestResult> =>
      this.request<WebhookTestResult>(
        'POST',
        `/api/v1/webhooks/subscriptions/${encodeURIComponent(webhookId)}/test`,
        { body: options?.eventType ? { eventType: options.eventType } : undefined, retry: false }
      ),
  };
}

export default ActorHub;
