"""
Tests for ActorHub Python SDK.
"""

import json

import pytest
import respx
from httpx import Response

from actorhub import (
    ActorHub,
    AsyncActorHub,
    VerifyResponse,
    ConsentCheckResponse,
    AuthenticationError,
    PaymentRequiredError,
    PermissionDeniedError,
    RateLimitError,
    ServerError,
    InvalidResponseError,
    ValidationError,
    NotFoundError,
)


@pytest.fixture
def api_key():
    return "test-api-key-12345"


@pytest.fixture
def client(api_key):
    return ActorHub(api_key=api_key)


class TestActorHubSync:
    """Tests for synchronous ActorHub client."""

    @respx.mock
    def test_verify_with_url(self, client):
        """Test verify endpoint with image URL."""
        mock_response = {
            "protected": True,
            "faces_detected": 1,
            "identities": [
                {
                    "protected": True,
                    "identity_id": "123e4567-e89b-12d3-a456-426614174000",
                    "similarity_score": 0.95,
                    "display_name": "Test Actor",
                    "license_required": True,
                    "blocked_categories": [],
                    "license_options": [],
                }
            ],
            "response_time_ms": 150,
            "request_id": "req-123",
        }

        respx.post("https://api.actorhub.ai/api/v1/identity/verify").mock(
            return_value=Response(200, json=mock_response)
        )

        result = client.verify(image_url="https://example.com/image.jpg")

        assert isinstance(result, VerifyResponse)
        assert result.protected is True
        assert result.faces_detected == 1
        assert len(result.identities) == 1
        assert result.identities[0].display_name == "Test Actor"

    @respx.mock
    def test_verify_not_protected(self, client):
        """Test verify endpoint when no protected identities found."""
        mock_response = {
            "protected": False,
            "faces_detected": 1,
            "identities": [],
            "response_time_ms": 80,
            "request_id": "req-456",
        }

        respx.post("https://api.actorhub.ai/api/v1/identity/verify").mock(
            return_value=Response(200, json=mock_response)
        )

        result = client.verify(image_url="https://example.com/unknown.jpg")

        assert result.protected is False
        assert result.faces_detected == 1
        assert len(result.identities) == 0

    def test_verify_validation_error(self, client):
        """Test verify raises ValidationError when no image provided."""
        with pytest.raises(ValidationError) as exc_info:
            client.verify()

        assert "Must provide" in str(exc_info.value)

    @respx.mock
    def test_authentication_error(self, client):
        """Test handling of authentication errors."""
        respx.post("https://api.actorhub.ai/api/v1/identity/verify").mock(
            return_value=Response(401, json={"detail": "Invalid API key"})
        )

        with pytest.raises(AuthenticationError):
            client.verify(image_url="https://example.com/image.jpg")

    @respx.mock
    def test_rate_limit_error(self, api_key):
        """Test handling of rate limit errors."""
        client = ActorHub(api_key=api_key, max_retries=1)
        respx.post("https://api.actorhub.ai/api/v1/identity/verify").mock(
            return_value=Response(
                429,
                json={"detail": "Rate limit exceeded"},
                headers={"Retry-After": "60"},
            )
        )

        with pytest.raises(RateLimitError) as exc_info:
            client.verify(image_url="https://example.com/image.jpg")

        assert exc_info.value.retry_after == 60

    @respx.mock
    def test_check_consent(self, client):
        """Test consent check endpoint."""
        mock_response = {
            "request_id": "req-789",
            "protected": True,
            "faces_detected": 1,
            "faces": [
                {
                    "protected": True,
                    "identity_id": "123e4567-e89b-12d3-a456-426614174000",
                    "similarity_score": 0.92,
                    "consent": {
                        "commercial_use": True,
                        "ai_training": False,
                        "video_generation": True,
                        "deepfake": False,
                    },
                    "restrictions": {
                        "blocked_categories": ["adult"],
                        "blocked_regions": [],
                        "blocked_brands": [],
                    },
                    "license": {
                        "available": True,
                        "url": "https://actorhub.ai/license/123",
                        "pricing": {"standard": 99.99},
                    },
                }
            ],
            "response_time_ms": 200,
            "rate_limit_remaining": 950,
        }

        respx.post("https://api.actorhub.ai/api/v1/consent/check").mock(
            return_value=Response(200, json=mock_response)
        )

        result = client.check_consent(
            image_url="https://example.com/face.jpg",
            platform="runway",
            intended_use="video",
        )

        assert isinstance(result, ConsentCheckResponse)
        assert result.protected is True
        assert result.faces[0].consent.video_generation is True
        assert result.faces[0].consent.deepfake is False

    @respx.mock
    def test_list_marketplace(self, client):
        """Test marketplace listing endpoint."""
        mock_response = [
            {
                "id": "listing-1",
                "identity_id": "identity-1",
                "title": "Professional Actor",
                "description": "Experienced film actor",
                "category": "ACTOR",
                "tags": ["film", "drama"],
                "base_price_usd": 99.99,
                "display_name": "John Actor",
                "featured": True,
                "view_count": 1000,
                "license_count": 50,
            }
        ]

        respx.get("https://api.actorhub.ai/api/v1/marketplace/listings").mock(
            return_value=Response(200, json=mock_response)
        )

        results = client.list_marketplace(category="ACTOR", limit=10)

        assert len(results) == 1
        assert results[0].title == "Professional Actor"
        assert results[0].base_price_usd == 99.99

    @respx.mock
    def test_non_json_2xx_raises_invalid_response(self, client):
        respx.get("https://api.actorhub.ai/api/v1/agent/creations/job-1").mock(
            return_value=Response(200, text="<html>gateway</html>", headers={"X-Request-ID": "req-1"})
        )
        with pytest.raises(InvalidResponseError) as exc_info:
            client.get_creation("job-1")
        assert exc_info.value.code == "invalid_response"
        assert exc_info.value.request_id == "req-1"

    @respx.mock
    def test_non_json_5xx_is_still_a_server_error(self, client):
        respx.get("https://api.actorhub.ai/api/v1/agent/creations/job-1").mock(
            return_value=Response(502, text="<html>bad gateway</html>")
        )
        with pytest.raises(ServerError):
            ActorHub(api_key="k", max_retries=1).get_creation("job-1")

    @respx.mock
    def test_retry_after_as_http_date(self, client):
        from email.utils import format_datetime
        from datetime import datetime, timedelta, timezone

        at = format_datetime(datetime.now(timezone.utc) + timedelta(seconds=120), usegmt=True)
        respx.get("https://api.actorhub.ai/api/v1/agent/creations/job-1").mock(
            return_value=Response(429, json={"detail": "slow down"}, headers={"Retry-After": at})
        )
        with pytest.raises(RateLimitError) as exc_info:
            ActorHub(api_key="k", max_retries=1).get_creation("job-1")
        assert 100 < (exc_info.value.retry_after or 0) <= 120

    @respx.mock
    def test_not_found_error(self, client):
        """Test handling of not found errors (standard error body)."""
        respx.get("https://api.actorhub.ai/api/v1/agent/creations/nope").mock(
            return_value=Response(
                404,
                json={"success": False, "error": {"code": "not_found", "message": "No such job", "details": None}},
            )
        )

        with pytest.raises(NotFoundError) as exc_info:
            client.get_creation("nope")
        assert exc_info.value.code == "not_found"
        assert exc_info.value.message == "No such job"


IDENTITY = "123e4567-e89b-12d3-a456-426614174000"
API = "https://api.actorhub.ai/api/v1"


class TestPlatformFlow:
    """listTalent -> quote -> license -> create -> deliver -> verify."""

    @respx.mock
    def test_list_talent(self, client):
        route = respx.get(f"{API}/marketplace/identities").mock(
            return_value=Response(200, json={
                "identities": [{"id": IDENTITY, "name": "Dana", "display_name": "Dana", "status": "VERIFIED"}],
                "page": 1, "limit": 20, "total": 1,
            })
        )
        res = client.list_talent(query="chef")
        assert res.identities[0].display_name == "Dana"
        assert route.calls[0].request.url.params["query"] == "chef"

    @respx.mock
    def test_quote_defaults_territory(self, client):
        route = respx.post(f"{API}/pricing/quote").mock(
            return_value=Response(200, json={"match": True, "final_price_usd": "120.00", "currency": "USD"})
        )
        q = client.quote(IDENTITY, "month", 1, "social")
        assert q.match is True
        assert float(q.final_price_usd) == 120.0
        sent = json.loads(route.calls[0].request.content)
        assert sent["territory"] == ["WW"]
        assert sent["duration_unit"] == "month"

    @respx.mock
    def test_license_sends_idempotency_key_and_402(self, client):
        route = respx.post(f"{API}/agent/license").mock(
            return_value=Response(
                402,
                json={"success": False, "error": {"code": "insufficient_credits", "message": "Top up", "details": None}},
            )
        )
        with pytest.raises(PaymentRequiredError):
            client.license(IDENTITY, "single_use", "social", duration_days=30)
        assert route.calls[0].request.headers.get("Idempotency-Key")
        body = json.loads(route.calls[0].request.content)
        assert body["duration_days"] == 30

    @respx.mock
    def test_create_talent_video_not_retried_and_code(self, client):
        route = respx.post(f"{API}/agent/create/talent-video").mock(
            return_value=Response(
                403,
                json={"success": False, "error": {"code": "licence_required", "message": "License first", "details": None}},
            )
        )
        with pytest.raises(PermissionDeniedError) as exc_info:
            client.create_talent_video(IDENTITY, "Holds the mug")
        assert exc_info.value.code == "licence_required"
        assert route.call_count == 1

    @respx.mock
    def test_creation_5xx_is_not_retried(self, client):
        route = respx.post(f"{API}/agent/create/image").mock(return_value=Response(502, json={}))
        with pytest.raises(ServerError):
            client.create_image("a mug")
        assert route.call_count == 1

    @respx.mock
    def test_wait_for_creation(self, client):
        respx.get(f"{API}/agent/creations/job-1").mock(
            side_effect=[
                Response(200, json={"job_id": "job-1", "status": "PROCESSING"}),
                Response(200, json={"job_id": "job-1", "status": "COMPLETED",
                                    "result_url": "https://cdn.example/v.mp4", "credits_charged": 40}),
            ]
        )
        done = client.wait_for_creation("job-1", interval=0.01, timeout=5)
        assert done.status == "COMPLETED"
        assert done.result_url == "https://cdn.example/v.mp4"

    @respx.mock
    def test_deliver_and_verify_license(self, client):
        respx.post(f"{API}/agent/license/lic-1/deliverable").mock(
            return_value=Response(201, json={
                "deliverable_id": "d-1", "identity_id": IDENTITY, "license_id": "lic-1",
                "status": "delivered", "allowed_platforms": [],
            })
        )
        respx.get(f"{API}/marketplace/licenses/lic-1/verify").mock(
            return_value=Response(200, json={"id": "lic-1", "is_valid": True, "status": "active"})
        )
        assert client.deliver("lic-1", "https://cdn.example/v.mp4").status == "delivered"
        assert client.verify_license("lic-1").is_valid is True

    @respx.mock
    def test_webhooks_crud(self, client):
        hook = {
            "id": "w-1", "url": "https://example.com/hook", "events": ["consent_revoked"],
            "secret": "s", "active": True, "created_at": "2026-11-10T00:00:00Z",
            "updated_at": "2026-11-10T00:00:00Z",
        }
        respx.post(f"{API}/webhooks/subscriptions").mock(return_value=Response(201, json=hook))
        respx.get(f"{API}/webhooks/subscriptions").mock(
            return_value=Response(200, json={"items": [hook], "total": 1, "page": 1, "page_size": 20})
        )
        respx.delete(f"{API}/webhooks/subscriptions/w-1").mock(return_value=Response(204))
        created = client.webhooks.create("https://example.com/hook", ["consent_revoked"])
        assert created.secret == "s"
        assert client.webhooks.list().total == 1
        client.webhooks.delete("w-1")


class TestActorHubAsync:
    """Tests for asynchronous ActorHub client."""

    @pytest.fixture
    def async_client(self, api_key):
        return AsyncActorHub(api_key=api_key)

    @respx.mock
    @pytest.mark.asyncio
    async def test_async_verify(self, async_client):
        """Test async verify endpoint."""
        mock_response = {
            "protected": False,
            "faces_detected": 0,
            "identities": [],
            "response_time_ms": 50,
            "request_id": "req-async-123",
        }

        respx.post("https://api.actorhub.ai/api/v1/identity/verify").mock(
            return_value=Response(200, json=mock_response)
        )

        result = await async_client.verify(image_url="https://example.com/image.jpg")

        assert isinstance(result, VerifyResponse)
        assert result.protected is False

        await async_client.close()

    @respx.mock
    @pytest.mark.asyncio
    async def test_async_context_manager(self, api_key):
        """Test async client as context manager."""
        mock_response = {
            "protected": True,
            "faces_detected": 1,
            "identities": [],
            "response_time_ms": 100,
            "request_id": "req-ctx-123",
        }

        respx.post("https://api.actorhub.ai/api/v1/identity/verify").mock(
            return_value=Response(200, json=mock_response)
        )

        async with AsyncActorHub(api_key=api_key) as client:
            result = await client.verify(image_url="https://example.com/image.jpg")
            assert result.protected is True


class TestClientConfiguration:
    """Tests for client configuration."""

    def test_custom_base_url(self, api_key):
        """Test custom base URL configuration."""
        client = ActorHub(
            api_key=api_key,
            base_url="https://custom.actorhub.ai",
        )
        assert client.base_url == "https://custom.actorhub.ai"

    def test_custom_timeout(self, api_key):
        """Test custom timeout configuration."""
        client = ActorHub(api_key=api_key, timeout=60.0)
        assert client.timeout == 60.0

    def test_context_manager(self, api_key):
        """Test sync client as context manager."""
        with ActorHub(api_key=api_key) as client:
            assert client.api_key == api_key
