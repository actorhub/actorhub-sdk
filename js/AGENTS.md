# Integrating the ACTORHUB Platform Kit: instructions for an AI coding agent

You are an AI coding agent (Claude Code, Cursor, Copilot or similar) asked to put ACTORHUB into
this product. ACTORHUB is a marketplace of verified real people who license their likeness for AI
content. The Platform Kit puts ACTORHUB's own screens (marketplace, checkout, licenses, creation,
talent signup, and an admin panel) inside this product, in its own look.

This file ships inside both server SDKs: `@actorhubai/platform-sdk` (Node/TypeScript) and
`actorhub-platform` (Python, imported as `actorhub`). Both are shown. It is written for SDK 0.8.0,
the version of the package it ships in.

**Source of truth.** The reference is the `docs/` folder of the private repository
`actorhubai/actorhub-sdk` (every call, field, error, event and screen, as Markdown). This file is
the same integration as a checklist; where the two disagree, follow `docs/`. If the developer
gave you a prompt from their ACTORHUB docs page ("Copy for AI agent"), it says the same and links
the same reference as one file. You need no other link.

Never invent a key, an origin, a price, a user id, an endpoint, a field or a method name. Use only
what the reference, this file and the package's README document.

## What you are building

```
Your server  --(X-API-Key, secret)-->  ACTORHUB API       mints a session url per user
Your page    --(iframe, session url)-> ACTORHUB screens   events back via postMessage (UI only)
ACTORHUB     --(signed webhooks)---->  Your server        payment, license, creation events
```

Three pieces, all required:

1. **Server SDK** on this product's backend: holds the secret key, mints sessions, reads licenses
   and revenue.
2. **`@actorhubai/embed`** in this product's frontend: mounts a session url in an iframe and
   reports events.
3. **A webhook endpoint** on this product's backend: the source of truth for payments and access.

## Rules you must keep

1. **Server-only secrets.** `ACTORHUB_API_KEY` and `ACTORHUB_WEBHOOK_SECRET` live only on the
   server, read from environment variables. Never put them in client bundles, frontend code,
   logs, prompts or the repository. Every Platform Kit call refuses a request that carries a
   browser `Origin` header (400): call it from server code only.
2. **Install only the private packages.** They come from the private repository
   `actorhubai/actorhub-sdk` (step 1). The public `@actorhubai/sdk` on npm and `actorhub` on PyPI
   are a different product, the open consent client: do not install them for this integration.
3. **Ask before spending money or changing account settings.** Never call these without the
   developer's explicit confirmation in this conversation: `license(...)`, `topUpWallet` /
   `top_up_wallet`, any `create*` call, `revenue.requestPayout` / `request_payout`, `embed.setOrigins`,
   `embed.fromSite(url, true)` / `theme_from_site(url, save=True)`, `embed.setTheme`,
   `webhooks.create`, `webhooks.test`, `webhooks.update`, `webhooks.delete`. Two exceptions in
   test mode, once the developer gave you the value: adding their local origin (step 3), and one
   test subscription at their tunnel URL plus a test event (step 6).
4. **Test mode is expected to refuse writes.** An account in test mode reads the real catalogue
   and prices and writes nothing that costs money. Purchases, payouts, creations and `fromSite`
   (reading a site), among others, answer **409 with code `demo_mode`** there. That is expected,
   not a bug: do not retry or loop. In test mode `setOrigins` only adds local (`http://localhost`) origins, and
   `webhooks.create` makes a TEST subscription that receives sample and demo-checkout events.
5. **Webhooks are the source of truth.** Browser events are for UI only (toasts, badges,
   refreshes). Grant product access only from a verified `payment.completed` webhook, which
   carries `data.end_user_ref`. `license.created` is confirmation only.
6. **Verify webhooks with V2.** Use `verifyWebhookV2` / `constructWebhookEventV2` (Node) or
   `verify_webhook_v2` / `construct_webhook_event_v2` (Python) and answer **401** on failure. The
   older helpers `verifyWebhook`, `verifyWebhookSignature`, `verify_webhook` and
   `verify_webhook_signature` check only the legacy `X-ActorHub-Signature` header, which can be
   replayed. Do not use them in new code.

## Step 1. Install from the private repository

The packages live in the private GitHub repository `actorhubai/actorhub-sdk`, one tag and one
release per version. The developer's GitHub account needs access to it; `gh auth status` tells
you whether this machine is signed in.

```bash
# The built packages are attached to each release
gh release download v0.8.0 --repo actorhubai/actorhub-sdk --dir vendor --pattern '*.tgz' --pattern '*.whl'

npm install ./vendor/actorhubai-platform-sdk-0.8.0.tgz      # server, Node 18+
npm install ./vendor/actorhubai-embed-0.8.0.tgz             # browser

pip install ./vendor/actorhub_platform-0.8.0-py3-none-any.whl   # server, Python 3.9+
```

For Python in a build that cannot keep a vendored wheel, install from the tag. pip runs plain
git, which uses the GitHub CLI's login only after `gh auth setup-git` (once per machine):

```bash
gh auth setup-git
pip install "git+https://github.com/actorhubai/actorhub-sdk.git@v0.8.0#subdirectory=python"
```

Never install `@actorhubai/sdk` or `actorhub` from public npm or PyPI for this integration: they
are a different product, the open consent client.

## Step 2. Environment variables and one client

- `ACTORHUB_API_KEY`: the server reads it from the environment. Add it to `.env.example` as an
  empty value. Never commit a real one.
- `ACTORHUB_WEBHOOK_SECRET`: comes with a webhook subscription. In test mode the account creates
  a TEST subscription (step 6) and the create call returns the secret once. Until then, unit
  tests use the test vector's secret only.
- If `ACTORHUB_API_KEY` is not set, still write all the code and the webhook unit test, then stop
  before the live checks (step 7) and ask the developer for the key.

```ts
// server/actorhub.ts
import { ActorHub } from '@actorhubai/platform-sdk';
export const actorhub = new ActorHub({
  apiKey: process.env.ACTORHUB_API_KEY!,
  // Once per process, when a newer SDK exists. Send it where the team looks.
  onUpdateAvailable: (u) =>
    logger.warn(`ACTORHUB SDK ${u.latest} available (installed ${u.current})${u.required ? ', update required' : ''}`),
});
```

```python
# server/actorhub_client.py
import logging, os
from actorhub import ActorHub
actorhub = ActorHub(
    api_key=os.environ["ACTORHUB_API_KEY"],
    # Once per process, when a newer SDK exists. Send it where the team looks.
    on_update_available=lambda u: logging.getLogger("app").warning(
        "ACTORHUB SDK %s available (installed %s)%s", u.latest, u.current, ", update required" if u.required else ""),
)
```

Use the project's own logger. Without the callback the SDK writes one warning itself.

The SDK sets the base URL (`https://api.actorhub.ai/api/v1`).

## Step 3. Framing origins (read; change only with confirmation)

Read the origins that may frame the screens:

```ts
const { origins } = await actorhub.embed.getOrigins();
```

```python
origins = actorhub.embed.get_origins().origins
```

- Origins are `https://host[:port]`. `http://localhost:<port>` and `http://127.0.0.1:<port>` are
  allowed for development; any other `http://` origin is refused. `https://*.example.com` covers
  subdomains; a bare `*`, a path or a query is refused. At most 10.
- Changing them (`embed.setOrigins([...])` / `embed.set_origins([...])`) changes account settings:
  only with the developer's explicit confirmation. On a live account it replaces the whole list.
  In test mode it only ADDS, and only `http://localhost` / `http://127.0.0.1` origins (HTTPS is
  409 `demo_mode`; send those to ACTORHUB). If
  `http://localhost:<port>` is missing, ask the developer to confirm the port and add just that.
  List the production HTTPS origins in your report.
- If the app sends a `Permissions-Policy` header, allow `camera` and `microphone` for
  `https://actorhub.ai`, or the talent signup's live selfie shows "Permission denied".
- Theme: `embed.getTheme()` / `get_theme()` reads it. Saving one (`setTheme`, or
  `fromSite(url, true)` / `theme_from_site(url, save=True)`) changes account settings: only with
  confirmation. Reading a site is refused in test mode (409 `demo_mode`). The theme takes
  `logoUrl` / `logo_url`, `brandName` / `brand_name`, `colors`, `font`, `radius`, `mode`.

## Step 4. A server route that mints a session

Add one route behind this product's existing user authentication (for example
`GET /api/actorhub/session`). Mint a new session every time the screens open. Return `{ url }`
with `Cache-Control: no-store`. Never store, cache or log the url: its fragment holds the token.

```ts
// Express. requireUser is this product's own auth middleware.
app.get('/api/actorhub/session', requireUser, async (req, res) => {
  const { url } = await actorhub.embed.createSession({
    role: 'client',
    endUser: { ref: String(req.user.id), name: req.user.name, email: req.user.email },
    locale: 'en',
    ttlMinutes: 60,
  });
  res.set('Cache-Control', 'no-store').json({ url });
});
```

```python
# FastAPI. current_user is this product's own dependency.
@app.get("/api/actorhub/session")
def actorhub_session(response: Response, user=Depends(current_user)):
    s = actorhub.embed.create_session(
        "client",
        end_user={"ref": str(user.id), "name": user.name, "email": user.email},
        locale="en",
        ttl_minutes=60,
    )
    response.headers["Cache-Control"] = "no-store"
    return {"url": s.url}
```

- `endUser.ref` is this product's own stable id for the person; required for `client`. Every
  license, offer and creation is recorded against it.
- Mint `role: 'admin'` only on a separate, staff-only route, checked on the server.
- `ttlMinutes` / `ttl_minutes` is 5 to 720 (default 60).
- The response also carries `testMode` / `test_mode`: true while the account is in test mode.

## Step 5. Mount the screens in the frontend

React:

```tsx
import { ActorHubEmbed } from '@actorhubai/embed/react';
// fetch { url } from /api/actorhub/session, then:
<ActorHubEmbed url={url} onEvent={handleActorHubEvent} />
```

Plain JS with a bundler:

```js
import { mount } from '@actorhubai/embed';
const { url } = await fetch('/api/actorhub/session').then((r) => r.json());
mount(document.getElementById('actorhub'), { url, onEvent: handleActorHubEvent });
```

Plain JS without a bundler: serve `node_modules/@actorhubai/embed/dist` as static files and map
the package name with an import map before your module script:

```html
<script type="importmap">
  { "imports": { "@actorhubai/embed": "/vendor/actorhub-embed/index.mjs" } }
</script>
<script type="module">
  import { mount } from '@actorhubai/embed';
</script>
```

(`/vendor/actorhub-embed/` is wherever you serve that `dist` folder.)

Events (`onEvent`) are for UI only: `ready`, `resize`, `navigate`, `license.created`,
`negotiation.updated`, `creation.completed`, `talent.signed_up`, `agency.signed_up`. In test mode
`license.created` and `talent.signed_up` arrive with `test: true` and a null id, and
`agency.signed_up` is sent only there. Never grant access, bill or fulfil from a browser event.

Hosted or bundled: `loadHostedEmbed()` from `@actorhubai/embed/hosted` resolves with the same
`mount`, served from `https://actorhub.ai/embed/v1.js`, so ACTORHUB's fixes arrive without a new
package. It runs a script from actorhub.ai in the page. Ask the developer which one their policy
allows; with no preference use the hosted one.

If the app sets a Content-Security-Policy, add `https://actorhub.ai` to its `frame-src` (and to
`script-src` when using the hosted `mount`).

## Step 6. The signed webhook endpoint

Add `POST /hooks/actorhub`. Read the raw request bytes before any JSON parsing
(`express.raw({ type: '*/*' })` in Express, `request.get_data()` in Flask,
`await request.body()` in FastAPI). Verify `X-ActorHub-Signature-V2`
(`t=<unix seconds>,v1=<hex>`, v1 = HMAC-SHA256 of `"<t>.<raw body>"`, tolerance 300 seconds) with
the SDK and answer 401 when it fails.

```ts
import express from 'express';
import { verifyWebhookV2 } from '@actorhubai/platform-sdk';

app.post('/hooks/actorhub', express.raw({ type: '*/*' }), (req, res) => {
  const ok = verifyWebhookV2(req.body, req.get('X-ActorHub-Signature-V2'), process.env.ACTORHUB_WEBHOOK_SECRET!);
  if (!ok) return res.sendStatus(401);
  const event = JSON.parse(req.body.toString('utf8'));
  // Dedupe on event.id (in a database in production).
  if (event.type === 'payment.completed') {
    grantAccess(event.data.end_user_ref, event.data.license_id, event.data.licensed_for);
  }
  if (event.type === 'sdk.released') {
    logger.warn(`ACTORHUB SDK ${event.data.version} released${event.data.required ? ' (required)' : ''}`, event.data.notes);
  }
  // license.created: confirmation only. Any other type: answer 200 and ignore it.
  res.sendStatus(200);
});
```

```python
import json, os
from flask import abort, request
from actorhub import verify_webhook_v2

@app.post("/hooks/actorhub")
def actorhub_hook():
    raw = request.get_data()
    if not verify_webhook_v2(raw, request.headers.get("X-ActorHub-Signature-V2"),
                             os.environ["ACTORHUB_WEBHOOK_SECRET"]):
        abort(401)
    event = json.loads(raw)
    # Dedupe on event["id"] (in a database in production).
    if event["type"] == "payment.completed":
        grant_access(event["data"]["end_user_ref"], event["data"]["license_id"], event["data"]["licensed_for"])
    if event["type"] == "sdk.released":
        app.logger.warning("ACTORHUB SDK %s released%s: %s", event["data"]["version"],
                           " (required)" if event["data"]["required"] else "", event["data"]["notes"])
    # license.created: confirmation only. Any other type: answer 200 and ignore it.
    return "", 200
```

`sdk.released` comes to every subscription of the account when ACTORHUB publishes a new SDK,
even one that does not list it. Route it to whoever maintains the integration.

The throwing variants return the parsed event: `constructWebhookEventV2(rawBody, headers, secret)`
and `construct_webhook_event_v2(raw_body, headers, secret)` raise `WebhookVerificationError`
(answer 401 then).

Both helpers take the current time as a parameter for tests: `{ now }` in Node, `now=` in Python
(Unix seconds). Unit test with this vector:

- secret `whsec_test_example_do_not_use`, t `1767225600`
- body `{"id":"evt_test_0001","type":"license.created","data":{"license_id":"3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b"}}`
- header `t=1767225600,v1=07ddf11159757b571703a32b66e6736774bd1576a8f1900732085918759c2994`

It verifies at now = t, and fails at now = t + 301 and with a changed body. Add a route test: a
bad signature answers 401.

Receiving real test webhooks: ACTORHUB refuses localhost, so ask the developer for a public
tunnel URL to this route (for example from `ngrok http <port>`). With it, create ONE test
subscription (`webhooks.create`, url `<tunnel>/hooks/actorhub`, events `payment.completed` and
`license.created`, plus `identity.verified` when your users can join as talent and the four shop
link events when they add shop links; `PLATFORM_KIT_EVENTS` lists them all), store the returned
secret (shown once) as `ACTORHUB_WEBHOOK_SECRET`, and send it a test event of the type you want
to see: `webhooks.test(id, { eventType: 'payment.completed' })` /
`webhooks.test(id, event_type="payment.completed")`. `webhooks.deliveries(id)` shows what your
route answered. In test mode it is a TEST subscription: it never receives a real event.

A user became talent: handle `identity.verified`. `event.data.end_user_ref` is your id for the
person and `event.identity_id` their ACTORHUB identity; the browser event `talent.signed_up` is
for the interface only. Answer 200 to any type you do not handle (`sdk.released` reaches every
subscription). Once the account is live, the developer registers the production url as a new
subscription.

## Step 7. Test-mode checks (read-only)

1. `actorhub.keyStatus()` / `client.key_status()` (GET /consent/status): HTTP 200; log the key
   tier.
2. `actorhub.listTalent({ limit: 5 })` / `client.list_talent(limit=5)`: the catalogue reads.
3. Your session route returns a `https://actorhub.ai/embed/platform` url with
   `Cache-Control: no-store`.
4. The webhook verifier unit test above passes, and a bad signature answers 401.

Do not run a purchase, a paid creation or a payout: those spend real money.

## Report back

1. Files created or changed, with their purpose.
2. Environment variables required.
3. The result of each check in step 7.
4. What the developer must do before go-live: the production HTTPS origins to add, CSP and
   Permissions-Policy changes, removing localhost and the tunnel, and registering
   the live webhook url once the account is switched to live.
