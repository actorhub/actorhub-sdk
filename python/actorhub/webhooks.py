"""Check that a webhook really came from ACTORHUB.

Every delivery carries two signatures:

- ``X-ActorHub-Signature-V2: t=<unix seconds>,v1=<hex>``, where v1 is the
  HMAC-SHA256 of ``"<t>.<raw body>"`` under the subscription's secret. The time
  is signed, so a captured delivery cannot be replayed later. Verify this one,
  with ``verify_webhook_v2`` or ``construct_webhook_event_v2``.
- ``X-ActorHub-Signature: sha256=<hex>``, the HMAC-SHA256 of the raw body only
  (legacy header, can be replayed). ``verify_webhook_signature`` and
  ``verify_webhook`` check this one and are kept for existing receivers.

Verify the raw bytes you received: parsing and re-serializing the JSON changes
them and the signature no longer matches.
"""

import hashlib
import hmac
import json
import re
import time
from datetime import datetime, timezone
from typing import Any, Dict, Mapping, Optional, Union

__all__ = [
    "verify_webhook_signature",
    "verify_webhook",
    "verify_webhook_v2",
    "construct_webhook_event_v2",
    "WebhookVerificationError",
    "WebhookEvents",
    "PLATFORM_KIT_EVENTS",
    "WEBHOOK_SIGNATURE_HEADER",
    "WEBHOOK_TIMESTAMP_HEADER",
    "WEBHOOK_EVENT_TYPE_HEADER",
    "WEBHOOK_DELIVERY_ID_HEADER",
    "WEBHOOK_SIGNATURE_V2_HEADER",
    "WEBHOOK_EVENT_ID_HEADER",
    "WEBHOOK_V2_TOLERANCE_SECONDS",
]

WEBHOOK_SIGNATURE_HEADER = "X-ActorHub-Signature"
#: ``t=<unix seconds>,v1=<hex>``: signs the delivery time with the body.
WEBHOOK_SIGNATURE_V2_HEADER = "X-ActorHub-Signature-V2"
#: The event id, the same on every retry of an event. Dedupe on it.
WEBHOOK_EVENT_ID_HEADER = "X-ActorHub-Event-Id"
#: Default tolerance of ``verify_webhook_v2``, in seconds.
WEBHOOK_V2_TOLERANCE_SECONDS = 300
WEBHOOK_TIMESTAMP_HEADER = "X-ActorHub-Timestamp"
WEBHOOK_EVENT_TYPE_HEADER = "X-ActorHub-Event-Type"
WEBHOOK_DELIVERY_ID_HEADER = "X-ActorHub-Delivery-ID"


def verify_webhook_signature(
    raw_body: Union[bytes, str],
    signature_header: Optional[str],
    secret: str,
    timestamp: Optional[str] = None,
    max_age_seconds: int = 300,
) -> bool:
    """True when ``signature_header`` is the HMAC-SHA256 of ``raw_body`` under ``secret``.

    Compares in constant time and never raises for a wrong signature.

    Deprecated: checks the legacy ``X-ActorHub-Signature`` header, which can be
    replayed (the time is not signed). Use ``verify_webhook_v2``.

    Args:
        raw_body: the request body exactly as received
        signature_header: the ``X-ActorHub-Signature`` value
        secret: the subscription secret returned by ``webhooks.create``
        timestamp: the ``X-ActorHub-Timestamp`` value. When given, a delivery
            older than ``max_age_seconds`` is refused. The timestamp is not
            part of the signature, so this is a freshness check, not proof.
    """
    if not signature_header or not secret:
        return False
    given = signature_header[7:] if signature_header.startswith("sha256=") else signature_header
    body = raw_body.encode("utf-8") if isinstance(raw_body, str) else raw_body
    expected = hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected, given.strip().lower()):
        return False
    if timestamp:
        try:
            sent = datetime.fromisoformat(timestamp.replace("Z", "+00:00"))
        except ValueError:
            return False
        if sent.tzinfo is None:
            sent = sent.replace(tzinfo=timezone.utc)
        if abs((datetime.now(timezone.utc) - sent).total_seconds()) > max_age_seconds:
            return False
    return True


class WebhookVerificationError(ValueError):
    """The delivery is not a genuine ACTORHUB webhook (bad or missing
    signature, stale timestamp, or a body that is not JSON)."""


class WebhookEvents:
    """Event names a webhook subscription can ask for."""

    LICENSE_CREATED = "license.created"
    LICENSE_REQUESTED = "license.requested"
    LICENSE_APPROVED = "license.approved"
    LICENSE_DECLINED = "license.declined"
    PAYMENT_COMPLETED = "payment.completed"
    PAYMENT_FAILED = "payment.failed"
    NEGOTIATION_CREATED = "negotiation.created"
    NEGOTIATION_OFFER = "negotiation.offer"
    NEGOTIATION_ACCEPTED = "negotiation.accepted"
    NEGOTIATION_DECLINED = "negotiation.declined"
    CREATION_COMPLETED = "creation.completed"
    CREATION_FAILED = "creation.failed"
    WALLET_LOW_BALANCE = "wallet.low_balance"
    WALLET_TOPPED_UP = "wallet.topped_up"
    PAYOUT_REQUESTED = "payout.requested"
    CONSENT_REQUEST_CREATED = "consent_request.created"
    # A new version of this SDK. Sent to every subscription of your account,
    # listed or not. data: kind, version, required, minimum, notes, packages.
    SDK_RELEASED = "sdk.released"
    # Shop links (0.7.7): the talent's answer, each sale, and a budget running low.
    PROMOTION_APPROVED = "promotion.approved"
    PROMOTION_DECLINED = "promotion.declined"
    SALE_ATTRIBUTED = "sale.attributed"
    PROMOTION_BUDGET_LOW = "promotion.budget_low"
    IDENTITY_CREATED = "identity.created"
    IDENTITY_VERIFIED = "identity.verified"
    #: Deprecated: accepted in a subscription, but ACTORHUB does not send it today.
    IDENTITY_REJECTED = "identity.rejected"
    #: A person removed their identity. ``data``: ``reason``, ``deletion_final``,
    #: ``data_retention_days``.
    IDENTITY_DELETED = "identity_deleted"
    CONSENT_REVOKED = "consent_revoked"
    CONSENT_UPDATED = "consent_updated"
    #: Deprecated: accepted in a subscription, but ACTORHUB does not send it today.
    LICENSE_EXPIRED = "license_expired"
    #: Deprecated: accepted in a subscription, but ACTORHUB does not send it today.
    LICENSE_RENEWED = "license_renewed"


#: The events a Platform Kit integration usually subscribes to. Each carries
#: ``end_user_ref`` in ``data`` when the action was one of your users'.
PLATFORM_KIT_EVENTS = [
    WebhookEvents.LICENSE_CREATED,
    WebhookEvents.LICENSE_REQUESTED,
    WebhookEvents.LICENSE_APPROVED,
    WebhookEvents.LICENSE_DECLINED,
    WebhookEvents.PAYMENT_COMPLETED,
    WebhookEvents.PAYMENT_FAILED,
    WebhookEvents.NEGOTIATION_CREATED,
    WebhookEvents.NEGOTIATION_OFFER,
    WebhookEvents.NEGOTIATION_ACCEPTED,
    WebhookEvents.NEGOTIATION_DECLINED,
    WebhookEvents.CREATION_COMPLETED,
    WebhookEvents.CREATION_FAILED,
    WebhookEvents.WALLET_LOW_BALANCE,
    WebhookEvents.WALLET_TOPPED_UP,
    WebhookEvents.PAYOUT_REQUESTED,
    WebhookEvents.CONSENT_REQUEST_CREATED,
    WebhookEvents.SDK_RELEASED,
    WebhookEvents.PROMOTION_APPROVED,
    WebhookEvents.PROMOTION_DECLINED,
    WebhookEvents.SALE_ATTRIBUTED,
    WebhookEvents.PROMOTION_BUDGET_LOW,
    # One of your users became talent: data["end_user_ref"] says which.
    WebhookEvents.IDENTITY_CREATED,
    WebhookEvents.IDENTITY_VERIFIED,
]


def _header(headers: Mapping[str, Any], name: str) -> Optional[str]:
    lower = name.lower()
    for k, v in headers.items():
        if str(k).lower() == lower:
            return v if isinstance(v, str) else (v[0] if v else None)
    return None


def verify_webhook(
    raw_body: Union[bytes, str],
    headers: Mapping[str, Any],
    secret: str,
    max_age_seconds: int = 300,
) -> Dict[str, Any]:
    """Check a delivery's legacy signature and return the parsed event
    ``{"id", "type", "timestamp", "identity_id", "license_id", "data"}``.

    Raises WebhookVerificationError when the signature or timestamp is wrong.
    Pass the raw body and the request headers (any case).

    Deprecated: checks the legacy ``X-ActorHub-Signature`` header, which can be
    replayed (the time is not signed). Use ``construct_webhook_event_v2``."""
    signature = _header(headers, WEBHOOK_SIGNATURE_HEADER)
    timestamp = _header(headers, WEBHOOK_TIMESTAMP_HEADER)
    if not verify_webhook_signature(raw_body, signature, secret, timestamp, max_age_seconds):
        raise WebhookVerificationError("Invalid ACTORHUB webhook signature or timestamp.")
    return _parse_event(raw_body)


def _parse_event(raw_body: Union[bytes, str]) -> Dict[str, Any]:
    try:
        event = json.loads(raw_body.decode("utf-8") if isinstance(raw_body, bytes) else raw_body)
    except ValueError as e:
        raise WebhookVerificationError("The webhook body is not JSON.") from e
    if not isinstance(event, dict):
        raise WebhookVerificationError("The webhook body is not an event object.")
    return event


_T = re.compile(r"^[0-9]{1,12}$")
_V1 = re.compile(r"^[0-9a-fA-F]{64}$")


def verify_webhook_v2(
    raw_body: Union[bytes, str],
    header: Optional[str],
    secret: str,
    now: Optional[float] = None,
    tolerance_seconds: int = WEBHOOK_V2_TOLERANCE_SECONDS,
) -> bool:
    """True when ``header`` (the ``X-ActorHub-Signature-V2`` value,
    ``t=<unix seconds>,v1=<hex>``) is the HMAC-SHA256 of ``"<t>.<raw_body>"``
    under ``secret``, and ``t`` is within ``tolerance_seconds`` (default 300)
    of ``now``.

    Compares in constant time and never raises for a wrong or missing
    signature. Answer 401 when it returns False.

    Args:
        raw_body: the request body exactly as received (bytes or str), never
            re-serialized JSON
        header: the ``X-ActorHub-Signature-V2`` value
        secret: the subscription secret returned by ``webhooks.create``
        now: the current Unix time in seconds; default ``time.time()``. Pass it
            in tests.
        tolerance_seconds: how far ``t`` may be from ``now``

    Example (Flask)::

        @app.post("/hooks/actorhub")
        def actorhub_hook():
            raw = request.get_data()
            if not verify_webhook_v2(raw, request.headers.get("X-ActorHub-Signature-V2"),
                                     os.environ["ACTORHUB_WEBHOOK_SECRET"]):
                abort(401)
            event = json.loads(raw)
            # Dedupe on event["id"], then act on event["type"]
            return "", 200
    """
    if not header or not secret or raw_body is None:
        return False
    t: Optional[int] = None
    candidates = []
    for part in str(header).split(","):
        if "=" not in part:
            continue
        k, v = part.split("=", 1)
        k, v = k.strip(), v.strip()
        if k == "t":
            if not _T.match(v):
                return False
            t = int(v)
        elif k == "v1" and _V1.match(v):
            candidates.append(v.lower())
    if t is None or not candidates:
        return False
    current = time.time() if now is None else now
    if abs(current - t) > tolerance_seconds:
        return False
    body = raw_body.encode("utf-8") if isinstance(raw_body, str) else bytes(raw_body)
    expected = hmac.new(secret.encode("utf-8"), str(t).encode("utf-8") + b"." + body, hashlib.sha256).hexdigest()
    ok = False
    for c in candidates:
        if hmac.compare_digest(expected, c):
            ok = True
    return ok


def construct_webhook_event_v2(
    raw_body: Union[bytes, str],
    headers: Mapping[str, Any],
    secret: str,
    now: Optional[float] = None,
    tolerance_seconds: int = WEBHOOK_V2_TOLERANCE_SECONDS,
) -> Dict[str, Any]:
    """Check a delivery's ``X-ActorHub-Signature-V2`` and return the parsed
    event. Raises WebhookVerificationError when it is not genuine (answer 401
    then). Pass the raw body and the request headers (any case).

    Grant access from ``payment.completed`` (``event["data"]["end_user_ref"]``);
    ``license.created`` is confirmation only."""
    header = _header(headers, WEBHOOK_SIGNATURE_V2_HEADER)
    if not verify_webhook_v2(raw_body, header, secret, now=now, tolerance_seconds=tolerance_seconds):
        raise WebhookVerificationError(
            "Invalid or expired ACTORHUB webhook signature (X-ActorHub-Signature-V2)."
        )
    return _parse_event(raw_body)
