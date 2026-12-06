"""Tests for what 0.7.1 added: X-ActorHub-Signature-V2 verification.

The server (apps/api/app/services/webhook_delivery.py, generate_signature_v2)
sends ``t=<unix seconds>,v1=<hex>``, v1 = HMAC-SHA256(secret, "<t>.<body>").
"""

import hashlib
import hmac
import time

import pytest

import actorhub
from actorhub import (
    SDK_VERSION,
    WEBHOOK_SIGNATURE_V2_HEADER,
    EmbedSession,
    EmbedTheme,
    WebhookVerificationError,
    construct_webhook_event_v2,
    is_older_version,
    verify_webhook_v2,
)
from actorhub.webhooks import WEBHOOK_V2_TOLERANCE_SECONDS

# The test vector printed on the partner docs page.
SECRET = "whsec_test_example_do_not_use"
T = 1767225600
BODY = '{"id":"evt_test_0001","type":"license.created","data":{"license_id":"3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b"}}'
V1 = "07ddf11159757b571703a32b66e6736774bd1576a8f1900732085918759c2994"
HEADER = f"t={T},v1={V1}"


def test_version():
    assert not is_older_version(SDK_VERSION, "0.7.1")  # by number: "0.10.0" < "0.7.1" as strings
    assert actorhub.__version__ == SDK_VERSION


def test_expected_hmac_of_the_vector():
    assert hmac.new(SECRET.encode(), f"{T}.{BODY}".encode(), hashlib.sha256).hexdigest() == V1


def test_verifies_at_t():
    assert verify_webhook_v2(BODY, HEADER, SECRET, now=T) is True
    assert verify_webhook_v2(BODY.encode("utf-8"), HEADER, SECRET, now=T) is True


def test_tolerance_is_300_seconds():
    assert WEBHOOK_V2_TOLERANCE_SECONDS == 300
    assert verify_webhook_v2(BODY, HEADER, SECRET, now=T + 300) is True
    assert verify_webhook_v2(BODY, HEADER, SECRET, now=T - 300) is True
    assert verify_webhook_v2(BODY, HEADER, SECRET, now=T + 301) is False
    assert verify_webhook_v2(BODY, HEADER, SECRET, now=T - 301) is False


def test_custom_tolerance():
    assert verify_webhook_v2(BODY, HEADER, SECRET, now=T + 301, tolerance_seconds=600) is True
    assert verify_webhook_v2(BODY, HEADER, SECRET, now=T + 61, tolerance_seconds=60) is False


def test_changed_body_fails():
    assert verify_webhook_v2(BODY.replace("0001", "0002"), HEADER, SECRET, now=T) is False
    assert verify_webhook_v2(BODY + " ", HEADER, SECRET, now=T) is False


@pytest.mark.parametrize(
    "header",
    [
        f"t={T + 600},v1={V1}",  # the same v1 with a fresher time
        f"sha256={V1}",
        f"t={T}",
        f"v1={V1}",
        f"t=abc,v1={V1}",
        f"t={T},v1=zz",
        "",
        None,
    ],
)
def test_bad_headers_fail(header):
    now = T + 600 if header and header.startswith(f"t={T + 600}") else T
    assert verify_webhook_v2(BODY, header, SECRET, now=now) is False


def test_other_secret_fails():
    assert verify_webhook_v2(BODY, HEADER, "whsec_other", now=T) is False
    assert verify_webhook_v2(BODY, HEADER, "", now=T) is False


def test_whitespace_and_upper_case():
    assert verify_webhook_v2(BODY, f" t={T} , v1={V1.upper()} ", SECRET, now=T) is True


def test_system_clock_by_default():
    now = int(time.time())
    v1 = hmac.new(SECRET.encode(), f"{now}.{BODY}".encode(), hashlib.sha256).hexdigest()
    assert verify_webhook_v2(BODY, f"t={now},v1={v1}", SECRET) is True
    assert verify_webhook_v2(BODY, HEADER, SECRET) is False


def test_construct_event_reads_header_in_any_case():
    event = construct_webhook_event_v2(BODY, {"x-actorhub-signature-v2": HEADER}, SECRET, now=T)
    assert event["id"] == "evt_test_0001"
    assert event["type"] == "license.created"


def test_construct_event_raises():
    h = {WEBHOOK_SIGNATURE_V2_HEADER: HEADER}
    with pytest.raises(WebhookVerificationError):
        construct_webhook_event_v2(BODY, h, SECRET, now=T + 301)
    with pytest.raises(WebhookVerificationError):
        construct_webhook_event_v2(BODY + "x", h, SECRET, now=T)
    with pytest.raises(WebhookVerificationError):
        construct_webhook_event_v2(BODY, {}, SECRET, now=T)


def test_agency_signup_is_a_client_screen():
    assert "agency_signup" in actorhub.CLIENT_SCREENS


def test_identity_deleted_event_name():
    assert actorhub.WebhookEvents.IDENTITY_DELETED == "identity_deleted"


def test_models_carry_test_mode_and_brand_name():
    s = EmbedSession(url="https://actorhub.ai/embed/platform?p=x#t=y", expires_at=1, test_mode=True)
    assert s.test_mode is True
    assert EmbedSession(url="u").test_mode is None
    assert EmbedTheme(brand_name="Acme").brand_name == "Acme"
