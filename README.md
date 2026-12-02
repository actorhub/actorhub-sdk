# ACTORHUB Platform SDK

Version **0.7.9** (2026-12-02). Private: shared with the developers of each partner platform, never published.

This repository is everything your engineers need to put ACTORHUB inside your platform: the server
SDKs for Node and Python, the browser package that mounts the embedded screens, the full API
reference as Markdown, and one tag and GitHub Release per version.

- [What ACTORHUB adds to your platform](#what-actorhub-adds-to-your-platform)
- [Who does what](#who-does-what)
- [How it works](#how-it-works)
- [Install](#install)
- [Repository layout](#repository-layout)
- [Keys, test mode and going live](#keys-test-mode-and-going-live)
- [Versions and updates](#versions-and-updates)
- [Support](#support)

## What ACTORHUB adds to your platform

ACTORHUB is a marketplace of verified real people who license their likeness for AI content. Each
person proved who they are with a live check, recorded what they allow and what they refuse, and
set their own prices. Your platform gets that catalogue, and the legal and financial machinery
behind it, inside its own product and in its own look:

- **Real people, licensed.** Your users search verified talent by look, country, language and
  price, buy a licence for a defined use and period, and create content with that person. Every
  licence has a public verification link.
- **Consent enforced, not promised.** A talent's terms are checked before anything is generated.
  Requests outside the terms go to the talent, who approves or declines.
- **Payments handled for you.** Your users pay ACTORHUB inside the embedded checkout. ACTORHUB is
  the merchant of record: it charges the buyer, pays the talent and handles refunds. Your
  platform never holds money and never tops anything up. You earn a share of the revenue your
  users and the talent you bring generate, under your agreement with ACTORHUB.
- **Social posts and shop links.** A licence can include a post on the talent's own Instagram
  (reel or story). The buyer can add a shop link: the post carries a tracked link to the buyer's
  product, and the talent earns a commission on every sale it brings, from a budget the buyer
  loads in advance. The talent approves or declines every shop link before it goes live.
- **Your creators on board.** Creators and agencies can join ACTORHUB from inside your product,
  and stay attributed to your platform.

## Who does what

| Party | Role |
|---|---|
| Your platform | Hosts the screens in its product, mints a session per signed-in user, receives webhooks, grants access in its own product |
| Your users (buyers) | Search, negotiate, buy licences, create content, run shop links. They pay ACTORHUB in the checkout screen |
| Talent | Verified people who set their terms and prices, approve requests, post and earn |
| ACTORHUB | Identity checks, consent records, pricing, checkout and payments (via PayMe), talent payouts, licence verification |

## How it works

```mermaid
flowchart LR
  subgraph P["Your platform"]
    FE["Your page<br/>@actorhubai/embed"]
    BE["Your server<br/>@actorhubai/platform-sdk / actorhub-platform"]
  end
  subgraph A["ACTORHUB"]
    API["API<br/>api.actorhub.ai"]
    UI["Embedded screens<br/>actorhub.ai/embed/platform"]
    PAY["Checkout<br/>PayMe"]
    TAL["Talent<br/>consent and approvals"]
  end
  BE -- "X-API-Key (server only)<br/>create session, read licences, revenue" --> API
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

### A licence purchase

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
    AH-->>AH: licence issued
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
  B->>AH: buys a licence with a post and a shop link (product, commission)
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
  Note over U,AH: inside your page, signed in by a short-lived frame token, never a cookie
```

Send `email` in `endUser` for anyone who may join as talent (only an address they have verified with you), and keep `ref` stable for the person: the
link to their ACTORHUB account is your `ref`, never the email. The account is the person's own (their
consent and earnings live there), so they can also sign in on actorhub.ai directly, with Google or by
setting a password through "forgot password".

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

```bash
# JavaScript: the built packages are attached to each release of the repository
gh release download v0.7.9 --repo actorhubai/actorhub-sdk --dir vendor --pattern '*.tgz'
npm install ./vendor/actorhubai-platform-sdk-0.7.9.tgz    # server, Node 18+
npm install ./vendor/actorhubai-embed-0.7.9.tgz           # browser

# Python 3.9+: straight from the tag (imported as actorhub)
pip install "git+https://github.com/actorhubai/actorhub-sdk.git@v0.7.9#subdirectory=python"
```

With the organisation's GitHub Packages registry instead:

```bash
# .npmrc, with a GitHub token that has read:packages
@actorhubai:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}

npm install @actorhubai/platform-sdk@0.7.9 @actorhubai/embed@0.7.9
```

The public `@actorhubai/sdk` on npm and `actorhub` on PyPI are a different product, the open
consent client. Do not install them for this integration.

Then, on your server:

```ts
import { ActorHub } from '@actorhubai/platform-sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY! })
```

```python
import os
from actorhub import ActorHub
actorhub = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])
```

[docs/getting-started.md](docs/getting-started.md) walks through the whole integration.

## Repository layout

| Path | What it is |
|---|---|
| `js/` | `@actorhubai/platform-sdk`, the Node/TypeScript server SDK |
| `python/` | `actorhub-platform`, the Python server SDK (imported as `actorhub`) |
| `embed/` | `@actorhubai/embed`, the browser package and its React component |
| `docs/` | The API reference and guides, generated from the same source as your docs page |

Each package has a README, a CHANGELOG, and an `AGENTS.md` written for coding agents (Claude Code,
Cursor, Copilot).

## Keys, test mode and going live

- **The API key is a server secret.** Keep it in an environment variable on your server. Never
  send it to a browser, a client bundle or a log. Calls that carry a browser `Origin` header are
  refused.
- **Test mode** reads the real catalogue and prices and writes nothing that costs money. Paid
  calls answer `409 demo_mode`. Webhook subscriptions created in test mode are test subscriptions
  and receive sample events.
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
- **Dependabot or Renovate** can open the update for you.

### This release

- No API change. A partner's signed-in user joins as talent with no sign-up form: send endUser.email (an address they verified with you) and ref when you open the session; ACTORHUB opens or connects their account by ref.
- The talent's dashboard (talent_home) opens inside your page with a short-lived frame token instead of a cookie, so it works in Safari and on iPhone. In test mode it shows a read-only sample talent dashboard.

## Support

partners@actorhub.ai. Include the request id of the call, the time and what you expected.

Proprietary: licensed only to approved ACTORHUB partners, not for redistribution. See [LICENSE](LICENSE).
