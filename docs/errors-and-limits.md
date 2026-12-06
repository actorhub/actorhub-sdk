# Errors and limits

SDK 0.10.0, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

Errors come back as JSON with a stable `code` you can branch on and a human message. Branch on the code, never on the message text.

```json
{
  "success": false,
  "error": {
    "code": "region_blocked",
    "message": "This person does not license use in: IL.",
    "details": null
  }
}
```

## Errors

| Status | Code | Meaning | What to do |
|---|---|---|---|
| 400 | `invalid` | A value in the request is wrong. The message says which. | Fix the request. Do not retry it unchanged. |
| 400 | `VALIDATION_ERROR` | The generic 400: the route refused the request and did not name its own code. | Read error.message and fix the request. |
| 401 | `UNAUTHORIZED` | The API key is missing, unknown, revoked or expired, or its account is inactive. | Check the X-API-Key header and the key itself. |
| 402 | `insufficient_credits` | The wallet (licensing) or the account credits (creation) cannot cover the call. | Top up, then retry. For a license, use a new Idempotency-Key. |
| 403 | `FORBIDDEN` | The generic 403: the key may not use this route, or a limit on the account was reached. | Read error.message. A partner route needs a key issued by ACTORHUB. |
| 403 | `approval_required` | The person approves each license personally. | Offer the embedded checkout, which turns into a request, or pick a person marked licensing: "instant". |
| 403 | `commercial_off` | The person does not license commercial use. | Pick another person. |
| 403 | `licence_required` | Your account holds no active license for this person, or the license expired. | Create a license with POST /agent/license, then retry. |
| 403 | `video_closed` | Video creation is not switched on for this account. | Ask ACTORHUB to switch it on. |
| 403 | `talent_stopped` | The person, or their agency, stopped new licenses. Licenses already bought stay valid until they end. | Do not retry. Pick another person. |
| 403 | `not_available` | The person is not listed for licensing at the moment. | Do not retry. Pick another person. |
| 403 | `region_blocked` | The territory includes a country the person excludes. A worldwide license is refused when the person excludes any country. | Name the countries you need, without the excluded ones. |
| 403 | `usage_blocked` | The person does not license this usage type. | Choose another usage type, or another person. |
| 403 | `brand_blocked` | The person does not license this brand. | Do not retry for this brand. |
| 404 | `not_found` | No such person, job or creator on this account. | Check the id. An id that belongs to another account answers the same. |
| 404 | `NOT_FOUND` | The generic 404: no such license, negotiation or subscription on this account. | Check the id. |
| 409 | `demo_mode` | The account is in demo/test mode. The write was refused and nothing changed. error.details is { "test": true }. | Expected during a demo: do not retry. In the SDK it is a ConflictError; branch on err.code === "demo_mode". Ask ACTORHUB to switch the account to live. |
| 409 | `expired` | The negotiation has expired. | Open a new negotiation. |
| 409 | `CONFLICT` | The generic 409: the resource is not in a state that allows the call. Examples: a license that is not active, a package that is not ready, an Idempotency-Key still in flight. | Read error.message. Wait or fix the state, then retry. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema (caught before the route runs), or the route refused a value and did not name its own code (since 0.10.0; before, those answered INTERNAL_ERROR). | When caught before the route, read error.details.errors: each entry names the field, the message and the type. Otherwise error.message says which value. |
| 422 | `brand_required` | The person excludes some brands and the request names no brand. | Send brand_domain with the business domain of the brand, then retry. |
| 422 | `duration_too_long` | A negotiated license runs at most 365 days, or less when the person set a lower ceiling. | Ask for a shorter duration. |
| 429 | `busy` | The account already has the maximum number of videos being made. | Wait for one to finish, then retry. |
| 429 | `daily_limit` | The key used its daily limit: creation credits, or onboarding links. | Wait until midnight UTC, or ask ACTORHUB to raise the limit. |
| 429 | `RATE_LIMITED` | The generic 429 raised by a route. | Slow down and retry later. |
| 429 | `rate_limit_exceeded` | Too many requests per minute. This answer comes from the rate limiter and does not use the standard envelope: the body is { "error": "rate_limit_exceeded", "message", "retry_after" }. | Wait the number of seconds in the Retry-After header. In the SDK it is a RateLimitError with code rate_limit_exceeded and retryAfter (Python retry_after). |
| 500 | `INTERNAL_ERROR` | An unexpected error. The same code is also used by a few 502 and 503 answers that do not name their own code. A 4xx answer never carries it (since 0.10.0). | Branch on the HTTP status first. Retry a 500 or 503 later, and send us the X-Request-ID header of the answer. |
| 503 | `unavailable` | The mode of the account could not be read, so writes are refused. | Retry shortly. |

## Limits

| Limit | Value | Note |
|---|---|---|
| Requests per minute, per API key | 60 (tier free), 300 (tier pro), 1000 (tier enterprise) | Every answer carries X-RateLimit-Limit, X-RateLimit-Remaining and X-RateLimit-Reset. Over the limit: 429 with a Retry-After header and the body { "error": "rate_limit_exceeded", "message", "retry_after" }. |
| Requests per minute without a key | 30 per client IP | Applies to the public routes when no key is sent. |
| Discovery (GET /marketplace/identities) | 60 requests per minute per client IP | Page size 1 to 100, page 1 to 500, query up to 200 characters and 6 words. |
| License duration | 1 to 365 days | duration_days on POST /agent/license. A negotiated license is also capped at 365 days, or lower when the person set a ceiling. |
| Idempotency-Key on POST /agent/license | Stored for 24 hours | A repeat inside 24 hours returns the first license. A twin request that arrives while the first is running answers 409. |
| License package link | 24 hours (86400 seconds) | Each request returns a fresh link and is logged. |
| Negotiation lifetime | 14 days | An expired negotiation cannot be settled. The list call returns the last 50. |
| Embedded session lifetime | 5 to 720 minutes, default 60 | ttl_minutes on POST /agent/embed/sessions. Mint a new session each time the screens open. |
| Framing origins | At most 10 | https only, except http://localhost and http://127.0.0.1. "*." covers subdomains. A bare "*" is refused. |
| Creation credits per key, per day | 500 credits by default | Counted across the create routes. Resets at midnight UTC. Over the limit: 429 daily_limit. Can be raised on request. |
| Videos being made at once | 2 per account | A third answers 429 busy until one finishes. |
| Creation statuses | PENDING, PROCESSING, COMPLETED, FAILED | The SDK wait helpers poll every 5 seconds for up to 15 minutes by default. |
| Onboarding links per key, per day | 200 by default | POST /agent/talents/sessions. Resets at midnight UTC. Over the limit: 429 daily_limit. Can be raised on request. |
| Onboarding link lifetime | 24 hours | expires_in_seconds is 86400. |
| Talent home link lifetime | 72 hours by default | expires_in_hours on POST /agent/talents/{identity_id}/home-link. |
| Minimum payout | $50 | min_payout_usd on GET /agent/revenue. |
| Webhook subscriptions per account | 1 (tier free), 5 (tier pro), 50 (tier enterprise) | Counts active subscriptions. A paused one does not count. |
| Webhook delivery | 30 second timeout, up to 6 attempts | Attempts: at once, then after 1 minute, 5 minutes, 30 minutes, 2 hours and 24 hours. |
| Audit events page | 1 to 1000 events, default 100 | The default window is the last 24 hours. |
| Consent checks per key | 10 per second and 1000 per day (free), 100 per second and 100000 per day (pro), 1000 per second and no daily limit (enterprise) | Reported by GET /consent/status. |

## Idempotency, retries and timeouts

- **Idempotency.** Calls that spend money accept an `Idempotency-Key` header. Send one unique value per intended purchase and reuse it on every retry of that purchase: the retry returns the original result instead of charging again. The server SDKs generate and reuse the key for you.
- **Retries.** Retry on network errors, `429` and `5xx` with backoff. Never retry a paid call without its original `Idempotency-Key`. Do not retry `4xx` other than `429`: the request itself has to change. `409 demo_mode` in test mode is an answer, not a failure.
- **Timeouts.** Set a client timeout of at least 30 seconds on calls that create things. Creation jobs are asynchronous: start the job, then poll it or wait for its webhook.

## Support

shilo@actorhub.ai. Include the request id of the call, the time and what you expected.
