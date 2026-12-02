"""0.7.6: the client hears from the API that a newer SDK exists."""

import logging

import pytest
import respx
from httpx import Response

from actorhub import (
    SDK_VERSION, ActorHub, AsyncActorHub, SdkUpdate, WebhookEvents, PLATFORM_KIT_EVENTS, is_older_version,
)

API = "https://api.actorhub.ai/api/v1"
LICENCE = {
    "license_id": "l-1", "status": "active", "identity": {"id": "i-1", "name": "Dana"},
    "scope": {"usage_type": "tv", "territory": ["WW"], "duration_days": 30, "exclusivity": False},
    "price_usd": 100, "valid_until": "2026-12-29T00:00:00+00:00",
}


def _licence(client):
    return client.license("i-1", license_type="single_use", usage_type="social")


def test_is_older_version():
    assert is_older_version("0.7.5", "0.7.6")
    assert is_older_version("0.7.9", "0.10.0")
    assert not is_older_version("0.7.6", "0.7.6")
    assert not is_older_version("0.7.6", None)
    assert not is_older_version("x", "0.7.6")


@respx.mock
def test_callback_once():
    respx.post(f"{API}/agent/license").mock(return_value=Response(
        201, json=LICENCE, headers={"X-ActorHub-SDK-Latest": "9.0.0", "X-ActorHub-SDK-Minimum": "8.0.0"}))
    seen = []
    client = ActorHub(api_key="k", max_retries=1, on_update_available=seen.append)
    _licence(client)
    _licence(client)
    assert seen == [SdkUpdate(SDK_VERSION, "9.0.0", "8.0.0", True)]


@respx.mock
def test_warns_once_without_callback(caplog):
    respx.post(f"{API}/agent/license").mock(return_value=Response(
        201, json=LICENCE, headers={"X-ActorHub-SDK-Latest": "9.0.0"}))
    client = ActorHub(api_key="k", max_retries=1)
    with caplog.at_level(logging.WARNING, logger="actorhub"):
        _licence(client)
        _licence(client)
    assert len([r for r in caplog.records if r.name == "actorhub"]) == 1


@respx.mock
def test_silent_when_current_and_callback_errors_ignored():
    respx.post(f"{API}/agent/license").mock(return_value=Response(
        201, json=LICENCE, headers={"X-ActorHub-SDK-Latest": SDK_VERSION}))
    called = []
    _licence(ActorHub(api_key="k", max_retries=1, on_update_available=called.append))
    assert called == []

    def boom(_):
        raise RuntimeError("x")

    respx.post(f"{API}/agent/license").mock(return_value=Response(
        201, json=LICENCE, headers={"X-ActorHub-SDK-Latest": "9.0.0"}))
    assert _licence(ActorHub(api_key="k", max_retries=1, on_update_available=boom))


@pytest.mark.asyncio
@respx.mock
async def test_async_callback():
    respx.post(f"{API}/agent/license").mock(return_value=Response(
        201, json=LICENCE, headers={"X-ActorHub-SDK-Latest": "9.0.0"}))
    seen = []
    client = AsyncActorHub(api_key="k", max_retries=1, on_update_available=seen.append)
    await client.license("i-1", license_type="single_use", usage_type="social")
    assert seen and seen[0].latest == "9.0.0" and not seen[0].required


def test_sdk_released_event_name():
    assert WebhookEvents.SDK_RELEASED == "sdk.released"
    assert "sdk.released" in PLATFORM_KIT_EVENTS
