# Documentation

SDK 0.10.1, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

New here? Start with [quickstart.md](quickstart.md): a working test checkout in 15 minutes. Then read the rest in this order.

| File | What is in it |
|---|---|
| [quickstart.md](quickstart.md) | From install to a working test checkout in 15 minutes: a session route, the screens in your page, and a verified webhook. Node first, Python beside it. |
| [architecture.md](architecture.md) | How the pieces fit, who is responsible for what, how a user of yours joins as talent with no sign-up form, and why the screens need no cookies. |
| [accounts-keys-and-test-mode.md](accounts-keys-and-test-mode.md) | Opening your account, creating the API key, every credential and where it lives, and what test mode does and does not do. |
| [getting-started.md](getting-started.md) | Install and the integration step by step, including how to start before you have a public server. |
| [embedded-screens.md](embedded-screens.md) | Every screen and its role, the events it sends to your page, mounting, CSP and permissions, and your team's roles. |
| [webhooks.md](webhooks.md) | Signing, a test vector for your verifier, and every event with its payload. |
| [api-reference.md](api-reference.md) | Every call: fields, errors, and curl, Node and Python examples. |
| [errors-and-limits.md](errors-and-limits.md) | The error envelope, every code and what to do about it, rate limits, idempotency and retries. |
| [lifecycle-and-policies.md](lifecycle-and-policies.md) | What happens when a talent withdraws or leaves, refunds and disputes, availability, and the rate limit of every route. |
| [security-and-go-live.md](security-and-go-live.md) | What protects your users and the talent, the go-live checklist, and how versions are announced. |

## Which calls you need

Most integrations use six calls. Everything else is optional, for when your product needs it.

| You need | Node / Python | When |
|---|---|---|
| Check the key | `actorhub.keyStatus()` / `client.key_status()` | Once at start-up: the key works, and its tier |
| Allow your pages | `embed.setOrigins` / `embed.set_origins` | Once per environment: the screens open only on these origins |
| Open the screens | `embed.createSession` / `embed.create_session` | Each time a signed-in user opens the screens |
| Subscribe to events | `webhooks.create` | Once per environment: keep the secret it returns |
| Verify a webhook | `verifyWebhookV2` / `verify_webhook_v2` (no API call) | On every delivery: grant access from `payment.completed` |
| Read licenses | `licenses.list`, `licenses.get` | To reconcile what you granted, and before new work under a license |

Optional areas, each self-contained in [api-reference.md](api-reference.md):

- **Search and pricing in your own UI** (`/marketplace/identities`, `/pricing/quote`): when you do not use the marketplace screen.
- **Licensing from your server** (`/agent/license`, the wallet): when your backend buys licenses itself, from a prepaid wallet.
- **Negotiations**: offers and counter-offers with a talent, from your own UI.
- **License packages and deliverables**: the files of a license, for your own download flow.
- **Creation** (`/agent/create/*`): when ACTORHUB renders the content for you.
- **Bring your own creators** (`/agent/talents/*`): onboarding links for your creators outside the screens.
- **Shop links**: commission links on talent posts, and the store side that reports sales.
- **Revenue**: your earnings and payout requests.
- **Audit events**: a log of what happened on your account.

The package folders (js/, python/, embed/) each carry a README and an AGENTS.md checklist for a coding agent, and examples/ holds two small runnable apps (Next.js and FastAPI). This folder is the reference they follow. It is regenerated from ACTORHUB's own source on every release and whenever the docs change.
