# Lifecycle and policies

SDK 0.10.1, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

## When a talent withdraws or leaves

A person can change their terms, stop, or delete their record at any time. What happens to licenses already sold depends on which of these they did.

| The talent | Licenses already sold | Webhook to you |
|---|---|---|
| Changes their terms (commercial use, blocked uses, brands or regions) | Not changed. The new terms apply to every new license and every new creation at once | `consent_updated`, with the settings before and after |
| Hides their profile from the marketplace | Not changed. They are no longer shown to new buyers | None |
| Suspends their identity | Revoked at once, see below | `consent_revoked` (`reason: identity_suspended`, `revoked_permissions: ["all"]`) |
| Deletes their identity | Revoked at once, see below. Then the record is deleted | `identity_deleted` (`deletion_final: true`), sent before the record is removed |
| Closes their whole ACTORHUB account | Revoked at once, see below | None today. Read the license status (below) |

**What "revoked" means.** Every active license on that person is made inactive and marked revoked at that moment, whether or not its period has ended. Then, for each one:

- **Paid in a checkout:** ACTORHUB refunds the payment through PayMe automatically, and the license's payment reads `REFUNDED`. If PayMe refuses the refund, the license stays revoked and ACTORHUB's team finishes the refund by hand.
- **Payment not yet captured** (waiting for the talent's approval, or still processing): the payment is cancelled and nothing is charged.
- **Bought by your server from the wallet** (`POST /agent/license`): the license is revoked like the others, but its price is not returned to the wallet automatically. Contact ACTORHUB (below) with the license id.
- The account that holds the license gets a notice in ACTORHUB ("License revoked").

**Content already made.** ACTORHUB keeps the record of each creation without the link to the person, and erases what it stores of them: photos, trained models, voice, the renders of that person it stores, and the license packages of that person. Nothing in ACTORHUB reaches content you already downloaded or published. What may still be done with it is a question for the license terms and your agreement with ACTORHUB, not for the API.

**What your platform does.**

1. Subscribe to `consent_updated`, `consent_revoked` and `identity_deleted`. They reach the platforms that hold licenses on that person and the platform that brought them.
2. On `consent_revoked` or `identity_deleted`: stop every new creation with that `identity_id` at once, remove the person from anything you cached, and end access in your product for the licenses on them.
3. On `consent_updated`: apply `data.current` to new work. Licenses already sold stay as they are.
4. Do not rely on a webhook alone: closing an account sends none. Before you make or publish new content under a license, read it: `GET /agent/licenses/{license_id}` gives `status: "revoked"`, and the public verify link (`GET /marketplace/licenses/{license_id}/verify`) gives `status: "revoked"` and `is_valid: false`.

## Refunds and disputes

ACTORHUB is the merchant of record. Your users pay ACTORHUB in the embedded checkout, through PayMe, and ACTORHUB handles refunds. Your platform never holds the money and never refunds anyone itself.

The refunds the code makes today:

| Path | What happens |
|---|---|
| The account that holds a license asks ACTORHUB for a refund | Allowed within 7 days of the purchase and not in its first hour, up to 3 refunds per account and $10,000 per refund. Refunded through PayMe; the license stops being active |
| PayMe reports a refund or a chargeback on a purchase | The license is marked refunded and stops being active, and the talent's unpaid earning on it is cancelled |
| The talent declines a request that was paid in advance | The held payment is released, and you receive `license.declined` |
| The talent suspends or deletes their identity, or closes their account | Every paid license on them is refunded automatically (above) |

**No refund webhook exists.** There is no `payment.refunded` or `license.revoked` event today. A refunded license reads `revoked` with `is_valid: false` on its verify link. In `GET /agent/licenses` it is no longer `active`: a refund alone lists as `pending`, a revocation as `revoked`. If you grant access from licenses, re-read the ones you granted before you rely on them.

**Disputes.** There is no dispute flow in the API: a chargeback is handled as a refund. For anything else (a user who disputes a charge with you, a refund your user asks you for, a wallet license to credit back) write to shilo@actorhub.ai with:

- the license id, and your `end_user_ref` for the user;
- the time and amount of the payment, and its receipt or demo reference if you have one;
- the `X-Request-ID` of any call involved;
- what happened and what outcome you ask for.

## Availability

There is no public SLA. Availability terms, if you need them, are part of your partner agreement with ACTORHUB. What makes an integration resilient is on your side, and the API is built for it:

- **Retries.** Retry network errors, `429` and `5xx` with backoff, and honour `Retry-After`. The server SDKs do this for you on calls that are safe to repeat.
- **Idempotency.** Paid calls take an `Idempotency-Key`. A retry with the same key returns the first result instead of charging twice.
- **Webhooks are retried.** A failed delivery is tried again after 1 minute, 5 minutes, 30 minutes, 2 hours and 24 hours, with the same event id. Deduplicate on it. You can list deliveries and queue one again (`webhooks.deliveries`, `webhooks.retryDelivery` / `webhooks.retry_delivery`).
- **Sessions fail soft.** If minting a session fails, show your own message in place of the screens and let the user try again. Nothing else in your product has to stop.

## Rate limits

Every limit below is what the API enforces today. Over a limit, the answer is `429`.

| What | Limit | Counted per |
|---|---|---|
| Every route, with a valid API key | 60 requests a minute on a `free` key, 300 on `pro`, 1000 on `enterprise`. A new key is `free`; ACTORHUB sets a higher tier | Key and URL path, over a sliding 60 seconds |
| Every route, without a valid key | 30 requests a minute | Client IP and URL path |
| `GET /marketplace/identities` | Also 60 requests a minute | Client IP |
| `POST /shop-links/sales`, `POST /shop-links/sales/shopify` | 600 requests a minute | Client IP |
| Creation (`POST /agent/create/*`) | 500 credits a day. Over it: `429` `daily_limit`. Resets at midnight UTC; ACTORHUB can raise it | Account, across its API keys and the MCP tools |
| Videos being made at once | 2. A third answers `429` `busy` until one finishes | Account |
| Talent onboarding links (`POST /agent/talents/sessions` and the `talent_signup` screen) | 200 a day. Over it: `429` `daily_limit`. Resets at midnight UTC | Account |

- **Per path.** The request limit is counted for each URL path on its own: `GET /agent/licenses/{a}` and `GET /agent/licenses/{b}` have separate counters. No Platform Kit route has a lower limit of its own.
- **The first call of a quiet key.** A key's tier is recognised from its recent calls. The first call after 5 minutes without one is counted against your server's IP, at 30 a minute, until the key is recognised again.
- **Headers.** Answers under the request limit carry `X-RateLimit-Limit`, `X-RateLimit-Remaining` and `X-RateLimit-Reset`. A `429` from it also carries `Retry-After` (seconds) and the body `{ "error": "rate_limit_exceeded", "message", "retry_after" }`. The daily limits answer with the error envelope and their own `code`.

## Support

shilo@actorhub.ai. Include the request id of the call, the time and what you expected.
