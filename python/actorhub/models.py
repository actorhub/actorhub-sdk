"""
Pydantic models for ActorHub SDK.
"""

from datetime import datetime
from decimal import Decimal
from enum import Enum
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field


class TrainingStatus(str, Enum):
    """Actor Pack training status."""
    QUEUED = "QUEUED"
    PROCESSING = "PROCESSING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"


class ProtectionLevel(str, Enum):
    """Identity protection tier."""
    FREE = "free"
    PRO = "pro"
    ENTERPRISE = "enterprise"


class LicenseType(str, Enum):
    """License type options."""
    STANDARD = "standard"
    EXTENDED = "extended"
    EXCLUSIVE = "exclusive"


class UsageType(str, Enum):
    """Usage type for licensing."""
    PERSONAL = "personal"
    EDITORIAL = "editorial"
    COMMERCIAL = "commercial"
    EDUCATIONAL = "educational"


class LicenseOption(BaseModel):
    """License option details."""
    type: LicenseType
    price_usd: float
    duration_days: int
    max_impressions: Optional[int] = None


class FaceBBox(BaseModel):
    """Face bounding box coordinates."""
    x: float
    y: float
    width: float
    height: float


class VerifyResult(BaseModel):
    """Individual identity verification result."""
    protected: bool
    identity_id: Optional[str] = None
    similarity_score: Optional[float] = None
    display_name: Optional[str] = None
    license_required: bool = False
    blocked_categories: List[str] = Field(default_factory=list)
    license_options: List[LicenseOption] = Field(default_factory=list)
    face_bbox: Optional[FaceBBox] = None


class VerifyResponse(BaseModel):
    """Response from identity verification."""
    protected: bool
    faces_detected: int
    identities: List[VerifyResult] = Field(default_factory=list)
    response_time_ms: int
    request_id: str


class ConsentDetails(BaseModel):
    """Consent permissions for an identity."""
    commercial_use: bool = False
    ai_training: bool = False
    video_generation: bool = False
    deepfake: bool = False


class ConsentRestrictions(BaseModel):
    """Consent restrictions."""
    blocked_categories: List[str] = Field(default_factory=list)
    blocked_regions: List[str] = Field(default_factory=list)
    blocked_brands: List[str] = Field(default_factory=list)


class ConsentLicenseInfo(BaseModel):
    """License availability info."""
    available: bool = False
    url: Optional[str] = None
    pricing: Optional[Dict[str, float]] = None


class ConsentResult(BaseModel):
    """Individual consent check result."""
    protected: bool
    identity_id: Optional[str] = None
    similarity_score: Optional[float] = None
    consent: ConsentDetails = Field(default_factory=ConsentDetails)
    restrictions: ConsentRestrictions = Field(default_factory=ConsentRestrictions)
    license: ConsentLicenseInfo = Field(default_factory=ConsentLicenseInfo)


class ConsentCheckResponse(BaseModel):
    """Response from consent check."""
    request_id: str
    protected: bool
    faces_detected: int
    faces: List[ConsentResult] = Field(default_factory=list)
    response_time_ms: int
    rate_limit_remaining: Optional[int] = None


class IdentityResponse(BaseModel):
    """Identity details."""
    id: str
    display_name: str
    profile_image_url: Optional[str] = None
    status: str
    protection_level: ProtectionLevel
    protection_mode: str
    total_verifications: int = 0
    total_licenses: int = 0
    total_revenue: float = 0.0
    allow_commercial: bool = False
    allow_ai_training: bool = False
    created_at: Optional[datetime] = None


class MarketplaceListingResponse(BaseModel):
    """Marketplace listing details."""
    id: str
    identity_id: str
    title: str
    description: Optional[str] = None
    category: str
    tags: List[str] = Field(default_factory=list)
    base_price_usd: float
    display_name: str
    profile_image_url: Optional[str] = None
    featured: bool = False
    view_count: int = 0
    license_count: int = 0
    rating: Optional[float] = None
    created_at: Optional[datetime] = None


class LicenseResponse(BaseModel):
    """License details."""
    id: str
    identity_id: str
    identity_name: str
    license_type: LicenseType
    usage_type: UsageType
    status: str
    project_name: str
    project_description: Optional[str] = None
    allowed_platforms: List[str] = Field(default_factory=list)
    max_impressions: Optional[int] = None
    max_outputs: Optional[int] = None
    price_usd: float
    starts_at: Optional[datetime] = None
    expires_at: Optional[datetime] = None
    created_at: Optional[datetime] = None


class ActorPackComponents(BaseModel):
    """Actor Pack component availability."""
    face: bool = False
    voice: bool = False
    motion: bool = False


class ActorPackResponse(BaseModel):
    """Actor Pack details."""
    id: str
    identity_id: str
    name: str
    description: Optional[str] = None
    training_status: TrainingStatus
    training_progress: int = 0
    training_images_count: int = 0
    training_audio_seconds: int = 0
    components: ActorPackComponents = Field(default_factory=ActorPackComponents)
    lora_model_url: Optional[str] = None
    total_downloads: int = 0
    is_available: bool = False
    training_error: Optional[str] = None
    created_at: Optional[datetime] = None


class PurchaseResponse(BaseModel):
    """License purchase response."""
    checkout_url: str
    session_id: str
    price_usd: float
    license_details: Dict[str, Any]


class TrainActorPackResponse(BaseModel):
    """Actor Pack training initiation response."""
    id: str
    identity_id: str
    name: str
    training_status: TrainingStatus
    training_progress: int = 0
    message: str = "Training initiated"


# The models below keep unknown fields (extra="allow") so a field the API adds
# later is never dropped; read it with model.model_extra or getattr.


class _Open(BaseModel):
    # protected_namespaces=() because the API has a field named model_access.
    model_config = ConfigDict(extra="allow", protected_namespaces=())


class TalentSummary(_Open):
    """A verified person available for licensing."""
    id: str
    name: Optional[str] = None
    display_name: Optional[str] = None
    profile_image_url: Optional[str] = None
    status: Optional[str] = None
    category: Optional[str] = None
    headline: Optional[str] = None
    bio: Optional[str] = None
    tags: List[str] = Field(default_factory=list)
    country: Optional[str] = None
    languages: List[str] = Field(default_factory=list)
    gender: Optional[str] = None
    allows_commercial: Optional[bool] = None
    # "instant": license() goes through. "approval": the person approves each
    # licence and license() answers 403 approval_required.
    licensing: Optional[str] = None
    price_from_usd: Optional[float] = None


class TalentList(_Open):
    """One page of GET /marketplace/identities."""
    identities: List[TalentSummary] = Field(default_factory=list)
    page: int = 1
    limit: int = 20
    total: int = 0


class QuoteBreakdown(_Open):
    base_price_usd: Optional[Decimal] = None
    duration_multiplier: Optional[Decimal] = None
    territory_multiplier: Optional[Decimal] = None
    exclusivity_multiplier: Optional[Decimal] = None
    social_post_usd: Optional[Decimal] = None
    social_post_formats: List[str] = Field(default_factory=list)


class Quote(_Open):
    """Price for a scope. ``match`` is False when the person has no price for it."""
    match: bool
    final_price_usd: Optional[Decimal] = None
    currency: Optional[str] = None
    matched_rule_id: Optional[str] = None
    breakdown: Optional[QuoteBreakdown] = None
    note: Optional[str] = None


class WalletTransaction(_Open):
    type: str
    amount_usd: float
    balance_after: float
    description: Optional[str] = None
    at: Optional[str] = None


class Wallet(_Open):
    balance_usd: float
    currency: str = "USD"
    recent: List[WalletTransaction] = Field(default_factory=list)


class TopUp(_Open):
    """A hosted checkout. The wallet is credited once payment completes."""
    checkout_url: str
    amount_usd: float
    amount_ils: Optional[float] = None
    sale_id: Optional[str] = None


class LicenseScope(_Open):
    #: The use. With several uses, the first one.
    usage_type: str
    #: Every use the licence covers, in the order requested.
    usage_types: List[str] = Field(default_factory=list)
    #: Each use with the price worked out for it: {"usage_type", "price_usd"}.
    #: price_usd is a string in USD, or None when the price was agreed as one
    #: figure in a negotiation. The prices add up to the licence's price_usd.
    usages: List[Dict[str, Any]] = Field(default_factory=list)
    territory: List[str] = Field(default_factory=list)
    duration_days: Optional[int] = None
    exclusivity: bool = False


class AgentLicense(_Open):
    """Result of POST /agent/license. Keep ``license_id``."""
    license_id: str
    status: str
    identity: Dict[str, Any] = Field(default_factory=dict)
    scope: Optional[LicenseScope] = None
    price_usd: float
    wallet_balance_usd: Optional[float] = None
    valid_until: Optional[str] = None
    license_receipt: Optional[Dict[str, Any]] = None
    model_access: Optional[Dict[str, Any]] = None


class LicenseVerification(_Open):
    """Public check of a licence (GET /marketplace/licenses/{id}/verify)."""
    id: str
    is_valid: bool
    status: str
    license_type: Optional[str] = None
    usage_type: Optional[str] = None
    identity_name: Optional[str] = None
    identity_id: Optional[str] = None
    licensee_name: Optional[str] = None
    valid_from: Optional[str] = None
    valid_until: Optional[str] = None
    project_name: Optional[str] = None
    certificate_number: Optional[str] = None
    receipt: Optional[Dict[str, Any]] = None


class ActorPackAssets(_Open):
    """Signed download URLs for a licensed person's ActorPack plus the licence proof."""
    identity: Dict[str, Any] = Field(default_factory=dict)
    lora_model: Optional[Dict[str, Any]] = None
    video_model: Optional[Dict[str, Any]] = None
    voice: Optional[Dict[str, Any]] = None
    reference_images: List[str] = Field(default_factory=list)
    pack_download: Optional[Dict[str, Any]] = None
    license: Dict[str, Any] = Field(default_factory=dict)


class PerformanceProfile(_Open):
    profile_key: str
    name: str
    description: Optional[str] = None
    energy_tier: Optional[str] = None
    status: str
    ready: bool = False
    has_source_footage: bool = False


class Profiles(_Open):
    identity_id: str
    profiles: List[PerformanceProfile] = Field(default_factory=list)
    custom: List[Dict[str, Any]] = Field(default_factory=list)
    note: Optional[str] = None


class ProfilePull(_Open):
    """status: ready, training, failed or awaiting_footage."""
    status: str
    profile_key: str
    video_model: Optional[Dict[str, Any]] = None
    message: Optional[str] = None


class Speech(_Open):
    status: str
    identity_id: str
    audio_url: Optional[str] = None
    duration_estimate_sec: Optional[float] = None
    voice_id: Optional[str] = None
    license_id: Optional[str] = None
    note: Optional[str] = None


class Delivery(_Open):
    deliverable_id: str
    identity_id: str
    license_id: str
    status: str
    allowed_platforms: List[str] = Field(default_factory=list)
    message: Optional[str] = None


class ConsentTokenVerification(_Open):
    valid: bool
    status: str
    identity_id: Optional[str] = None
    identity_display_name: Optional[str] = None
    identity_verified: Optional[bool] = None
    consent_scope: Optional[Dict[str, Any]] = None
    allowed_platforms: Optional[List[str]] = None
    allowed_use_types: Optional[List[str]] = None
    remaining_uses: Optional[int] = None
    webauthn_attestation: Optional[Dict[str, Any]] = None
    expires_at: Optional[str] = None
    use_count: Optional[int] = None
    verification_id: Optional[str] = None
    response_time_ms: Optional[int] = None
    error_code: Optional[str] = None
    error_message: Optional[str] = None


class Webhook(_Open):
    id: str
    url: str
    events: List[str] = Field(default_factory=list)
    secret: Optional[str] = None  # only returned on create
    active: bool = True
    is_failing: bool = False
    name: Optional[str] = None
    description: Optional[str] = None
    total_deliveries: int = 0
    successful_deliveries: int = 0
    failed_deliveries: int = 0
    last_delivery_at: Optional[str] = None
    created_at: Optional[str] = None
    updated_at: Optional[str] = None


class WebhookList(_Open):
    items: List[Webhook] = Field(default_factory=list)
    total: int = 0
    page: int = 1
    page_size: int = 20


class ResolvedProduct(_Open):
    product_image_url: str
    kind: Optional[str] = None
    title: Optional[str] = None
    description: Optional[str] = None


class CreationJob(_Open):
    """A started creation. Follow it with wait_for_creation(job_id)."""
    job_id: str
    status: str
    up_to_credits: Optional[float] = None


class CreationSummary(_Open):
    job_id: str
    what: Optional[str] = None
    status: str
    result_url: Optional[str] = None
    credits: Optional[float] = None
    made_at: Optional[str] = None


class CreationList(_Open):
    creations: List[CreationSummary] = Field(default_factory=list)


class Creation(_Open):
    """status: PENDING, PROCESSING, COMPLETED or FAILED."""
    job_id: str
    status: str
    result_url: Optional[str] = None
    error_message: Optional[str] = None
    credits_charged: Optional[float] = None

    @property
    def done(self) -> bool:
        return self.status.upper() in ("COMPLETED", "FAILED")


class WebhookDelivery(_Open):
    """One delivery attempt. status: pending, success, failed or retrying."""
    id: str
    webhook_id: str
    event_id: str
    event_type: str
    status: str
    attempt: int = 0
    max_attempts: int = 0
    status_code: Optional[int] = None
    response_time_ms: Optional[int] = None
    error_message: Optional[str] = None
    scheduled_at: Optional[str] = None
    attempted_at: Optional[str] = None
    next_retry_at: Optional[str] = None
    completed_at: Optional[str] = None


class WebhookDeliveryList(_Open):
    items: List[WebhookDelivery] = Field(default_factory=list)
    total: int = 0


class WebhookDeliveryLogItem(_Open):
    """One delivery in the account's log, across all its subscriptions.
    status: pending, success, failed or retrying."""
    delivery_id: str
    event_id: str
    event_type: str
    subscription_id: str
    attempt: int = 0
    status: str
    http_status: Optional[int] = None  # what your endpoint answered
    response_body_snippet: Optional[str] = None  # its first 500 characters
    latency_ms: Optional[int] = None
    error: Optional[str] = None
    created_at: Optional[str] = None
    next_retry_at: Optional[str] = None
    test: bool = False


class WebhookDeliveryLog(_Open):
    """Newest first."""
    items: List[WebhookDeliveryLogItem] = Field(default_factory=list)
    limit: int = 50


class WebhookTestResult(_Open):
    success: bool
    status_code: Optional[int] = None
    response_time_ms: Optional[int] = None
    error: Optional[str] = None


class CustomProfileRequested(_Open):
    """status: training or queued. Follow it in profiles() under ``custom``."""
    status: str
    variant_id: str
    message: Optional[str] = None


class NegotiationOffer(_Open):
    by: str
    price_usd: float
    terms: Dict[str, Any] = Field(default_factory=dict)


class NegotiationThreadEntry(NegotiationOffer):
    note: Optional[str] = None
    at: Optional[str] = None


class Negotiation(_Open):
    """A negotiation room. next_step: accept_or_counter, rejected, licensed
    or awaiting_talent_approval."""
    negotiation_id: str
    status: str
    identity: Dict[str, Any] = Field(default_factory=dict)
    standing_offer: Optional[NegotiationOffer] = None
    agreed_price_usd: Optional[float] = None
    license_id: Optional[str] = None
    next_step: Optional[str] = None
    reason: Optional[str] = None
    thread: List[NegotiationThreadEntry] = Field(default_factory=list)


class NegotiationSummary(_Open):
    negotiation_id: str
    identity_id: str
    status: str
    standing_price_usd: Optional[float] = None
    license_id: Optional[str] = None
    created_at: Optional[str] = None


class NegotiationList(_Open):
    """Newest first. Pass ``next_cursor`` as ``cursor`` for the next page;
    it is None on the last page."""
    negotiations: List[NegotiationSummary] = Field(default_factory=list)
    next_cursor: Optional[str] = None


class ApiKeyStatus(_Open):
    """This API key: tier, limits and today's usage."""
    api_key_id: str
    name: Optional[str] = None
    platform: Optional[str] = None
    tier: Optional[str] = None
    limits: Dict[str, Any] = Field(default_factory=dict)
    usage: Dict[str, Any] = Field(default_factory=dict)
    last_used_at: Optional[str] = None


class VerifyNonce(_Open):
    nonce: str
    expires_at: float
    ttl_seconds: int


class AuditEvent(_Open):
    id: str
    kind: str
    timestamp: str
    action: str
    resource_type: Optional[str] = None
    resource_id: Optional[str] = None
    user_id: Optional[str] = None
    api_key_id: Optional[str] = None
    severity: Optional[str] = None
    outcome: Optional[str] = None
    success: Optional[bool] = None
    description: Optional[str] = None
    ip_address: Optional[str] = None
    user_agent: Optional[str] = None
    request_id: Optional[str] = None
    request_path: Optional[str] = None
    request_method: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    row_hash: Optional[str] = None


class AuditEvents(_Open):
    events: List[AuditEvent] = Field(default_factory=list)
    count: int = 0
    next_cursor: Optional[str] = None
    since: Optional[str] = None
    until: Optional[str] = None


class OnboardingSession(_Open):
    session_id: str
    url: str
    expires_in_seconds: int


class PartnerTalent(_Open):
    """A creator your platform brought in. status: pending, verified, rejected or removed."""
    identity_id: str
    name: Optional[str] = None
    partner_user_ref: Optional[str] = None
    status: str
    listed: bool = False
    has_voice: bool = False
    training_status: Optional[str] = None
    created_at: Optional[str] = None


class PartnerTalentSummary(_Open):
    pending_requests: int = 0
    active_licences: int = 0
    earned_this_month_usd: float = 0.0
    listed: bool = False


class TalentHomeLink(_Open):
    url: str
    expires_in_hours: int


class EmbedSession(_Open):
    """A signed session for the embedded screens. Put ``url`` in an iframe;
    the token is in the URL fragment, so it never reaches a server log."""
    url: str
    #: Unix time (seconds) when the session ends.
    expires_at: Optional[int] = None
    #: True when the account is in test mode (set by ACTORHUB, read-only): the
    #: screens read the real catalogue and prices, nothing is paid or issued.
    test_mode: Optional[bool] = None


class EmbedThemeColors(_Open):
    primary: Optional[str] = None
    background: Optional[str] = None
    surface: Optional[str] = None
    text: Optional[str] = None
    muted: Optional[str] = None
    accent: Optional[str] = None


class EmbedTheme(_Open):
    logo_url: Optional[str] = None
    #: The product's name as brands know it (plain text, at most 60
    #: characters), printed on certificates of licences bought in it.
    brand_name: Optional[str] = None
    colors: Optional[EmbedThemeColors] = None
    font: Optional[str] = None
    radius: Optional[int] = None
    mode: Optional[str] = None


class EmbedThemeResult(_Open):
    """``source`` is ``given`` or ``site``; ``saved`` says whether it was stored."""
    theme: EmbedTheme
    saved: bool = False
    source: Optional[str] = None


class EmbedOrigins(_Open):
    origins: List[str] = Field(default_factory=list)
    public_id: Optional[str] = None


class PlatformLicenseIdentity(_Open):
    id: str
    name: Optional[str] = None
    photo: Optional[str] = None


class ShopLink(_Open):
    """A shop link (0.7.7): her post links the product and she earns a
    commission per sale, from a budget the buyer prepays. state:
    awaiting_talent, live, awaiting_budget, declined or ended."""
    id: str
    license_id: Optional[str] = None
    identity_id: Optional[str] = None
    state: str
    product_title: Optional[str] = None
    product_url: Optional[str] = None
    brand: Optional[str] = None
    code: Optional[str] = None
    tracked_url: Optional[str] = None
    commission_pct: Optional[float] = None
    platform_pct: Optional[float] = None
    clicks: int = 0
    sales: int = 0
    sales_waiting_for_budget: int = 0
    sales_usd: float = 0.0
    commission_paid_usd: float = 0.0
    budget_usd: float = 0.0
    budget_spent_usd: float = 0.0
    budget_remaining_usd: float = 0.0
    refund_due_usd: float = 0.0
    approved_at: Optional[str] = None
    ended_at: Optional[str] = None


class SalesKey(_Open):
    """A key a store reports its sales with. ``key`` is set only when created."""
    id: str
    hint: str
    key: Optional[str] = None
    shopify: bool = False
    created_at: Optional[str] = None
    last_used_at: Optional[str] = None
    #: Test mode: the key starts ``ahsk_test_``, is not saved or listed, and
    #: reports only against ``sample_code``.
    test: bool = False
    sample_code: Optional[str] = None


class ShopLinkBudgetCheckout(_Open):
    """The PayMe page that adds to a shop link's budget."""
    checkout_url: str
    amount_usd: float
    amount_ils: Optional[float] = None


class ShopifyWebhookSetup(_Open):
    """Create an ``orders/paid`` webhook to ``webhook_url`` in the Shopify admin."""
    id: str
    shopify: bool = True
    webhook_url: str
    topic: str = "orders/paid"


class ShopLinkSaleResult(_Open):
    """status: ``paid`` (drawn from the budget) or ``waiting_for_budget``.
    ``test`` is true when the sale was reported with a test key."""
    conversion_id: str
    status: str
    duplicate: bool = False
    test: bool = False


class PlatformLicense(_Open):
    """A licence the platform's account holds. status: active, pending,
    expired, revoked, or test (written by a demo checkout; grants nothing)."""
    id: str
    identity: Optional[PlatformLicenseIdentity] = None
    usage_type: Optional[str] = None
    territory: List[str] = Field(default_factory=list)
    valid_from: Optional[str] = None
    valid_until: Optional[str] = None
    price_usd: Optional[float] = None
    status: str
    end_user_ref: Optional[str] = None
    certificate_url: Optional[str] = None
    verify_url: Optional[str] = None
    created_at: Optional[str] = None
    #: True for a licence of a demo checkout (test mode).
    test: bool = False


class PlatformLicenseList(_Open):
    items: List[PlatformLicense] = Field(default_factory=list)
    total: int = 0
    limit: int = 50
    offset: int = 0


class RevenuePayout(_Open):
    """status: pending, processing, completed, failed or cancelled."""
    id: str
    amount_usd: float
    status: str
    requested_at: Optional[str] = None
    completed_at: Optional[str] = None
    note: Optional[str] = None


class RevenueMonth(_Open):
    month: Optional[str] = None
    usd: float = 0
    sales: int = 0
    sales_usd: float = 0


class RevenueReport(_Open):
    """What the account earned on licences of talent and buyers it brought."""
    earned_usd: float = 0
    paid_out_usd: float = 0
    pending_payout_usd: float = 0
    available_usd: float = 0
    currency: str = "USD"
    min_payout_usd: float = 50
    rates: Dict[str, Any] = Field(default_factory=dict)
    monthly: List[RevenueMonth] = Field(default_factory=list)
    entries: List[Dict[str, Any]] = Field(default_factory=list)
    payouts: List[RevenuePayout] = Field(default_factory=list)


class LicensePackageStatus(_Open):
    """status: building, ready or failed (``error`` says why)."""
    status: str
    error: Optional[str] = None
    at: Optional[str] = None


class LicensePackageLink(_Open):
    url: str
    expires_in: Optional[int] = None
