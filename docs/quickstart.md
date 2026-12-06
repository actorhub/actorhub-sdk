# Quickstart

SDK 0.10.0, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

From install to a working test checkout in 15 minutes. You build the three pieces of every integration: a server route that opens a session, the screens in your page, and a webhook that grants access. Everything runs in test mode: nothing is charged and no real person is contacted. Node comes first; the Python lines follow each step.

Runnable versions of this page: [examples/nextjs-app-router](https://github.com/actorhub/actorhub-sdk/tree/main/examples/nextjs-app-router) and [examples/fastapi](https://github.com/actorhub/actorhub-sdk/tree/main/examples/fastapi) in the repository.

## 1. Install

```bash
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-sdk-0.10.0.tgz    # server, Node 18+
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-embed-0.10.0.tgz    # browser

pip install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhub-0.10.0-py3-none-any.whl    # server, Python 3.9+
```

## 2. Get a test key

Keys are issued on request today. Open an account at https://actorhub.ai with an address your team shares, send that address to shilo@actorhub.ai, and once it is approved create the key yourself at https://actorhub.ai/settings?tab=developer ("Platform key"). The account starts in test mode. Keep the key in `ACTORHUB_API_KEY` on your server, never in browser code. Details: [accounts-keys-and-test-mode.md](accounts-keys-and-test-mode.md).

## 3. Allow your local page

The screens open only on origins registered for your account. A test account can add a localhost origin. Once, from your server:

```js
import { ActorHub } from '@actorhubai/sdk'

const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })
const { origins } = await actorhub.embed.getOrigins()
await actorhub.embed.setOrigins([...origins, 'http://localhost:3000'])
```

```python
import os
from actorhub import ActorHub

client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])
client.embed.set_origins(client.embed.get_origins().origins + ["http://localhost:3000"])
```

## 4. Your server opens a session

One route, behind your own login. It opens a session for the signed-in user and returns its url. Express:

```js
app.get('/api/actorhub/session', requireLogin, async (req, res) => {
  const { url } = await actorhub.embed.createSession({
    role: 'client',
    endUser: { ref: String(req.user.id), name: req.user.name, email: req.user.email },
    ttlMinutes: 60,
  })
  res.set('Cache-Control', 'no-store').json({ url }) // never store or log the url
})
```

```python
session = client.embed.create_session(
    role="client",
    end_user={"ref": str(user.id), "name": user.name, "email": user.email},
    ttl_minutes=60,
)
# return {"url": session.url} with Cache-Control: no-store
```

`ref` is your own stable id for the person: every license and offer maps back to it.

## 5. Your page mounts the screens

```tsx
import { ActorHubEmbed } from '@actorhubai/embed/react'

// url: fetched from /api/actorhub/session
<ActorHubEmbed url={url} onEvent={(e) => console.log(e.type)} />
```

Without React: `mount(document.getElementById('actorhub'), { url, onEvent })` from `@actorhubai/embed`. Page events are for the interface only. If you send a Content-Security-Policy, add `frame-src https://actorhub.ai`. More: [embedded-screens.md](embedded-screens.md).

## 6. Your webhook grants access

Read the raw bytes, verify the V2 signature, then act. `payment.completed` is where access is granted; `license.created` confirms it.

```js
import express from 'express'
import { constructWebhookEventV2, WebhookEvents } from '@actorhubai/sdk'

app.post('/hooks/actorhub', express.raw({ type: '*/*' }), (req, res) => {
  let event
  try {
    event = constructWebhookEventV2(req.body, req.headers, process.env.ACTORHUB_WEBHOOK_SECRET)
  } catch {
    return res.sendStatus(401)
  }
  // Deduplicate on event.id (an event can arrive more than once).
  if (event.type === WebhookEvents.PAYMENT_COMPLETED) {
    grantAccess(event.data.end_user_ref, event.data.license_id) // your code
  }
  res.sendStatus(200) // 200 for every type, handled or not
})
```

```python
from actorhub import construct_webhook_event_v2, WebhookVerificationError

raw = request.get_data()  # Flask; in FastAPI: await request.body()
try:
    event = construct_webhook_event_v2(raw, request.headers, os.environ["ACTORHUB_WEBHOOK_SECRET"])
except WebhookVerificationError:
    abort(401)
if event["type"] == "payment.completed":
    grant_access(event["data"]["end_user_ref"], event["data"]["license_id"])  # your code
```

## 7. Run a test checkout

ACTORHUB does not deliver webhooks to localhost. Expose your port with a tunnel (for example `ngrok http 3000`), then subscribe once. The secret is returned only here: put it in `ACTORHUB_WEBHOOK_SECRET` and restart.

```js
const hook = await actorhub.webhooks.create({
  url: 'https://<your tunnel>/hooks/actorhub',
  events: ['payment.completed', 'license.created'],
})
console.log(hook.secret)
await actorhub.webhooks.test(hook.id, { eventType: 'payment.completed' }) // a signed sample
```

```python
hook = client.webhooks.create(url="https://<your tunnel>/hooks/actorhub",
                             events=["payment.completed", "license.created"])
client.webhooks.test(hook.id, event_type="payment.completed")
```

Then open your page, pick a person in the marketplace and finish the checkout. In test mode it answers as a demo: no payment is taken, a TEST license is written, and your route receives `payment.completed` and `license.created` with `test: true`. That is the whole loop.

## Next

- [getting-started.md](getting-started.md): the same integration as a full checklist, and how to start without a server.
- [webhooks.md](webhooks.md): every event, and a test vector for your verifier.
- [lifecycle-and-policies.md](lifecycle-and-policies.md): withdrawals, refunds and rate limits.
- [security-and-go-live.md](security-and-go-live.md): the go-live checklist.
