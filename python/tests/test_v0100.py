"""0.10.0: the account's delivery log across subscriptions, negotiations a
page at a time, and the wallet top-up amount in the body."""

import json

import pytest
import respx
from httpx import Response

from actorhub import ActorHub, AsyncActorHub, PaymentRequiredError, WebhookDeliveryLog

API = "https://api.actorhub.ai/api/v1"

LOG_ROW = {
    "delivery_id": "d-1",
    "event_id": "evt_1",
    "event_type": "license.created",
    "subscription_id": "w-1",
    "attempt": 2,
    "status": "failed",
    "http_status": 500,
    "response_body_snippet": "oops",
    "latency_ms": 120,
    "error": "HTTP 500",
    "created_at": "2026-12-06T10:00:00Z",
    "next_retry_at": None,
    "test": False,
}


def _row(nid: str) -> dict:
    return {
        "negotiation_id": nid,
        "identity_id": "i-1",
        "status": "OPEN",
        "standing_price_usd": None,
        "license_id": None,
        "created_at": None,
    }


def client() -> ActorHub:
    return ActorHub(api_key="k", max_retries=1)


@respx.mock
def test_all_deliveries_reads_the_account_log_with_its_filters():
    route = respx.get(f"{API}/webhooks/deliveries").mock(
        return_value=Response(200, json={"items": [LOG_ROW], "limit": 10})
    )
    log = client().webhooks.all_deliveries(limit=10, status="failed", event_id="evt_1", subscription_id="w-1")
    assert isinstance(log, WebhookDeliveryLog) and log.limit == 10
    item = log.items[0]
    assert (item.delivery_id, item.subscription_id, item.http_status, item.response_body_snippet) == (
        "d-1", "w-1", 500, "oops",
    )
    assert dict(route.calls[0].request.url.params) == {
        "limit": "10", "status": "failed", "event_id": "evt_1", "subscription_id": "w-1",
    }


@respx.mock
def test_all_deliveries_sends_only_the_limit_without_filters():
    route = respx.get(f"{API}/webhooks/deliveries").mock(return_value=Response(200, json={"items": [], "limit": 50}))
    assert client().webhooks.all_deliveries().items == []
    assert dict(route.calls[0].request.url.params) == {"limit": "50"}


@respx.mock
async def test_all_deliveries_async():
    respx.get(f"{API}/webhooks/deliveries").mock(return_value=Response(200, json={"items": [LOG_ROW], "limit": 50}))
    async with AsyncActorHub(api_key="k", max_retries=1) as c:
        log = await c.webhooks.all_deliveries(status="failed")
    assert log.items[0].event_id == "evt_1"


def _paged(request):
    if request.url.params.get("cursor") == "c-1":
        return Response(200, json={"negotiations": [_row("n-3")], "next_cursor": None})
    return Response(200, json={"negotiations": [_row("n-1"), _row("n-2")], "next_cursor": "c-1"})


@respx.mock
def test_negotiations_list_walks_the_pages_by_cursor():
    route = respx.get(f"{API}/agent/negotiations").mock(side_effect=_paged)
    ids, cursor = [], None
    while True:
        page = client().negotiations.list(limit=2, cursor=cursor)
        ids += [n.negotiation_id for n in page.negotiations]
        cursor = page.next_cursor
        if cursor is None:
            break
    assert ids == ["n-1", "n-2", "n-3"]
    assert [dict(c.request.url.params) for c in route.calls] == [{"limit": "2"}, {"limit": "2", "cursor": "c-1"}]


@respx.mock
def test_negotiations_list_default_is_the_first_50():
    route = respx.get(f"{API}/agent/negotiations").mock(
        return_value=Response(200, json={"negotiations": [], "next_cursor": None})
    )
    assert client().negotiations.list().next_cursor is None
    assert dict(route.calls[0].request.url.params) == {"limit": "50"}


@respx.mock
async def test_negotiations_list_async_pages():
    respx.get(f"{API}/agent/negotiations").mock(side_effect=_paged)
    async with AsyncActorHub(api_key="k", max_retries=1) as c:
        page = await c.negotiations.list(limit=2)
        nxt = await c.negotiations.list(limit=2, cursor=page.next_cursor)
    assert [n.negotiation_id for n in page.negotiations + nxt.negotiations] == ["n-1", "n-2", "n-3"]


@respx.mock
def test_accept_the_wallet_cannot_cover_is_payment_required_with_its_code():
    respx.post(f"{API}/agent/negotiations/n-1/accept").mock(return_value=Response(402, json={
        "success": False,
        "error": {
            "code": "insufficient_credits",
            "message": "Top up the platform wallet, then accept again.",
            "details": {"required_usd": 400.0, "balance_usd": 10.0},
        },
    }))
    with pytest.raises(PaymentRequiredError) as e:
        client().negotiations.accept("n-1")
    assert e.value.code == "insufficient_credits"


TOPUP = {"checkout_url": "https://pay.example/x", "amount_usd": 100, "amount_ils": 370, "sale_id": "s-1"}


@respx.mock
def test_top_up_sends_the_amount_in_the_body():
    route = respx.post(f"{API}/agent/wallet/topup").mock(return_value=Response(201, json=TOPUP))
    assert client().top_up_wallet(100).checkout_url == "https://pay.example/x"
    request = route.calls[0].request
    assert json.loads(request.content) == {"amount_usd": 100}
    assert not request.url.params


@respx.mock
async def test_top_up_async_sends_the_amount_in_the_body():
    route = respx.post(f"{API}/agent/wallet/topup").mock(return_value=Response(201, json=TOPUP))
    async with AsyncActorHub(api_key="k", max_retries=1) as c:
        await c.top_up_wallet(100)
    assert json.loads(route.calls[0].request.content) == {"amount_usd": 100}
