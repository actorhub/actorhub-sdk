"""Tests for what 0.7.5 added: end_user_ref on the calls that act for an end user."""

import json
import re
from pathlib import Path

import pytest
import respx
from httpx import Response

import actorhub
from actorhub import SDK_VERSION, ActorHub, AsyncActorHub

API = "https://api.actorhub.ai/api/v1"
LICENCE = {
    "license_id": "l-1", "status": "active", "identity": {"id": "i-1", "name": "Dana"},
    "scope": {"usage_type": "tv", "territory": ["WW"], "duration_days": 30, "exclusivity": False},
    "price_usd": 100, "valid_until": "2026-12-29T00:00:00+00:00",
}
DEAL = {"negotiation_id": "n-1", "identity_id": "i-1", "status": "OPEN", "next_step": "accept_or_counter", "thread": []}
JOB = {"job_id": "j-1", "status": "started"}


def _sent(route):
    return json.loads(route.calls.last.request.content)


def test_version():
    pyproject = (Path(__file__).resolve().parents[1] / "pyproject.toml").read_text(encoding="utf-8")
    declared = re.search(r'^version = "([^"]+)"', pyproject, re.M)
    assert declared and SDK_VERSION == declared.group(1)
    assert actorhub.__version__ == SDK_VERSION


@respx.mock
def test_license_sends_end_user_ref_only_when_given():
    c = ActorHub(api_key="test-api-key-12345")
    route = respx.post(f"{API}/agent/license").mock(return_value=Response(201, json=LICENCE))
    c.license("i-1", "single_use", "tv", end_user_ref="buyer-7")
    assert _sent(route)["end_user_ref"] == "buyer-7"
    c.license("i-1", "single_use", "tv")
    assert "end_user_ref" not in _sent(route)


@respx.mock
def test_negotiation_and_creations_send_end_user_ref():
    c = ActorHub(api_key="test-api-key-12345")
    neg = respx.post(f"{API}/agent/negotiations").mock(return_value=Response(201, json=DEAL))
    c.negotiations.open("i-1", 100, end_user_ref="buyer-7")
    assert _sent(neg)["end_user_ref"] == "buyer-7"
    img = respx.post(f"{API}/agent/create/image").mock(return_value=Response(202, json=JOB))
    c.create_image("a cup", end_user_ref="buyer-7")
    assert _sent(img)["end_user_ref"] == "buyer-7"
    vid = respx.post(f"{API}/agent/create/talent-video").mock(return_value=Response(202, json=JOB))
    c.create_talent_video("i-1", "hi", end_user_ref="buyer-7")
    assert _sent(vid)["end_user_ref"] == "buyer-7"
    ad = respx.post(f"{API}/agent/create/ad").mock(return_value=Response(202, json=JOB))
    c.create_ad("https://x.test/p.png", end_user_ref="buyer-7")
    assert _sent(ad)["end_user_ref"] == "buyer-7"
    c.create_ad("https://x.test/p.png")
    assert "end_user_ref" not in _sent(ad)


@pytest.mark.asyncio
@respx.mock
async def test_async_client_sends_end_user_ref():
    c = AsyncActorHub(api_key="test-api-key-12345")
    lic = respx.post(f"{API}/agent/license").mock(return_value=Response(201, json=LICENCE))
    await c.license("i-1", "single_use", "tv", end_user_ref="buyer-7")
    assert _sent(lic)["end_user_ref"] == "buyer-7"
    neg = respx.post(f"{API}/agent/negotiations").mock(return_value=Response(201, json=DEAL))
    await c.negotiations.open("i-1", 100, end_user_ref="buyer-7")
    assert _sent(neg)["end_user_ref"] == "buyer-7"
    img = respx.post(f"{API}/agent/create/image").mock(return_value=Response(202, json=JOB))
    await c.create_image("a cup", end_user_ref="buyer-7")
    assert _sent(img)["end_user_ref"] == "buyer-7"
