# Getting started

SDK 0.10.0, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

## Install

The SDK is open source under the MIT license. It lives in the public repository https://github.com/actorhub/actorhub-sdk: the source, one tag and GitHub Release per version with the built packages attached, and this reference as Markdown in docs/. The packages download straight from the release, with no GitHub login. The packages are named @actorhubai/sdk (npm) and actorhub (PyPI), the names of the earlier consent client, which this SDK replaces.

```bash
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-sdk-0.10.0.tgz    # server, Node 18+
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-embed-0.10.0.tgz    # browser

pip install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhub-0.10.0-py3-none-any.whl    # server, Python 3.9+
```

Python also installs straight from the tag:

```bash
pip install "git+https://github.com/actorhub/actorhub-sdk.git@v0.10.0#subdirectory=python"
```

Installing needs nothing. To call the API you need a key, issued by ACTORHUB: a test key on request, a live key after approval.

## The integration, as a checklist

## 1. Inspect the repo and install the SDK packages
- Detect the backend (Node/TypeScript 18+ or Python 3.9+) and the frontend (React 17+ or plain JS).
- Install only what this project needs, pinned to 0.10.0. The packages are attached to the GitHub Release of https://github.com/actorhub/actorhub-sdk, and download with no GitHub login:

```bash
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-sdk-0.10.0.tgz    # server, Node 18+
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-embed-0.10.0.tgz    # browser

pip install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhub-0.10.0-py3-none-any.whl    # server, Python 3.9+
```

- For Python, the same version also installs from the tag:

```bash
pip install "git+https://github.com/actorhub/actorhub-sdk.git@v0.10.0#subdirectory=python"
```

- Read the AGENTS.md and README inside the installed server SDK for exact method signatures and types.

## 2. Environment variables
- The server reads ACTORHUB_API_KEY and ACTORHUB_WEBHOOK_SECRET from the environment.
- Add placeholders to .env.example. Never commit real secrets.
- If ACTORHUB_API_KEY is not set, still write all the code and the webhook unit test, then stop before the checks in step 7 (items 1 to 3) and ask the developer for the key.
- ACTORHUB_WEBHOOK_SECRET comes with a webhook subscription. In test mode the account creates TEST subscriptions (step 6): the create call returns the secret once; store it in ACTORHUB_WEBHOOK_SECRET on the server. Until there is a subscription, use the test vector's secret in unit tests only.
- REST paths in the reference are relative to https://api.actorhub.ai/api/v1. The SDK already points there: leave its baseUrl / base_url option unset (it takes the host only, https://api.actorhub.ai, and adds /api/v1 itself).

## 3. Framing origins
- Read the allowed origins: GET /agent/embed/origins (actorhub.embed.getOrigins() / client.embed.get_origins()).
- The screens load only on an allowed origin. If http://localhost:<your dev port> is not in the list, ask the developer to confirm the port, then add it: PUT /agent/embed/origins (actorhub.embed.setOrigins([...]) / client.embed.set_origins([...])) with that one origin. In test mode this only ADDS, and only http://localhost or http://127.0.0.1 origins; an HTTPS origin answers 409 demo_mode.
- List the production HTTPS origins in your final report: they are added before go-live.

## 4. Server route that mints a session
- Add a backend route (for example GET /api/actorhub/session) behind this app's existing user authentication.
- If the app has no user authentication, resolve the user on the server from the app's own notion of the current user, never from a role, id or name sent by the browser, and list it in your report as something to replace before go-live. If the app already has an ACTORHUB webhook route at another path, keep it as an alias of /hooks/actorhub with the same V2 check.
- Call POST /agent/embed/sessions through the SDK (actorhub.embed.createSession / client.embed.create_session) with:
  - role: 'client' (mint 'admin' only on a separate staff-only route, checked on the server)
  - endUser: { ref: String(currentUser.id), name: currentUser.name, email: currentUser.email }
  - Always send email when you have it: talent_signup uses ref + email to open the person's ACTORHUB account with no sign-up form, and signs them in by ref on later visits.
  - locale: 'en' (or 'he')
  - ttlMinutes: 60 (5 to 720)
- Return { url } with Cache-Control: no-store. Never store, cache or log the session url.

## 5. Mount the screens
- Fetch { url } from the new route.
- React: import { ActorHubEmbed } from '@actorhubai/embed/react' and render <ActorHubEmbed url={url} onEvent={...} />.
- Plain JS: import { mount } from '@actorhubai/embed' and call mount(containerEl, { url, onEvent }). Without a bundler, serve node_modules/@actorhubai/embed/dist as static files and map the name with <script type="importmap">{"imports":{"@actorhubai/embed":"/<that path>/index.mjs"}}</script>.
- Use onEvent for UI only (ready, resize, navigate, license.created, negotiation.updated, creation.completed, talent.signed_up, agency.signed_up (test mode only)). In test mode license.created and talent.signed_up arrive with test: true and a null id. That is expected: the TEST license of a demo checkout has a real id, carried by the license.created webhook and listed by GET /agent/licenses; the browser event is UI only, so it leaves the id out.
- Hosted or bundled: import { loadHostedEmbed } from '@actorhubai/embed/hosted' and const { mount } = await loadHostedEmbed() loads the same mount from https://actorhub.ai/embed/v1.js, so ACTORHUB's fixes arrive without a new package. It runs a script from actorhub.ai in the page. Ask the developer which one their policy allows; with no preference use the hosted one.
- If the app sets a Content-Security-Policy, add https://actorhub.ai to its frame-src directive (and to script-src when using the hosted mount).
- If you write your own <iframe> instead of the package, give it allow="payment; clipboard-write; camera; microphone": the talent signup's live selfie needs the camera. If the app sends a Permissions-Policy header, allow the camera and microphone for https://actorhub.ai (camera=(self "https://actorhub.ai"), microphone=(self "https://actorhub.ai")), or the selfie step shows "Permission denied".

## 6. Signed webhook endpoint
- Add POST /hooks/actorhub that reads the raw request bytes before any JSON parsing (express.raw({ type: '*/*' }) in Express, request.get_data() in Flask).
- Verify X-ActorHub-Signature-V2 (t=<unix seconds>,v1=<hex>):
  1. Reject when |now - t| > 300 seconds.
  2. Compute HMAC-SHA256 of "<t>.<raw body>" with ACTORHUB_WEBHOOK_SECRET.
  3. Compare with v1 in constant time (crypto.timingSafeEqual / hmac.compare_digest). Answer 401 on failure.
- Parse the JSON only after the signature checks out. Deduplicate on event.id (in a database in production), answer 200 quickly.
- Grant access on payment.completed, from event.data.end_user_ref, event.data.license_id and event.data.licensed_for. Treat license.created as confirmation only.
- Parse money as a decimal, never as a float you add up: POST /pricing/quote answers decimal strings ("240.00"), the license, wallet and revenue routes answer numbers (240.0).
- If your users can join as talent (the talent_signup screen), handle identity.verified: event.data.end_user_ref is your user, event.identity_id their ACTORHUB identity. Store that link. A session with screens ['talent_home', 'talent_signup'] serves both a user who joined and one who has not: talent_home offers "Join as talent" until they have.
- If your users add shop links, handle promotion.approved, promotion.declined, sale.attributed and promotion.budget_low (each carries event.data.end_user_ref).
- Answer 200 to any event type you do not handle: sdk.released reaches every subscription.
- Make the verifier take the current time as a parameter, so it can be tested. The reference has a test vector (secret, time, body, expected signature).
- Receive real test webhooks (see "No server yet? Start here" in the reference). ACTORHUB refuses localhost, so ask the developer for a public tunnel URL to this route (for example from ngrok http <port>). If they have none yet, skip this and keep the unit test: webhooks wait until they do.
- With the URL: create a test subscription (POST /webhooks/subscriptions, actorhub.webhooks.create / client.webhooks.create) with url = <tunnel>/hooks/actorhub and the events you handle: ["payment.completed", "license.created"], plus "identity.verified" for talent sign-up and "promotion.approved", "promotion.declined", "sale.attributed", "promotion.budget_low" for shop links (PLATFORM_KIT_EVENTS in the SDK lists them all); store the returned secret in ACTORHUB_WEBHOOK_SECRET. In test mode it is a TEST subscription (test: true) that never receives a real event.
- Send a test event of the type you want to see: actorhub.webhooks.test(id, { eventType: 'payment.completed' }) / client.webhooks.test(id, event_type="payment.completed") (POST /webhooks/subscriptions/{webhook_id}/test). Confirm the route verified it with verifyWebhookV2 / verify_webhook_v2 and answered 2xx. Test events carry test: true. actorhub.webhooks.deliveries(id) / client.webhooks.deliveries(id) shows what the route answered.
- The store side of a shop link, in test mode: actorhub.shopLinks.salesKeys.create() returns a TEST key and sampleCode; reportShopLinkSale({ salesKey, code: sampleCode, amount, orderRef }) answers like a paid sale with test: true and sends sale.attributed to the test subscription. Nothing is recorded.

## 7. Test-mode checks
1. GET /consent/status (actorhub.keyStatus()): HTTP 200; log the key tier.
2. GET /marketplace/identities (actorhub.listTalent({ limit: 5 })): the catalogue reads.
3. Your /api/actorhub/session route returns a https://actorhub.ai/embed/platform url with Cache-Control: no-store.
4. A unit test of the webhook verifier, with the time passed in: the test vector passes at now = its t, a changed body fails, now = t + 301 fails. A route test: a bad signature answers 401.

## No server yet? Start here

### 1. Start without webhooks

Mount the screens with a session from your server and use onEvent in the page for the UI: a toast, a badge, a refresh. Read what was bought with GET /agent/licenses (actorhub.licenses.list / client.licenses.list). In test mode a demo checkout writes a TEST license (test: true, never valid) that only your test account can read, so this loop works end to end before you have any public URL.

### 2. Receive test webhooks on your machine

Run your webhook route locally and open a tunnel to it, for example ngrok http 3000 (it prints an https URL). To only look at what arrives, a Svix Play URL works too. ACTORHUB refuses localhost and private addresses, so always give it the tunnel URL.

Create a subscription with that URL while the account is in test mode: it is a TEST subscription and the response holds its secret once. Keep it in ACTORHUB_WEBHOOK_SECRET on your server.

Press Send test in the webhooks screen, or call POST /webhooks/subscriptions/{webhook_id}/test (optionally with { "event_type": "payment.completed" }): a sample arrives, signed exactly like a real delivery, with test: true. Verify it with verifyWebhookV2 / verify_webhook_v2. At most 10 test events a minute.

Complete a demo checkout in the screens: payment.completed and license.created arrive at your test subscription with test: true and the id of the TEST license. GET /webhooks/deliveries shows every delivery and what your endpoint answered.

The browser event license.created of the same checkout carries license_id: null. That is expected: the browser event is for the UI only and never grants anything, so in test mode it leaves the id out. The webhook carries the real id of the TEST license, and GET /agent/licenses lists it.

```bash
ngrok http 3000

curl -X POST https://api.actorhub.ai/api/v1/webhooks/subscriptions \
  -H "X-API-Key: $ACTORHUB_API_KEY" -H "Content-Type: application/json" \
  -d '{ "url": "https://<your-tunnel>.ngrok-free.app/hooks/actorhub", "events": ["payment.completed", "license.created"], "name": "Laptop" }'
# keep "secret" from the answer in ACTORHUB_WEBHOOK_SECRET

curl -X POST https://api.actorhub.ai/api/v1/webhooks/subscriptions/<webhook_id>/test \
  -H "X-API-Key: $ACTORHUB_API_KEY" -H "Content-Type: application/json" \
  -d '{ "event_type": "payment.completed" }'
```

### 3. Before go-live

Register your production URL as a new subscription once the account is live, store its secret on the production server, and remove the tunnel. A test subscription never receives a real event, and a real event never goes to it.

