# ACTORHUB Platform SDK

[![CI](https://github.com/actorhub/actorhub-sdk/actions/workflows/test.yml/badge.svg)](https://github.com/actorhub/actorhub-sdk/actions/workflows/test.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Latest release](https://img.shields.io/github/v/release/actorhub/actorhub-sdk)](https://github.com/actorhub/actorhub-sdk/releases/latest)

**New here? [Quickstart](docs/quickstart.md): from install to a working test checkout in 15 minutes.**

Version **0.10.0** (2026-12-06). Open source under the [MIT license](LICENSE).

This repository is everything your engineers need to put ACTORHUB inside your platform: the server
SDKs for Node and Python, the browser package that mounts the embedded screens, the full API
reference as Markdown, two small example apps, and one tag and GitHub Release per version.

- [Quickstart](docs/quickstart.md)
- [What ACTORHUB adds to your platform](#what-actorhub-adds-to-your-platform)
- [Who does what](#who-does-what)
- [How it works](#how-it-works)
- [Install](#install)
- [Repository layout](#repository-layout)
- [Keys, test mode and going live](#keys-test-mode-and-going-live)
- [Versions and updates](#versions-and-updates)
- [Support](#support)
- [License](#license)

## What ACTORHUB adds to your platform

ACTORHUB is a marketplace of verified real people who license their likeness for AI content. Each
person proved who they are with a live check, recorded what they allow and what they refuse, and
set their own prices. Your platform gets that catalogue, and the legal and financial machinery
behind it, inside its own product and in its own look:

- **Real people, licensed.** Your users search verified talent by look, country, language and
  price, buy a license for a defined use and period, and create content with that person. Every
  license has a public verification link.
- **Consent enforced, not promised.** A talent's terms are checked before anything is generated.
  Requests outside the terms go to the talent, who approves or declines.
- **Payments handled for you.** Your users pay ACTORHUB inside the embedded checkout. ACTORHUB is
  the merchant of record: it charges the buyer, pays the talent and handles refunds. Your
  platform never holds money and never tops anything up. You earn a share of the revenue your
  users and the talent you bring generate, under your agreement with ACTORHUB.
- **Social posts and shop links.** A license can include a post on the talent's own Instagram
  (reel or story). The buyer can add a shop link: the post carries a tracked link to the buyer's
  product, and the talent earns a commission on every sale it brings, from a budget the buyer
  loads in advance. The talent approves or declines every shop link before it goes live.
- **Your creators on board.** Creators and agencies can join ACTORHUB from inside your product,
  and stay attributed to your platform.

## Who does what

| Party | Role |
|---|---|
| Your platform | Hosts the screens in its product, mints a session per signed-in user, receives webhooks, grants access in its own product |
| Your users (buyers) | Search, negotiate, buy licenses, create content, run shop links. They pay ACTORHUB in the checkout screen |
| Talent | Verified people who set their terms and prices, approve requests, post and earn |
| ACTORHUB | Identity checks, consent records, pricing, checkout and payments (via PayMe), talent payouts, license verification |

## How it works

```mermaid
flowchart LR
  subgraph P["Your platform"]
    FE["Your page<br/>@actorhubai/embed"]
    BE["Your server<br/>@actorhubai/sdk / actorhub"]
  end
  subgraph A["ACTORHUB"]
    API["API<br/>api.actorhub.ai"]
    UI["Embedded screens<br/>actorhub.ai/embed/platform"]
    PAY["Checkout<br/>PayMe"]
    TAL["Talent<br/>consent and approvals"]
  end
  BE -- "X-API-Key (server only)<br/>create session, read licenses, revenue" --> API
  FE -- "fetch session url" --> BE
  FE -- "iframe with the session url" --> UI
  UI -- "postMessage events (UI only)" --> FE
  UI --> PAY
  UI <--> TAL
  API -- "signed webhooks<br/>payment.completed, license.created, sdk.released" --> BE
```

Three pieces, all on your side:

1. **One server route** that mints a session for the signed-in user with your secret key, and
   returns the session url. The url is short-lived and opens only on the origins you registered.
2. **One component** in your page that mounts that url in an iframe (`@actorhubai/embed`, React
   or plain JavaScript). The screens report UI events to your page.
3. **One webhook endpoint** that verifies the signature and grants access. Webhooks are the source
   of truth; browser events are for the interface only.

### A license purchase

```mermaid
sequenceDiagram
  participant U as Your user
  participant FE as Your page
  participant BE as Your server
  participant AH as ACTORHUB
  participant T as Talent
  U->>FE: opens the marketplace
  FE->>BE: GET /api/actorhub/session
  BE->>AH: embed.createSession(role client, endUser)
  AH-->>BE: session url
  BE-->>FE: url (no-store)
  FE->>AH: iframe: search, profile, checkout
  U->>AH: pays ACTORHUB in the checkout (PayMe)
  alt the use is within the talent's terms
    AH-->>AH: license issued
  else outside the terms
    AH->>T: request
    T-->>AH: approves or declines
  end
  AH->>BE: webhook payment.completed (end_user_ref, license_id)
  BE->>BE: verify signature, grant access
  AH-->>FE: event license.created (UI only)
```

### A shop link

```mermaid
sequenceDiagram
  participant B as Buyer (your user)
  participant AH as ACTORHUB
  participant T as Talent
  participant S as Buyer's store
  B->>AH: buys a license with a post and a shop link (product, commission)
  AH->>T: asks for approval
  T-->>AH: approves (webhook promotion.approved) or declines
  B->>AH: loads a commission budget (PayMe)
  T->>T: posts with the tracked link
  Note over S: shoppers arrive with ah_ref in the url
  S->>AH: reports each order (sales key, or a Shopify webhook)
  AH-->>T: commission from the budget
  AH->>B: webhook sale.attributed, promotion.budget_low
```

### A signed-in user of yours joins as talent

No sign-up form and no extra code: the account is opened from what your server already sent.

```mermaid
sequenceDiagram
  participant U as Your user (signed in to your product)
  participant BE as Your server
  participant AH as ACTORHUB
  BE->>AH: embed.createSession(endUser: ref, name, email)
  U->>AH: opens "Join as talent" (talent_signup)
  alt joined before through you
    AH-->>U: signed in by your ref
  else no ACTORHUB account for that email
    AH-->>U: account opened from ref, name and email, signed in
  else the email already has an ACTORHUB account
    U->>AH: signs in to it once (Google or password)
    AH-->>AH: connected to your ref for next time
  end
  U->>AH: face photo and live check (always ours)
  AH-->>U: event talent.signed_up (UI); their dashboard opens in talent_home
  AH->>BE: webhook identity.verified (end_user_ref: your ref, identity_id)
  Note over U,AH: inside your page, signed in by a short-lived frame token, never a cookie
```

Send `email` in `endUser` for anyone who may join as talent (only an address they have verified with you), and keep `ref` stable for the person: the
link to their ACTORHUB account is your `ref`, never the email. The account is the person's own (their
consent and earnings live there), so they can also sign in on actorhub.ai directly, with Google or by
setting a password through "forgot password".

Your server learns that a user became talent from the `identity.verified` webhook: `data.end_user_ref`
is your `ref` and the envelope's `identity_id` is their ACTORHUB identity. The browser event
`talent.signed_up` is for the interface only. You do not have to know in advance who is talent: a
session with `screens: ['talent_home', 'talent_signup']` shows a talent their dashboard and offers
everyone else "Join as talent".

**No cookies inside your page.** Our pages run in an iframe on your domain, where a cookie of ours is
a third-party cookie: Safari (every iPhone), Brave and Firefox in strict mode block it. So the
screens never rely on one. When `talent_signup` signs the person in, and every time `talent_home`
opens their dashboard, the frame gets a short-lived token in its address (the fragment, which no
server or log sees). The page keeps it in that tab only, sends it as a bearer header, and renews it
while the person works, for up to 8 hours. It opens the talent's own area and nothing else: no
admin, credits, keys or account security. Nothing to build on your side.

**In test mode** `talent_home` shows a sample talent (Lea, an AI character) read only, so you can
walk the whole dashboard; payments, payouts and bank details are off there and work in live mode.

## Install

The packages are attached to the GitHub Release of each version and download with no GitHub login:

```bash
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-sdk-0.10.0.tgz    # server, Node 18+
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-embed-0.10.0.tgz    # browser

pip install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhub-0.10.0-py3-none-any.whl    # server, Python 3.9+
```

Python also installs straight from the tag:

```bash
pip install "git+https://github.com/actorhub/actorhub-sdk.git@v0.10.0#subdirectory=python"
```

Installing needs nothing. To call the API you need a key, issued by ACTORHUB: a test key on
request, a live key after approval ([Keys, test mode and going live](#keys-test-mode-and-going-live)).

From 0.10.0 the SDK is published as `@actorhubai/sdk` (npm) and `actorhub` (PyPI), replacing the
earlier consent client of the same names. The release links above work today.

Then, on your server:

```ts
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY! })
```

```python
import os
from actorhub import ActorHub
actorhub = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])
```

[docs/quickstart.md](docs/quickstart.md) takes you to a working test checkout in 15 minutes, and
[docs/getting-started.md](docs/getting-started.md) walks through the whole integration.

## Documentation

Everything is in [docs/](docs/README.md), regenerated from ACTORHUB's own source on every release
and whenever the docs change. This repository is the one place to read them.

| File | What is in it |
|---|---|
| [quickstart.md](docs/quickstart.md) | From install to a working test checkout in 15 minutes: a session route, the screens in your page, and a verified webhook. Node first, Python beside it. |
| [architecture.md](docs/architecture.md) | How the pieces fit, who is responsible for what, how a user of yours joins as talent with no sign-up form, and why the screens need no cookies. |
| [accounts-keys-and-test-mode.md](docs/accounts-keys-and-test-mode.md) | Opening your account, creating the API key, every credential and where it lives, and what test mode does and does not do. |
| [getting-started.md](docs/getting-started.md) | Install and the integration step by step, including how to start before you have a public server. |
| [embedded-screens.md](docs/embedded-screens.md) | Every screen and its role, the events it sends to your page, mounting, CSP and permissions, and your team's roles. |
| [webhooks.md](docs/webhooks.md) | Signing, a test vector for your verifier, and every event with its payload. |
| [api-reference.md](docs/api-reference.md) | Every call: fields, errors, and curl, Node and Python examples. |
| [errors-and-limits.md](docs/errors-and-limits.md) | The error envelope, every code and what to do about it, rate limits, idempotency and retries. |
| [lifecycle-and-policies.md](docs/lifecycle-and-policies.md) | What happens when a talent withdraws or leaves, refunds and disputes, availability, and the rate limit of every route. |
| [security-and-go-live.md](docs/security-and-go-live.md) | What protects your users and the talent, the go-live checklist, and how versions are announced. |

**Working with a coding agent** (Claude Code, Cursor, Copilot): point it at this repository. Each
package carries an `AGENTS.md` checklist, and `docs/` is the reference it follows.

**For AI agents and language models:** [`llms.txt`](llms.txt) lists every file of this repository by its raw URL, [`llms-full.txt`](llms-full.txt) is the whole reference in one file, and [`AGENTS.md`](AGENTS.md) says where to start.

## Repository layout

| Path | What it is |
|---|---|
| `js/` | `@actorhubai/sdk`, the Node/TypeScript server SDK |
| `python/` | `actorhub`, the Python server SDK |
| `embed/` | `@actorhubai/embed`, the browser package and its React component |
| `docs/` | The API reference and guides, generated from the same source as your docs page |
| `examples/` | Two small runnable apps: `nextjs-app-router` (Next.js) and `fastapi` (Python) |
| `.github/workflows/` | The tests of every package, on each push and pull request |

Each package has a README, a CHANGELOG, and an `AGENTS.md` written for coding agents (Claude Code,
Cursor, Copilot).

## Keys, test mode and going live

- **You create the key, on your own account.** Open an ACTORHUB account with an address your team
  shares, tell us that address, and once it is approved create the key at
  https://actorhub.ai/settings?tab=developer (Profile settings, Developer,
  "Platform key"). It is shown once. ACTORHUB never sees it and never sends a key by email or chat.
- **The API key is a server secret.** Keep it in an environment variable on your server. Never
  send it to a browser, a client bundle or a log. Calls that carry a browser `Origin` header are
  refused.
- **The key your approved account creates is a partner key.** The Platform Kit calls (sessions, licenses,
  revenue, shop links) need it; an ordinary account key answers `403`.
- **Test mode** reads the real catalogue and prices and writes nothing that costs money. Paid
  calls answer `409 demo_mode` (a `ConflictError` in the SDK: expected, do not retry). Webhook
  subscriptions created in test mode are test subscriptions and receive sample events and the
  events of demo checkouts. The store side of a shop link has a test path too: a test sales key
  and a sample code ([docs/api-reference.md](docs/api-reference.md), Shop links).
- **Going live** changes no code: ACTORHUB switches the account, you register your production
  origins and a production webhook url.
- **Framing origins.** The screens open only on the origins registered for your account
  (`embed.setOrigins`). Add `https://actorhub.ai` to your Content-Security-Policy `frame-src`.

## Versions and updates

The SDK follows semantic versioning. Each version is a tag here and a GitHub Release with the
built packages attached and its notes.

- **Watch this repository** (Watch, Custom, Releases) and GitHub tells you about each release.
- **Your server hears about it too.** Every API answer to the SDK carries
  `X-ActorHub-SDK-Latest` and `X-ActorHub-SDK-Minimum`; the SDK calls `onUpdateAvailable`
  (`on_update_available` in Python) once, or warns once. Your webhook endpoint receives
  `sdk.released` when a version is published.

### This release

- New package names: the SDK is published as @actorhubai/sdk on npm and actorhub on PyPI, the names of the earlier consent client, which it replaces. Consent checks are part of this SDK (checkConsent / check_consent). In Node change the import from @actorhubai/platform-sdk to @actorhubai/sdk; in Python the import stays actorhub. Installs from npm and PyPI work once the packages are published there; the GitHub Release links keep working.
- webhooks.allDeliveries / webhooks.all_deliveries reads the delivery log of every subscription (GET /webhooks/deliveries).
- negotiations.list pages: limit (up to 200) and cursor, with next_cursor in the answer. Without them it returns the first 50, as before.
- The wallet top-up sends amount_usd in the JSON body; the query parameter still works.
- A 4xx answer no longer carries the code INTERNAL_ERROR: a negotiation the wallet cannot cover is insufficient_credits, and a refused embed session, theme or origins value is VALIDATION_ERROR. The HTTP status is unchanged, so code that branches on it keeps working.

## Support

shilo@actorhub.ai. Include the request id of the call, the time and what you expected.

## License

MIT. See [LICENSE](LICENSE). The license covers the code in this repository; using the ACTORHUB API
needs an API key issued by ACTORHUB.
