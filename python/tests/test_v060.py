"""Tests for what 0.6.0 added: the Platform Kit server routes (embed sessions,
theme, origins, licences, revenue, licence packages) and webhook helpers."""

import hashlib
import hmac
import json
from datetime import datetime, timezone

import pytest
import respx
from httpx import Response

from actorhub import (
    PLATFORM_KIT_EVENTS,
    ActorHub,
    AsyncActorHub,
    NotFoundError,
    ValidationError,
    WebhookEvents,
    WebhookVerificationError,
    verify_webhook,
)

API = "https://api.actorhub.ai/api/v1"


@pytest.fixture
def client():
    return ActorHub(api_key="test-api-key-12345")


def _licence(**over):
    base = {
        "id": "l-1",
        "identity": {"id": "i-1", "name": "Dana", "photo": None},
        "usage_type": "social",
        "territory": ["worldwide"],
        "valid_from": "2026-11-01T00:00:00+00:00",
        "valid_until": "2026-12-01T00:00:00+00:00",
        "price_usd": 120.0,
        "status": "active",
        "end_user_ref": "u-42",
        "certificate_url": "https://api.actorhub.ai/api/v1/marketplace/licenses/l-1/pdf",
        "verify_url": "https://actorhub.ai/verify/l-1",
        "created_at": "2026-11-01T00:00:00+00:00",
    }
    base.update(over)
    return base


# ── embed ────────────────────────────────────────────────────────────────


@respx.mock
def test_create_client_session_sends_snake_case_body(client):
    route = respx.post(f"{API}/agent/embed/sessions").mock(
        return_value=Response(200, json={"url": "https://actorhub.ai/embed/platform/p1#t=abc", "expires_at": 1}),
    )
    s = client.embed.create_session(
        "client",
        end_user={"ref": "u-42", "name": "Noa", "email": None},
        screens=["marketplace", "checkout"],
        locale="en",
        ttl_minutes=30,
    )
    assert s.url.endswith("#t=abc")
    body = json.loads(route.calls[0].request.content)
    assert body == {
        "role": "client",
        "end_user": {"ref": "u-42", "name": "Noa"},
        "screens": ["marketplace", "checkout"],
        "locale": "en",
        "ttl_minutes": 30,
    }


def test_client_session_without_ref_fails_before_any_request(client):
    with pytest.raises(ValueError):
        client.embed.create_session("client")
    with pytest.raises(ValueError):
        client.embed.create_session("owner")


@respx.mock
def test_admin_session_needs_no_end_user(client):
    route = respx.post(f"{API}/agent/embed/sessions").mock(
        return_value=Response(200, json={"url": "https://actorhub.ai/embed/platform/p1#t=x"}),
    )
    client.embed.create_session("admin")
    assert json.loads(route.calls[0].request.content) == {"role": "admin"}


@respx.mock
def test_session_is_not_retried_on_5xx():
    route = respx.post(f"{API}/agent/embed/sessions").mock(return_value=Response(503, json={"detail": "down"}))
    c = ActorHub(api_key="k", max_retries=3)
    with pytest.raises(Exception):
        c.embed.create_session("admin")
    assert route.call_count == 1


@respx.mock
def test_set_theme_and_theme_from_site(client):
    route = respx.put(f"{API}/agent/embed/theme").mock(
        return_value=Response(200, json={"theme": {"colors": {"primary": "#ff0055"}, "radius": 8}, "saved": True, "source": "given"}),
    )
    r = client.embed.set_theme(colors={"primary": "#ff0055"}, radius=8)
    assert r.saved and r.theme.colors.primary == "#ff0055"
    assert json.loads(route.calls[0].request.content) == {"colors": {"primary": "#ff0055"}, "radius": 8}

    client.embed.theme_from_site("https://example.com", save=True)
    assert json.loads(route.calls[1].request.content) == {"site_url": "https://example.com", "save": True}


@respx.mock
def test_get_theme_and_origins(client):
    respx.get(f"{API}/agent/embed/theme").mock(return_value=Response(200, json={"theme": {"mode": "dark"}, "saved": False}))
    assert client.embed.get_theme().theme.mode == "dark"
    put = respx.put(f"{API}/agent/embed/origins").mock(
        return_value=Response(200, json={"origins": ["https://app.example.com"], "public_id": "p1"}),
    )
    respx.get(f"{API}/agent/embed/origins").mock(return_value=Response(200, json={"origins": [], "public_id": "p1"}))
    assert client.embed.get_origins().public_id == "p1"
    assert client.embed.set_origins(["https://app.example.com"]).origins == ["https://app.example.com"]
    assert json.loads(put.calls[0].request.content) == {"origins": ["https://app.example.com"]}


@respx.mock
def test_set_origins_rejection_is_a_validation_error(client):
    respx.put(f"{API}/agent/embed/origins").mock(return_value=Response(400, json={"detail": "not an origin"}))
    with pytest.raises(ValidationError):
        client.embed.set_origins(["nope"])


# ── licences ─────────────────────────────────────────────────────────────


@respx.mock
def test_licenses_list_filters_and_get(client):
    route = respx.get(f"{API}/agent/licenses").mock(
        return_value=Response(200, json={"items": [_licence()], "total": 1, "limit": 10, "offset": 0}),
    )
    page = client.licenses.list(end_user_ref="u-42", status="active", limit=10)
    assert page.total == 1 and page.items[0].end_user_ref == "u-42"
    q = route.calls[0].request.url.params
    assert q["end_user_ref"] == "u-42" and q["status"] == "active" and q["limit"] == "10"
    assert "identity_id" not in q

    respx.get(f"{API}/agent/licenses/l-1").mock(return_value=Response(200, json=_licence()))
    assert client.licenses.get("l-1").identity.name == "Dana"


@respx.mock
def test_license_pdf_returns_bytes_and_404_raises(client):
    respx.get(f"{API}/agent/licenses/l-1/pdf").mock(
        return_value=Response(200, content=b"%PDF-1.7 x", headers={"content-type": "application/pdf"}),
    )
    assert client.licenses.pdf("l-1").startswith(b"%PDF")
    respx.get(f"{API}/agent/licenses/l-2/pdf").mock(return_value=Response(404, json={"detail": "No such licence."}))
    with pytest.raises(NotFoundError):
        client.licenses.pdf("l-2")


# ── revenue ──────────────────────────────────────────────────────────────


@respx.mock
def test_revenue_report_csv_and_payout(client):
    respx.get(f"{API}/agent/revenue", params={"format": "csv"}).mock(
        return_value=Response(200, text="date,license_id\n2026-11-01,l-1\n", headers={"content-type": "text/csv"}),
    )
    respx.get(f"{API}/agent/revenue").mock(
        return_value=Response(200, json={
            "earned_usd": 80.0, "paid_out_usd": 0, "pending_payout_usd": 0, "available_usd": 80.0,
            "currency": "USD", "min_payout_usd": 50.0, "rates": {"both_pct": 8},
            "monthly": [{"month": "2026-11", "usd": 80.0, "sales": 2, "sales_usd": 1000.0}],
            "entries": [], "payouts": [],
        }),
    )
    assert client.revenue.csv().startswith("date,license_id")
    r = client.revenue.get()
    assert r.available_usd == 80.0 and r.monthly[0].sales == 2

    payout = respx.post(f"{API}/agent/revenue/payouts").mock(
        return_value=Response(201, json={"id": "p-1", "amount_usd": 60.0, "status": "pending"}),
    )
    p = client.revenue.request_payout(60, note="November")
    assert p.status == "pending"
    assert json.loads(payout.calls[0].request.content) == {"amount_usd": 60, "note": "November"}


# ── licence package ──────────────────────────────────────────────────────


@respx.mock
def test_license_package_start_status_link(client):
    respx.post(f"{API}/agent/license/l-1/package").mock(return_value=Response(202, json={"status": "building"}))
    respx.get(f"{API}/agent/license/l-1/package").mock(return_value=Response(200, json={"status": "ready"}))
    respx.post(f"{API}/agent/license/l-1/package/link").mock(
        return_value=Response(200, json={"url": "https://files.example/x.zip", "expires_in": 86400}),
    )
    assert client.license_package.start("l-1").status == "building"
    assert client.license_package.status("l-1").status == "ready"
    assert client.license_package.link("l-1").expires_in == 86400


# ── async parity ─────────────────────────────────────────────────────────


@pytest.mark.asyncio
@respx.mock
async def test_async_platform_kit_methods():
    respx.post(f"{API}/agent/embed/sessions").mock(return_value=Response(200, json={"url": "u#t=1"}))
    respx.get(f"{API}/agent/licenses").mock(return_value=Response(200, json={"items": [], "total": 0}))
    respx.get(f"{API}/agent/licenses/l-1/pdf").mock(return_value=Response(200, content=b"%PDF"))
    respx.get(f"{API}/agent/revenue").mock(return_value=Response(200, json={"available_usd": 0}))
    respx.post(f"{API}/agent/license/l-1/package").mock(return_value=Response(202, json={"status": "building"}))
    async with AsyncActorHub(api_key="k") as c:
        assert (await c.embed.create_session("client", end_user={"ref": "u"})).url == "u#t=1"
        assert (await c.licenses.list()).total == 0
        assert await c.licenses.pdf("l-1") == b"%PDF"
        assert (await c.revenue.get()).available_usd == 0
        assert (await c.license_package.start("l-1")).status == "building"


def test_sync_and_async_namespaces_match():
    sync, asyn = ActorHub(api_key="k"), AsyncActorHub(api_key="k")
    for ns in ("embed", "licenses", "revenue", "license_package"):
        s = {n for n in dir(getattr(sync, ns)) if not n.startswith("_")}
        a = {n for n in dir(getattr(asyn, ns)) if not n.startswith("_")}
        assert s == a, ns


# ── webhooks ─────────────────────────────────────────────────────────────


def _signed(body: bytes, secret: str):
    sig = "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
    return {"x-actorhub-signature": sig, "X-ActorHub-Timestamp": datetime.now(timezone.utc).isoformat()}


def test_verify_webhook_returns_event():
    body = json.dumps({"id": "e1", "type": "payment.completed", "data": {"end_user_ref": "u-42"}}).encode()
    event = verify_webhook(body, _signed(body, "s3cret"), "s3cret")
    assert event["type"] == WebhookEvents.PAYMENT_COMPLETED
    assert event["data"]["end_user_ref"] == "u-42"


def test_verify_webhook_rejects_wrong_secret_and_tampering():
    body = b'{"type":"license.created"}'
    headers = _signed(body, "s3cret")
    with pytest.raises(WebhookVerificationError):
        verify_webhook(body, headers, "other")
    with pytest.raises(WebhookVerificationError):
        verify_webhook(b'{"type":"license.revoked"}', headers, "s3cret")
    with pytest.raises(WebhookVerificationError):
        verify_webhook(body, {}, "s3cret")


def test_platform_kit_event_names():
    assert "license.created" in PLATFORM_KIT_EVENTS
    assert "payout.requested" in PLATFORM_KIT_EVENTS
    assert len(set(PLATFORM_KIT_EVENTS)) == 21  # sdk.released (0.7.6), four shop link events (0.7.7)
