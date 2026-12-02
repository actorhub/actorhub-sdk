"""Tests for what 0.5.0 added: negotiation, partner talent, audit, key status,
replay nonce, custom profiles, webhook deliveries and signature checks."""

import hashlib
import hmac
import json
from datetime import datetime, timezone

import pytest
import respx
from httpx import Response

from actorhub import (
    ActorHub,
    AsyncActorHub,
    PaymentRequiredError,
    PermissionDeniedError,
    ServerError,
    ValidationError,
    verify_webhook_signature,
)

API = "https://api.actorhub.ai/api/v1"


@pytest.fixture
def client():
    return ActorHub(api_key="test-api-key-12345")


def _room(next_step, status, license_id=None):
    return {
        "negotiation_id": "n-1",
        "status": status,
        "identity": {"id": "i-1", "name": "Dana"},
        "standing_offer": {"by": "SELLER", "price_usd": 450, "terms": {"usage_type": "commercial"}},
        "agreed_price_usd": None,
        "license_id": license_id,
        "next_step": next_step,
        "reason": "Above the floor; meeting in the middle.",
        "thread": [{"by": "BUYER", "price_usd": 400, "terms": {}, "note": None, "at": None}],
    }


class TestNegotiations:
    @respx.mock
    def test_open_counter_accept(self, client):
        opened = respx.post(f"{API}/agent/negotiations").mock(
            return_value=Response(201, json=_room("accept_or_counter", "COUNTERED"))
        )
        respx.post(f"{API}/agent/negotiations/n-1/offer").mock(
            return_value=Response(200, json=_room("accept_or_counter", "COUNTERED"))
        )
        respx.post(f"{API}/agent/negotiations/n-1/accept").mock(
            return_value=Response(200, json=_room("licensed", "SIGNED", "lic-9"))
        )
        deal = client.negotiations.open("i-1", 400, duration_days=30)
        # Only what was set is sent: the API fills its own defaults.
        assert json.loads(opened.calls[0].request.content) == {
            "identity_id": "i-1", "price_usd": 400, "duration_days": 30,
        }
        assert deal.standing_offer.price_usd == 450
        assert deal.thread[0].by == "BUYER"
        client.negotiations.offer("n-1", 430)
        done = client.negotiations.accept("n-1")
        assert done.next_step == "licensed" and done.license_id == "lic-9"

    @respx.mock
    def test_accept_is_not_retried_and_402_is_typed(self, client):
        route = respx.post(f"{API}/agent/negotiations/n-1/accept").mock(return_value=Response(502, json={}))
        with pytest.raises(ServerError):
            client.negotiations.accept("n-1")
        assert route.call_count == 1

        respx.post(f"{API}/agent/negotiations/n-2/accept").mock(
            return_value=Response(402, json={"detail": {"error": "insufficient_balance", "message": "Top up."}})
        )
        with pytest.raises(PaymentRequiredError) as e:
            client.negotiations.accept("n-2")
        assert e.value.code == "insufficient_balance"

    def test_open_refuses_a_free_offer(self, client):
        with pytest.raises(ValidationError):
            client.negotiations.open("i-1", 0)

    @respx.mock
    def test_list(self, client):
        respx.get(f"{API}/agent/negotiations").mock(
            return_value=Response(200, json={"negotiations": [{
                "negotiation_id": "n-1", "identity_id": "i-1", "status": "SIGNED",
                "standing_price_usd": 450, "license_id": "lic-9", "created_at": None,
            }]})
        )
        assert client.negotiations.list().negotiations[0].standing_price_usd == 450


class TestPartnerTalent:
    @respx.mock
    def test_self_serve_key_is_refused(self, client):
        respx.post(f"{API}/agent/talents/sessions").mock(
            return_value=Response(403, json={"detail": "This endpoint requires a first-party API key"})
        )
        with pytest.raises(PermissionDeniedError):
            client.partner_talent.create_session(partner_user_id="u-7")

    @respx.mock
    def test_session_list_summary_home_link(self, client):
        respx.post(f"{API}/agent/talents/sessions").mock(
            return_value=Response(201, json={"session_id": "s-1", "url": "https://actorhub.ai/onboard#t=x",
                                             "expires_in_seconds": 3600})
        )
        listed = respx.get(f"{API}/agent/talents").mock(
            return_value=Response(200, json=[{
                "identity_id": "i-1", "name": "Dana", "partner_user_ref": "u-7", "status": "verified",
                "listed": True, "has_voice": False, "training_status": None, "created_at": None,
            }])
        )
        respx.get(f"{API}/agent/talents/i-1/summary").mock(
            return_value=Response(200, json={"pending_requests": 2, "active_licences": 1,
                                             "earned_this_month_usd": 85.0, "listed": True})
        )
        respx.post(f"{API}/agent/talents/i-1/home-link").mock(
            return_value=Response(201, json={"url": "https://actorhub.ai/talent-home#t=y", "expires_in_hours": 72})
        )
        assert client.partner_talent.create_session(partner_user_id="u-7").session_id == "s-1"
        rows = client.partner_talent.list(limit=5)
        assert rows[0].partner_user_ref == "u-7"
        assert listed.calls[0].request.url.params["limit"] == "5"
        assert client.partner_talent.summary("i-1").pending_requests == 2
        assert client.partner_talent.home_link("i-1").expires_in_hours == 72


class TestKeyAndAudit:
    @respx.mock
    def test_nonce_rides_with_verify(self, client):
        respx.get(f"{API}/identity/verify/nonce").mock(
            return_value=Response(200, json={"nonce": "n0", "expires_at": 1900000000.5, "ttl_seconds": 60})
        )
        verify = respx.post(f"{API}/identity/verify").mock(
            return_value=Response(200, json={"protected": False, "faces_detected": 0, "identities": [],
                                             "response_time_ms": 12, "request_id": "req-1"})
        )
        nonce = client.verify_nonce().nonce
        client.verify(image_url="https://example.com/a.jpg", nonce=nonce)
        assert json.loads(verify.calls[0].request.content)["nonce"] == "n0"

    @respx.mock
    def test_consent_code_key_status_audit(self, client):
        code = respx.get(f"{API}/consent-tokens/verify/ABC12345").mock(
            return_value=Response(200, json={"valid": True, "status": "active"})
        )
        respx.get(f"{API}/consent/status").mock(
            return_value=Response(200, json={
                "api_key_id": "k-1", "name": "prod", "platform": None, "tier": "free",
                "limits": {"queries_per_second": 1, "queries_per_day": 100},
                "usage": {"total_queries": 3, "daily_queries": 3, "daily_remaining": 97, "daily_reset_at": None},
                "last_used_at": None,
            })
        )
        audit = respx.get(f"{API}/audit/events").mock(
            return_value=Response(200, json={"events": [{
                "id": "e-1", "kind": "audit", "timestamp": "2026-11-24T00:00:00+00:00", "action": "VERIFY",
                "metadata": {}, "row_hash": "sha256:abc",
            }], "count": 1, "next_cursor": None, "since": "a", "until": "b"})
        )
        assert client.verify_consent_code("ABC12345", "my-platform", use_type="video").valid is True
        assert dict(code.calls[0].request.url.params) == {"platform": "my-platform", "use_type": "video"}
        assert client.key_status().usage["daily_remaining"] == 97
        page = client.audit_events(kind="audit", limit=10)
        assert page.events[0].row_hash == "sha256:abc" and page.next_cursor is None
        assert dict(audit.calls[0].request.url.params) == {"kind": "audit", "limit": "10"}


class TestProfilesAndWebhooks:
    @respx.mock
    def test_custom_profile_and_webhook_tools(self, client):
        custom = respx.post(f"{API}/agent/actorpack/i-1/profiles/custom").mock(
            return_value=Response(200, json={"status": "training", "variant_id": "v-1", "message": "ok"})
        )
        respx.post(f"{API}/webhooks/subscriptions/w-1/test").mock(
            return_value=Response(200, json={"success": True, "status_code": 200, "response_time_ms": 12,
                                             "error": None})
        )
        deliveries = respx.get(f"{API}/webhooks/subscriptions/w-1/deliveries").mock(
            return_value=Response(200, json={"items": [], "total": 0})
        )
        assert client.request_custom_profile("i-1", "Calm", "slow and warm").variant_id == "v-1"
        assert json.loads(custom.calls[0].request.content) == {"name": "Calm", "prompt": "slow and warm"}
        assert client.webhooks.test("w-1").status_code == 200
        assert client.webhooks.deliveries("w-1", status="failed").total == 0
        assert deliveries.calls[0].request.url.params["status"] == "failed"

    @respx.mock
    def test_marketplace_filters(self, client):
        route = respx.get(f"{API}/marketplace/listings").mock(return_value=Response(200, json=[]))
        client.list_marketplace(country="IL", gender="female", agency="my-agency")
        params = route.calls[0].request.url.params
        assert params["country"] == "IL" and params["gender"] == "female" and params["agency"] == "my-agency"

    def test_webhook_signature(self):
        secret = "whsec_test_secret_value"
        body = b'{"id":"evt_1","type":"license.created"}'
        good = "sha256=" + hmac.new(secret.encode(), body, hashlib.sha256).hexdigest()
        assert verify_webhook_signature(body, good, secret) is True
        assert verify_webhook_signature(body.decode(), good, secret) is True
        assert verify_webhook_signature(body + b" ", good, secret) is False
        assert verify_webhook_signature(body, good, "another-secret") is False
        assert verify_webhook_signature(body, None, secret) is False
        assert verify_webhook_signature(body, good, secret, timestamp="2020-01-01T00:00:00+00:00") is False
        now = datetime.now(timezone.utc).isoformat()
        assert verify_webhook_signature(body, good, secret, timestamp=now) is True


class TestAsync:
    @pytest.mark.asyncio
    @respx.mock
    async def test_async_has_the_same_calls(self):
        respx.post(f"{API}/agent/negotiations").mock(
            return_value=Response(201, json=_room("accept_or_counter", "COUNTERED"))
        )
        respx.get(f"{API}/agent/talents").mock(return_value=Response(200, json=[]))
        respx.get(f"{API}/consent/status").mock(return_value=Response(200, json={"api_key_id": "k-1"}))
        respx.post(f"{API}/agent/actorpack/i-1/profiles/custom").mock(
            return_value=Response(200, json={"status": "queued", "variant_id": "v-2"})
        )
        async with AsyncActorHub(api_key="k") as client:
            assert (await client.negotiations.open("i-1", 400)).next_step == "accept_or_counter"
            assert await client.partner_talent.list() == []
            assert (await client.key_status()).api_key_id == "k-1"
            assert (await client.request_custom_profile("i-1", "Calm", "slow")).variant_id == "v-2"
