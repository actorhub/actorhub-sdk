"""
Custom exceptions for ActorHub SDK.
"""

from typing import Optional, Dict, Any


class ActorHubError(Exception):
    """Base exception for ActorHub SDK errors.

    ``code`` carries the API's machine-readable error code when it sends one.
    Codes from the creation routes: invalid, insufficient_credits,
    licence_required, commercial_off, video_closed, not_found, daily_limit, busy.
    """

    def __init__(
        self,
        message: str,
        status_code: Optional[int] = None,
        response_data: Optional[Dict[str, Any]] = None,
        request_id: Optional[str] = None,
        code: Optional[str] = None,
    ):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.response_data = response_data or {}
        self.request_id = request_id
        self.code = code

    def __str__(self) -> str:
        parts = [self.message]
        if self.code:
            parts.append(f"[{self.code}]")
        if self.status_code:
            parts.append(f"(HTTP {self.status_code})")
        if self.request_id:
            parts.append(f"[Request ID: {self.request_id}]")
        return " ".join(parts)


class AuthenticationError(ActorHubError):
    """Raised when API key is invalid or missing."""

    def __init__(
        self,
        message: str = "Invalid or missing API key",
        **kwargs: Any,
    ):
        kwargs.pop("status_code", None)
        super().__init__(message, status_code=401, **kwargs)


class PaymentRequiredError(ActorHubError):
    """HTTP 402: the platform wallet or the credit balance is too low."""

    def __init__(self, message: str = "Insufficient balance", **kwargs: Any):
        kwargs.pop("status_code", None)
        super().__init__(message, status_code=402, **kwargs)


class PermissionDeniedError(ActorHubError):
    """HTTP 403, e.g. no active licence (licence_required) or commercial use off."""

    def __init__(self, message: str = "Permission denied", **kwargs: Any):
        kwargs.pop("status_code", None)
        super().__init__(message, status_code=403, **kwargs)


class ConflictError(ActorHubError):
    """HTTP 409: valid, but not possible in the account's present state. In
    test mode the code is ``demo_mode`` (the call would have charged, issued
    or sent something real): expected, do not retry."""

    def __init__(self, message: str = "Conflict", **kwargs: Any):
        kwargs.pop("status_code", None)
        super().__init__(message, status_code=409, **kwargs)


class RateLimitError(ActorHubError):
    """Raised when rate limit is exceeded (also daily_limit and busy)."""

    def __init__(
        self,
        message: str = "Rate limit exceeded",
        retry_after: Optional[int] = None,
        **kwargs: Any,
    ):
        kwargs.pop("status_code", None)
        super().__init__(message, status_code=429, **kwargs)
        self.retry_after = retry_after


def _field_errors(errors: Any) -> Dict[str, str]:
    """{field: message} from either error shape the API sends: a mapping, or
    FastAPI's list of {"loc": [...], "msg": "..."}. Body/query prefixes are
    dropped, so the key is the field name a caller passed."""
    out: Dict[str, str] = {}
    if isinstance(errors, dict):
        for key, value in errors.items():
            if isinstance(value, list):
                value = "; ".join(str(v) for v in value)
            out[str(key)] = str(value)
    elif isinstance(errors, list):
        for item in errors:
            if not isinstance(item, dict):
                continue
            loc = [str(p) for p in item.get("loc") or [] if p not in ("body", "query", "path")]
            out[".".join(loc) or "_"] = str(item.get("msg") or item.get("message") or "invalid")
    return out


class ValidationError(ActorHubError):
    """Raised when request validation fails."""

    def __init__(
        self,
        message: str = "Validation error",
        errors: Optional[Any] = None,
        **kwargs: Any,
    ):
        status_code = kwargs.pop("status_code", None) or 422
        super().__init__(message, status_code=status_code, **kwargs)
        self.errors = errors or {}
        self.field_errors: Dict[str, str] = _field_errors(self.errors)


class NotFoundError(ActorHubError):
    """Raised when requested resource is not found."""

    def __init__(
        self,
        message: str = "Resource not found",
        **kwargs: Any,
    ):
        kwargs.pop("status_code", None)
        super().__init__(message, status_code=404, **kwargs)


class ServerError(ActorHubError):
    """Raised when server returns 5xx error. ``retry_after`` is set when a 503
    says how long to wait."""

    def __init__(
        self,
        message: str = "Server error",
        retry_after: Optional[int] = None,
        **kwargs: Any,
    ):
        super().__init__(message, **kwargs)
        self.retry_after = retry_after


class InvalidResponseError(ActorHubError):
    """A 2xx answer whose body is not JSON (a proxy or gateway page, a cut-off
    body). Raised instead of returning an empty dict that would read as data."""

    def __init__(self, message: str = "The API answered with a body that is not JSON", **kwargs: Any):
        super().__init__(message, code="invalid_response", **kwargs)


class CreationTimeoutError(ActorHubError):
    """Raised by wait_for_creation when the job does not finish in time."""

    def __init__(self, job_id: str, timeout: float):
        super().__init__(
            f"Creation {job_id} did not finish within {timeout} seconds", code="timeout"
        )
        self.job_id = job_id
