"""0.8.0: what integrating from the repository alone turned up. Flat error
bodies keep their code, 409 has a class, a refused sale carries its code, a
test event can be of a chosen type, and a licence says when it is a test."""

import json

import pytest
import respx
from httpx import Response

import actorhub
from actorhub import (
    PLATFORM_KIT_EVENTS,
    ActorHub,
    ConflictError,
    PermissionDeniedError,
    RateLimitError,
    report_shop_link_sale,
)
from actorhub.exceptions import ActorHubError

API = "https://api.actorhub.ai/api/v1"


def client() -> ActorHub:
    return ActorHub(api_key="k", max_retries=1)


@respx.mock
def test_a_flat_rate_limit_body_keeps_its_code():
    respx.get(f"{API}/agent/licenses").mock(return_value=Response(
        429, json={"error": "rate_limit_exceeded", "message": "Slow down.", "retry_after": 30}))
    with pytest.raises(RateLimitError) as e:
        client().licenses.list()
    assert e.value.code == "rate_limit_exceeded" and str(e.value).startswith("Slow down.")


@respx.mock
def test_a_flat_403_body_keeps_its_code():
    respx.get(f"{API}/agent/licenses").mock(return_value=Response(
        403, json={"error": "csrf_validation_failed", "message": "No."}))
    with pytest.raises(PermissionDeniedError) as e:
        client().licenses.list()
    assert e.value.code == "csrf_validation_failed"


@respx.mock
def test_409_is_a_conflict_with_demo_mode_as_its_code():
    respx.post(f"{API}/agent/revenue/payouts").mock(return_value=Response(
        409, json={"success": False, "error": {"code": "demo_mode", "message": "Demo mode."}}))
    with pytest.raises(ConflictError) as e:
        client().revenue.request_payout()
    assert e.value.status_code == 409 and e.value.code == "demo_mode"


@respx.mock
def test_a_refused_sale_names_its_code():
    respx.post(f"{API}/shop-links/sales").mock(return_value=Response(
        404, json={"success": False, "error": {"code": "unknown_code", "message": "No shop link of yours has this code."}}))
    with pytest.raises(ActorHubError) as e:
        report_shop_link_sale("ahsk_x", "NOPE", 1, "1")
    assert e.value.code == "unknown_code"


@respx.mock
def test_a_test_key_reports_a_test_sale():
    respx.post(f"{API}/agent/shop-links/sales-keys").mock(return_value=Response(201, json={
        "id": "k-1", "key": "ahsk_test_abc", "hint": "_abc", "test": True, "sample_code": "TESTLINK"}))
    respx.post(f"{API}/shop-links/sales").mock(return_value=Response(
        200, json={"conversion_id": "c-1", "status": "paid", "test": True}))
    key = client().shop_links.sales_keys.create()
    assert key.test is True and key.sample_code == "TESTLINK"
    sale = report_shop_link_sale(key.key or "", key.sample_code or "", 80, "1001")
    assert sale.status == "paid" and sale.test is True and sale.duplicate is False


@respx.mock
def test_a_test_event_of_a_chosen_type():
    route = respx.post(f"{API}/webhooks/subscriptions/w-1/test").mock(
        return_value=Response(200, json={"success": True, "status_code": 200}))
    client().webhooks.test("w-1", event_type="payment.completed")
    assert json.loads(route.calls.last.request.content) == {"event_type": "payment.completed"}


@respx.mock
def test_a_demo_licence_reads_as_a_test():
    respx.get(f"{API}/agent/licenses/l-1").mock(return_value=Response(
        200, json={"id": "l-1", "status": "test", "test": True, "territory": []}))
    licence = client().licenses.get("l-1")
    assert licence.test is True and licence.status == "test"


def test_what_the_package_exports():
    assert actorhub.SDK_VERSION == actorhub.__version__ and "SDK_VERSION" in actorhub.__all__
    assert {"identity.created", "identity.verified"} <= set(PLATFORM_KIT_EVENTS)
