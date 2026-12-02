"""Tests for what 0.7.0 added: several uses in one licence."""

import json

import pytest
import respx
from httpx import Response

from actorhub import ActorHub, AsyncActorHub, ValidationError

API = "https://api.actorhub.ai/api/v1"

MULTI = {
    "license_id": "l-9",
    "status": "active",
    "identity": {"id": "i-1", "name": "Dana"},
    "scope": {
        "usage_type": "tv",
        "usage_types": ["tv", "social"],
        "usages": [{"usage_type": "tv", "price_usd": "500.00"}, {"usage_type": "social", "price_usd": "200.00"}],
        "territory": ["WW"],
        "duration_days": 30,
        "exclusivity": False,
    },
    "price_usd": 700.0,
    "wallet_balance_usd": 300.0,
}
SINGLE = {
    **MULTI,
    "license_id": "l-1",
    "price_usd": 500.0,
    "scope": {
        "usage_type": "tv", "usage_types": ["tv"], "usages": [{"usage_type": "tv", "price_usd": "500.00"}],
        "territory": ["WW"], "duration_days": 30, "exclusivity": False,
    },
}
DEAL = {
    "negotiation_id": "n-1", "status": "COUNTERED", "identity": {"id": "i-1", "name": "Dana"},
    "standing_offer": {"by": "SELLER", "price_usd": 700.0, "terms": {"usage_types": ["tv", "social"]}},
    "next_step": "accept_or_counter", "thread": [],
}


@pytest.fixture
def client():
    return ActorHub(api_key="test-api-key-12345")


def _sent(route):
    return json.loads(route.calls.last.request.content)


@respx.mock
def test_several_uses_are_sent_as_a_list_and_come_back_priced(client):
    route = respx.post(f"{API}/agent/license").mock(return_value=Response(201, json=MULTI))
    lic = client.license("i-1", "single_use", usage_types=["tv", "social"], duration_days=30, brand_domain="example.com")
    body = _sent(route)
    assert body["usage_types"] == ["tv", "social"] and "usage_type" not in body
    assert body["brand_domain"] == "example.com" and body["duration_days"] == 30
    assert route.calls.last.request.headers["Idempotency-Key"]
    assert lic.price_usd == 700.0
    assert lic.scope.usage_types == ["tv", "social"]
    assert lic.scope.usages[1] == {"usage_type": "social", "price_usd": "200.00"}
    assert sum(float(u["price_usd"]) for u in lic.scope.usages) == lic.price_usd


@respx.mock
def test_one_use_is_sent_exactly_as_before(client):
    route = respx.post(f"{API}/agent/license").mock(return_value=Response(201, json=SINGLE))
    client.license("i-1", "single_use", "tv", duration_days=30)  # positional, as in 0.6.0
    assert _sent(route) == {
        "identity_id": "i-1", "license_type": "single_use", "usage_type": "tv", "duration_days": 30,
    }
    client.license("i-1", "single_use", usage_type="tv", idempotency_key="order-1")
    assert route.calls.last.request.headers["Idempotency-Key"] == "order-1"
    assert "usage_types" not in _sent(route)


@respx.mock
def test_neither_a_use_nor_a_list_is_refused_before_any_request(client):
    route = respx.post(f"{API}/agent/license").mock(return_value=Response(201, json=SINGLE))
    with pytest.raises(ValidationError):
        client.license("i-1", "single_use")
    with pytest.raises(ValidationError):
        client.license("i-1", "single_use", usage_types=[])
    assert not route.called


@respx.mock
def test_a_response_from_an_older_server_still_parses(client):
    old = {**SINGLE, "scope": {"usage_type": "tv", "territory": ["WW"], "duration_days": 30, "exclusivity": False}}
    respx.post(f"{API}/agent/license").mock(return_value=Response(201, json=old))
    lic = client.license("i-1", "single_use", "tv")
    assert lic.scope.usage_types == [] and lic.scope.usages == []


@respx.mock
def test_a_negotiation_can_ask_for_several_uses(client):
    route = respx.post(f"{API}/agent/negotiations").mock(return_value=Response(201, json=DEAL))
    client.negotiations.open("i-1", 100, usage_types=["tv", "social"], brand_domain="example.com")
    body = _sent(route)
    assert body["usage_types"] == ["tv", "social"] and body["brand_domain"] == "example.com" and body["price_usd"] == 100
    client.negotiations.open("i-1", 100, "social")  # one use, as in 0.6.0
    body = _sent(route)
    assert body["usage_type"] == "social" and "usage_types" not in body and "brand_domain" not in body


@respx.mock
@pytest.mark.asyncio
async def test_the_async_client_does_the_same():
    lic_route = respx.post(f"{API}/agent/license").mock(return_value=Response(201, json=MULTI))
    neg_route = respx.post(f"{API}/agent/negotiations").mock(return_value=Response(201, json=DEAL))
    async with AsyncActorHub(api_key="test-api-key-12345") as c:
        lic = await c.license("i-1", "single_use", usage_types=["tv", "social"])
        await c.negotiations.open("i-1", 100, usage_types=["tv", "social"])
        with pytest.raises(ValidationError):
            await c.license("i-1", "single_use")
    assert _sent(lic_route)["usage_types"] == ["tv", "social"]
    assert _sent(neg_route)["usage_types"] == ["tv", "social"]
    assert lic.scope.usage_types == ["tv", "social"]
