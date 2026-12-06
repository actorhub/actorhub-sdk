/**
 * ActorHub SDK Type Definitions
 */

// Enums

export enum TrainingStatus {
  QUEUED = 'QUEUED',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export enum ProtectionLevel {
  FREE = 'free',
  PRO = 'pro',
  ENTERPRISE = 'enterprise',
}

export enum LicenseType {
  STANDARD = 'standard',
  EXTENDED = 'extended',
  EXCLUSIVE = 'exclusive',
}

export enum UsageType {
  PERSONAL = 'personal',
  EDITORIAL = 'editorial',
  COMMERCIAL = 'commercial',
  EDUCATIONAL = 'educational',
}

// Request Types

export interface VerifyRequest {
  imageUrl?: string;
  imageBase64?: string;
  includeLicenseOptions?: boolean;
  /** Single-use value from verifyNonce(), so a captured request cannot be replayed. */
  nonce?: string;
}

export interface ConsentCheckRequest {
  platform: string;
  intendedUse: 'video' | 'image' | 'training' | 'deepfake';
  imageUrl?: string;
  imageBase64?: string;
  faceEmbedding?: number[];
  region?: string;
}

export interface MarketplaceListRequest {
  query?: string;
  category?: 'ACTOR' | 'MODEL' | 'INFLUENCER';
  tags?: string[];
  featured?: boolean;
  minPrice?: number;
  maxPrice?: number;
  /** ISO country code, e.g. IL. */
  country?: string;
  /** A language the person speaks, e.g. Hebrew. */
  language?: string;
  gender?: 'female' | 'male';
  /** Slug of a public talent agency: only the people it represents. */
  agency?: string;
  sortBy?: 'popular' | 'newest' | 'price_low' | 'price_high' | 'rating';
  page?: number;
  limit?: number;
}

export interface PurchaseLicenseRequest {
  identityId: string;
  licenseType: LicenseType | string;
  usageType: UsageType | string;
  projectName: string;
  projectDescription: string;
  durationDays?: number;
  allowedPlatforms?: string[];
  maxImpressions?: number;
  maxOutputs?: number;
}

export interface TrainActorPackRequest {
  identityId: string;
  name: string;
  description?: string;
  trainingImages?: File[] | Blob[];
}

// Response Types

export interface FaceBBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LicenseOption {
  type: LicenseType;
  priceUsd: number;
  durationDays: number;
  maxImpressions?: number;
}

export interface VerifyResult {
  protected: boolean;
  identityId?: string;
  similarityScore?: number;
  displayName?: string;
  licenseRequired: boolean;
  blockedCategories: string[];
  licenseOptions: LicenseOption[];
  faceBbox?: FaceBBox;
}

export interface VerifyResponse {
  protected: boolean;
  facesDetected: number;
  identities: VerifyResult[];
  responseTimeMs: number;
  requestId: string;
}

export interface ConsentDetails {
  commercialUse: boolean;
  aiTraining: boolean;
  videoGeneration: boolean;
  deepfake: boolean;
}

export interface ConsentRestrictions {
  blockedCategories: string[];
  blockedRegions: string[];
  blockedBrands: string[];
}

export interface ConsentLicenseInfo {
  available: boolean;
  url?: string;
  pricing?: Record<string, number>;
}

export interface ConsentResult {
  protected: boolean;
  identityId?: string;
  similarityScore?: number;
  consent: ConsentDetails;
  restrictions: ConsentRestrictions;
  license: ConsentLicenseInfo;
}

export interface ConsentCheckResponse {
  requestId: string;
  protected: boolean;
  facesDetected: number;
  faces: ConsentResult[];
  responseTimeMs: number;
  rateLimitRemaining?: number;
}

export interface IdentityResponse {
  id: string;
  displayName: string;
  profileImageUrl?: string;
  status: string;
  protectionLevel: ProtectionLevel;
  protectionMode: string;
  totalVerifications: number;
  totalLicenses: number;
  totalRevenue: number;
  allowCommercial: boolean;
  allowAiTraining: boolean;
  createdAt?: string;
}

export interface MarketplaceListingResponse {
  id: string;
  identityId: string;
  title: string;
  description?: string;
  category: string;
  tags: string[];
  basePriceUsd: number;
  displayName: string;
  profileImageUrl?: string;
  featured: boolean;
  viewCount: number;
  licenseCount: number;
  rating?: number;
  createdAt?: string;
}

export interface LicenseResponse {
  id: string;
  identityId: string;
  identityName: string;
  licenseType: LicenseType;
  usageType: UsageType;
  status: string;
  projectName: string;
  projectDescription?: string;
  allowedPlatforms: string[];
  maxImpressions?: number;
  maxOutputs?: number;
  priceUsd: number;
  startsAt?: string;
  expiresAt?: string;
  createdAt?: string;
}

export interface ActorPackComponents {
  face: boolean;
  voice: boolean;
  motion: boolean;
}

export interface ActorPackResponse {
  id: string;
  identityId: string;
  name: string;
  description?: string;
  trainingStatus: TrainingStatus;
  trainingProgress: number;
  trainingImagesCount: number;
  trainingAudioSeconds: number;
  components: ActorPackComponents;
  loraModelUrl?: string;
  totalDownloads: number;
  isAvailable: boolean;
  trainingError?: string;
  createdAt?: string;
}

export interface PurchaseResponse {
  checkoutUrl: string;
  sessionId: string;
  priceUsd: number;
  licenseDetails: Record<string, unknown>;
}

export interface TrainActorPackResponse {
  id: string;
  identityId: string;
  name: string;
  trainingStatus: TrainingStatus;
  trainingProgress: number;
  message: string;
}

// Platform API (X-API-Key)

/** Pricing-engine duration unit. */
export type DurationUnit = 'day' | 'week' | 'month' | 'year' | 'perpetual';

/** Pricing-engine usage type. */
export type PricingUsageType =
  | 'private'
  | 'commercial'
  | 'tv'
  | 'cinema'
  | 'streaming'
  | 'social'
  | 'print'
  | 'oohp'
  | 'training';

/** License type accepted by POST /agent/license. */
export type AgentLicenseType = 'single_use' | 'subscription' | 'unlimited' | 'custom';

export interface ListTalentRequest {
  query?: string;
  category?: string;
  page?: number;
  limit?: number;
}

export interface TalentSummary {
  id: string;
  name: string;
  displayName: string;
  profileImageUrl?: string | null;
  status: string;
  category?: string | null;
  headline?: string | null;
  bio?: string | null;
  tags?: string[];
  country?: string | null;
  languages?: string[];
  gender?: string | null;
  allowsCommercial?: boolean;
  /** "instant": license() goes through. "approval": the person approves each licence; license() answers 403 approval_required. */
  licensing?: 'instant' | 'approval';
  priceFromUsd?: number | null;
}

export interface TalentListResponse {
  identities: TalentSummary[];
  page: number;
  limit: number;
  total: number;
}

export interface QuoteRequest {
  identityId: string;
  durationUnit: DurationUnit;
  durationValue: number;
  usageType: PricingUsageType;
  /** ISO country codes, or ['WW'] for worldwide (the default). */
  territory?: string[];
  exclusivity?: boolean;
  includeSocialPost?: boolean;
  socialPostFormats?: Array<'REELS' | 'STORIES'>;
}

export interface QuoteBreakdown {
  basePriceUsd: number | string;
  durationMultiplier: number | string;
  territoryMultiplier: number | string;
  exclusivityMultiplier: number | string;
  socialPostUsd?: number | string | null;
  socialPostFormats?: string[];
}

export interface QuoteResponse {
  /** False when the talent has no pricing rule for this scope. */
  match: boolean;
  /** Decimal values may arrive as strings; use Number() before arithmetic. */
  finalPriceUsd?: number | string | null;
  currency?: string | null;
  matchedRuleId?: string | null;
  breakdown?: QuoteBreakdown | null;
  note?: string | null;
}

export interface WalletTransaction {
  type: string;
  amountUsd: number;
  balanceAfter: number;
  description?: string | null;
  at?: string | null;
}

export interface WalletResponse {
  balanceUsd: number;
  currency: string;
  recent: WalletTransaction[];
}

export interface TopUpResponse {
  /** Hosted checkout page. The wallet is credited after payment completes. */
  checkoutUrl: string;
  amountUsd: number;
  amountIls: number;
  saleId?: string | null;
}

export interface LicenseRequest {
  identityId: string;
  licenseType: AgentLicenseType;
  /** One use. Send this, or usageTypes for several uses in one licence. */
  usageType?: PricingUsageType | 'personal' | 'editorial' | 'educational';
  /**
   * Several uses in one licence, for example ['tv', 'social'] (1 to 9, each
   * once). Each use is priced by the person's own price for it and priceUsd
   * is their sum, worked out on the server. If one use is not allowed the
   * whole request is refused and nothing is charged.
   */
  usageTypes?: Array<PricingUsageType | 'personal' | 'editorial' | 'educational'>;
  /** The business domain of the brand. Required when the person excludes any brand. */
  brandDomain?: string;
  /** 1-365. The pricing engine uses durationUnit/durationValue when set. */
  durationDays?: number;
  durationUnit?: DurationUnit;
  durationValue?: number;
  territory?: string[];
  exclusivity?: boolean;
  projectName?: string;
  projectDescription?: string;
  allowedPlatforms?: string[];
  maxImpressions?: number;
  maxOutputs?: number;
  includeSocialPost?: boolean;
  socialPostFormats?: Array<'REELS' | 'STORIES'>;
  consentRequestId?: string;
  quotedPriceUsd?: number;
  /**
   * Your own id for the end user this call acts for (the same value as an
   * embed session's endUser.ref, 1 to 200 characters). Attributes the result
   * to that user and comes back as end_user_ref in webhooks. Optional.
   */
  endUserRef?: string;
}

export interface LicenseOptions {
  /**
   * Makes retries safe: a repeated request with the same key returns the
   * original licence instead of charging again. The SDK generates one per call
   * when omitted.
   */
  idempotencyKey?: string;
}

/** One use of a licence with the price worked out for it (USD, two decimals).
 * priceUsd is null when the price was agreed as one figure in a negotiation. */
export interface LicenseUse {
  usageType: string;
  priceUsd: string | null;
}

export interface LicenseScope {
  /** The use. With several uses, the first one. */
  usageType: string;
  /** Every use the licence covers, in the order requested. */
  usageTypes?: string[];
  /** Each use with its price; they add up to the licence's priceUsd. */
  usages?: LicenseUse[];
  territory: string[];
  durationDays: number;
  exclusivity: boolean;
}

export interface LicenseCreatedResponse {
  licenseId: string;
  status: string;
  identity: { id: string; name: string | null };
  scope: LicenseScope;
  priceUsd: number;
  walletBalanceUsd: number;
  validUntil: string;
  licenseReceipt?: Record<string, unknown>;
  modelAccess?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface ActorPackAssets {
  identity: { id: string; displayName: string | null };
  loraModel: Record<string, unknown> | null;
  videoModel: Record<string, unknown> | null;
  voice: Record<string, unknown> | null;
  referenceImages: string[];
  packDownload: {
    url: string;
    expiresInSeconds: number;
    fileSizeMb?: number | null;
    checksum?: string | null;
  } | null;
  license: {
    id: string;
    licenseType: string;
    usageType: string;
    validUntil: string | null;
    verifyUrl: string;
    receipt?: Record<string, unknown>;
  };
}

export interface PerformanceProfile {
  profileKey: string;
  name: string;
  description: string;
  energyTier: string;
  status: string;
  ready: boolean;
  hasSourceFootage: boolean;
}

export interface CustomProfile {
  variantId: string;
  name: string;
  prompt: string | null;
  status: string;
  ready: boolean;
}

export interface ProfilesResponse {
  identityId: string;
  profiles: PerformanceProfile[];
  custom: CustomProfile[];
  note?: string;
}

export interface PullProfileResponse {
  status: 'ready' | 'training' | 'failed' | 'awaiting_footage';
  profileKey: string;
  videoModel?: {
    url: string;
    format: string;
    baseModel?: string | null;
    triggerWord?: string | null;
    configUrl?: string | null;
    usage?: string;
  };
  message?: string;
}

export interface SpeechRequest {
  text: string;
  /** ElevenLabs model id. The server defaults to eleven_v4. */
  modelId?: string;
}

export interface SpeechResponse {
  status: string;
  identityId: string;
  audioUrl: string | null;
  durationEstimateSec?: number | null;
  voiceId?: string | null;
  licenseId: string;
  note?: string;
}

export interface DeliverRequest {
  /** https URL of the finished video or image. */
  videoUrl: string;
  kind?: 'video' | 'image';
  caption?: string;
  aspectRatio?: string;
  source?: string;
}

export interface DeliverResponse {
  deliverableId: string;
  identityId: string;
  licenseId: string;
  status: string;
  allowedPlatforms: string[];
  message?: string;
}

export interface LicenseVerification {
  id: string;
  isValid: boolean;
  /** active, pending, revoked or expired. */
  status: string;
  licenseType: string;
  usageType: string;
  identityName: string;
  identityId: string | null;
  licenseeName: string;
  validFrom: string | null;
  validUntil: string | null;
  projectName: string | null;
  certificateNumber: string;
  receipt?: Record<string, unknown>;
}

export interface ConsentTokenVerifyRequest {
  /** Full token. Pass this or shortCode. */
  token?: string;
  shortCode?: string;
  platform: string;
  useType?: string;
  durationSeconds?: number;
  requestId?: string;
}

export interface ConsentTokenVerifyResponse {
  valid: boolean;
  status: string;
  identityId?: string | null;
  identityDisplayName?: string | null;
  identityVerified?: boolean | null;
  consentScope?: Record<string, unknown> | null;
  allowedPlatforms?: string[] | null;
  allowedUseTypes?: string[] | null;
  remainingUses?: number | null;
  webauthnAttestation?: Record<string, unknown> | null;
  expiresAt?: string | null;
  useCount?: number | null;
  verificationId: string;
  responseTimeMs: number;
  errorCode?: string | null;
  errorMessage?: string | null;
}

/**
 * Event names a subscription accepts. `license_expired`, `license_renewed` and
 * `identity.rejected` are accepted but not sent by ACTORHUB today.
 */
export type WebhookEventType =
  | 'consent_revoked'
  | 'consent_updated'
  | 'license_expired'
  | 'license_renewed'
  | 'license.created'
  | 'identity_updated'
  | 'identity_deleted'
  | 'policy_changed'
  | 'identity.created'
  | 'identity.verified'
  | 'identity.rejected'
  | 'actor_pack.training.started'
  | 'actor_pack.training.completed'
  | 'actor_pack.training.failed'
  | 'brief.published'
  | 'submission.created'
  | 'submission.booked'
  | 'negotiation.created'
  | 'negotiation.offer'
  | 'negotiation.accepted'
  | 'negotiation.declined'
  | 'wallet.low_balance'
  | 'wallet.topped_up'
  | 'payment.completed'
  | 'payment.failed'
  | 'license.requested'
  | 'license.approved'
  | 'license.declined'
  | 'payout.requested'
  | 'creation.completed'
  | 'creation.failed'
  | 'consent_request.created'
  | 'sdk.released'
  | 'promotion.approved'
  | 'promotion.declined'
  | 'sale.attributed'
  | 'promotion.budget_low';

/**
 * A shop link (0.7.7): the talent's post carries a tracked link to your
 * user's product, and she earns a commission on every sale it brings, paid
 * from a budget your user prepays. Read with `shopLinks.list`.
 */
export interface ShopLink {
  id: string;
  licenseId: string | null;
  identityId: string | null;
  /** awaiting_talent, live, awaiting_budget, declined or ended. */
  state: 'awaiting_talent' | 'live' | 'awaiting_budget' | 'declined' | 'ended';
  productTitle: string | null;
  productUrl: string | null;
  brand: string | null;
  /** The code the store sees as `ah_ref` on the landing page, or as a coupon. */
  code: string | null;
  /** The link she shares; null until she approves. */
  trackedUrl: string | null;
  commissionPct: number | null;
  platformPct: number | null;
  clicks: number;
  sales: number;
  salesWaitingForBudget: number;
  salesUsd: number;
  commissionPaidUsd: number;
  budgetUsd: number;
  budgetSpentUsd: number;
  budgetRemainingUsd: number;
  refundDueUsd: number;
  approvedAt: string | null;
  endedAt: string | null;
}

export interface ShopLinkList {
  shopLinks: ShopLink[];
}

/** Add a shop link to a checkout that includes her post. */
export interface ShopLinkRequest {
  /** The product page, https only. */
  productUrl: string;
  productTitle: string;
  brand?: string;
  /** Her commission per sale, in percent; at least her own minimum. */
  commissionPct: number;
}

export interface ShopLinkBudgetCheckout {
  checkoutUrl: string;
  amountUsd: number;
  amountIls: number;
}

/** A key your user's store reports sales with. */
export interface SalesKey {
  id: string;
  hint: string;
  shopify: boolean;
  createdAt: string | null;
  lastUsedAt: string | null;
}

/** The key itself is returned only here. */
export interface SalesKeyCreated {
  id: string;
  key: string;
  hint: string;
  /** Test mode: the key starts `ahsk_test_`, is not saved or listed, and reports only against `sampleCode`. */
  test?: boolean;
  /** Test mode: the code to report a sale against. */
  sampleCode?: string;
}

export interface ShopifyWebhookSetup {
  id: string;
  shopify: boolean;
  /** Create an orders/paid webhook to this address in the Shopify admin. */
  webhookUrl: string;
  topic: 'orders/paid';
}

/** One order, reported by the store with its sales key. */
export interface ShopLinkSale {
  code: string;
  amount: number;
  currency?: 'USD' | 'ILS';
  /** The store's order id: an order counts once. */
  orderRef: string;
}

export interface ShopLinkSaleResult {
  conversionId: string;
  /** paid: drawn from the budget; waiting_for_budget: paid after the next top-up. */
  status: 'paid' | 'waiting_for_budget' | string;
  duplicate?: boolean;
  /** true when reported with a test key: nothing was recorded. */
  test?: boolean;
}

/** `data` of `sale.attributed`. Keys stay snake_case, as sent. */
export interface SaleAttributedData {
  promotion_id: string;
  license_id: string | null;
  identity_id: string | null;
  conversion_id: string;
  order_ref: string;
  sale_amount_usd: number;
  talent_commission_usd: number;
  platform_commission_usd: number;
  /** false: the budget did not cover it; it is paid after the next top-up. */
  funded: boolean;
  end_user_ref?: string;
  /** true for a sale reported with a test key. */
  test?: boolean;
}

/** `data` of `promotion.approved` and `promotion.declined`. */
export interface PromotionDecisionData {
  promotion_id: string;
  license_id: string | null;
  identity_id: string | null;
  /** The link the talent shares; null when she declined. */
  tracked_url: string | null;
  end_user_ref?: string;
}

/** `data` of `promotion.budget_low`: under 20% of the budget is left. */
export interface PromotionBudgetLowData {
  promotion_id: string;
  license_id: string | null;
  identity_id: string | null;
  budget_usd: number;
  budget_remaining_usd: number;
  end_user_ref?: string;
}

/** One priced use inside a licence. */
export interface LicensedUse {
  usage_type: string | null;
  price_usd: string | null;
}

/** `data` of `payment.completed` (and `payment.failed`, with `status: "FAILED"`). */
export interface PaymentCompletedData {
  license_id: string | null;
  identity_id: string;
  /** Your id for the user who paid in the embedded checkout. */
  end_user_ref: string | null;
  licensed_for: string | null;
  brand_domain: string | null;
  usage_types: string[];
  usages: LicensedUse[];
  price_usd: number | null;
  currency: string;
  status: string;
  /** Demo checkout only. */
  test?: boolean;
  /** Demo checkout only: the demo receipt's ref. */
  demo_ref?: string;
}

/**
 * `data` of `identity.created` and `identity.verified`: a person became
 * talent. `end_user_ref` is your own id for them when they joined from your
 * product (the `talent_signup` screen, or an onboarding link you minted), so
 * your server knows which of its users this is. The envelope's `identity_id`
 * is their ACTORHUB identity.
 */
export interface IdentityLifecycleData {
  tenant_id: string | null;
  /** PROCESSING on identity.created, VERIFIED on identity.verified. */
  status: string;
  display_name?: string | null;
  verification_method?: string | null;
  end_user_ref?: string;
}

/** `data` of `sdk.released`: a new version of this SDK was published. */
export interface SdkReleasedData {
  kind: 'platform' | 'agency';
  version: string;
  released_at: string | null;
  /** true when this release must be installed. */
  required: boolean;
  /** The oldest version still supported. */
  minimum: string | null;
  notes: string[];
  packages: Record<string, string>;
  /** Where to get it: the GitHub Release of this version in the public repository. */
  install: string;
}

export interface WebhookCreateRequest {
  url: string;
  events: WebhookEventType[];
  /** Shared secret for the HMAC signature. Generated when omitted. */
  secret?: string;
  name?: string;
  description?: string;
}

export interface WebhookUpdateRequest {
  url?: string;
  events?: WebhookEventType[];
  active?: boolean;
  name?: string;
  description?: string;
}

export interface Webhook {
  id: string;
  url: string;
  events: string[];
  /** Only returned when the subscription is created. */
  secret?: string | null;
  active: boolean;
  isFailing: boolean;
  name?: string | null;
  description?: string | null;
  totalDeliveries: number;
  successfulDeliveries: number;
  failedDeliveries: number;
  lastDeliveryAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookListResponse {
  items: Webhook[];
  total: number;
  page: number;
  pageSize: number;
}

export type WebhookDeliveryStatus = 'pending' | 'success' | 'failed' | 'retrying' | (string & {});

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  eventId: string;
  eventType: string;
  status: string;
  attempt: number;
  maxAttempts: number;
  statusCode?: number | null;
  responseTimeMs?: number | null;
  errorMessage?: string | null;
  scheduledAt: string;
  attemptedAt?: string | null;
  nextRetryAt?: string | null;
  completedAt?: string | null;
}

export interface WebhookDeliveryListResponse {
  items: WebhookDelivery[];
  total: number;
}

/** One delivery in the account's log, across all its subscriptions. */
export interface WebhookDeliveryLogItem {
  deliveryId: string;
  eventId: string;
  eventType: string;
  subscriptionId: string;
  attempt: number;
  status: WebhookDeliveryStatus;
  /** What your endpoint answered, when it answered. */
  httpStatus: number | null;
  /** The first 500 characters of your endpoint's answer. */
  responseBodySnippet: string | null;
  latencyMs: number | null;
  error: string | null;
  createdAt: string | null;
  nextRetryAt: string | null;
  /** A delivery of a test event. */
  test: boolean;
}

export interface WebhookDeliveryLogResponse {
  /** Newest first. */
  items: WebhookDeliveryLogItem[];
  limit: number;
}

export interface WebhookDeliveryLogOptions {
  /** 1 to 100, default 50. */
  limit?: number;
  /** Every delivery of one event, retries included. */
  eventId?: string;
  status?: WebhookDeliveryStatus;
  subscriptionId?: string;
}

export interface WebhookTestResult {
  success: boolean;
  statusCode: number | null;
  responseTimeMs: number | null;
  error: string | null;
}


export interface CustomProfileRequest {
  /** A name for the register, up to 120 characters. */
  name: string;
  /** Describe the register you want, up to 1000 characters. */
  prompt: string;
}

export interface CustomProfileResponse {
  status: 'training' | 'queued' | (string & {});
  variantId: string;
  message: string;
}


export interface NegotiationTerms {
  usageType?: string;
  /** Every use the negotiated licence would cover. */
  usageTypes?: string[];
  brandDomain?: string | null;
  territory?: string[];
  durationDays?: number;
  exclusivity?: boolean;
  projectName?: string | null;
}

export interface OpenNegotiationRequest {
  identityId: string;
  /** Your opening offer, in US dollars. */
  priceUsd: number;
  /** One use. Default commercial. */
  usageType?: string;
  /**
   * Several uses in one negotiated licence. The asking price is then the sum
   * of the person's own price for each use.
   */
  usageTypes?: string[];
  /** The business domain of the brand. Required when the person excludes any brand. */
  brandDomain?: string;
  /** ISO country codes, or ['WW'] (default) for worldwide. */
  territory?: string[];
  /** 1 to 3650. Default 30. */
  durationDays?: number;
  exclusivity?: boolean;
  projectName?: string;
  message?: string;
  /**
   * Your own id for the end user this call acts for (the same value as an
   * embed session's endUser.ref, 1 to 200 characters). Attributes the result
   * to that user and comes back as end_user_ref in webhooks. Optional.
   */
  endUserRef?: string;
}

export interface NegotiationOffer {
  by: string;
  priceUsd: number;
  terms: NegotiationTerms;
}

export interface NegotiationThreadEntry extends NegotiationOffer {
  note: string | null;
  at: string | null;
}

export type NegotiationNextStep =
  | 'accept_or_counter'
  | 'rejected'
  | 'licensed'
  | 'awaiting_talent_approval'
  | (string & {});

export interface Negotiation {
  negotiationId: string;
  status: string;
  identity: { id: string; name: string };
  /** The offer on the table. `by` says whose it is. */
  standingOffer: NegotiationOffer | null;
  agreedPriceUsd: number | null;
  /** Set once the deal is signed and the licence issued. */
  licenseId: string | null;
  nextStep: NegotiationNextStep | null;
  reason: string | null;
  thread: NegotiationThreadEntry[];
}

export interface NegotiationSummary {
  negotiationId: string;
  identityId: string;
  status: string;
  standingPriceUsd: number | null;
  licenseId: string | null;
  createdAt: string | null;
}

export interface NegotiationListResponse {
  /** Newest first. */
  negotiations: NegotiationSummary[];
  /** Pass it as `cursor` for the next page. null on the last page. */
  nextCursor: string | null;
}

export interface NegotiationListOptions {
  /** 1 to 200, default 50. */
  limit?: number;
  /** The `nextCursor` of the previous page. null or absent: the first page. */
  cursor?: string | null;
}


export interface ApiKeyStatus {
  apiKeyId: string;
  name: string | null;
  platform: string | null;
  tier: string;
  limits: { queriesPerSecond: number | null; queriesPerDay: number | null };
  usage: {
    totalQueries: number | null;
    dailyQueries: number | null;
    dailyRemaining: number | null;
    dailyResetAt: string | null;
  };
  lastUsedAt: string | null;
}

export interface VerifyNonce {
  nonce: string;
  /** Unix time, in seconds. */
  expiresAt: number;
  ttlSeconds: number;
}


export interface AuditEventsRequest {
  /** ISO-8601 lower bound, inclusive. Default: 24 hours ago. */
  since?: string;
  /** ISO-8601 upper bound, exclusive. Default: now. */
  until?: string;
  kind?: 'audit' | 'security' | 'both';
  severity?: 'debug' | 'info' | 'warning' | 'critical';
  /** An action verb, e.g. VERIFY or PURCHASE. */
  action?: string;
  limit?: number;
  /** `nextCursor` from the page before. */
  cursor?: string;
}

export interface AuditEvent {
  id: string;
  kind: 'audit' | 'security' | (string & {});
  timestamp: string;
  action: string;
  resourceType?: string | null;
  resourceId?: string | null;
  userId?: string | null;
  apiKeyId?: string | null;
  severity?: string | null;
  outcome?: string | null;
  success?: boolean | null;
  description?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
  requestPath?: string | null;
  requestMethod?: string | null;
  metadata: Record<string, unknown>;
  /** `sha256:<hex>` of the event, for chaining events locally. */
  rowHash?: string | null;
}

export interface AuditEventsResponse {
  events: AuditEvent[];
  count: number;
  nextCursor: string | null;
  since: string;
  until: string;
}


export interface OnboardingSessionRequest {
  /** Your own id for the creator. Comes back as `partnerUserRef`. */
  partnerUserId?: string;
  /** Shown on the onboarding page. */
  creatorName?: string;
}

export interface OnboardingSession {
  sessionId: string;
  /** Send this link to the creator. */
  url: string;
  expiresInSeconds: number;
}

export interface PartnerTalent {
  identityId: string;
  name: string | null;
  partnerUserRef: string | null;
  status: 'pending' | 'verified' | 'rejected' | 'removed' | (string & {});
  listed: boolean;
  hasVoice: boolean;
  trainingStatus: string | null;
  createdAt: string | null;
}

export interface PartnerTalentSummary {
  pendingRequests: number;
  activeLicences: number;
  earnedThisMonthUsd: number;
  listed: boolean;
}

export interface TalentHomeLink {
  url: string;
  expiresInHours: number;
}


export type ImageResolution = '1K' | '2K' | '4K';
export type VideoResolution = '480p' | '720p' | '1080p';
export type AspectRatio = '9:16' | '16:9' | '1:1';
export type CreationStatus = 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | (string & {});

export interface ResolvedProduct {
  productImageUrl: string;
  kind: string;
  title: string | null;
  description: string | null;
}

export interface CreateImageRequest {
  prompt: string;
  resolution?: ImageResolution;
  /**
   * Your own id for the end user this call acts for (the same value as an
   * embed session's endUser.ref, 1 to 200 characters). Attributes the result
   * to that user and comes back as end_user_ref in webhooks. Optional.
   */
  endUserRef?: string;
}

export interface CreateTalentVideoRequest {
  /** The person. Requires an active licence for them. */
  identityId: string;
  brief: string;
  adType?: string;
  productImageUrl?: string;
  resolution?: VideoResolution;
  aspectRatio?: AspectRatio;
  language?: string;
  performance?: 'talking' | 'acting';
  /**
   * Your own id for the end user this call acts for (the same value as an
   * embed session's endUser.ref, 1 to 200 characters). Attributes the result
   * to that user and comes back as end_user_ref in webhooks. Optional.
   */
  endUserRef?: string;
}

export interface CreateAdRequest {
  productImageUrl: string;
  brief?: string;
  adType?: string;
  resolution?: VideoResolution;
  identityId?: string;
  /**
   * Your own id for the end user this call acts for (the same value as an
   * embed session's endUser.ref, 1 to 200 characters). Attributes the result
   * to that user and comes back as end_user_ref in webhooks. Optional.
   */
  endUserRef?: string;
}

export interface CreationJob {
  jobId: string;
  status: CreationStatus;
  /** Most credits the job can charge. */
  upToCredits?: number;
  [key: string]: unknown;
}

export interface CreationSummary {
  jobId: string;
  what: string;
  status: CreationStatus;
  resultUrl: string | null;
  credits: number | null;
  madeAt: string | null;
}

export interface CreationListResponse {
  creations: CreationSummary[];
}

export interface Creation {
  jobId: string;
  status: CreationStatus;
  resultUrl: string | null;
  errorMessage: string | null;
  creditsCharged: number | null;
}

export interface WaitForCreationOptions {
  /** Poll interval in ms. Default 5000. */
  interval?: number;
  /** Give up after this many ms. Default 900000 (15 minutes). */
  timeout?: number;
}

// Client Configuration

export interface ActorHubConfig {
  /**
   * Your server key. `string | undefined` so `process.env.ACTORHUB_API_KEY`
   * can be passed as it is; the constructor throws when it is missing.
   */
  apiKey: string | undefined;
  baseUrl?: string;
  timeout?: number;
  /** Attempts per request, default 3. 1 turns retries off. */
  maxRetries?: number;
  /**
   * Milliseconds. The first retry waits a random time up to this, doubling
   * each attempt (full jitter), default 500. A server's Retry-After wins.
   */
  retryBaseDelay?: number;
  /** Milliseconds. The longest wait between attempts, default 10000. */
  retryMaxDelay?: number;
  /**
   * Called once per client when the API says a newer SDK exists (the
   * X-ActorHub-SDK-Latest header). Without it the client writes one
   * console.warn. Return nothing; an error thrown here is ignored.
   */
  onUpdateAvailable?: (update: SdkUpdate) => void;
}

/** A newer SDK than the one installed. */
export interface SdkUpdate {
  current: string;
  latest: string;
  /** The oldest version still supported, when the API sends one. */
  minimum?: string;
  /** true when the installed version is below the minimum: update now. */
  required: boolean;
}

// Error Types

export interface ActorHubErrorData {
  message: string;
  statusCode?: number;
  responseData?: Record<string, unknown>;
  requestId?: string;
}


/** Screens a client session (one of your users) may open. */
export type ClientScreen =
  | 'marketplace'
  | 'talent'
  | 'checkout'
  | 'negotiations'
  | 'licenses'
  | 'create'
  | 'talent_signup'
  | 'agency_signup'
  | 'talent_home'
  | 'notifications';

/** Screens an admin session (your staff) may open. */
export type AdminScreen =
  | 'overview'
  | 'wallet'
  | 'licenses'
  | 'negotiations'
  | 'talents'
  | 'creations'
  | 'revenue'
  | 'keys'
  | 'webhooks'
  | 'team'
  | 'branding'
  | 'marketplace'
  | 'talent';

export interface EmbedEndUser {
  /**
   * Your own id for the person. Required for a client session. Keep it stable:
   * it is the link to the ACTORHUB account they join as talent with.
   */
  ref: string;
  name?: string;
  /**
   * Recommended. Lets `talent_signup` open the person's ACTORHUB account with
   * no sign-up form. An email that already has an account is connected only
   * after its owner signs in to it once.
   */
  email?: string;
}

export interface EmbedSessionRequest {
  role: 'client' | 'admin';
  endUser?: EmbedEndUser;
  /** The screens this session may open. Default: every screen of the role. */
  screens?: Array<ClientScreen | AdminScreen>;
  locale?: 'en' | 'he';
  /** 5 to 720. Default 60. */
  ttlMinutes?: number;
}

export interface EmbedSession {
  /** The iframe src. The token is in the fragment, so it never reaches a server log. */
  url: string;
  /** Unix time in seconds. */
  expiresAt: number;
  /**
   * True when your account is in test mode (set by ACTORHUB, read-only):
   * the screens read the real catalogue and prices, and nothing is paid or
   * issued. Switching to live changes no code.
   */
  testMode?: boolean;
}

export interface EmbedThemeColors {
  primary?: string;
  background?: string;
  surface?: string;
  text?: string;
  muted?: string;
  accent?: string;
}

export interface EmbedTheme {
  logoUrl?: string | null;
  /**
   * Your product's name as brands know it (plain text, at most 60
   * characters). Printed on certificates of licences bought in your product
   * ("Purchased on ..."). Sent and returned as `brand_name` on the wire.
   */
  brandName?: string | null;
  colors?: EmbedThemeColors;
  font?: string | null;
  radius?: number | null;
  mode?: 'light' | 'dark' | null;
}

export interface EmbedThemeResult {
  theme: EmbedTheme;
  saved: boolean;
  /** `given` or `site`. Absent on a read. */
  source?: 'given' | 'site';
}

export interface EmbedOrigins {
  origins: string[];
  publicId: string;
}

/** `test`: a licence a demo checkout wrote in test mode. It grants nothing. */
export type PlatformLicenseStatus = 'active' | 'pending' | 'expired' | 'revoked' | 'test';

export interface PlatformLicense {
  id: string;
  identity: { id: string; name: string | null; photo: string | null } | null;
  usageType: string | null;
  territory: string[];
  validFrom: string | null;
  validUntil: string | null;
  priceUsd: number | null;
  status: PlatformLicenseStatus;
  /** Your id for the user who bought it in the embedded checkout. */
  endUserRef: string | null;
  certificateUrl: string;
  verifyUrl: string;
  createdAt: string | null;
  /** true for a licence of a demo checkout (test mode). */
  test: boolean;
}

export interface PlatformLicenseListRequest {
  endUserRef?: string;
  identityId?: string;
  status?: PlatformLicenseStatus;
  /** 1 to 200. Default 50. */
  limit?: number;
  offset?: number;
}

export interface PlatformLicenseList {
  items: PlatformLicense[];
  total: number;
  limit: number;
  offset: number;
}

export interface RevenuePayout {
  id: string;
  amountUsd: number;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled' | string;
  requestedAt: string | null;
  completedAt: string | null;
  note: string | null;
}

export interface RevenueMonth {
  month: string | null;
  usd: number;
  sales: number;
  salesUsd: number;
}

export interface RevenueReport {
  earnedUsd: number;
  paidOutUsd: number;
  pendingPayoutUsd: number;
  availableUsd: number;
  currency: 'USD';
  minPayoutUsd: number;
  rates: { referredTalentPct: number; referredBuyerPct: number; bothPct: number };
  monthly: RevenueMonth[];
  entries: Array<Record<string, unknown>>;
  payouts: RevenuePayout[];
}

export interface PayoutRequest {
  /** Default: everything available. Minimum 50. */
  amountUsd?: number;
  note?: string;
}

export interface LicensePackageStatus {
  status: 'building' | 'ready' | 'failed' | string;
  error?: string | null;
  at?: string | null;
}

export interface LicensePackageLink {
  url: string;
  /** Seconds. */
  expiresIn: number;
}
