"""0.10.1: one retry policy (full-jitter backoff, configurable, Retry-After on
503 too), field errors from either validation shape, and status-first error
mapping when the body is not JSON."""

from email.utils import format_datetime
from datetime import datetime, timedelta, timezone

import httpx
import pytest
import respx
from httpx import Response

from actorhub import ActorHub, AsyncActorHub, ServerError, ValidationError, InvalidResponseError
from actorhub import client as client_mod
from actorhub.exceptions import RateLimitError

STATUS = "https://api.actorhub.ai/api/v1/consent/status"
OK = {"api_key_id": "k-1", "tier": "free"}


@pytest.fixture(autouse=True)
def no_sleep(monkeypatch):
    waits = []
    monkeypatch.setattr(client_mod.time, "sleep", lambda s: waits.append(s))
    return waits


def test_backoff_is_full_jitter_and_capped():
    exc = ServerError("x", status_code=502)
    for attempt in range(8):
        w = client_mod._backoff(exc, attempt, base=0.5, cap=4.0)
        assert 0 <= w <= min(4.0, 0.5 * 2 ** attempt)


def test_retry_after_wins_and_is_capped():
    assert client_mod._backoff(ServerError("x", retry_after=7), 0) == 7.0
    assert client_mod._backoff(RateLimitError("x", retry_after=600), 0) == client_mod.MAX_RETRY_AFTER


@respx.mock
def test_503_retry_after_is_read_and_honoured(no_sleep):
    respx.get(STATUS).mock(side_effect=[Response(503, headers={"Retry-After": "2"}), Response(200, json=OK)])
    ActorHub(api_key="k").key_status()
    assert no_sleep == [2.0]


@respx.mock
def test_retry_after_as_http_date():
    at = format_datetime(datetime.now(timezone.utc) + timedelta(seconds=5), usegmt=True)
    respx.get(STATUS).mock(return_value=Response(503, headers={"Retry-After": at}))
    with pytest.raises(ServerError) as e:
        ActorHub(api_key="k", max_retries=1).key_status()
    assert 3 <= e.value.retry_after <= 6


@respx.mock
def test_max_retries_one_means_one_attempt():
    route = respx.get(STATUS).mock(return_value=Response(502))
    with pytest.raises(ServerError):
        ActorHub(api_key="k", max_retries=1).key_status()
    assert route.call_count == 1


@respx.mock
def test_transport_error_is_retried_on_safe_calls(no_sleep):
    route = respx.get(STATUS).mock(side_effect=[httpx.ConnectError("down"), Response(200, json=OK)])
    ActorHub(api_key="k", retry_base_delay=0.1, retry_max_delay=0.1).key_status()
    assert route.call_count == 2 and 0 <= no_sleep[0] <= 0.1


@respx.mock
def test_html_502_maps_by_status_with_request_id():
    respx.get(STATUS).mock(
        return_value=Response(502, text="<html>Bad gateway</html>", headers={"X-Request-ID": "req-9"})
    )
    with pytest.raises(ServerError) as e:
        ActorHub(api_key="k", max_retries=1).key_status()
    assert e.value.status_code == 502 and e.value.request_id == "req-9"


@respx.mock
def test_cut_off_json_is_invalid_response_not_data():
    respx.get(STATUS).mock(return_value=Response(200, text='{"tier": "fr'))
    with pytest.raises(InvalidResponseError):
        ActorHub(api_key="k").key_status()


@respx.mock
def test_fastapi_422_gives_field_errors():
    body = {"detail": [{"loc": ["body", "image_url"], "msg": "field required", "type": "missing"}]}
    respx.get(STATUS).mock(return_value=Response(422, json=body))
    with pytest.raises(ValidationError) as e:
        ActorHub(api_key="k").key_status()
    assert e.value.field_errors == {"image_url": "field required"}


@respx.mock
def test_mapping_422_gives_field_errors():
    body = {"error": {"code": "invalid", "message": "bad", "details": {"name": ["too long"]}}}
    respx.get(STATUS).mock(return_value=Response(422, json=body))
    with pytest.raises(ValidationError) as e:
        ActorHub(api_key="k").key_status()
    assert e.value.code == "invalid" and e.value.field_errors == {"name": "too long"}


@respx.mock
async def test_async_uses_the_same_policy(monkeypatch):
    waits = []

    async def fake_sleep(s):
        waits.append(s)

    monkeypatch.setattr(client_mod.asyncio, "sleep", fake_sleep)
    respx.get(STATUS).mock(side_effect=[Response(503, headers={"Retry-After": "1"}), Response(200, json=OK)])
    async with AsyncActorHub(api_key="k") as c:
        await c.key_status()
    assert waits == [1.0]
