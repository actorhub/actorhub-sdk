# Webhooks

SDK 0.8.0, updated 2 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

## Webhooks

### Signing

**Headers**

| Field | Type | Required | Description |
|---|---|---|---|
| `X-ActorHub-Signature-V2` | string |  | t=<unix seconds>,v1=<hex>. v1 is the HMAC-SHA256 of "<t>.<raw body>" with the secret of the subscription. The time is signed, so a captured delivery cannot be replayed later. Verify this one. |
| `X-ActorHub-Signature` | string |  | sha256=<hex>: the HMAC-SHA256 of the raw body only. Kept for receivers written against it. |
| `X-ActorHub-Timestamp` | string |  | The delivery time, ISO 8601 in UTC. Not signed, so it cannot stop a replay on its own. |
| `X-ActorHub-Event-Type` | string |  | The event type, the same as type in the body. |
| `X-ActorHub-Event-Id` | string |  | The event id, the same as id in the body. The same on every retry of the event. Dedupe on it. |
| `X-ActorHub-Delivery-ID` | string |  | The same value as X-ActorHub-Event-Id. Kept for receivers written against it. |
| `Content-Type` | string |  | application/json. |
| `User-Agent` | string |  | ActorHub-Webhook/1.0. |

HMAC-SHA256 with the secret of the subscription (returned once, when the subscription is created). Read t and v1 from X-ActorHub-Signature-V2. Compute the HMAC-SHA256 of the string "<t>.<raw body>", hex encoded, and compare it to v1 in constant time. Refuse a t that is more than 5 minutes from your clock. Verify the raw bytes you received: parsing and re-serializing the JSON changes them and the signature no longer matches.

Use verifyWebhookV2 (Node) / verify_webhook_v2 (Python) from the SDK (0.8.0) and answer 401 on failure. They take the raw body, the X-ActorHub-Signature-V2 value and the secret, plus the current time for tests (`{ now }` / `now=`), and run the V2 check below. The legacy helpers verifyWebhook / verify_webhook check only the old X-ActorHub-Signature header, which can be replayed: do not use them.

Answer with any 2xx within 30 seconds. Any other answer, a timeout or a connection error is a failure. Redirects are not followed. A failed delivery is tried up to 6 times in all: at once, then after 1 minute, 5 minutes, 30 minutes, 2 hours and 24 hours. Every retry sends the same body with the same event id and a fresh timestamp and signature. After 6 failed attempts in a row on a subscription, it is marked failing and receives no new events until you set active to true with PATCH. A single delivery can be queued again with the retry call.

```js
import crypto from 'node:crypto'
import express from 'express'

const app = express()
const SECRET = process.env.ACTORHUB_WEBHOOK_SECRET
const TOLERANCE_SECONDS = 300

function verifyActorhubWebhook(rawBody, signatureHeader) {
  // signatureHeader: "t=1795860903,v1=5f1c..."
  const parts = Object.fromEntries(
    String(signatureHeader || '')
      .split(',')
      .map((part) => part.trim().split('='))
  )
  const t = Number(parts.t)
  if (!t || !parts.v1) return false
  if (Math.abs(Date.now() / 1000 - t) > TOLERANCE_SECONDS) return false

  const expected = crypto
    .createHmac('sha256', SECRET)
    .update(t + '.')
    .update(rawBody)
    .digest()
  const given = Buffer.from(parts.v1, 'hex')
  return given.length === expected.length && crypto.timingSafeEqual(given, expected)
}

// express.raw keeps the body as the exact bytes that were signed
app.post('/hooks/actorhub', express.raw({ type: '*/*' }), (req, res) => {
  if (!verifyActorhubWebhook(req.body, req.get('X-ActorHub-Signature-V2'))) {
    return res.sendStatus(401)
  }
  const event = JSON.parse(req.body.toString('utf8'))
  // Dedupe on event.id, then act on event.type
  res.sendStatus(200)
})
```

```python
import hashlib
import hmac
import json
import os
import time

from flask import Flask, abort, request

app = Flask(__name__)
SECRET = os.environ["ACTORHUB_WEBHOOK_SECRET"].encode("utf-8")
TOLERANCE_SECONDS = 300


def verify_actorhub_webhook(raw_body: bytes, signature_header: str) -> bool:
    # signature_header: "t=1795860903,v1=5f1c..."
    parts = dict(part.strip().split("=", 1) for part in (signature_header or "").split(",") if "=" in part)
    try:
        t = int(parts["t"])
        given = parts["v1"]
    except (KeyError, ValueError):
        return False
    if abs(time.time() - t) > TOLERANCE_SECONDS:
        return False
    expected = hmac.new(SECRET, str(t).encode("utf-8") + b"." + raw_body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, given)


@app.post("/hooks/actorhub")
def actorhub_hook():
    raw_body = request.get_data()  # the exact bytes that were signed
    if not verify_actorhub_webhook(raw_body, request.headers.get("X-ActorHub-Signature-V2", "")):
        abort(401)
    event = json.loads(raw_body)
    # Dedupe on event["id"], then act on event["type"]
    return "", 200
```

### Test vector

Use this in a unit test of your verifier, passing the time in: it verifies at now = t below, and must fail at now = t + 301.

- Secret: `whsec_test_example_do_not_use`
- Raw body: `{"id":"evt_test_0001","type":"license.created","data":{"license_id":"3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b"}}`
- Header: `X-ActorHub-Signature-V2: t=1767225600,v1=07ddf11159757b571703a32b66e6736774bd1576a8f1900732085918759c2994`

### Events

### license.created

A license became real: paid and active. Sent for a license bought with POST /agent/license, for a completed purchase in the embedded screens, and for every license of a creator you brought. In test mode a demo checkout sends it to your test subscriptions with test: true and the id of the TEST license it wrote (see No server yet? Start here).

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.licensee_id` | string (uuid) \| null |  | The account that holds the license. |
| `data.usage_type` | string \| null |  | The use that was licensed. With several uses, the first one. |
| `data.usage_types` | string[] |  | Every use the license covers. |
| `data.usages` | object[] |  | Each use with its price: { usage_type, price_usd }. price_usd is a string in USD, or null when the price was agreed as one figure in a negotiation. |
| `data.price_usd` | number \| null |  | The price in USD. For several uses, the total. |
| `data.valid_until` | string \| null |  | ISO 8601 with a UTC offset. |
| `data.source` | string \| null |  | agent_api for POST /agent/license, platform_embed for a purchase in the embedded checkout, marketplace for a checkout on actorhub.ai. |
| `data.end_user_ref` | string \| null |  | Your id for the end user: set for a purchase in the embedded checkout, and for POST /agent/license when it was sent end_user_ref. Absent otherwise. |

```json
{
  "id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
  "type": "license.created",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "data": {
    "licensee_id": "d4c3b2a1-0f9e-4d8c-b7a6-5e4f3d2c1b0a",
    "usage_type": "social",
    "usage_types": ["social"],
    "usages": [{ "usage_type": "social", "price_usd": "240.00" }],
    "price_usd": 240.0,
    "valid_until": "2027-01-26T10:15:02.418377+00:00",
    "source": "agent_api"
  }
}
```

### payment.completed

A payment made by one of your end users in the embedded checkout was confirmed, or captured after the person approved the request. In test mode a demo checkout sends it to your test subscriptions with test: true; nothing was paid.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.license_id` | string (uuid) |  | The license. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who paid. |
| `data.licensed_for` | string \| null |  | The brand or client the person typed in "Licensed for". |
| `data.brand_domain` | string \| null |  | The brand the license was sold for, when named. |
| `data.usage_types` | string[] |  | Every use the license covers. |
| `data.usages` | object[] |  | Each use with its price: { usage_type, price_usd }. |
| `data.price_usd` | number \| null |  | The price in USD. |
| `data.currency` | string |  | USD. |
| `data.status` | string |  | The payment status of the license at that moment, in upper case. |
| `test` | boolean |  | Present and true only for a test event (a demo checkout or a sample). |
| `data.demo_ref` | string |  | Demo checkouts only: the demo receipt ref, like DEMO-1A2B3C4D. |

```json
{
  "id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
  "type": "payment.completed",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "data": {
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "end_user_ref": "u-42",
    "licensed_for": "Spring launch",
    "brand_domain": null,
    "usage_types": ["social"],
    "usages": [{ "usage_type": "social", "price_usd": "240.00" }],
    "price_usd": 240.0,
    "currency": "USD",
    "status": "COMPLETED"
  }
}
```

### payment.failed

A payment in the embedded checkout failed.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.license_id` | string (uuid) |  | The license. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who paid. |
| `data.licensed_for` | string \| null |  | The brand or client the person typed in "Licensed for". |
| `data.brand_domain` | string \| null |  | The brand the license was sold for, when named. |
| `data.usage_types` | string[] |  | Every use the license covers. |
| `data.usages` | object[] |  | Each use with its price: { usage_type, price_usd }. |
| `data.price_usd` | number \| null |  | The price in USD. |
| `data.currency` | string |  | USD. |
| `data.status` | string |  | The payment status of the license at that moment, in upper case. |

```json
{
  "id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
  "type": "payment.failed",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "data": {
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "end_user_ref": "u-42",
    "licensed_for": "Spring launch",
    "brand_domain": null,
    "usage_types": ["social"],
    "usages": [{ "usage_type": "social", "price_usd": "240.00" }],
    "price_usd": 240.0,
    "currency": "USD",
    "status": "FAILED"
  }
}
```

### license.requested

One of your end users checked out a person who approves each license. The payment is held and the person received the request.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.license_id` | string (uuid) |  | The license. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who paid. |
| `data.licensed_for` | string \| null |  | The brand or client the person typed in "Licensed for". |
| `data.brand_domain` | string \| null |  | The brand the license was sold for, when named. |
| `data.usage_types` | string[] |  | Every use the license covers. |
| `data.usages` | object[] |  | Each use with its price: { usage_type, price_usd }. |
| `data.price_usd` | number \| null |  | The price in USD. |
| `data.currency` | string |  | USD. |
| `data.status` | string |  | The payment status of the license at that moment, in upper case. |

```json
{
  "id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
  "type": "license.requested",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "data": {
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "end_user_ref": "u-42",
    "licensed_for": "Spring launch",
    "brand_domain": null,
    "usage_types": ["social"],
    "usages": [{ "usage_type": "social", "price_usd": "240.00" }],
    "price_usd": 240.0,
    "currency": "USD",
    "status": "PENDING_APPROVAL"
  }
}
```

### license.approved

The person approved a license request made in the embedded checkout. payment.completed and license.created follow.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.license_id` | string (uuid) |  | The license. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who paid. |
| `data.licensed_for` | string \| null |  | The brand or client the person typed in "Licensed for". |
| `data.brand_domain` | string \| null |  | The brand the license was sold for, when named. |
| `data.usage_types` | string[] |  | Every use the license covers. |
| `data.usages` | object[] |  | Each use with its price: { usage_type, price_usd }. |
| `data.price_usd` | number \| null |  | The price in USD. |
| `data.currency` | string |  | USD. |
| `data.status` | string |  | The payment status of the license at that moment, in upper case. |

```json
{
  "id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
  "type": "license.approved",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "data": {
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "end_user_ref": "u-42",
    "licensed_for": "Spring launch",
    "brand_domain": null,
    "usage_types": ["social"],
    "usages": [{ "usage_type": "social", "price_usd": "240.00" }],
    "price_usd": 240.0,
    "currency": "USD",
    "status": "COMPLETED"
  }
}
```

### license.declined

The person declined a license request made in the embedded checkout. The held payment is released.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.license_id` | string (uuid) |  | The license. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who paid. |
| `data.licensed_for` | string \| null |  | The brand or client the person typed in "Licensed for". |
| `data.brand_domain` | string \| null |  | The brand the license was sold for, when named. |
| `data.usage_types` | string[] |  | Every use the license covers. |
| `data.usages` | object[] |  | Each use with its price: { usage_type, price_usd }. |
| `data.price_usd` | number \| null |  | The price in USD. |
| `data.currency` | string |  | USD. |
| `data.status` | string |  | The payment status of the license at that moment, in upper case. |

```json
{
  "id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
  "type": "license.declined",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "data": {
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "end_user_ref": "u-42",
    "licensed_for": "Spring launch",
    "brand_domain": null,
    "usage_types": ["social"],
    "usages": [{ "usage_type": "social", "price_usd": "240.00" }],
    "price_usd": 240.0,
    "currency": "USD",
    "status": "REJECTED"
  }
}
```

### negotiation.created

One of your end users opened a negotiation in the embedded screens.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.negotiation_id` | string (uuid) |  | The negotiation. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.status` | string |  | OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED or SIGNED. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who negotiates. |
| `data.price_usd` | number \| null |  | The price of the offer on the table, in USD. |

```json
{
  "id": "evt_7a3e5d2c4a6b8f0e1d1f0c9b",
  "type": "negotiation.created",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "status": "OPEN",
    "end_user_ref": "u-42",
    "price_usd": 210.0
  }
}
```

### negotiation.offer

A new offer was made in a negotiation run in the embedded screens, by your end user or by the person.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.negotiation_id` | string (uuid) |  | The negotiation. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.status` | string |  | OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED or SIGNED. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who negotiates. |
| `data.price_usd` | number \| null |  | The price of the offer on the table, in USD. |
| `data.by` | string |  | buyer or talent: who made the offer. |
| `data.offer_price_usd` | number |  | Present when by is buyer: the price your end user offered, in USD. |

```json
{
  "id": "evt_7a3e5d2c4a6b8f0e1d1f0c9b",
  "type": "negotiation.offer",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "status": "COUNTERED",
    "end_user_ref": "u-42",
    "price_usd": 210.0,
    "by": "talent"
  }
}
```

### negotiation.accepted

A negotiation run in the embedded screens reached an agreement.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.negotiation_id` | string (uuid) |  | The negotiation. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.status` | string |  | OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED or SIGNED. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who negotiates. |
| `data.price_usd` | number \| null |  | The price of the offer on the table, in USD. |
| `data.by` | string |  | buyer or talent: who accepted. |

```json
{
  "id": "evt_7a3e5d2c4a6b8f0e1d1f0c9b",
  "type": "negotiation.accepted",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "status": "ACCEPTED",
    "end_user_ref": "u-42",
    "price_usd": 210.0,
    "by": "buyer"
  }
}
```

### negotiation.declined

A negotiation run in the embedded screens was declined.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.negotiation_id` | string (uuid) |  | The negotiation. |
| `data.identity_id` | string (uuid) |  | The person. |
| `data.status` | string |  | OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED or SIGNED. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who negotiates. |
| `data.price_usd` | number \| null |  | The price of the offer on the table, in USD. |
| `data.by` | string |  | buyer or talent: who declined. |
| `data.reason` | string \| null |  | Why, in plain words. |

```json
{
  "id": "evt_7a3e5d2c4a6b8f0e1d1f0c9b",
  "type": "negotiation.declined",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "status": "REJECTED",
    "end_user_ref": "u-42",
    "price_usd": 210.0,
    "by": "talent",
    "reason": "Below the floor."
  }
}
```

### creation.completed

A creation that one of your end users started in the embedded screens finished.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.job_id` | string (uuid) |  | The job. |
| `data.kind` | string |  | image or video. |
| `data.status` | string |  | COMPLETED. |
| `data.identity_id` | string (uuid) \| null |  | The person in it, when there is one. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who made it. |

```json
{
  "id": "evt_4a6b8f0e1d1f0c9a7b3e5d2c",
  "type": "creation.completed",
  "timestamp": "2026-11-27T10:22:11.000000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "job_id": "b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c",
    "kind": "video",
    "status": "COMPLETED",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "end_user_ref": "u-42"
  }
}
```

### creation.failed

A creation that one of your end users started in the embedded screens failed. Its credits are returned.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.job_id` | string (uuid) |  | The job. |
| `data.kind` | string |  | image or video. |
| `data.status` | string |  | FAILED. |
| `data.identity_id` | string (uuid) \| null |  | The person in it, when there is one. |
| `data.end_user_ref` | string \| null |  | Your id for the end user who made it. |
| `data.error` | string \| null |  | Why it failed, up to 300 characters. |

```json
{
  "id": "evt_8f0e1d1f0c9a7b3e5d2c4a6b",
  "type": "creation.failed",
  "timestamp": "2026-11-27T10:22:11.000000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "job_id": "b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c",
    "kind": "video",
    "status": "FAILED",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "end_user_ref": "u-42",
    "error": "The render did not finish."
  }
}
```

### wallet.low_balance

A charge took the wallet balance under the low-balance threshold on your account.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.balance_usd` | number |  | The balance after the charge, in USD. |
| `data.threshold_usd` | number |  | The threshold on your account, in USD. |
| `data.currency` | string |  | USD. |

```json
{
  "id": "evt_0e1d1f0c9a7b3e5d2c4a6b8f",
  "type": "wallet.low_balance",
  "timestamp": "2026-11-27T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "balance_usd": 60.0,
    "threshold_usd": 100.0,
    "currency": "USD"
  }
}
```

### wallet.topped_up

A wallet top-up was paid and credited.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.amount_usd` | number |  | The amount credited, in USD. |
| `data.balance_usd` | number |  | The balance after the credit, in USD. |
| `data.currency` | string |  | USD. |
| `data.payment_id` | string \| null |  | The payment reference: the sale_id of the top-up. |

```json
{
  "id": "evt_1d1f0c9a7b3e5d2c4a6b8f0e",
  "type": "wallet.topped_up",
  "timestamp": "2026-11-26T14:02:41.000000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "amount_usd": 1000.0,
    "balance_usd": 1000.0,
    "currency": "USD",
    "payment_id": "SALE-8F2K1"
  }
}
```

### payout.requested

A payout of your revenue share was requested, from the API or from the revenue screen.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.payout_id` | string (uuid) |  | The payout request. |
| `data.amount_usd` | number |  | The amount requested, in USD. |
| `data.currency` | string |  | USD. |

```json
{
  "id": "evt_c9a7b3e5d2c4a6b8f0e1d1f0",
  "type": "payout.requested",
  "timestamp": "2026-11-27T10:30:00.500000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "payout_id": "e2f1a0b9-8c7d-4e6f-a5b4-c3d2e1f0a9b8",
    "amount_usd": 120.0,
    "currency": "USD"
  }
}
```

### consent_request.created

A creator you brought received a consent request.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.consent_request_id` | string (uuid) |  | The request. |
| `data.identity_id` | string (uuid) |  | The creator. |
| `data.partner_user_ref` | string \| null |  | Your id for the creator. |
| `data.requester` | string \| null |  | Who asks. |
| `data.use_case` | string \| null |  | What they ask to do. |

```json
{
  "id": "evt_b3e5d2c4a6b8f0e1d1f0c9a7",
  "type": "consent_request.created",
  "timestamp": "2026-11-27T11:02:00.000000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "consent_request_id": "6b5a4c3d-2e1f-4a0b-9c8d-7e6f5a4b3c2d",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "partner_user_ref": "creator-1187",
    "requester": "Example Brand",
    "use_case": "A product video for social"
  }
}
```

### promotion.approved

The talent approved a shop link. data.tracked_url is the link she shares; the budget can be paid now.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.promotion_id` | string (uuid) |  | The shop link. |
| `data.license_id` | string (uuid) \| null |  | The license it came with. |
| `data.identity_id` | string (uuid) \| null |  | The talent. |
| `data.end_user_ref` | string |  | Your id for the user who bought it. Absent when your own account bought it. |
| `data.tracked_url` | string |  | The link she shares. |

```json
{
  "id": "evt_9b3e5d2c4a6b8f0e1d1f0c7a",
  "type": "promotion.approved",
  "timestamp": "2026-12-02T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "promotion_id": "5b1e7c2a-9d3f-4e6a-8b0c-1d2e3f4a5b6c",
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "tracked_url": "https://api.actorhub.ai/api/v1/promo/r/K7Q2M9XA",
    "end_user_ref": "u-42"
  }
}
```

### promotion.declined

The talent declined a shop link. Nothing was charged for it; the license and her post stand.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.promotion_id` | string (uuid) |  | The shop link. |
| `data.license_id` | string (uuid) \| null |  | The license it came with. |
| `data.identity_id` | string (uuid) \| null |  | The talent. |
| `data.end_user_ref` | string |  | Your id for the user who bought it. Absent when your own account bought it. |
| `data.tracked_url` | null |  | Always null: there is no link. |

```json
{
  "id": "evt_9b3e5d2c4a6b8f0e1d1f0c7a",
  "type": "promotion.declined",
  "timestamp": "2026-12-02T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "promotion_id": "5b1e7c2a-9d3f-4e6a-8b0c-1d2e3f4a5b6c",
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "tracked_url": null,
    "end_user_ref": "u-42"
  }
}
```

### sale.attributed

An order was attributed to a shop link. funded says whether the budget covered it; one that waits is paid after the next top-up. In test mode a sale reported with a test sales key sends it to your test subscriptions with test: true.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.promotion_id` | string (uuid) |  | The shop link. |
| `data.license_id` | string (uuid) \| null |  | The license it came with. |
| `data.identity_id` | string (uuid) \| null |  | The talent. |
| `data.end_user_ref` | string |  | Your id for the user who bought it. Absent when your own account bought it. |
| `data.conversion_id` | string (uuid) |  | The recorded sale, as POST /shop-links/sales answered. |
| `data.order_ref` | string |  | The store's order id. |
| `data.sale_amount_usd` | number |  | The amount the store reported, in USD. |
| `data.talent_commission_usd` | number |  | Her commission. |
| `data.platform_commission_usd` | number |  | ACTORHUB's part. |
| `data.funded` | boolean |  | true when it was drawn from the budget. |
| `data.test` | boolean |  | Present and true only for a sale reported with a test key. |

```json
{
  "id": "evt_9b3e5d2c4a6b8f0e1d1f0c7a",
  "type": "sale.attributed",
  "timestamp": "2026-12-02T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "promotion_id": "5b1e7c2a-9d3f-4e6a-8b0c-1d2e3f4a5b6c",
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "conversion_id": "9a8b7c6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d",
    "order_ref": "1001",
    "sale_amount_usd": 129.0,
    "talent_commission_usd": 15.48,
    "platform_commission_usd": 2.58,
    "funded": true,
    "end_user_ref": "u-42"
  }
}
```

### promotion.budget_low

The budget of a shop link fell under 20%. Sent once per top-up.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.promotion_id` | string (uuid) |  | The shop link. |
| `data.license_id` | string (uuid) \| null |  | The license it came with. |
| `data.identity_id` | string (uuid) \| null |  | The talent. |
| `data.end_user_ref` | string |  | Your id for the user who bought it. Absent when your own account bought it. |
| `data.budget_usd` | number |  | The budget so far. |
| `data.budget_remaining_usd` | number |  | What is left. |

```json
{
  "id": "evt_9b3e5d2c4a6b8f0e1d1f0c7a",
  "type": "promotion.budget_low",
  "timestamp": "2026-12-02T10:15:03.120000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "promotion_id": "5b1e7c2a-9d3f-4e6a-8b0c-1d2e3f4a5b6c",
    "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "budget_usd": 300.0,
    "budget_remaining_usd": 41.2,
    "end_user_ref": "u-42"
  }
}
```

### sdk.released

We published a new version of the SDK. Sent to every subscription of your account, test and live, whether or not it lists this event, so your server hears about it with no change on your side. A subscription that does not list it gets one attempt, and a refusal does not count against it. Answer 200 to any type you do not handle. The SDK also tells you on its own: every API answer carries X-ActorHub-SDK-Latest and X-ActorHub-SDK-Minimum, and from 0.7.7 the client calls onUpdateAvailable (Python on_update_available) once, or writes one warning.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.kind` | string |  | platform for this SDK. |
| `data.version` | string |  | The new version. |
| `data.released_at` | string \| null |  | YYYY-MM-DD. |
| `data.required` | boolean |  | true when this release must be installed. |
| `data.minimum` | string \| null |  | The oldest version still supported. |
| `data.notes` | string[] |  | What changed, one line each. |
| `data.packages` | object |  | The package names: npm, pip and embed. |
| `data.install` | string |  | Where to get it: the release page of this version in the private repository. |

```json
{
  "id": "evt_c4a6b8f0e1d1f0c9a7b3e5d2",
  "type": "sdk.released",
  "timestamp": "2026-12-02T08:00:00.000000+00:00",
  "identity_id": null,
  "license_id": null,
  "data": {
    "kind": "platform",
    "version": "0.8.0",
    "released_at": "2026-12-02",
    "required": false,
    "minimum": "0.7.0",
    "notes": ["The packages have new names, nothing else changed."],
    "packages": { "npm": "@actorhubai/platform-sdk", "pip": "actorhub-platform", "embed": "@actorhubai/embed" },
    "install": "https://github.com/actorhubai/actorhub-sdk/releases/tag/v0.8.0"
  }
}
```

### identity.created

One of your users became talent: they finished joining (the talent_signup screen, or an onboarding link you minted) and their record was created. The envelope identity_id is their ACTORHUB identity, and data.end_user_ref is your own id for them: this is how your server learns which of its users it was. identity.verified follows, usually within seconds.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.end_user_ref` | string |  | Your id for the person: the endUser.ref of the session they joined in (or the partner_user_id of the onboarding link). Absent for a person who did not join through you. |
| `data.tenant_id` | string (uuid) \| null |  | The agency the creator belongs to, when there is one. |
| `data.display_name` | string \| null |  | Their public display name. |
| `data.status` | string |  | PROCESSING. |

```json
{
  "id": "evt_e5d2c4a6b8f0e1d1f0c9a7b3",
  "type": "identity.created",
  "timestamp": "2026-11-21T09:30:12.000000+00:00",
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "license_id": null,
  "data": {
    "end_user_ref": "u-42",
    "tenant_id": null,
    "display_name": "Maya Cohen",
    "status": "PROCESSING"
  }
}
```

### identity.verified

One of your users passed the live check and is verified: from now on they are talent and can be licensed. Mark the user as talent in your own records on this event (data.end_user_ref says who); the browser event talent.signed_up is for the interface only.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.end_user_ref` | string |  | Your id for the person, as on identity.created. |
| `data.tenant_id` | string (uuid) \| null |  | The agency the creator belongs to, when there is one. |
| `data.verification_method` | string \| null |  | How they were verified, for example live_selfie. |
| `data.status` | string |  | VERIFIED. |

```json
{
  "id": "evt_d2c4a6b8f0e1d1f0c9a7b3e5",
  "type": "identity.verified",
  "timestamp": "2026-11-21T12:04:55.000000+00:00",
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "license_id": null,
  "data": {
    "end_user_ref": "u-42",
    "tenant_id": null,
    "verification_method": "live_selfie",
    "status": "VERIFIED"
  }
}
```

### consent_updated

A person you license, or a creator you brought, changed what they allow: commercial use, or the uses, brands or regions they exclude. Apply it to new work at once.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.previous` | object |  | The settings before: allow_commercial_use, allow_ai_training, allow_deepfake, blocked_categories, blocked_brands, blocked_regions. |
| `data.current` | object |  | The same settings after the change. |
| `data.policy_version` | string |  | The version of the consent policy. |

```json
{
  "id": "evt_c4a6b8f0e1d1f0c9a7b3e5d2",
  "type": "consent_updated",
  "timestamp": "2026-11-27T09:00:00.000000+00:00",
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "license_id": null,
  "data": {
    "previous": {
      "allow_commercial_use": true,
      "allow_ai_training": false,
      "allow_deepfake": false,
      "blocked_categories": [],
      "blocked_brands": [],
      "blocked_regions": []
    },
    "current": {
      "allow_commercial_use": true,
      "allow_ai_training": false,
      "allow_deepfake": false,
      "blocked_categories": ["tv"],
      "blocked_brands": ["example-rival.com"],
      "blocked_regions": ["RU"]
    },
    "policy_version": "2025.01.01"
  }
}
```

### consent_revoked

A person you license, or a creator you brought, was suspended. Stop making new work with them at once.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.revoked_permissions` | string[] |  | What was revoked. ["all"] on a suspension. |
| `data.reason` | string |  | Why, for example identity_suspended. |
| `data.effective_immediately` | boolean |  | true. |
| `data.affected_platforms` | string[] |  | ["*"]: every platform. |

```json
{
  "id": "evt_a6b8f0e1d1f0c9a7b3e5d2c4",
  "type": "consent_revoked",
  "timestamp": "2026-11-27T09:00:00.000000+00:00",
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "license_id": null,
  "data": {
    "revoked_permissions": ["all"],
    "reason": "identity_suspended",
    "effective_immediately": true,
    "affected_platforms": ["*"]
  }
}
```

### identity_deleted

A person you license, or a creator you brought, deleted their record from ACTORHUB. Stop making new work with them.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The event id, like evt_1f0c.... The same on every retry. Dedupe on it. |
| `type` | string |  | The event type. |
| `timestamp` | string |  | When the event was sent, ISO 8601 with a UTC offset. |
| `identity_id` | string (uuid) \| null |  | The person the event is about, when the event names one at the top level. |
| `license_id` | string (uuid) \| null |  | The license the event is about, when it names one at the top level. |
| `data.reason` | string |  | Why, for example user_request. |
| `data.deletion_final` | boolean |  | true. |
| `data.data_retention_days` | integer |  | Days until the retained data is removed: 30. |

```json
{
  "id": "evt_b8f0e1d1f0c9a7b3e5d2c4a6",
  "type": "identity_deleted",
  "timestamp": "2026-11-27T09:00:00.000000+00:00",
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "license_id": null,
  "data": {
    "reason": "user_request",
    "deletion_final": true,
    "data_retention_days": 30
  }
}
```

