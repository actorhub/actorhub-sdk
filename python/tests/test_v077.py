"""0.7.7: shop links. The platform reads and manages its users' shop links;
a store reports an order with its sales key."""

import json

import pytest
import respx
from httpx import Response

from actorhub import ActorHub, AsyncActorHub, PLATFORM_KIT_EVENTS, WebhookEvents, report_shop_link_sale
from actorhub.exceptions import ActorHubError

API = "https://api.actorhub.ai/api/v1"
LINK = {
    "id": "p-1", "license_id": "l-1", "identity_id": "i-1", "state": "live", "product_title": "Boots",
    "product_url": "https://shop.example.com/p", "brand": "Dani", "code": "AB12CD34",
    "tracked_url": "https://api.actorhub.ai/api/v1/promo/r/AB12CD34", "commission_pct": 12, "platform_pct": 2,
    "clicks": 40, "sales": 3, "sales_waiting_for_budget": 0, "sales_usd": 300, "commission_paid_usd": 36,
    "budget_usd": 200, "budget_spent_usd": 42, "budget_remaining_usd": 158, "refund_due_usd": 0,
    "approved_at": "2026-12-02T10:00:00+00:00", "ended_at": None,
}


@respx.mock
def test_list_fund_end():
    route = respx.get(f"{API}/agent/shop-links").mock(return_value=Response(200, json={"shop_links": [LINK]}))
    fund = respx.post(f"{API}/agent/shop-links/p-1/budget").mock(return_value=Response(
        200, json={"checkout_url": "https://pay.example/x", "amount_usd": 200, "amount_ils": 740}))
    respx.post(f"{API}/agent/shop-links/p-1/end").mock(return_value=Response(200, json={**LINK, "state": "ended"}))
    c = ActorHub(api_key="k", max_retries=1)
    links = c.shop_links.list(end_user_ref="u-42")
    assert route.calls.last.request.url.params["end_user_ref"] == "u-42"
    assert links[0].budget_remaining_usd == 158 and links[0].tracked_url.endswith("AB12CD34")
    assert c.shop_links.fund_budget("p-1", 200).checkout_url == "https://pay.example/x"
    assert json.loads(fund.calls.last.request.content) == {"amount_usd": 200}
    assert c.shop_links.end("p-1").state == "ended"


@respx.mock
def test_sales_keys():
    respx.post(f"{API}/agent/shop-links/sales-keys").mock(return_value=Response(201, json={"id": "k-1", "key": "ahsk_x", "hint": "abcd"}))
    respx.put(f"{API}/agent/shop-links/sales-keys/k-1/shopify").mock(return_value=Response(200, json={
        "id": "k-1", "shopify": True, "webhook_url": f"{API}/shop-links/sales/shopify?key_id=k-1", "topic": "orders/paid"}))
    c = ActorHub(api_key="k", max_retries=1)
    assert c.shop_links.sales_keys.create().key == "ahsk_x"
    assert c.shop_links.sales_keys.set_shopify_secret("k-1", "shpss_secret").topic == "orders/paid"


@respx.mock
def test_a_store_reports_with_its_sales_key():
    route = respx.post(f"{API}/shop-links/sales").mock(return_value=Response(200, json={"conversion_id": "c-1", "status": "paid"}))
    out = report_shop_link_sale("ahsk_x", "AB12CD34", 100, "1001")
    req = route.calls.last.request
    assert req.headers["X-ActorHub-Sales-Key"] == "ahsk_x" and "X-API-Key" not in req.headers
    assert json.loads(req.content) == {"code": "AB12CD34", "amount": 100, "currency": "USD", "order_ref": "1001"}
    assert out.status == "paid" and out.test is False


@respx.mock
def test_a_refused_sale_raises():
    respx.post(f"{API}/shop-links/sales").mock(return_value=Response(404, json={"detail": "No shop link of yours has this code."}))
    with pytest.raises(ActorHubError):
        report_shop_link_sale("ahsk_x", "NOPE", 1, "1")


@pytest.mark.asyncio
@respx.mock
async def test_async_list():
    respx.get(f"{API}/agent/shop-links").mock(return_value=Response(200, json={"shop_links": [LINK]}))
    links = await AsyncActorHub(api_key="k", max_retries=1).shop_links.list()
    assert links[0].code == "AB12CD34"


def test_event_names():
    assert WebhookEvents.SALE_ATTRIBUTED == "sale.attributed"
    assert {"promotion.approved", "promotion.declined", "sale.attributed", "promotion.budget_low"} <= set(PLATFORM_KIT_EVENTS)
