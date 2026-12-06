"""
ACTORHUB API Client.

Sync and async clients for the ACTORHUB platform API. Every call
authenticates with your platform API key (sent as ``X-API-Key``).
"""

import asyncio
import base64
import logging
import random
import re
import time
import uuid
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from dataclasses import dataclass
from typing import Optional, List, Union, Dict, Any, BinaryIO, Tuple, Callable

import httpx

from .models import (
    SalesKey,
    ShopLink,
    EmbedSession,
    EmbedThemeResult,
    EmbedOrigins,
    PlatformLicense,
    PlatformLicenseList,
    RevenueReport,
    RevenuePayout,
    LicensePackageStatus,
    LicensePackageLink,
    VerifyResponse,
    ConsentCheckResponse,
    MarketplaceListingResponse,
    TalentList,
    Quote,
    Wallet,
    TopUp,
    AgentLicense,
    LicenseVerification,
    ActorPackAssets,
    Profiles,
    ProfilePull,
    Speech,
    Delivery,
    ConsentTokenVerification,
    Webhook,
    WebhookList,
    ResolvedProduct,
    CreationJob,
    CreationList,
    Creation,
    WebhookDelivery,
    WebhookDeliveryList,
    WebhookDeliveryLog,
    WebhookTestResult,
    CustomProfileRequested,
    NegotiationOffer,
    NegotiationThreadEntry,
    Negotiation,
    NegotiationSummary,
    NegotiationList,
    ApiKeyStatus,
    VerifyNonce,
    AuditEvent,
    AuditEvents,
    OnboardingSession,
    PartnerTalent,
    PartnerTalentSummary,
    TalentHomeLink,
    ShopLinkBudgetCheckout,
    ShopifyWebhookSetup,
    ShopLinkSaleResult,
)
from .exceptions import (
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
)

__all__ = ["ActorHub", "AsyncActorHub"]

SDK_VERSION = "0.10.1"

logger = logging.getLogger("actorhub")

_VERSION = re.compile(r"^(\d+)\.(\d+)\.(\d+)")


def _version(v: Optional[str]) -> Optional[Tuple[int, int, int]]:
    m = _VERSION.match(v or "")
    return (int(m.group(1)), int(m.group(2)), int(m.group(3))) if m else None


def is_older_version(a: Optional[str], b: Optional[str]) -> bool:
    """True when version a is older than b; unparseable versions are never older."""
    pa, pb = _version(a), _version(b)
    return bool(pa and pb and pa < pb)


@dataclass(frozen=True)
class SdkUpdate:
    """A newer SDK than the one installed."""

    current: str
    latest: str
    minimum: Optional[str]
    required: bool  # the installed version is below the minimum: update now


class _VersionNotice:
    """The API names the newest SDK on every answer to it
    (X-ActorHub-SDK-Latest). Once per client, when that is newer than this one:
    on_update_available, or one warning on the "actorhub" logger."""

    _on_update_available: Optional[Callable[[SdkUpdate], None]] = None
    _update_noticed: bool = False

    def _note_version(self, response: httpx.Response) -> None:
        if self._update_noticed:
            return
        latest = response.headers.get("X-ActorHub-SDK-Latest")
        if not is_older_version(SDK_VERSION, latest):
            return
        self._update_noticed = True
        minimum = response.headers.get("X-ActorHub-SDK-Minimum") or None
        update = SdkUpdate(SDK_VERSION, latest, minimum, is_older_version(SDK_VERSION, minimum))
        try:
            if self._on_update_available is not None:
                self._on_update_available(update)
            else:
                logger.warning(
                    "ACTORHUB SDK %s is available (installed %s)%s Releases: https://github.com/actorhub/actorhub-sdk/releases",
                    update.latest,
                    update.current,
                    f"; {update.current} is no longer supported, update now." if update.required else ".",
                )
        except Exception:  # noqa: BLE001 - a partner's callback never breaks the call
            pass
DEFAULT_BASE_URL = "https://api.actorhub.ai"
DEFAULT_TIMEOUT = 30.0
DEFAULT_MAX_RETRIES = 3
# Backoff between attempts, in seconds: full jitter on base * 2**attempt, capped.
DEFAULT_RETRY_BASE_DELAY = 0.5
DEFAULT_RETRY_MAX_DELAY = 10.0
# The longest a server-sent Retry-After is honoured before giving up waiting.
MAX_RETRY_AFTER = 30.0

_FINAL_CREATION_STATUSES = ("COMPLETED", "FAILED")


def _error_body(response: httpx.Response) -> Any:
    # Lenient on purpose: a gateway's HTML 502 must still become a ServerError
    # with the right status, not a parse failure.
    if not response.content:
        return {}
    try:
        return response.json()
    except ValueError:
        return {}


def _retry_after(value: Optional[str]) -> Optional[int]:
    """Retry-After in seconds, given as seconds or as an HTTP date."""
    if not value:
        return None
    if value.strip().isdigit():
        return int(value)
    try:
        at = parsedate_to_datetime(value)
    except (TypeError, ValueError):
        return None
    return max(0, int((at - datetime.now(timezone.utc)).total_seconds() + 0.999))


def _parse_error(data: Any) -> Tuple[Optional[str], Optional[str]]:
    """Return (code, message) from an error body.

    The API answers ``{"success": false, "error": {"code", "message"}}``;
    older routes answer ``{"detail": "..."}`` or ``{"detail": {"code"|"error", "message"}}``.
    """
    if not isinstance(data, dict):
        return None, None
    err = data.get("error")
    # The rate limiter and the CSRF guard answer flat: {"error": "<code>", "message": "..."}.
    if isinstance(err, str):
        flat = data.get("message")
        return err, (flat if isinstance(flat, str) else None)
    if isinstance(err, dict):
        code = err.get("code") if isinstance(err.get("code"), str) else None
        msg = err.get("message") if isinstance(err.get("message"), str) else None
        return code, msg
    detail = data.get("detail")
    if isinstance(detail, str):
        return None, detail
    if isinstance(detail, dict):
        code = detail.get("code") or detail.get("error")
        msg = detail.get("message")
        return (code if isinstance(code, str) else None), (msg if isinstance(msg, str) else None)
    if isinstance(detail, list):
        return None, "Validation error"
    return None, None


def _raise_for_response(response: httpx.Response) -> Any:
    """Return the parsed body, or raise the matching ActorHubError."""
    status = response.status_code
    if status < 400:
        if not response.content:
            return {}
        try:
            return response.json()
        except ValueError:
            raise InvalidResponseError(
                status_code=status, request_id=response.headers.get("X-Request-ID")
            ) from None

    data = _error_body(response)
    code, message = _parse_error(data)
    common: Dict[str, Any] = {
        "response_data": data if isinstance(data, dict) else {"body": data},
        "request_id": response.headers.get("X-Request-ID"),
        "code": code,
    }

    if status == 401:
        raise AuthenticationError(message or "Invalid or missing API key", **common)
    if status == 402:
        raise PaymentRequiredError(message or "Insufficient balance", **common)
    if status == 403:
        raise PermissionDeniedError(message or "Permission denied", **common)
    if status == 404:
        raise NotFoundError(message or "Resource not found", **common)
    if status in (400, 422):
        errors = None
        if isinstance(data, dict):
            err = data.get("error")
            errors = (err.get("details") if isinstance(err, dict) else None) or data.get("errors") or (
                data.get("detail") if isinstance(data.get("detail"), list) else None
            )
        raise ValidationError(message or "Validation error", errors=errors, status_code=status, **common)
    if status == 409:
        raise ConflictError(message or "Conflict", **common)
    if status == 429:
        retry_after = response.headers.get("Retry-After")
        raise RateLimitError(
            message or "Rate limit exceeded",
            retry_after=_retry_after(retry_after),
            **common,
        )
    if status >= 500:
        raise ServerError(
            message or f"Server error: {status}",
            status_code=status,
            retry_after=_retry_after(response.headers.get("Retry-After")),
            **common,
        )
    raise ActorHubError(message or f"API error: {status}", status_code=status, **common)


def _should_retry(exc: BaseException, retry: bool) -> bool:
    """429 means the request was refused, so retrying is safe (except
    daily_limit). 5xx and transport errors are retried only when ``retry``
    is True: calls that spend credits or start work pass False."""
    if isinstance(exc, RateLimitError):
        return exc.code != "daily_limit"
    if retry and isinstance(exc, (ServerError, httpx.TransportError)):
        return True
    return False


def _backoff(exc: BaseException, attempt: int, base: float = DEFAULT_RETRY_BASE_DELAY,
             cap: float = DEFAULT_RETRY_MAX_DELAY) -> float:
    """Seconds to wait before the next attempt.

    A Retry-After from the server wins (capped at MAX_RETRY_AFTER). Otherwise
    full jitter: a random wait up to base * 2**attempt, capped. The jitter
    keeps many clients that failed together from retrying together.
    """
    after = getattr(exc, "retry_after", None)
    if after:
        return float(min(after, MAX_RETRY_AFTER))
    return random.uniform(0, min(cap, base * (2 ** attempt)))


def _drop_none(d: Dict[str, Any]) -> Dict[str, Any]:
    return {k: v for k, v in d.items() if v is not None}


def _image_payload(
    image_url: Optional[str],
    image_base64: Optional[str],
    image_file: Optional[Union[str, Path, BinaryIO]],
) -> Dict[str, Any]:
    if image_url:
        return {"image_url": image_url}
    if image_base64:
        return {"image_base64": image_base64}
    if image_file is not None:
        if isinstance(image_file, (str, Path)):
            with open(image_file, "rb") as f:
                return {"image_base64": base64.b64encode(f.read()).decode()}
        return {"image_base64": base64.b64encode(image_file.read()).decode()}
    return {}


def _consent_payload(
    platform: str,
    intended_use: str,
    image_url: Optional[str],
    image_base64: Optional[str],
    face_embedding: Optional[List[float]],
    region: Optional[str],
) -> Dict[str, Any]:
    if not any([image_url, image_base64, face_embedding]):
        raise ValidationError("Must provide image_url, image_base64, or face_embedding")
    payload: Dict[str, Any] = {"platform": platform, "intended_use": intended_use}
    if image_url:
        payload["image_url"] = image_url
    if image_base64:
        payload["image_base64"] = image_base64
    if face_embedding:
        payload["face_embedding"] = face_embedding
    if region:
        payload["region"] = region
    return payload


def _marketplace_params(
    query: Optional[str],
    category: Optional[str],
    tags: Optional[List[str]],
    featured: Optional[bool],
    min_price: Optional[float],
    max_price: Optional[float],
    sort_by: str,
    page: int,
    limit: int,
    country: Optional[str] = None,
    language: Optional[str] = None,
    gender: Optional[str] = None,
    agency: Optional[str] = None,
) -> Dict[str, Any]:
    params: Dict[str, Any] = {"sort_by": sort_by, "page": page, "limit": limit}
    params.update(_drop_none({"country": country, "language": language, "gender": gender, "agency": agency}))
    if query:
        params["query"] = query
    if category:
        params["category"] = category
    if tags:
        params["tags"] = ",".join(tags)
    if featured is not None:
        params["featured"] = featured
    if min_price is not None:
        params["min_price"] = min_price
    if max_price is not None:
        params["max_price"] = max_price
    return params


def _quote_payload(
    identity_id: str,
    duration_unit: str,
    duration_value: int,
    usage_type: str,
    territory: Optional[List[str]],
    exclusivity: bool,
    include_social_post: bool,
    social_post_formats: Optional[List[str]],
) -> Dict[str, Any]:
    payload: Dict[str, Any] = {
        "identity_id": identity_id,
        "duration_unit": duration_unit,
        "duration_value": duration_value,
        "usage_type": usage_type,
        "territory": territory or ["WW"],
        "exclusivity": exclusivity,
    }
    if include_social_post:
        payload["include_social_post"] = True
    if social_post_formats:
        payload["social_post_formats"] = social_post_formats
    return payload


def _license_payload(
    identity_id: str, license_type: str, usage_type: Optional[str], extra: Dict[str, Any]
) -> Dict[str, Any]:
    """One use (usage_type) or several (usage_types in ``extra``). With several,
    each use is priced on the server by the person's own price and the total
    is their sum."""
    usage_types = extra.get("usage_types")
    if not usage_type and not usage_types:
        raise ValidationError("usage_type or usage_types is required")
    payload: Dict[str, Any] = {"identity_id": identity_id, "license_type": license_type}
    if usage_types:
        payload["usage_types"] = [str(u) for u in usage_types]
    else:
        payload["usage_type"] = usage_type
    payload.update(_drop_none({k: v for k, v in extra.items() if k != "usage_types"}))
    return payload


def _consent_token_payload(
    platform: str,
    token: Optional[str],
    short_code: Optional[str],
    use_type: Optional[str],
    duration_seconds: Optional[int],
    request_id: Optional[str],
) -> Dict[str, Any]:
    if not token and not short_code:
        raise ValidationError("Must provide token or short_code")
    return _drop_none(
        {
            "token": token,
            "short_code": short_code,
            "platform": platform,
            "use_type": use_type,
            "duration_seconds": duration_seconds,
            "request_id": request_id,
        }
    )


def _negotiation_payload(
    identity_id: str,
    price_usd: float,
    usage_type: Optional[str],
    territory: Optional[List[str]],
    duration_days: Optional[int],
    exclusivity: Optional[bool],
    project_name: Optional[str],
    message: Optional[str],
    usage_types: Optional[List[str]] = None,
    brand_domain: Optional[str] = None,
    end_user_ref: Optional[str] = None,
) -> Dict[str, Any]:
    if price_usd <= 0:
        raise ValidationError("price_usd must be positive")
    return _drop_none({
        "identity_id": identity_id, "price_usd": price_usd, "usage_type": usage_type,
        "usage_types": list(usage_types) if usage_types else None,
        "territory": territory, "duration_days": duration_days, "exclusivity": exclusivity,
        "project_name": project_name, "message": message, "brand_domain": brand_domain,
        "end_user_ref": end_user_ref,
    })


def _audit_params(
    since: Optional[str], until: Optional[str], kind: Optional[str], severity: Optional[str],
    action: Optional[str], limit: Optional[int], cursor: Optional[str],
) -> Dict[str, Any]:
    return _drop_none({
        "since": since, "until": until, "kind": kind, "severity": severity,
        "action": action, "limit": limit, "cursor": cursor,
    })


_NEG = "/api/v1/agent/negotiations"
_PT = "/api/v1/agent/talents"
_HOOKS = "/api/v1/webhooks/subscriptions"
_DELIVERY_LOG = "/api/v1/webhooks/deliveries"


class _NegotiationsSync:
    """Negotiate a licence price. The person's own rules answer each offer at
    once. Nothing is charged until accept(), and then only when the person
    approves (or their rules approve for them)."""

    def __init__(self, client: "ActorHub"):
        self._c = client

    def open(
        self,
        identity_id: str,
        price_usd: float,
        usage_type: Optional[str] = None,
        territory: Optional[List[str]] = None,
        duration_days: Optional[int] = None,
        exclusivity: Optional[bool] = None,
        project_name: Optional[str] = None,
        message: Optional[str] = None,
        usage_types: Optional[List[str]] = None,
        brand_domain: Optional[str] = None,
        end_user_ref: Optional[str] = None,
    ) -> Negotiation:
        """Open a room with an opening offer (usage_type defaults to commercial,
        territory to worldwide, duration_days to 30). ``usage_types`` asks for
        several uses in one licence: the asking price is then the sum of the
        person's own price for each."""
        body = _negotiation_payload(
            identity_id, price_usd, usage_type, territory, duration_days, exclusivity, project_name, message,
            usage_types=usage_types, brand_domain=brand_domain, end_user_ref=end_user_ref,
        )
        return Negotiation(**self._c._request("POST", _NEG, retry=False, json=body))

    def list(self, limit: int = 50, cursor: Optional[str] = None) -> NegotiationList:
        """Your negotiations, newest first: ``limit`` 1 to 200, default 50.
        Pass ``next_cursor`` back as ``cursor`` for the next page; it is None
        on the last."""
        params = _drop_none({"limit": limit, "cursor": cursor})
        return NegotiationList(**self._c._request("GET", _NEG, params=params))

    def get(self, negotiation_id: str) -> Negotiation:
        return Negotiation(**self._c._request("GET", f"{_NEG}/{negotiation_id}"))

    def offer(self, negotiation_id: str, price_usd: float, message: Optional[str] = None) -> Negotiation:
        """Send a new price. Only while the person's offer is the one on the table."""
        body = _drop_none({"price_usd": price_usd, "message": message})
        return Negotiation(**self._c._request("POST", f"{_NEG}/{negotiation_id}/offer", retry=False, json=body))

    def accept(self, negotiation_id: str) -> Negotiation:
        """Take the person's standing offer. next_step is ``licensed`` or
        ``awaiting_talent_approval``. Raises PaymentRequiredError when the
        wallet cannot cover the price."""
        return Negotiation(**self._c._request("POST", f"{_NEG}/{negotiation_id}/accept", retry=False))


class _NegotiationsAsync:
    """Negotiate a licence price. See ActorHub.negotiations."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client

    async def open(
        self,
        identity_id: str,
        price_usd: float,
        usage_type: Optional[str] = None,
        territory: Optional[List[str]] = None,
        duration_days: Optional[int] = None,
        exclusivity: Optional[bool] = None,
        project_name: Optional[str] = None,
        message: Optional[str] = None,
        usage_types: Optional[List[str]] = None,
        brand_domain: Optional[str] = None,
        end_user_ref: Optional[str] = None,
    ) -> Negotiation:
        body = _negotiation_payload(
            identity_id, price_usd, usage_type, territory, duration_days, exclusivity, project_name, message,
            usage_types=usage_types, brand_domain=brand_domain, end_user_ref=end_user_ref,
        )
        return Negotiation(**await self._c._request("POST", _NEG, retry=False, json=body))

    async def list(self, limit: int = 50, cursor: Optional[str] = None) -> NegotiationList:
        params = _drop_none({"limit": limit, "cursor": cursor})
        return NegotiationList(**await self._c._request("GET", _NEG, params=params))

    async def get(self, negotiation_id: str) -> Negotiation:
        return Negotiation(**await self._c._request("GET", f"{_NEG}/{negotiation_id}"))

    async def offer(self, negotiation_id: str, price_usd: float, message: Optional[str] = None) -> Negotiation:
        body = _drop_none({"price_usd": price_usd, "message": message})
        return Negotiation(
            **await self._c._request("POST", f"{_NEG}/{negotiation_id}/offer", retry=False, json=body)
        )

    async def accept(self, negotiation_id: str) -> Negotiation:
        return Negotiation(**await self._c._request("POST", f"{_NEG}/{negotiation_id}/accept", retry=False))


class _PartnerTalentSync:
    """Creators your platform brought to ACTORHUB. Needs a partner key issued
    by ACTORHUB; a key made on the developers page gets PermissionDeniedError."""

    def __init__(self, client: "ActorHub"):
        self._c = client

    def create_session(
        self, partner_user_id: Optional[str] = None, creator_name: Optional[str] = None
    ) -> OnboardingSession:
        """A hosted onboarding link for one creator. They register there themselves."""
        body = _drop_none({"partner_user_id": partner_user_id, "creator_name": creator_name})
        return OnboardingSession(**self._c._request("POST", f"{_PT}/sessions", retry=False, json=body))

    def list(self, limit: int = 50, offset: int = 0) -> List[PartnerTalent]:
        """The creators you brought in, newest first."""
        data = self._c._request("GET", _PT, params={"limit": limit, "offset": offset})
        return [PartnerTalent(**row) for row in data]

    def get(self, identity_id: str) -> PartnerTalent:
        return PartnerTalent(**self._c._request("GET", f"{_PT}/{identity_id}"))

    def summary(self, identity_id: str) -> PartnerTalentSummary:
        """Open requests, licences in force and this month's earnings for one creator."""
        return PartnerTalentSummary(**self._c._request("GET", f"{_PT}/{identity_id}/summary"))

    def home_link(self, identity_id: str) -> TalentHomeLink:
        """A link to the creator's own home page, to show inside your product."""
        return TalentHomeLink(**self._c._request("POST", f"{_PT}/{identity_id}/home-link", retry=False))


class _PartnerTalentAsync:
    """Creators your platform brought to ACTORHUB. See ActorHub.partner_talent."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client

    async def create_session(
        self, partner_user_id: Optional[str] = None, creator_name: Optional[str] = None
    ) -> OnboardingSession:
        body = _drop_none({"partner_user_id": partner_user_id, "creator_name": creator_name})
        return OnboardingSession(**await self._c._request("POST", f"{_PT}/sessions", retry=False, json=body))

    async def list(self, limit: int = 50, offset: int = 0) -> List[PartnerTalent]:
        data = await self._c._request("GET", _PT, params={"limit": limit, "offset": offset})
        return [PartnerTalent(**row) for row in data]

    async def get(self, identity_id: str) -> PartnerTalent:
        return PartnerTalent(**await self._c._request("GET", f"{_PT}/{identity_id}"))

    async def summary(self, identity_id: str) -> PartnerTalentSummary:
        return PartnerTalentSummary(**await self._c._request("GET", f"{_PT}/{identity_id}/summary"))

    async def home_link(self, identity_id: str) -> TalentHomeLink:
        return TalentHomeLink(**await self._c._request("POST", f"{_PT}/{identity_id}/home-link", retry=False))


class _WebhooksSync:
    """Webhook subscriptions: signed events sent to your URL."""

    def __init__(self, client: "ActorHub"):
        self._c = client

    def create(
        self,
        url: str,
        events: List[str],
        secret: Optional[str] = None,
        name: Optional[str] = None,
        description: Optional[str] = None,
    ) -> Webhook:
        """Subscribe a URL. ``secret`` is returned only here, so store it."""
        body = _drop_none({"url": url, "events": events, "secret": secret, "name": name, "description": description})
        return Webhook(**self._c._request("POST", "/api/v1/webhooks/subscriptions", retry=False, json=body))

    def list(self, page: int = 1, page_size: int = 20) -> WebhookList:
        data = self._c._request("GET", "/api/v1/webhooks/subscriptions", params={"page": page, "page_size": page_size})
        return WebhookList(**data)

    def get(self, webhook_id: str) -> Webhook:
        return Webhook(**self._c._request("GET", f"/api/v1/webhooks/subscriptions/{webhook_id}"))

    def update(self, webhook_id: str, **changes: Any) -> Webhook:
        """Change url, events, active, name or description."""
        data = self._c._request("PATCH", f"/api/v1/webhooks/subscriptions/{webhook_id}", json=_drop_none(changes))
        return Webhook(**data)

    def delete(self, webhook_id: str) -> None:
        self._c._request("DELETE", f"/api/v1/webhooks/subscriptions/{webhook_id}")

    def deliveries(
        self, webhook_id: str, page: int = 1, page_size: int = 20, status: Optional[str] = None
    ) -> WebhookDeliveryList:
        """Delivery attempts for one subscription (status: pending, success, failed, retrying)."""
        params = _drop_none({"page": page, "page_size": page_size, "status": status})
        return WebhookDeliveryList(**self._c._request("GET", f"{_HOOKS}/{webhook_id}/deliveries", params=params))

    def all_deliveries(
        self,
        limit: int = 50,
        event_id: Optional[str] = None,
        status: Optional[str] = None,
        subscription_id: Optional[str] = None,
    ) -> WebhookDeliveryLog:
        """The deliveries of every subscription of this account, newest first,
        to see what your endpoint answered. ``limit`` 1 to 100. Filter by
        ``event_id`` (retries included), ``status`` or ``subscription_id``."""
        params = _drop_none(
            {"limit": limit, "event_id": event_id, "status": status, "subscription_id": subscription_id}
        )
        return WebhookDeliveryLog(**self._c._request("GET", _DELIVERY_LOG, params=params))

    def retry_delivery(self, webhook_id: str, delivery_id: str) -> WebhookDelivery:
        """Send a failed delivery again."""
        data = self._c._request("POST", f"{_HOOKS}/{webhook_id}/deliveries/{delivery_id}/retry", retry=False)
        return WebhookDelivery(**data)

    def test(self, webhook_id: str, event_type: Optional[str] = None) -> WebhookTestResult:
        """Send a test event to the subscription's URL and report how it answered.

        A test subscription (made in test mode) gets a sample of a real event:
        ``event_type``, default ``license.created``, otherwise one it listens to."""
        body = {"event_type": event_type} if event_type else None
        return WebhookTestResult(**self._c._request("POST", f"{_HOOKS}/{webhook_id}/test", json=body, retry=False))


class _WebhooksAsync:
    """Webhook subscriptions: signed events sent to your URL."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client

    async def create(
        self,
        url: str,
        events: List[str],
        secret: Optional[str] = None,
        name: Optional[str] = None,
        description: Optional[str] = None,
    ) -> Webhook:
        """Subscribe a URL. ``secret`` is returned only here, so store it."""
        body = _drop_none({"url": url, "events": events, "secret": secret, "name": name, "description": description})
        return Webhook(**await self._c._request("POST", "/api/v1/webhooks/subscriptions", retry=False, json=body))

    async def list(self, page: int = 1, page_size: int = 20) -> WebhookList:
        data = await self._c._request(
            "GET", "/api/v1/webhooks/subscriptions", params={"page": page, "page_size": page_size}
        )
        return WebhookList(**data)

    async def get(self, webhook_id: str) -> Webhook:
        return Webhook(**await self._c._request("GET", f"/api/v1/webhooks/subscriptions/{webhook_id}"))

    async def update(self, webhook_id: str, **changes: Any) -> Webhook:
        """Change url, events, active, name or description."""
        data = await self._c._request(
            "PATCH", f"/api/v1/webhooks/subscriptions/{webhook_id}", json=_drop_none(changes)
        )
        return Webhook(**data)

    async def delete(self, webhook_id: str) -> None:
        await self._c._request("DELETE", f"/api/v1/webhooks/subscriptions/{webhook_id}")

    async def deliveries(
        self, webhook_id: str, page: int = 1, page_size: int = 20, status: Optional[str] = None
    ) -> WebhookDeliveryList:
        params = _drop_none({"page": page, "page_size": page_size, "status": status})
        data = await self._c._request("GET", f"{_HOOKS}/{webhook_id}/deliveries", params=params)
        return WebhookDeliveryList(**data)

    async def all_deliveries(
        self,
        limit: int = 50,
        event_id: Optional[str] = None,
        status: Optional[str] = None,
        subscription_id: Optional[str] = None,
    ) -> WebhookDeliveryLog:
        params = _drop_none(
            {"limit": limit, "event_id": event_id, "status": status, "subscription_id": subscription_id}
        )
        return WebhookDeliveryLog(**await self._c._request("GET", _DELIVERY_LOG, params=params))

    async def retry_delivery(self, webhook_id: str, delivery_id: str) -> WebhookDelivery:
        data = await self._c._request(
            "POST", f"{_HOOKS}/{webhook_id}/deliveries/{delivery_id}/retry", retry=False
        )
        return WebhookDelivery(**data)

    async def test(self, webhook_id: str, event_type: Optional[str] = None) -> WebhookTestResult:
        body = {"event_type": event_type} if event_type else None
        return WebhookTestResult(
            **await self._c._request("POST", f"{_HOOKS}/{webhook_id}/test", json=body, retry=False)
        )


_EMBED = "/api/v1/agent/embed"
_LIC = "/api/v1/agent/licenses"
_SHOP = "/api/v1/agent/shop-links"


def _ref(end_user_ref: Optional[str]) -> Dict[str, Any]:
    return {"end_user_ref": end_user_ref} if end_user_ref else {}


class _SalesKeysSync:
    """The keys a store reports its sales with (see report_shop_link_sale)."""

    def __init__(self, client: "ActorHub"):
        self._c = client

    def list(self, end_user_ref: Optional[str] = None) -> List[SalesKey]:
        data = self._c._request("GET", f"{_SHOP}/sales-keys", params=_ref(end_user_ref))
        return [SalesKey(**k) for k in data.get("keys", [])]

    def create(self, end_user_ref: Optional[str] = None) -> SalesKey:
        """The key is returned only here: hand it to the store. In test mode it is
        a TEST key (``test`` True, with ``sample_code``): not saved, not listed,
        and good only for reporting a sample sale."""
        return SalesKey(**self._c._request("POST", f"{_SHOP}/sales-keys", params=_ref(end_user_ref), retry=False))

    def set_shopify_secret(
        self, key_id: str, secret: str, end_user_ref: Optional[str] = None
    ) -> ShopifyWebhookSetup:
        """A Shopify store: its webhook signing secret. Returns the webhook address to create (orders/paid)."""
        return ShopifyWebhookSetup(**self._c._request(
            "PUT", f"{_SHOP}/sales-keys/{key_id}/shopify", json={"secret": secret}, params=_ref(end_user_ref)))

    def revoke(self, key_id: str, end_user_ref: Optional[str] = None) -> Dict[str, Any]:
        return dict(self._c._request("DELETE", f"{_SHOP}/sales-keys/{key_id}", params=_ref(end_user_ref)))


class _ShopLinksSync:
    """Shop links (0.7.7): her post links your user's product, and she earns a
    commission on each sale from a budget your user prepays. Your users add
    one in the embedded checkout; here you read and manage them."""

    def __init__(self, client: "ActorHub"):
        self._c = client
        self.sales_keys = _SalesKeysSync(client)

    def list(self, end_user_ref: Optional[str] = None) -> List[ShopLink]:
        data = self._c._request("GET", _SHOP, params=_ref(end_user_ref))
        return [ShopLink(**s) for s in data.get("shop_links", [])]

    def fund_budget(
        self, shop_link_id: str, amount_usd: float, end_user_ref: Optional[str] = None
    ) -> ShopLinkBudgetCheckout:
        """A PayMe page that adds $50 to $50,000 to the budget, once she approved."""
        return ShopLinkBudgetCheckout(**self._c._request(
            "POST", f"{_SHOP}/{shop_link_id}/budget", json={"amount_usd": amount_usd},
            params=_ref(end_user_ref), retry=False))

    def end(self, shop_link_id: str, end_user_ref: Optional[str] = None) -> ShopLink:
        """Close it. What is left of the budget is refunded."""
        return ShopLink(**self._c._request("POST", f"{_SHOP}/{shop_link_id}/end", params=_ref(end_user_ref),
                                           retry=False))


class _SalesKeysAsync:
    """See ActorHub.shop_links.sales_keys."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client

    async def list(self, end_user_ref: Optional[str] = None) -> List[SalesKey]:
        data = await self._c._request("GET", f"{_SHOP}/sales-keys", params=_ref(end_user_ref))
        return [SalesKey(**k) for k in data.get("keys", [])]

    async def create(self, end_user_ref: Optional[str] = None) -> SalesKey:
        return SalesKey(**await self._c._request("POST", f"{_SHOP}/sales-keys", params=_ref(end_user_ref),
                                                 retry=False))

    async def set_shopify_secret(
        self, key_id: str, secret: str, end_user_ref: Optional[str] = None
    ) -> ShopifyWebhookSetup:
        return ShopifyWebhookSetup(**await self._c._request(
            "PUT", f"{_SHOP}/sales-keys/{key_id}/shopify", json={"secret": secret}, params=_ref(end_user_ref)))

    async def revoke(self, key_id: str, end_user_ref: Optional[str] = None) -> Dict[str, Any]:
        return dict(await self._c._request("DELETE", f"{_SHOP}/sales-keys/{key_id}", params=_ref(end_user_ref)))


class _ShopLinksAsync:
    """See ActorHub.shop_links."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client
        self.sales_keys = _SalesKeysAsync(client)

    async def list(self, end_user_ref: Optional[str] = None) -> List[ShopLink]:
        data = await self._c._request("GET", _SHOP, params=_ref(end_user_ref))
        return [ShopLink(**s) for s in data.get("shop_links", [])]

    async def fund_budget(
        self, shop_link_id: str, amount_usd: float, end_user_ref: Optional[str] = None
    ) -> ShopLinkBudgetCheckout:
        return ShopLinkBudgetCheckout(**await self._c._request(
            "POST", f"{_SHOP}/{shop_link_id}/budget", json={"amount_usd": amount_usd},
            params=_ref(end_user_ref), retry=False))

    async def end(self, shop_link_id: str, end_user_ref: Optional[str] = None) -> ShopLink:
        return ShopLink(**await self._c._request("POST", f"{_SHOP}/{shop_link_id}/end",
                                                 params=_ref(end_user_ref), retry=False))


def report_shop_link_sale(
    sales_key: str,
    code: str,
    amount: float,
    order_ref: str,
    currency: str = "USD",
    base_url: str = DEFAULT_BASE_URL,
    timeout: float = DEFAULT_TIMEOUT,
) -> ShopLinkSaleResult:
    """The store's side of a shop link: report one order with the buyer's sales
    key (no API key needed). ``code`` is the link's code: ``ah_ref`` on the page
    the shopper landed on, or the coupon they used. An order counts once, by
    ``order_ref``. Raises ActorHubError on a refusal, with ``code`` one of
    bad_key, unknown_code, not_live, invalid."""
    response = httpx.post(
        f"{base_url.rstrip('/')}/api/v1/shop-links/sales",
        headers={"X-ActorHub-Sales-Key": sales_key, "User-Agent": f"actorhub-python/{SDK_VERSION}"},
        json={"code": code, "amount": amount, "currency": currency, "order_ref": order_ref},
        timeout=timeout,
    )
    return ShopLinkSaleResult(**_raise_for_response(response))


_REV = "/api/v1/agent/revenue"
_PKG = "/api/v1/agent/license"

#: The screens a client session may open (your users).
CLIENT_SCREENS = (
    "marketplace", "talent", "checkout", "negotiations", "licenses",
    "create", "talent_signup", "agency_signup", "talent_home", "notifications",
)
#: The screens an admin session may open (your staff).
ADMIN_SCREENS = (
    "overview", "wallet", "licenses", "negotiations", "talents", "creations",
    "revenue", "keys", "webhooks", "team", "branding", "marketplace", "talent",
)


def _session_payload(
    role: str,
    end_user: Optional[Dict[str, Any]],
    screens: Optional[List[str]],
    locale: Optional[str],
    ttl_minutes: Optional[int],
) -> Dict[str, Any]:
    if role not in ("admin", "client"):
        raise ValueError("role must be 'admin' or 'client'")
    if role == "client" and not (end_user and str(end_user.get("ref") or "").strip()):
        raise ValueError("A client session needs end_user['ref']: your own id for the person.")
    return _drop_none({
        "role": role,
        "end_user": _drop_none(dict(end_user)) if end_user else None,
        "screens": list(screens) if screens else None,
        "locale": locale,
        "ttl_minutes": ttl_minutes,
    })


def _theme_payload(theme: Dict[str, Any], site_url: Optional[str], save: Optional[bool]) -> Dict[str, Any]:
    body = _drop_none(dict(theme))
    if site_url:
        body["site_url"] = site_url
    if save is not None:
        body["save"] = save
    return body


def _licenses_params(
    end_user_ref: Optional[str], identity_id: Optional[str], status: Optional[str], limit: int, offset: int
) -> Dict[str, Any]:
    return _drop_none({
        "end_user_ref": end_user_ref, "identity_id": identity_id, "status": status,
        "limit": limit, "offset": offset,
    })


class _EmbedSync:
    """Platform Kit: ACTORHUB screens inside your product. Call from your
    server only; a request with a browser Origin header is refused."""

    def __init__(self, client: "ActorHub"):
        self._c = client

    def create_session(
        self,
        role: str,
        end_user: Optional[Dict[str, Any]] = None,
        screens: Optional[List[str]] = None,
        locale: Optional[str] = None,
        ttl_minutes: Optional[int] = None,
    ) -> EmbedSession:
        """A session for one person. ``role`` is ``client`` (needs
        ``end_user={"ref": ...}``, optional ``name`` and ``email``) or ``admin``.
        Send ``email`` for anyone who may join as talent: ``talent_signup``
        then opens their ACTORHUB account with no sign-up form, and signs them
        in by ``ref`` on later visits.
        ``screens`` limits what opens (default: all of the role's screens).
        ``locale`` en or he; ``ttl_minutes`` 5 to 720 (default 60)."""
        body = _session_payload(role, end_user, screens, locale, ttl_minutes)
        return EmbedSession(**self._c._request("POST", f"{_EMBED}/sessions", retry=False, json=body))

    def get_theme(self) -> EmbedThemeResult:
        return EmbedThemeResult(**self._c._request("GET", f"{_EMBED}/theme"))

    def set_theme(self, save: Optional[bool] = None, **theme: Any) -> EmbedThemeResult:
        """Save a theme: logo_url, colors={primary, background, surface, text,
        muted, accent}, font, radius, mode (light or dark)."""
        body = _theme_payload(theme, None, save)
        return EmbedThemeResult(**self._c._request("PUT", f"{_EMBED}/theme", json=body))

    def theme_from_site(self, site_url: str, save: bool = False, **overrides: Any) -> EmbedThemeResult:
        """Read your site and propose a theme from it. Saved only with
        ``save=True``; fields in ``overrides`` win over what was read."""
        body = _theme_payload(overrides, site_url, save)
        return EmbedThemeResult(**self._c._request("PUT", f"{_EMBED}/theme", json=body))

    def get_origins(self) -> EmbedOrigins:
        return EmbedOrigins(**self._c._request("GET", f"{_EMBED}/origins"))

    def set_origins(self, origins: List[str]) -> EmbedOrigins:
        """The pages that may frame the screens, like https://app.example.com.

        In a live account it replaces the list; an empty list means no page may
        frame them. In test mode it only adds, and only local origins
        (http://localhost:<port>, http://127.0.0.1:<port>); an HTTPS origin
        answers 409 demo_mode there."""
        body = {"origins": list(origins)}
        return EmbedOrigins(**self._c._request("PUT", f"{_EMBED}/origins", json=body))


class _EmbedAsync:
    """Platform Kit embed sessions, theme and origins. See ActorHub.embed."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client

    async def create_session(
        self,
        role: str,
        end_user: Optional[Dict[str, Any]] = None,
        screens: Optional[List[str]] = None,
        locale: Optional[str] = None,
        ttl_minutes: Optional[int] = None,
    ) -> EmbedSession:
        body = _session_payload(role, end_user, screens, locale, ttl_minutes)
        return EmbedSession(**await self._c._request("POST", f"{_EMBED}/sessions", retry=False, json=body))

    async def get_theme(self) -> EmbedThemeResult:
        return EmbedThemeResult(**await self._c._request("GET", f"{_EMBED}/theme"))

    async def set_theme(self, save: Optional[bool] = None, **theme: Any) -> EmbedThemeResult:
        body = _theme_payload(theme, None, save)
        return EmbedThemeResult(**await self._c._request("PUT", f"{_EMBED}/theme", json=body))

    async def theme_from_site(self, site_url: str, save: bool = False, **overrides: Any) -> EmbedThemeResult:
        body = _theme_payload(overrides, site_url, save)
        return EmbedThemeResult(**await self._c._request("PUT", f"{_EMBED}/theme", json=body))

    async def get_origins(self) -> EmbedOrigins:
        return EmbedOrigins(**await self._c._request("GET", f"{_EMBED}/origins"))

    async def set_origins(self, origins: List[str]) -> EmbedOrigins:
        body = {"origins": list(origins)}
        return EmbedOrigins(**await self._c._request("PUT", f"{_EMBED}/origins", json=body))


class _LicensesSync:
    """The licences your account holds, including those your users bought in
    the embedded checkout (``end_user_ref`` names the person)."""

    def __init__(self, client: "ActorHub"):
        self._c = client

    def list(
        self,
        end_user_ref: Optional[str] = None,
        identity_id: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> PlatformLicenseList:
        """status: active, pending, expired or revoked."""
        params = _licenses_params(end_user_ref, identity_id, status, limit, offset)
        return PlatformLicenseList(**self._c._request("GET", _LIC, params=params))

    def get(self, license_id: str) -> PlatformLicense:
        return PlatformLicense(**self._c._request("GET", f"{_LIC}/{license_id}"))

    def pdf(self, license_id: str) -> bytes:
        """The licence certificate as PDF bytes."""
        return bytes(self._c._request("GET", f"{_LIC}/{license_id}/pdf", raw=True))


class _LicensesAsync:
    """The licences your account holds. See ActorHub.licenses."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client

    async def list(
        self,
        end_user_ref: Optional[str] = None,
        identity_id: Optional[str] = None,
        status: Optional[str] = None,
        limit: int = 50,
        offset: int = 0,
    ) -> PlatformLicenseList:
        params = _licenses_params(end_user_ref, identity_id, status, limit, offset)
        return PlatformLicenseList(**await self._c._request("GET", _LIC, params=params))

    async def get(self, license_id: str) -> PlatformLicense:
        return PlatformLicense(**await self._c._request("GET", f"{_LIC}/{license_id}"))

    async def pdf(self, license_id: str) -> bytes:
        return bytes(await self._c._request("GET", f"{_LIC}/{license_id}/pdf", raw=True))


class _RevenueSync:
    """Your revenue share and payout requests."""

    def __init__(self, client: "ActorHub"):
        self._c = client

    def get(self) -> RevenueReport:
        return RevenueReport(**self._c._request("GET", _REV))

    def csv(self) -> str:
        """Every revenue entry as CSV text."""
        return bytes(self._c._request("GET", _REV, raw=True, params={"format": "csv"})).decode("utf-8")

    def request_payout(self, amount_usd: Optional[float] = None, note: Optional[str] = None) -> RevenuePayout:
        """Ask for a payout: minimum $50, up to what is available (all of it
        when amount_usd is omitted). ACTORHUB pays it by hand."""
        body = _drop_none({"amount_usd": amount_usd, "note": note})
        return RevenuePayout(**self._c._request("POST", f"{_REV}/payouts", retry=False, json=body))


class _RevenueAsync:
    """Your revenue share and payout requests. See ActorHub.revenue."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client

    async def get(self) -> RevenueReport:
        return RevenueReport(**await self._c._request("GET", _REV))

    async def csv(self) -> str:
        data = await self._c._request("GET", _REV, raw=True, params={"format": "csv"})
        return bytes(data).decode("utf-8")

    async def request_payout(self, amount_usd: Optional[float] = None, note: Optional[str] = None) -> RevenuePayout:
        body = _drop_none({"amount_usd": amount_usd, "note": note})
        return RevenuePayout(**await self._c._request("POST", f"{_REV}/payouts", retry=False, json=body))


class _LicensePackageSync:
    """The ZIP package of a licence: the talent's photos and clips, voice,
    certificate and guides. Start the build, poll status, then get a link."""

    def __init__(self, client: "ActorHub"):
        self._c = client

    def start(self, license_id: str) -> LicensePackageStatus:
        return LicensePackageStatus(**self._c._request("POST", f"{_PKG}/{license_id}/package", retry=False))

    def status(self, license_id: str) -> LicensePackageStatus:
        return LicensePackageStatus(**self._c._request("GET", f"{_PKG}/{license_id}/package"))

    def link(self, license_id: str) -> LicensePackageLink:
        """A fresh 24-hour download link. A 409 error while it is not ready."""
        return LicensePackageLink(**self._c._request("POST", f"{_PKG}/{license_id}/package/link", retry=False))


class _LicensePackageAsync:
    """The ZIP package of a licence. See ActorHub.license_package."""

    def __init__(self, client: "AsyncActorHub"):
        self._c = client

    async def start(self, license_id: str) -> LicensePackageStatus:
        data = await self._c._request("POST", f"{_PKG}/{license_id}/package", retry=False)
        return LicensePackageStatus(**data)

    async def status(self, license_id: str) -> LicensePackageStatus:
        return LicensePackageStatus(**await self._c._request("GET", f"{_PKG}/{license_id}/package"))

    async def link(self, license_id: str) -> LicensePackageLink:
        data = await self._c._request("POST", f"{_PKG}/{license_id}/package/link", retry=False)
        return LicensePackageLink(**data)


class ActorHub(_VersionNotice):
    """
    Synchronous client for the ACTORHUB platform API.

    Usage:
        client = ActorHub(api_key="your-api-key")
        talent = client.list_talent(query="chef")
        quote = client.quote(talent.identities[0].id, "month", 1, "social")
    """

    def __init__(
        self,
        api_key: str,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT,
        max_retries: int = DEFAULT_MAX_RETRIES,
        on_update_available: Optional[Callable[[SdkUpdate], None]] = None,
        retry_base_delay: float = DEFAULT_RETRY_BASE_DELAY,
        retry_max_delay: float = DEFAULT_RETRY_MAX_DELAY,
    ):
        """
        Args:
            api_key: Your platform API key
            base_url: API base URL (default: https://api.actorhub.ai)
            timeout: Request timeout in seconds (default: 30)
            max_retries: Maximum attempts per request (default: 3; 1 turns retries off)
            on_update_available: Called once when a newer SDK exists. Without
                it, one warning on the "actorhub" logger.
            retry_base_delay: Seconds; the first retry waits up to this, doubling
                each attempt, with full jitter (default: 0.5)
            retry_max_delay: Seconds; the longest wait between attempts (default: 10)
        """
        self._on_update_available = on_update_available
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.max_retries = max(1, max_retries)
        self.retry_base_delay = max(0.0, retry_base_delay)
        self.retry_max_delay = max(0.0, retry_max_delay)
        self._client = httpx.Client(
            base_url=self.base_url,
            timeout=timeout,
            headers=self._default_headers(),
        )
        self.webhooks = _WebhooksSync(self)
        self.negotiations = _NegotiationsSync(self)
        self.partner_talent = _PartnerTalentSync(self)
        self.embed = _EmbedSync(self)
        self.licenses = _LicensesSync(self)
        self.shop_links = _ShopLinksSync(self)
        self.revenue = _RevenueSync(self)
        self.license_package = _LicensePackageSync(self)

    def _default_headers(self) -> Dict[str, str]:
        return {
            "X-API-Key": self.api_key,
            "Content-Type": "application/json",
            "User-Agent": f"actorhub-python/{SDK_VERSION}",
        }

    def _handle_response(self, response: httpx.Response) -> Any:
        return _raise_for_response(response)

    def _request(self, method: str, path: str, retry: bool = True, raw: bool = False, **kwargs: Any) -> Any:
        """Make an HTTP request, retrying where it is safe (see _should_retry).
        With ``raw`` a successful answer is returned as bytes (PDF, CSV)."""
        for attempt in range(self.max_retries):
            try:
                response = self._client.request(method, path, **kwargs)
                self._note_version(response)
                if raw and response.status_code < 400:
                    return response.content
                return self._handle_response(response)
            except (ActorHubError, httpx.TransportError) as e:
                if attempt < self.max_retries - 1 and _should_retry(e, retry):
                    time.sleep(_backoff(e, attempt, self.retry_base_delay, self.retry_max_delay))
                    continue
                raise
        raise ActorHubError("Request failed after retries")


    def verify(
        self,
        image_url: Optional[str] = None,
        image_base64: Optional[str] = None,
        image_file: Optional[Union[str, Path, BinaryIO]] = None,
        include_license_options: bool = False,
        nonce: Optional[str] = None,
    ) -> VerifyResponse:
        """Check whether an image shows a verified person.

        Pass ``nonce`` from verify_nonce() so a captured request cannot be replayed.
        """
        if not any([image_url, image_base64, image_file]):
            raise ValidationError("Must provide image_url, image_base64, or image_file")
        payload: Dict[str, Any] = {"include_license_options": include_license_options}
        payload.update(_image_payload(image_url, image_base64, image_file))
        if nonce:
            payload["nonce"] = nonce
        data = self._request("POST", "/api/v1/identity/verify", json=payload)
        return VerifyResponse(**data)

    def check_consent(
        self,
        platform: str,
        intended_use: str,
        image_url: Optional[str] = None,
        image_base64: Optional[str] = None,
        face_embedding: Optional[List[float]] = None,
        region: Optional[str] = None,
    ) -> ConsentCheckResponse:
        """Check what the person in an image consented to, before generating.

        Args:
            platform: Your platform name
            intended_use: video | image | training | deepfake
            image_url / image_base64 / face_embedding: the face to check
            region: ISO country code for regional restrictions
        """
        payload = _consent_payload(platform, intended_use, image_url, image_base64, face_embedding, region)
        data = self._request("POST", "/api/v1/consent/check", json=payload)
        return ConsentCheckResponse(**data)

    def verify_consent_token(
        self,
        platform: str,
        token: Optional[str] = None,
        short_code: Optional[str] = None,
        use_type: Optional[str] = None,
        duration_seconds: Optional[int] = None,
        request_id: Optional[str] = None,
    ) -> ConsentTokenVerification:
        """Verify a consent token a person issued (full token or 8-character short code)."""
        payload = _consent_token_payload(platform, token, short_code, use_type, duration_seconds, request_id)
        return ConsentTokenVerification(**self._request("POST", "/api/v1/consent-tokens/verify", json=payload))

    def verify_nonce(self) -> VerifyNonce:
        """A single-use nonce for verify()."""
        return VerifyNonce(**self._request("GET", "/api/v1/identity/verify/nonce"))

    def verify_consent_code(
        self, short_code: str, platform: str, use_type: Optional[str] = None
    ) -> ConsentTokenVerification:
        """Verify a consent token by the 8-character code the person reads out."""
        if not short_code:
            raise ValidationError("Must provide short_code")
        params = _drop_none({"platform": platform, "use_type": use_type})
        data = self._request("GET", f"/api/v1/consent-tokens/verify/{short_code}", params=params)
        return ConsentTokenVerification(**data)

    def key_status(self) -> ApiKeyStatus:
        """This API key: its tier, its limits and how much of today's quota is left."""
        return ApiKeyStatus(**self._request("GET", "/api/v1/consent/status"))

    def audit_events(
        self,
        since: Optional[str] = None,
        until: Optional[str] = None,
        kind: Optional[str] = None,
        severity: Optional[str] = None,
        action: Optional[str] = None,
        limit: Optional[int] = None,
        cursor: Optional[str] = None,
    ) -> AuditEvents:
        """The audit and security events recorded for this API key, for a SIEM.

        since / until are ISO-8601 (default: the last 24 hours); kind is
        audit | security | both; severity debug | info | warning | critical.
        Page with ``cursor`` until ``next_cursor`` is None.
        """
        params = _audit_params(since, until, kind, severity, action, limit, cursor)
        return AuditEvents(**self._request("GET", "/api/v1/audit/events", params=params))


    def list_marketplace(
        self,
        query: Optional[str] = None,
        category: Optional[str] = None,
        tags: Optional[List[str]] = None,
        featured: Optional[bool] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        sort_by: str = "popular",
        page: int = 1,
        limit: int = 20,
        country: Optional[str] = None,
        language: Optional[str] = None,
        gender: Optional[str] = None,
        agency: Optional[str] = None,
    ) -> List[MarketplaceListingResponse]:
        """Search marketplace listings (public).

        country is an ISO code (IL), language a spoken language (Hebrew),
        gender female | male, agency the slug of a public talent agency.
        """
        params = _marketplace_params(
            query, category, tags, featured, min_price, max_price, sort_by, page, limit,
            country, language, gender, agency,
        )
        data = self._request("GET", "/api/v1/marketplace/listings", params=params)
        return [MarketplaceListingResponse(**item) for item in data]

    def list_talent(
        self,
        query: Optional[str] = None,
        category: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
    ) -> TalentList:
        """List verified people available for licensing (public)."""
        params = _drop_none({"query": query, "category": category, "page": page, "limit": limit})
        return TalentList(**self._request("GET", "/api/v1/marketplace/identities", params=params))

    def quote(
        self,
        identity_id: str,
        duration_unit: str,
        duration_value: int,
        usage_type: str,
        territory: Optional[List[str]] = None,
        exclusivity: bool = False,
        include_social_post: bool = False,
        social_post_formats: Optional[List[str]] = None,
    ) -> Quote:
        """Price a use before licensing it (public).

        Args:
            duration_unit: day | week | month | year | perpetual
            usage_type: private | commercial | tv | cinema | streaming | social | print | oohp | training
            territory: ISO country codes, or ["WW"] (default) for worldwide

        ``match`` is False when the person has no price for that scope.
        """
        payload = _quote_payload(
            identity_id, duration_unit, duration_value, usage_type,
            territory, exclusivity, include_social_post, social_post_formats,
        )
        return Quote(**self._request("POST", "/api/v1/pricing/quote", json=payload))


    def wallet(self) -> Wallet:
        """The platform wallet balance and its last 20 transactions."""
        return Wallet(**self._request("GET", "/api/v1/agent/wallet"))

    def top_up_wallet(self, amount_usd: float) -> TopUp:
        """Start a wallet top-up. Returns a hosted checkout URL; the wallet is
        credited once the payment completes."""
        if amount_usd <= 0:
            raise ValidationError("amount_usd must be positive")
        data = self._request("POST", "/api/v1/agent/wallet/topup", retry=False, json={"amount_usd": amount_usd})
        return TopUp(**data)

    def license(
        self,
        identity_id: str,
        license_type: str,
        usage_type: Optional[str] = None,
        idempotency_key: Optional[str] = None,
        end_user_ref: Optional[str] = None,
        **options: Any,
    ) -> AgentLicense:
        """License a person; the price is charged to the platform wallet.

        Args:
            license_type: single_use | subscription | unlimited | custom
            usage_type: a pricing usage type (social, commercial, ...). One use.
            usage_types (keyword): several uses in one licence, for example
                ["tv", "social"], in place of usage_type. Each is priced by the
                person's own price for it; price_usd is their sum, worked out on
                the server. One use that is not allowed refuses the whole request.
            brand_domain (keyword): the brand's business domain; required when
                the person excludes any brand
            idempotency_key: makes retries safe; generated per call when omitted
            end_user_ref: your own id for the end user this call acts for (the
                embed session's end_user.ref); echoed in webhooks. Optional.
            **options: duration_days, duration_unit, duration_value, territory,
                exclusivity, project_name, project_description, allowed_platforms,
                max_impressions, max_outputs, include_social_post,
                social_post_formats, consent_request_id, quoted_price_usd

        Raises:
            PaymentRequiredError: the wallet balance is below the price (HTTP 402)
            PermissionDeniedError: the person does not allow this use (HTTP 403)
        """
        payload = _license_payload(identity_id, license_type, usage_type, {**options, "end_user_ref": end_user_ref})
        headers = {"Idempotency-Key": idempotency_key or str(uuid.uuid4())}
        return AgentLicense(**self._request("POST", "/api/v1/agent/license", json=payload, headers=headers))

    def verify_license(self, license_id: str) -> LicenseVerification:
        """Check a licence by id (public)."""
        return LicenseVerification(**self._request("GET", f"/api/v1/marketplace/licenses/{license_id}/verify"))

    def deliver(
        self,
        license_id: str,
        video_url: str,
        kind: str = "video",
        caption: Optional[str] = None,
        aspect_ratio: Optional[str] = None,
        source: Optional[str] = None,
    ) -> Delivery:
        """Hand a finished video or image to the licensed person's gallery."""
        body = _drop_none({"video_url": video_url, "kind": kind, "caption": caption,
                           "aspect_ratio": aspect_ratio, "source": source})
        data = self._request("POST", f"/api/v1/agent/license/{license_id}/deliverable", retry=False, json=body)
        return Delivery(**data)


    def actor_pack(self, identity_id: str) -> ActorPackAssets:
        """Pull the trained ActorPack: signed download URLs plus the licence proof."""
        return ActorPackAssets(**self._request("GET", f"/api/v1/agent/actorpack/{identity_id}"))

    def profiles(self, identity_id: str) -> Profiles:
        """List the person's performance profiles and their training status."""
        return Profiles(**self._request("GET", f"/api/v1/agent/actorpack/{identity_id}/profiles"))

    def pull_profile(self, identity_id: str, profile_key: str) -> ProfilePull:
        """Pull one performance profile (ready | training | failed | awaiting_footage)."""
        data = self._request(
            "POST", f"/api/v1/agent/actorpack/{identity_id}/profiles/{profile_key}/pull", retry=False
        )
        return ProfilePull(**data)

    def request_custom_profile(self, identity_id: str, name: str, prompt: str) -> CustomProfileRequested:
        """Ask for a custom performance profile: a register you describe in words.

        It trains in the background; follow it in profiles() under ``custom``.
        One at a time per person, and a small daily limit.
        """
        data = self._request(
            "POST", f"/api/v1/agent/actorpack/{identity_id}/profiles/custom",
            retry=False, json={"name": name, "prompt": prompt},
        )
        return CustomProfileRequested(**data)

    def speech(self, identity_id: str, text: str, model_id: Optional[str] = None) -> Speech:
        """Speak text in the person's licensed voice."""
        body = _drop_none({"text": text, "model_id": model_id})
        data = self._request("POST", f"/api/v1/agent/actorpack/{identity_id}/speech", retry=False, json=body)
        return Speech(**data)


    def resolve_product(self, url: str) -> ResolvedProduct:
        """Turn a shop link into a product image, title and description."""
        return ResolvedProduct(**self._request("POST", "/api/v1/agent/products/resolve", json={"url": url}))

    def create_image(
        self, prompt: str, resolution: Optional[str] = None, end_user_ref: Optional[str] = None
    ) -> CreationJob:
        """Start an image (resolution 1K | 2K | 4K)."""
        body = _drop_none({"prompt": prompt, "resolution": resolution, "end_user_ref": end_user_ref})
        return CreationJob(**self._request("POST", "/api/v1/agent/create/image", retry=False, json=body))

    def create_talent_video(
        self,
        identity_id: str,
        brief: str,
        ad_type: Optional[str] = None,
        product_image_url: Optional[str] = None,
        resolution: Optional[str] = None,
        aspect_ratio: Optional[str] = None,
        language: Optional[str] = None,
        performance: Optional[str] = None,
        end_user_ref: Optional[str] = None,
    ) -> CreationJob:
        """Start a video of a licensed person.

        Needs an active licence for them; otherwise raises PermissionDeniedError
        with code ``licence_required``. resolution 480p | 720p | 1080p,
        aspect_ratio 9:16 | 16:9 | 1:1, performance talking | acting.
        """
        body = _drop_none({
            "identity_id": identity_id, "brief": brief, "ad_type": ad_type,
            "product_image_url": product_image_url, "resolution": resolution,
            "aspect_ratio": aspect_ratio, "language": language, "performance": performance,
            "end_user_ref": end_user_ref,
        })
        return CreationJob(**self._request("POST", "/api/v1/agent/create/talent-video", retry=False, json=body))

    def create_ad(
        self,
        product_image_url: str,
        brief: Optional[str] = None,
        ad_type: Optional[str] = None,
        resolution: Optional[str] = None,
        identity_id: Optional[str] = None,
        end_user_ref: Optional[str] = None,
    ) -> CreationJob:
        """Start an ad built around a product, optionally with a licensed person."""
        body = _drop_none({
            "product_image_url": product_image_url, "brief": brief, "ad_type": ad_type,
            "resolution": resolution, "identity_id": identity_id, "end_user_ref": end_user_ref,
        })
        return CreationJob(**self._request("POST", "/api/v1/agent/create/ad", retry=False, json=body))

    def list_creations(self, limit: Optional[int] = None) -> CreationList:
        """The account's recent creations."""
        return CreationList(**self._request("GET", "/api/v1/agent/creations", params=_drop_none({"limit": limit})))

    def get_creation(self, job_id: str) -> Creation:
        """One creation's status and, once COMPLETED, its result URL."""
        return Creation(**self._request("GET", f"/api/v1/agent/creations/{job_id}"))

    def wait_for_creation(self, job_id: str, interval: float = 5.0, timeout: float = 900.0) -> Creation:
        """Poll until the creation is COMPLETED or FAILED and return it.

        Check ``status`` on the result. Raises CreationTimeoutError after ``timeout`` seconds.
        """
        deadline = time.monotonic() + timeout
        while True:
            creation = self.get_creation(job_id)
            if creation.status.upper() in _FINAL_CREATION_STATUSES:
                return creation
            if time.monotonic() + interval > deadline:
                raise CreationTimeoutError(job_id, timeout)
            time.sleep(interval)

    def close(self) -> None:
        self._client.close()

    def __enter__(self) -> "ActorHub":
        return self

    def __exit__(self, *args: Any) -> None:
        self.close()


class AsyncActorHub(_VersionNotice):
    """
    Asynchronous client for the ACTORHUB platform API.

    Usage:
        async with AsyncActorHub(api_key="your-api-key") as client:
            talent = await client.list_talent(query="chef")
    """

    def __init__(
        self,
        api_key: str,
        base_url: str = DEFAULT_BASE_URL,
        timeout: float = DEFAULT_TIMEOUT,
        max_retries: int = DEFAULT_MAX_RETRIES,
        on_update_available: Optional[Callable[[SdkUpdate], None]] = None,
        retry_base_delay: float = DEFAULT_RETRY_BASE_DELAY,
        retry_max_delay: float = DEFAULT_RETRY_MAX_DELAY,
    ):
        self._on_update_available = on_update_available
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.timeout = timeout
        self.max_retries = max(1, max_retries)
        self.retry_base_delay = max(0.0, retry_base_delay)
        self.retry_max_delay = max(0.0, retry_max_delay)
        self._client = httpx.AsyncClient(
            base_url=self.base_url,
            timeout=timeout,
            headers=self._default_headers(),
        )
        self.webhooks = _WebhooksAsync(self)
        self.negotiations = _NegotiationsAsync(self)
        self.partner_talent = _PartnerTalentAsync(self)
        self.embed = _EmbedAsync(self)
        self.licenses = _LicensesAsync(self)
        self.shop_links = _ShopLinksAsync(self)
        self.revenue = _RevenueAsync(self)
        self.license_package = _LicensePackageAsync(self)

    def _default_headers(self) -> Dict[str, str]:
        return {
            "X-API-Key": self.api_key,
            "Content-Type": "application/json",
            "User-Agent": f"actorhub-python/{SDK_VERSION}",
        }

    def _handle_response(self, response: httpx.Response) -> Any:
        return _raise_for_response(response)

    async def _request(self, method: str, path: str, retry: bool = True, raw: bool = False, **kwargs: Any) -> Any:
        """Make an HTTP request, retrying where it is safe (see _should_retry).
        With ``raw`` a successful answer is returned as bytes (PDF, CSV)."""
        for attempt in range(self.max_retries):
            try:
                response = await self._client.request(method, path, **kwargs)
                self._note_version(response)
                if raw and response.status_code < 400:
                    return response.content
                return self._handle_response(response)
            except (ActorHubError, httpx.TransportError) as e:
                if attempt < self.max_retries - 1 and _should_retry(e, retry):
                    await asyncio.sleep(_backoff(e, attempt, self.retry_base_delay, self.retry_max_delay))
                    continue
                raise
        raise ActorHubError("Request failed after retries")


    async def verify(
        self,
        image_url: Optional[str] = None,
        image_base64: Optional[str] = None,
        image_file: Optional[Union[str, Path, BinaryIO]] = None,
        include_license_options: bool = False,
        nonce: Optional[str] = None,
    ) -> VerifyResponse:
        """Check whether an image shows a verified person.

        Pass ``nonce`` from verify_nonce() so a captured request cannot be replayed.
        """
        if not any([image_url, image_base64, image_file]):
            raise ValidationError("Must provide image_url, image_base64, or image_file")
        payload: Dict[str, Any] = {"include_license_options": include_license_options}
        payload.update(_image_payload(image_url, image_base64, image_file))
        if nonce:
            payload["nonce"] = nonce
        data = await self._request("POST", "/api/v1/identity/verify", json=payload)
        return VerifyResponse(**data)

    async def check_consent(
        self,
        platform: str,
        intended_use: str,
        image_url: Optional[str] = None,
        image_base64: Optional[str] = None,
        face_embedding: Optional[List[float]] = None,
        region: Optional[str] = None,
    ) -> ConsentCheckResponse:
        """Check what the person in an image consented to, before generating."""
        payload = _consent_payload(platform, intended_use, image_url, image_base64, face_embedding, region)
        data = await self._request("POST", "/api/v1/consent/check", json=payload)
        return ConsentCheckResponse(**data)

    async def verify_consent_token(
        self,
        platform: str,
        token: Optional[str] = None,
        short_code: Optional[str] = None,
        use_type: Optional[str] = None,
        duration_seconds: Optional[int] = None,
        request_id: Optional[str] = None,
    ) -> ConsentTokenVerification:
        """Verify a consent token a person issued (full token or 8-character short code)."""
        payload = _consent_token_payload(platform, token, short_code, use_type, duration_seconds, request_id)
        return ConsentTokenVerification(**await self._request("POST", "/api/v1/consent-tokens/verify", json=payload))

    async def verify_nonce(self) -> VerifyNonce:
        """A single-use nonce for verify()."""
        return VerifyNonce(**await self._request("GET", "/api/v1/identity/verify/nonce"))

    async def verify_consent_code(
        self, short_code: str, platform: str, use_type: Optional[str] = None
    ) -> ConsentTokenVerification:
        """Verify a consent token by the 8-character code the person reads out."""
        if not short_code:
            raise ValidationError("Must provide short_code")
        params = _drop_none({"platform": platform, "use_type": use_type})
        data = await self._request("GET", f"/api/v1/consent-tokens/verify/{short_code}", params=params)
        return ConsentTokenVerification(**data)

    async def key_status(self) -> ApiKeyStatus:
        """This API key: its tier, its limits and how much of today's quota is left."""
        return ApiKeyStatus(**await self._request("GET", "/api/v1/consent/status"))

    async def audit_events(
        self,
        since: Optional[str] = None,
        until: Optional[str] = None,
        kind: Optional[str] = None,
        severity: Optional[str] = None,
        action: Optional[str] = None,
        limit: Optional[int] = None,
        cursor: Optional[str] = None,
    ) -> AuditEvents:
        """The audit and security events recorded for this API key, for a SIEM.

        since / until are ISO-8601 (default: the last 24 hours); kind is
        audit | security | both; severity debug | info | warning | critical.
        Page with ``cursor`` until ``next_cursor`` is None.
        """
        params = _audit_params(since, until, kind, severity, action, limit, cursor)
        return AuditEvents(**await self._request("GET", "/api/v1/audit/events", params=params))


    async def list_marketplace(
        self,
        query: Optional[str] = None,
        category: Optional[str] = None,
        tags: Optional[List[str]] = None,
        featured: Optional[bool] = None,
        min_price: Optional[float] = None,
        max_price: Optional[float] = None,
        sort_by: str = "popular",
        page: int = 1,
        limit: int = 20,
        country: Optional[str] = None,
        language: Optional[str] = None,
        gender: Optional[str] = None,
        agency: Optional[str] = None,
    ) -> List[MarketplaceListingResponse]:
        """Search marketplace listings (public).

        country is an ISO code (IL), language a spoken language (Hebrew),
        gender female | male, agency the slug of a public talent agency.
        """
        params = _marketplace_params(
            query, category, tags, featured, min_price, max_price, sort_by, page, limit,
            country, language, gender, agency,
        )
        data = await self._request("GET", "/api/v1/marketplace/listings", params=params)
        return [MarketplaceListingResponse(**item) for item in data]

    async def list_talent(
        self,
        query: Optional[str] = None,
        category: Optional[str] = None,
        page: int = 1,
        limit: int = 20,
    ) -> TalentList:
        """List verified people available for licensing (public)."""
        params = _drop_none({"query": query, "category": category, "page": page, "limit": limit})
        return TalentList(**await self._request("GET", "/api/v1/marketplace/identities", params=params))

    async def quote(
        self,
        identity_id: str,
        duration_unit: str,
        duration_value: int,
        usage_type: str,
        territory: Optional[List[str]] = None,
        exclusivity: bool = False,
        include_social_post: bool = False,
        social_post_formats: Optional[List[str]] = None,
    ) -> Quote:
        """Price a use before licensing it (public). See ActorHub.quote."""
        payload = _quote_payload(
            identity_id, duration_unit, duration_value, usage_type,
            territory, exclusivity, include_social_post, social_post_formats,
        )
        return Quote(**await self._request("POST", "/api/v1/pricing/quote", json=payload))


    async def wallet(self) -> Wallet:
        """The platform wallet balance and its last 20 transactions."""
        return Wallet(**await self._request("GET", "/api/v1/agent/wallet"))

    async def top_up_wallet(self, amount_usd: float) -> TopUp:
        """Start a wallet top-up; returns a hosted checkout URL."""
        if amount_usd <= 0:
            raise ValidationError("amount_usd must be positive")
        data = await self._request(
            "POST", "/api/v1/agent/wallet/topup", retry=False, json={"amount_usd": amount_usd}
        )
        return TopUp(**data)

    async def license(
        self,
        identity_id: str,
        license_type: str,
        usage_type: Optional[str] = None,
        idempotency_key: Optional[str] = None,
        end_user_ref: Optional[str] = None,
        **options: Any,
    ) -> AgentLicense:
        """License a person; the price is charged to the platform wallet. See ActorHub.license."""
        payload = _license_payload(identity_id, license_type, usage_type, {**options, "end_user_ref": end_user_ref})
        headers = {"Idempotency-Key": idempotency_key or str(uuid.uuid4())}
        return AgentLicense(**await self._request("POST", "/api/v1/agent/license", json=payload, headers=headers))

    async def verify_license(self, license_id: str) -> LicenseVerification:
        """Check a licence by id (public)."""
        return LicenseVerification(
            **await self._request("GET", f"/api/v1/marketplace/licenses/{license_id}/verify")
        )

    async def deliver(
        self,
        license_id: str,
        video_url: str,
        kind: str = "video",
        caption: Optional[str] = None,
        aspect_ratio: Optional[str] = None,
        source: Optional[str] = None,
    ) -> Delivery:
        """Hand a finished video or image to the licensed person's gallery."""
        body = _drop_none({"video_url": video_url, "kind": kind, "caption": caption,
                           "aspect_ratio": aspect_ratio, "source": source})
        data = await self._request(
            "POST", f"/api/v1/agent/license/{license_id}/deliverable", retry=False, json=body
        )
        return Delivery(**data)


    async def actor_pack(self, identity_id: str) -> ActorPackAssets:
        """Pull the trained ActorPack: signed download URLs plus the licence proof."""
        return ActorPackAssets(**await self._request("GET", f"/api/v1/agent/actorpack/{identity_id}"))

    async def profiles(self, identity_id: str) -> Profiles:
        """List the person's performance profiles and their training status."""
        return Profiles(**await self._request("GET", f"/api/v1/agent/actorpack/{identity_id}/profiles"))

    async def pull_profile(self, identity_id: str, profile_key: str) -> ProfilePull:
        """Pull one performance profile (ready | training | failed | awaiting_footage)."""
        data = await self._request(
            "POST", f"/api/v1/agent/actorpack/{identity_id}/profiles/{profile_key}/pull", retry=False
        )
        return ProfilePull(**data)

    async def request_custom_profile(self, identity_id: str, name: str, prompt: str) -> CustomProfileRequested:
        """Ask for a custom performance profile: a register you describe in words.

        It trains in the background; follow it in profiles() under ``custom``.
        One at a time per person, and a small daily limit.
        """
        data = await self._request(
            "POST", f"/api/v1/agent/actorpack/{identity_id}/profiles/custom",
            retry=False, json={"name": name, "prompt": prompt},
        )
        return CustomProfileRequested(**data)

    async def speech(self, identity_id: str, text: str, model_id: Optional[str] = None) -> Speech:
        """Speak text in the person's licensed voice."""
        body = _drop_none({"text": text, "model_id": model_id})
        data = await self._request(
            "POST", f"/api/v1/agent/actorpack/{identity_id}/speech", retry=False, json=body
        )
        return Speech(**data)


    async def resolve_product(self, url: str) -> ResolvedProduct:
        """Turn a shop link into a product image, title and description."""
        return ResolvedProduct(**await self._request("POST", "/api/v1/agent/products/resolve", json={"url": url}))

    async def create_image(
        self, prompt: str, resolution: Optional[str] = None, end_user_ref: Optional[str] = None
    ) -> CreationJob:
        """Start an image (resolution 1K | 2K | 4K)."""
        body = _drop_none({"prompt": prompt, "resolution": resolution, "end_user_ref": end_user_ref})
        return CreationJob(**await self._request("POST", "/api/v1/agent/create/image", retry=False, json=body))

    async def create_talent_video(
        self,
        identity_id: str,
        brief: str,
        ad_type: Optional[str] = None,
        product_image_url: Optional[str] = None,
        resolution: Optional[str] = None,
        aspect_ratio: Optional[str] = None,
        language: Optional[str] = None,
        performance: Optional[str] = None,
        end_user_ref: Optional[str] = None,
    ) -> CreationJob:
        """Start a video of a licensed person. See ActorHub.create_talent_video."""
        body = _drop_none({
            "identity_id": identity_id, "brief": brief, "ad_type": ad_type,
            "product_image_url": product_image_url, "resolution": resolution,
            "aspect_ratio": aspect_ratio, "language": language, "performance": performance,
            "end_user_ref": end_user_ref,
        })
        return CreationJob(
            **await self._request("POST", "/api/v1/agent/create/talent-video", retry=False, json=body)
        )

    async def create_ad(
        self,
        product_image_url: str,
        brief: Optional[str] = None,
        ad_type: Optional[str] = None,
        resolution: Optional[str] = None,
        identity_id: Optional[str] = None,
        end_user_ref: Optional[str] = None,
    ) -> CreationJob:
        """Start an ad built around a product, optionally with a licensed person."""
        body = _drop_none({
            "product_image_url": product_image_url, "brief": brief, "ad_type": ad_type,
            "resolution": resolution, "identity_id": identity_id, "end_user_ref": end_user_ref,
        })
        return CreationJob(**await self._request("POST", "/api/v1/agent/create/ad", retry=False, json=body))

    async def list_creations(self, limit: Optional[int] = None) -> CreationList:
        """The account's recent creations."""
        return CreationList(
            **await self._request("GET", "/api/v1/agent/creations", params=_drop_none({"limit": limit}))
        )

    async def get_creation(self, job_id: str) -> Creation:
        """One creation's status and, once COMPLETED, its result URL."""
        return Creation(**await self._request("GET", f"/api/v1/agent/creations/{job_id}"))

    async def wait_for_creation(self, job_id: str, interval: float = 5.0, timeout: float = 900.0) -> Creation:
        """Poll until the creation is COMPLETED or FAILED and return it."""
        loop = asyncio.get_event_loop()
        deadline = loop.time() + timeout
        while True:
            creation = await self.get_creation(job_id)
            if creation.status.upper() in _FINAL_CREATION_STATUSES:
                return creation
            if loop.time() + interval > deadline:
                raise CreationTimeoutError(job_id, timeout)
            await asyncio.sleep(interval)

    async def close(self) -> None:
        await self._client.aclose()

    async def __aenter__(self) -> "AsyncActorHub":
        return self

    async def __aexit__(self, *args: Any) -> None:
        await self.close()
