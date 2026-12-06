# REST API reference

SDK 0.10.1, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

## SDK and REST, side by side

| REST | Node SDK | Python SDK |
|---|---|---|
| `GET /consent/status` | `actorhub.keyStatus` | `client.key_status` |
| `GET /marketplace/identities` | `actorhub.listTalent` | `client.list_talent` |
| `POST /pricing/quote` | `actorhub.quote` | `client.quote` |
| `GET /agent/wallet` | `actorhub.wallet` | `client.wallet` |
| `POST /agent/wallet/topup` | `actorhub.topUpWallet` | `client.top_up_wallet` |
| `POST /agent/license` | `actorhub.license` | `client.license` |
| `GET /agent/licenses` | `actorhub.licenses.list` | `client.licenses.list` |
| `GET /agent/licenses/{license_id}` | `actorhub.licenses.get` | `client.licenses.get` |
| `GET /marketplace/licenses/{license_id}/verify` | `actorhub.verifyLicense` | `client.verify_license` |
| `POST /agent/license/{license_id}/deliverable` | `actorhub.deliver` | `client.deliver` |
| `POST /agent/license/{license_id}/package` | `actorhub.licensePackage.start` | `client.license_package.start` |
| `GET /agent/license/{license_id}/package` | `actorhub.licensePackage.status` | `client.license_package.status` |
| `POST /agent/license/{license_id}/package/link` | `actorhub.licensePackage.link` | `client.license_package.link` |
| `POST /agent/negotiations` | `actorhub.negotiations.open` | `client.negotiations.open` |
| `POST /agent/negotiations/{negotiation_id}/offer` | `actorhub.negotiations.offer` | `client.negotiations.offer` |
| `POST /agent/negotiations/{negotiation_id}/accept` | `actorhub.negotiations.accept` | `client.negotiations.accept` |
| `GET /agent/negotiations/{negotiation_id}` | `actorhub.negotiations.get` | `client.negotiations.get` |
| `GET /agent/negotiations` | `actorhub.negotiations.list` | `client.negotiations.list` |
| `POST /agent/embed/sessions` | `actorhub.embed.createSession` | `client.embed.create_session` |
| `GET /agent/embed/theme` | `actorhub.embed.getTheme` | `client.embed.get_theme` |
| `PUT /agent/embed/theme` | `actorhub.embed.setTheme` | `client.embed.set_theme` |
| `GET /agent/embed/origins` | `actorhub.embed.getOrigins` | `client.embed.get_origins` |
| `PUT /agent/embed/origins` | `actorhub.embed.setOrigins` | `client.embed.set_origins` |
| `POST /agent/products/resolve` | `actorhub.resolveProduct` | `client.resolve_product` |
| `POST /agent/create/image` | `actorhub.createImage` | `client.create_image` |
| `POST /agent/create/talent-video` | `actorhub.createTalentVideo` | `client.create_talent_video` |
| `POST /agent/create/ad` | `actorhub.createAd` | `client.create_ad` |
| `GET /agent/creations` | `actorhub.listCreations` | `client.list_creations` |
| `GET /agent/creations/{job_id}` | `actorhub.getCreation` | `client.get_creation` |
| `POST /agent/talents/sessions` | `actorhub.partnerTalent.createSession` | `client.partner_talent.create_session` |
| `GET /agent/talents` | `actorhub.partnerTalent.list` | `client.partner_talent.list` |
| `GET /agent/talents/{identity_id}` | `actorhub.partnerTalent.get` | `client.partner_talent.get` |
| `GET /agent/talents/{identity_id}/summary` | `actorhub.partnerTalent.summary` | `client.partner_talent.summary` |
| `POST /agent/talents/{identity_id}/home-link` | `actorhub.partnerTalent.homeLink` | `client.partner_talent.home_link` |
| `GET /agent/shop-links` | `actorhub.shopLinks.list` | `client.shop_links.list` |
| `POST /agent/shop-links/{id}/budget` | `actorhub.shopLinks.fundBudget` | `client.shop_links.fund_budget` |
| `POST /agent/shop-links/{id}/end` | `actorhub.shopLinks.end` | `client.shop_links.end` |
| `POST /agent/shop-links/sales-keys` | `actorhub.shopLinks.salesKeys.create` | `client.shop_links.sales_keys.create` |
| `GET /agent/shop-links/sales-keys` | `actorhub.shopLinks.salesKeys.list` | `client.shop_links.sales_keys.list` |
| `PUT /agent/shop-links/sales-keys/{key_id}/shopify` | `actorhub.shopLinks.salesKeys.setShopifySecret` | `client.shop_links.sales_keys.set_shopify_secret` |
| `DELETE /agent/shop-links/sales-keys/{key_id}` | `actorhub.shopLinks.salesKeys.revoke` | `client.shop_links.sales_keys.revoke` |
| `POST /shop-links/sales` | `reportShopLinkSale` | `report_shop_link_sale` |
| `GET /agent/revenue` | `actorhub.revenue.get` | `client.revenue.get` |
| `POST /agent/revenue/payouts` | `actorhub.revenue.requestPayout` | `client.revenue.request_payout` |
| `POST /webhooks/subscriptions` | `actorhub.webhooks.create` | `client.webhooks.create` |
| `GET /webhooks/subscriptions` | `actorhub.webhooks.list` | `client.webhooks.list` |
| `GET /webhooks/subscriptions/{webhook_id}` | `actorhub.webhooks.get` | `client.webhooks.get` |
| `PATCH /webhooks/subscriptions/{webhook_id}` | `actorhub.webhooks.update` | `client.webhooks.update` |
| `DELETE /webhooks/subscriptions/{webhook_id}` | `actorhub.webhooks.delete` | `client.webhooks.delete` |
| `GET /webhooks/subscriptions/{webhook_id}/deliveries` | `actorhub.webhooks.deliveries` | `client.webhooks.deliveries` |
| `POST /webhooks/subscriptions/{webhook_id}/deliveries/{delivery_id}/retry` | `actorhub.webhooks.retryDelivery` | `client.webhooks.retry_delivery` |
| `POST /webhooks/subscriptions/{webhook_id}/test` | `actorhub.webhooks.test` | `client.webhooks.test` |
| `GET /webhooks/deliveries` | `actorhub.webhooks.allDeliveries` | `client.webhooks.all_deliveries` |
| `GET /audit/events` | `actorhub.auditEvents` | `client.audit_events` |

## REST API

## Authentication and key status

Base URL: https://api.actorhub.ai/api/v1. Server calls carry your key in the X-API-Key header. Keep the key on your server and never ship it in browser code. Three routes need no key: discovery, the price quote and the public license check. Routes marked "partner key" need a key that ACTORHUB issued to you (tier pro or enterprise); a self-serve key answers 403 there. Errors always use the envelope { "success": false, "error": { "code", "message", "details" } }.

### GET /consent/status

**Check your API key.** Returns the key that made the call: its tier, its limits and how much of the daily consent-check quota is used. Call it once at start-up to confirm the key works.

- Auth: X-API-Key (server key)
- Test mode: Works as in a live account.

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `api_key_id` | string (uuid) |  | The id of the key. |
| `name` | string |  | The name given to the key. |
| `platform` | string \| null |  | The platform label stored on the key. |
| `tier` | string |  | free, pro or enterprise. |
| `limits.queries_per_second` | integer |  | Consent checks per second for this tier: 10, 100 or 1000. |
| `limits.queries_per_day` | integer \| null |  | Consent checks per day for this tier: 1000, 100000, or null for no daily limit (enterprise). |
| `usage.total_queries` | integer |  | Consent checks made with this key in total. |
| `usage.daily_queries` | integer |  | Consent checks made today. |
| `usage.daily_remaining` | integer \| null |  | What is left today. null when there is no daily limit. |
| `usage.daily_reset_at` | string \| null |  | When the daily count resets, ISO 8601. |
| `last_used_at` | string \| null |  | When the key was last used, ISO 8601. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a narrow key (for example a publishable embed key) and cannot be used on this route. |

```bash
curl https://api.actorhub.ai/api/v1/consent/status \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const status = await actorhub.keyStatus()
console.log(status.tier)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

status = client.key_status()
print(status.tier)
```

Example response:

```json
{
  "api_key_id": "c1a2b3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
  "name": "Production server",
  "platform": "example",
  "tier": "pro",
  "limits": { "queries_per_second": 100, "queries_per_day": 100000 },
  "usage": {
    "total_queries": 1842,
    "daily_queries": 37,
    "daily_remaining": 99963,
    "daily_reset_at": "2026-11-28T00:00:00+00:00"
  },
  "last_used_at": "2026-11-27T10:14:58.220114+00:00"
}
```

- The limits in this response count consent checks. The general request limit per key is listed under Limits.
- The JavaScript SDK sends request fields in snake_case and returns response keys in camelCase. The Python SDK keeps snake_case.

## Discovery and pricing

Find verified real people and price a use. Both routes are public: no key is needed, so you can call them from a server or show results to a visitor before they sign in. Every person returned set their own terms and price. POST /pricing/quote answers money as decimal strings ("240.00"), unlike the license, wallet and revenue routes, which answer numbers (240.0). Parse money as a decimal (Decimal in Python; a decimal library or integer cents in JavaScript), never as a float you add up.

### GET /marketplace/identities

**Find people.** Lists verified people who have an active listing. Each one carries what a catalog card needs, and says whether a license is instant or needs their approval.

- Auth: Public
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `query` | string (max 200) |  | Free text. Up to 6 words, and every word must match. Matches names, descriptions, tags, country, language and category, in English and Hebrew. |
| `category` | string (max 50) |  | A listing category. Compared in upper case, for example actor, model, influencer, presenter, voice. |
| `page` | integer (1 to 500) |  | Default 1. |
| `limit` | integer (1 to 100) |  | Page size. Default 20. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `identities` | array |  | The people on this page. |
| `identities[].id` | string (uuid) |  | The identity_id you pass to quote, license and create. |
| `identities[].name` | string |  | Public display name. Same value as display_name. |
| `identities[].display_name` | string |  | Public display name. |
| `identities[].profile_image_url` | string \| null |  | Their profile photo, full size. |
| `identities[].thumbnail_url` | string \| null |  | The card photo the ACTORHUB marketplace shows: 4:5, 400px wide. Use it in grids and lists. |
| `identities[].status` | string |  | Always VERIFIED on this route. |
| `identities[].category` | string \| null |  | The category of their listing. |
| `identities[].headline` | string \| null |  | The short description of their listing, or its title. |
| `identities[].bio` | string \| null |  | Their bio. |
| `identities[].tags` | string[] |  | Tags of the listing. |
| `identities[].country` | string \| null |  | Their country, as they stated it. |
| `identities[].languages` | string[] |  | Languages they speak. |
| `identities[].gender` | string \| null |  | As they stated it. |
| `identities[].allows_commercial` | boolean |  | false means they do not license commercial use. |
| `identities[].licensing` | string |  | instant: POST /agent/license goes straight through. approval: the person approves each license, and POST /agent/license answers 403 approval_required. |
| `identities[].price_from_usd` | number \| null |  | The lowest price on their listing, in USD. null when the listing has no price tier. Use POST /pricing/quote for the exact price of a use. |
| `page` | integer |  | The page returned. |
| `limit` | integer |  | The page size used. |
| `total` | integer |  | How many people match. |

**Errors**

| Status | Code | When |
|---|---|---|
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |
| 429 | `rate_limit_exceeded` | Too many requests from this client. This answer does not use the standard error envelope: see Limits. |

```bash
curl "https://api.actorhub.ai/api/v1/marketplace/identities?query=chef&page=1&limit=20"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { identities, total } = await actorhub.listTalent({ query: 'chef', limit: 20 })
const instant = identities.filter((p) => p.licensing === 'instant')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

talent = client.list_talent(query="chef", limit=20)
for person in talent.identities:
    print(person.id, person.display_name)
```

Example response:

```json
{
  "identities": [
    {
      "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "name": "Maya Cohen",
      "display_name": "Maya Cohen",
      "profile_image_url": "https://api.actorhub.ai/media/identities/7c9e6679/profile.jpg",
      "status": "VERIFIED",
      "category": "INFLUENCER",
      "headline": "Chef and food creator",
      "bio": "Private chef. Cooks on camera for food and kitchen brands.",
      "tags": ["food", "kitchen", "lifestyle"],
      "country": "US",
      "languages": ["English", "Hebrew"],
      "gender": "female",
      "allows_commercial": true,
      "licensing": "instant",
      "price_from_usd": 120.0
    }
  ],
  "page": 1,
  "limit": 20,
  "total": 1
}
```

- Limited to 60 requests per minute per client IP.
- Only verified people with an active listing appear here.

### POST /pricing/quote

**Price a use.** Returns the price the person set for one use: a usage type, a duration and a territory. Call it before you show a price or create a license.

- Auth: Public
- Test mode: Works as in a live account.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `identity_id` | string (uuid) | yes | The person. |
| `duration_unit` | string | yes | One of day, week, month, year, perpetual. A quote prices any of them; a license is sold for at most one year, so perpetual is a price to show, not one to sell. |
| `duration_value` | integer (1 to 999) | yes | How many units. |
| `usage_type` | string | yes | One of private, commercial, tv, cinema, streaming, social, print, oohp, training. |
| `territory` | string[] |  | ISO country codes, or ["WW"] for worldwide. Default ["WW"]. Values are trimmed and upper-cased. |
| `exclusivity` | boolean |  | Default false. Licenses are non-exclusive: quote with false or leave it out. |
| `include_social_post` | boolean |  | Default false. Adds the price of the person posting the campaign on their own social accounts. Alone, it means one reel. |
| `social_post_formats` | string[] |  | Which posts: "REELS", "STORIES" or both. Default []. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `match` | boolean |  | false when the person has no price for this scope. Then the other fields are null and note explains. |
| `final_price_usd` | string \| null |  | The price in USD as a decimal string, for example "240.00". |
| `currency` | string \| null |  | USD. |
| `matched_rule_id` | string (uuid) \| null |  | The pricing rule that matched, when one did. |
| `breakdown.base_price_usd` | string |  | The price of one unit, decimal string. |
| `breakdown.duration_multiplier` | string |  | Decimal string. Equal to duration_value, or 1.0 for perpetual. |
| `breakdown.territory_multiplier` | string |  | Decimal string. |
| `breakdown.exclusivity_multiplier` | string |  | Decimal string. |
| `breakdown.social_post_usd` | string \| null |  | The flat price of the social post, when it was asked for. |
| `breakdown.social_post_formats` | string[] |  | The formats that price covers. |
| `note` | string \| null |  | Set when match is false. |

**Errors**

| Status | Code | When |
|---|---|---|
| 404 | `NOT_FOUND` | No such person, or the person is not open for business yet. |
| 400 | `VALIDATION_ERROR` | include_social_post was sent and the person does not offer to post on their own accounts. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/pricing/quote \
  -H "Content-Type: application/json" \
  -d '{
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "duration_unit": "month",
    "duration_value": 2,
    "usage_type": "social",
    "territory": ["US"]
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const quote = await actorhub.quote({
  identityId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  durationUnit: 'month',
  durationValue: 2,
  usageType: 'social',
  territory: ['US'],
})
if (quote.match) console.log(quote.finalPriceUsd)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

quote = client.quote(
    "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "month",
    2,
    "social",
    territory=["US"],
)
if quote.match:
    print(quote.final_price_usd)
```

Example response:

```json
{
  "match": true,
  "final_price_usd": "240.00",
  "currency": "USD",
  "matched_rule_id": null,
  "breakdown": {
    "base_price_usd": "120.00",
    "duration_multiplier": "2",
    "territory_multiplier": "1.0",
    "exclusivity_multiplier": "1.0",
    "social_post_usd": null,
    "social_post_formats": []
  },
  "note": null
}
```

- Money in this response is a decimal string ("240.00"), not a number. The license, wallet and revenue routes answer numbers (240.0) for the same amounts; the API keeps both as they are. Parse every amount as a decimal: Decimal(value) in Python, a decimal library or integer cents in JavaScript.
- The quote prices calendar units. The license call takes duration_days. Use 1 day per day, 7 per week, 30 per month and 365 per year so the license is priced like the quote.

## Wallet

Only for buying licenses from your own server with POST /agent/license: they are paid from a prepaid wallet in US dollars, which a person on your team funds through a hosted checkout page. Your users buying in the embedded screens pay in the checkout themselves; you fund nothing. The wallet, its admin screen and its webhook events are turned on for your account on request. Amounts here are JSON numbers in USD (5000.0), while POST /pricing/quote answers decimal strings ("240.00"). Parse money as a decimal (Decimal in Python; a decimal library or integer cents in JavaScript), never as a float you add up.

### GET /agent/wallet

**Read the wallet.** Returns the balance and the last 20 transactions of the wallet that belongs to the key.

- Auth: X-API-Key (server key)
- Test mode: Works as in a live account.

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `balance_usd` | number |  | The balance in USD. 0 when the wallet was never funded. |
| `currency` | string |  | USD. |
| `recent` | array |  | The last 20 transactions, newest first. |
| `recent[].type` | string |  | One of topup, license_debit, refund, adjustment. |
| `recent[].amount_usd` | number |  | Signed amount in USD. A debit is negative. |
| `recent[].balance_after` | number |  | The balance after this transaction, in USD. |
| `recent[].description` | string \| null |  | What it was for. |
| `recent[].at` | string \| null |  | ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a narrow key (for example a publishable embed key) and cannot be used on this route. |

```bash
curl https://api.actorhub.ai/api/v1/agent/wallet \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const wallet = await actorhub.wallet()
console.log(wallet.balanceUsd)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

wallet = client.wallet()
print(wallet.balance_usd)
```

Example response:

```json
{
  "balance_usd": 760.0,
  "currency": "USD",
  "recent": [
    {
      "type": "license_debit",
      "amount_usd": -240.0,
      "balance_after": 760.0,
      "description": "License Maya Cohen (social, US, 60d)",
      "at": "2026-11-27T10:15:02.418377+00:00"
    },
    {
      "type": "topup",
      "amount_usd": 1000.0,
      "balance_after": 1000.0,
      "description": "Platform wallet top-up",
      "at": "2026-11-26T14:02:40.000000+00:00"
    }
  ]
}
```

### POST /agent/wallet/topup

**Start a wallet top-up.** Creates a hosted checkout page that funds the wallet. Open checkout_url for a person on your team. The wallet is credited when the payment is confirmed.

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `amount_usd` | number | yes | The amount to add, in USD. Must be greater than 0. Rounded to 2 decimals. Send it in the JSON body. The query parameter ?amount_usd= of earlier versions still works; when both are sent, the body wins. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `checkout_url` | string |  | The hosted payment page. Open it in a browser. |
| `amount_usd` | number |  | The amount that will be credited, in USD. |
| `amount_ils` | number |  | The amount the payment page charges in its settlement currency (ILS), converted from USD at the current rate. |
| `sale_id` | string \| null |  | The payment reference. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 400 | `VALIDATION_ERROR` | amount_usd is 0 or negative. |
| 404 | `NOT_FOUND` | The account behind the key was not found. |
| 422 | `VALIDATION_ERROR` | amount_usd is missing from both the body and the query. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |
| 503 | `INTERNAL_ERROR` | The payment provider is not available. Retry later. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/wallet/topup \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "amount_usd": 1000 }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const topUp = await actorhub.topUpWallet(1000)
// Send a person on your team to topUp.checkoutUrl
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

top_up = client.top_up_wallet(1000)
print(top_up.checkout_url)
```

Example response:

```json
{
  "checkout_url": "https://payments.example/sale/SALE-8F2K1",
  "amount_usd": 1000.0,
  "amount_ils": 3650.0,
  "sale_id": "SALE-8F2K1"
}
```

- Answers 201.
- When the payment is confirmed, a wallet.topped_up webhook is sent.
- The SDKs never retry this call automatically.

## Licensing

A license is the right to use one person for one use, in a territory, for a period. Create it from the wallet in one call, read the licenses your account holds, hand finished work back to the person, and let anyone check a license in public. The person can stop new licenses at any time. A license already bought stays valid until it ends. price_usd of a license is a JSON number (240.0); the per-use prices in scope.usages are decimal strings ("240.00"), like POST /pricing/quote. Parse money as a decimal (Decimal in Python; a decimal library or integer cents in JavaScript), never as a float you add up.

### POST /agent/license

**License a person.** Creates an active license and charges its price to the wallet in the same transaction. The price is worked out on the server from the terms the person set. Works for people marked licensing: "instant" in discovery.

- Auth: X-API-Key (server key)
- Idempotency: Send an Idempotency-Key header (any string you choose, one per order). The first success is stored for 24 hours and a repeat with the same key returns the same license without charging again. A second request with the same key while the first is still running answers 409.
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `identity_id` | string (uuid) | yes | The person. |
| `license_type` | string | yes | One of single_use, subscription, unlimited, custom. |
| `usage_type` | string |  | One use. Required unless usage_types is sent. One of private, commercial, tv, cinema, streaming, social, print, oohp, training. The older values personal, editorial and educational are also accepted. |
| `usage_types` | string[] (1 to 9) |  | Several uses in one license, for example ["tv", "social"]. Send it in place of usage_type. The same values as usage_type, each one once. Each use is priced by the price the person set for it, and price_usd is their sum. |
| `duration_days` | integer (1 to 365) |  | How long the license runs. Default 30. This sets valid_until and the price. |
| `territory` | string[] (max 50) |  | ISO country codes, or ["WW"] for worldwide. Default ["WW"]. |
| `brand_domain` | string (max 255) |  | The business domain of the brand the license is for, for example example.com. A scheme, "www." and a path are ignored. Required when the person excludes any brand (422 brand_required). |
| `project_name` | string (max 255) |  | Who or what the license is for. Shown on the certificate. Also compared against the brands the person excludes. |
| `end_user_ref` | string (1 to 200) |  | Optional. Your own id for the end user this call acts for (the same value as a session end_user.ref). The license is recorded on that end user and webhooks carry end_user_ref. Without it nothing changes. In the SDK: endUserRef / end_user_ref. |
| `project_description` | string (max 2000) |  | Free text. |
| `allowed_platforms` | string[] (max 20) |  | The channels the work may run on, for example ["instagram", "tiktok"]. Default []. |
| `max_impressions` | integer (0 to 1000000000) |  | Optional cap on impressions. |
| `max_outputs` | integer (0 to 1000000) |  | Optional cap on outputs made under the license. |
| `duration_unit` | string |  | Optional: day, week, month, year or perpetual. Used for pricing only when it agrees with duration_days (day 1, week 7, month 30, year 365). Otherwise the price is derived from duration_days. |
| `duration_value` | integer (1 to 999) |  | How many duration_units. Send it together with duration_unit. |
| `exclusivity` | boolean |  | Default false. Licenses are non-exclusive: send false or leave it out (true answers 400 invalid). |
| `include_social_post` | boolean |  | Default false. The person also posts the campaign on their own social accounts, at the price they set. Refused when they do not offer it. |
| `social_post_formats` | string[] (max 2) |  | "REELS", "STORIES" or both. Default []. |
| `quoted_price_usd` | number (0 or more) |  | The quote you showed, for your own audit. The server always works out the price itself. |
| `payment_method` | string (max 40) |  | Accepted by the schema. Not used on this route: the wallet pays. |
| `consent_request_id` | string (uuid) |  | Accepted by the schema. Not used on this route. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `license_id` | string (uuid) |  | The new license. |
| `status` | string |  | active. |
| `identity.id` | string (uuid) |  | The person. |
| `identity.name` | string |  | Their public display name. |
| `scope.usage_type` | string |  | The use, in lower case. With several uses, the first one. |
| `scope.usage_types` | string[] |  | Every use the license covers, in the order you sent them. One entry for a single use. |
| `scope.usages` | object[] |  | Each use with the price worked out for it: { usage_type, price_usd }. price_usd is a string with two decimals, in USD. The prices add up to price_usd of the license. |
| `scope.territory` | string[] |  | Upper-cased country codes, or ["WW"]. |
| `scope.duration_days` | integer |  | The length of the license. |
| `scope.exclusivity` | boolean |  | false: licenses are non-exclusive. |
| `price_usd` | number |  | The price charged to the wallet, in USD. |
| `creator_payout_usd` | number |  | The part of the price credited to the person, in USD. |
| `platform_fee_usd` | number |  | The part of the price that is not paid to the person, in USD. Commercial terms are agreed per partner. |
| `wallet_balance_usd` | number |  | The wallet balance after the charge, in USD. |
| `valid_until` | string |  | ISO 8601 with a UTC offset. |
| `license_receipt` | object \| null |  | A receipt signed with ES256: { jws, kid, jwks_url, status_url, expires_at }. Verify jws against the keys at jwks_url without calling ACTORHUB. null when signing is unavailable. |
| `model_access.reference_image_url` | string \| null |  | A reference photo of the person that the license covers, for your own image-to-video pipeline. |
| `model_access.actor_pack` | object |  | Availability of an optional asset pack: { available, training_status, note }. available is false when there is none. Not needed for licensing or creation. |
| `model_access.note` | string |  | A plain-text reminder to present license_id as proof of the license. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a narrow key (for example a publishable embed key) and cannot be used on this route. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 409 | `CONFLICT` | Another request with the same Idempotency-Key is still being processed. Wait and repeat it. |
| 404 | `not_found` | No such person available for licensing. |
| 403 | `commercial_off` | The person does not license commercial use. |
| 403 | `approval_required` | The person approves each license personally (licensing: "approval" in discovery). It cannot be bought through this route. |
| 400 | `invalid` | exclusivity was true. |
| 403 | `talent_stopped` | The person, or their agency, stopped new licenses. |
| 403 | `not_available` | The person is not listed for licensing at the moment. |
| 403 | `region_blocked` | The territory names a country the person excludes, or it is ["WW"] while the person excludes any country. |
| 403 | `usage_blocked` | The person does not license this usage_type, or one of the usage_types. One refused use refuses the whole request: nothing is charged and no license is created. |
| 422 | `brand_required` | The person excludes some brands and the request has no brand_domain. Send the brand domain and retry. |
| 403 | `brand_blocked` | The person does not license this brand. |
| 400 | `VALIDATION_ERROR` | include_social_post was sent and the person does not offer it, or the license could not be priced with it. |
| 402 | `insufficient_credits` | The wallet balance is below the price. error.details carries required_usd and balance_usd. Top up, then retry with a new Idempotency-Key. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |
| 503 | `unavailable` | The account mode could not be read. Writes are refused until it can. Retry shortly. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/license \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Idempotency-Key: order-8812" \
  -H "Content-Type: application/json" \
  -d '{
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "license_type": "single_use",
    "usage_type": "social",
    "duration_days": 60,
    "territory": ["US"],
    "brand_domain": "example.com",
    "project_name": "Spring launch",
    "allowed_platforms": ["instagram", "tiktok"],
    "max_outputs": 10
  }'

# Several uses in one license: usage_types in place of usage_type
curl -X POST https://api.actorhub.ai/api/v1/agent/license \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Idempotency-Key: order-8813" \
  -H "Content-Type: application/json" \
  -d '{
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "license_type": "single_use",
    "usage_types": ["tv", "social"],
    "duration_days": 30,
    "territory": ["US"],
    "brand_domain": "example.com",
    "project_name": "Spring launch"
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const license = await actorhub.license(
  {
    identityId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
    licenseType: 'single_use',
    usageType: 'social',
    durationDays: 60,
    territory: ['US'],
    projectName: 'Spring launch',
    allowedPlatforms: ['instagram', 'tiktok'],
    maxOutputs: 10,
  },
  { idempotencyKey: 'order-8812' }
)
console.log(license.licenseId, license.validUntil)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

license = client.license(
    "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "single_use",
    "social",
    idempotency_key="order-8812",
    duration_days=60,
    territory=["US"],
    project_name="Spring launch",
    allowed_platforms=["instagram", "tiktok"],
    max_outputs=10,
)
print(license.license_id, license.valid_until)
```

Example response:

```json
{
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "status": "active",
  "identity": { "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7", "name": "Maya Cohen" },
  "scope": {
    "usage_type": "social",
    "territory": ["US"],
    "duration_days": 60,
    "exclusivity": false
  },
  "price_usd": 240.0,
  "wallet_balance_usd": 760.0,
  "valid_until": "2027-01-26T10:15:02.418377+00:00",
  "license_receipt": {
    "jws": "eyJhbGciOiJFUzI1NiIsImtpZCI6ImFjdG9yaHViLXRydXN0LXYyIn0.eyJsaWNlbnNlX2lkIjoiM2YyYjhjMWUifQ.MEUCIQD...",
    "kid": "actorhub-trust-v2",
    "jwks_url": "https://api.actorhub.ai/.well-known/jwks.json",
    "status_url": "https://api.actorhub.ai/api/v1/marketplace/licenses/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/verify",
    "expires_at": "2027-01-26T10:15:02.418377+00:00"
  },
  "model_access": {
    "reference_image_url": "https://api.actorhub.ai/media/identities/7c9e6679/reference.jpg",
    "actor_pack": {
      "available": false,
      "training_status": null,
      "note": "(informational text)"
    },
    "note": "Licensed likeness. Present this active license_id as proof of consent + license at verification time."
  }
}
```

- Answers 201.
- The response example leaves out creator_payout_usd and platform_fee_usd. Both are returned as numbers in USD.
- Both SDKs send an Idempotency-Key on every license call and generate one when you do not pass it. Pass your own order id so a retry from a new process is also safe.
- A license.created webhook is sent after the license is committed. A wallet.low_balance webhook is sent when the charge takes the balance under the threshold on your account.
- When the person excludes brands, pass brand_domain. Both SDKs take it: brandDomain in JavaScript (sent as brand_domain), brand_domain in Python.
- Several uses in one license: send "usage_types": ["tv", "social"] in place of usage_type. It is one license, one charge to the wallet and one certificate. The total is the sum of the price the person set for each use, with no bundle discount, and it is worked out on the server: a total sent in the request is not read.
- Response for several uses: "scope": { "usage_type": "tv", "usage_types": ["tv", "social"], "usages": [{ "usage_type": "tv", "price_usd": "500.00" }, { "usage_type": "social", "price_usd": "200.00" }], ... }, "price_usd": 700.0.
- Errors for several uses: an unknown use, the same use twice, an empty list or more than 9 uses answers 422. A use the person does not license answers 403 usage_blocked for the whole request. A request with a single usage_type behaves exactly as before.
- To show a price before buying several uses, call POST /pricing/quote once per use and add the results. The quote route prices one use per call.
- The SDKs take several uses: usageTypes in JavaScript, usage_types in Python.

### GET /agent/licenses

**List your licenses.** Lists the licenses your account holds, newest first: the ones bought with POST /agent/license and the ones your end users bought in the embedded screens.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Works in test mode, and lists the TEST licenses your demo checkouts wrote (test: true, status test, never valid). They are listed only while the account is in test mode: once it is live they answer 404, and they are deleted after 30 days.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `end_user_ref` | string (max 200) |  | Only the licenses of this end user (your own id for the person). |
| `identity_id` | string (uuid) |  | Only licenses of this person. |
| `status` | string |  | One of active, pending, expired, revoked. |
| `limit` | integer (1 to 200) |  | Default 50. |
| `offset` | integer (0 or more) |  | Default 0. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `items` | array |  | The licenses. Each item has the fields of GET /agent/licenses/{license_id}. |
| `total` | integer |  | How many licenses match the filters. |
| `limit` | integer |  | The limit used. |
| `offset` | integer |  | The offset used. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl "https://api.actorhub.ai/api/v1/agent/licenses?end_user_ref=u-42&status=active&limit=50" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { items, total } = await actorhub.licenses.list({ endUserRef: 'u-42', status: 'active' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

licenses = client.licenses.list(end_user_ref="u-42", status="active")
print(licenses.total)
```

Example response:

```json
{
  "items": [
    {
      "id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
      "identity": {
        "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
        "name": "Maya Cohen",
        "photo": "https://api.actorhub.ai/media/identities/7c9e6679/profile.jpg"
      },
      "usage_type": "social",
      "territory": ["US"],
      "valid_from": "2026-11-27T10:15:02.418377+00:00",
      "valid_until": "2026-12-27T10:15:02.418377+00:00",
      "price_usd": 240.0,
      "status": "active",
      "test": false,
      "end_user_ref": "u-42",
      "certificate_url": "https://api.actorhub.ai/api/v1/marketplace/licenses/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/pdf",
      "verify_url": "https://actorhub.ai/verify/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
      "created_at": "2026-11-27T10:15:02.418377+00:00"
    }
  ],
  "total": 1,
  "limit": 50,
  "offset": 0
}
```

### GET /agent/licenses/{license_id}

**Get one license.** Returns one license your account holds.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `license_id` | string (uuid, path) | yes | The license. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string (uuid) |  | The license id. |
| `identity` | object \| null |  | The person: { id, name, photo }. photo is a URL or null. The whole object is null when the person no longer exists. |
| `usage_type` | string |  | The use that was licensed, as sent (for example social). |
| `territory` | string[] |  | ISO country codes, or ["WW"] for worldwide. |
| `valid_from` | string \| null |  | ISO 8601 with a UTC offset. |
| `valid_until` | string \| null |  | ISO 8601 with a UTC offset. |
| `price_usd` | number \| null |  | The price paid, in USD. |
| `status` | string |  | active, pending, expired or revoked. A license issued in test mode shows test and never active. |
| `test` | boolean |  | true for a test license. A test license grants no rights. |
| `end_user_ref` | string \| null |  | Your id for the end user who bought it in the embedded screens. null for a license bought with POST /agent/license. |
| `certificate_url` | string |  | The address of the certificate PDF on the ACTORHUB API. |
| `verify_url` | string |  | The public page where anyone can check this license. |
| `created_at` | string \| null |  | ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |
| 404 | `NOT_FOUND` | No such license on this account. A license of another account also answers 404, never 403, and so does the TEST license of a demo checkout once the account is live. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/agent/licenses/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const license = await actorhub.licenses.get('3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

license = client.licenses.get("3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b")
```

Example response:

```json
{
  "id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "identity": {
    "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "name": "Maya Cohen",
    "photo": "https://api.actorhub.ai/media/identities/7c9e6679/profile.jpg"
  },
  "usage_type": "social",
  "territory": ["US"],
  "valid_from": "2026-11-27T10:15:02.418377+00:00",
  "valid_until": "2026-12-27T10:15:02.418377+00:00",
  "price_usd": 240.0,
  "status": "active",
  "test": false,
  "end_user_ref": "u-42",
  "certificate_url": "https://api.actorhub.ai/api/v1/marketplace/licenses/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/pdf",
  "verify_url": "https://actorhub.ai/verify/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "created_at": "2026-11-27T10:15:02.418377+00:00"
}
```

### GET /marketplace/licenses/{license_id}/verify

**Check a license in public.** Public. Says whether a license is valid right now, with a certificate number and a signed receipt. Use it to check a license at any moment, or give the link to a third party.

- Auth: Public
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `license_id` | string (uuid, path) | yes | The license. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string (uuid) |  | The license id. |
| `is_valid` | boolean |  | true only when status is active. |
| `status` | string |  | active, pending (not paid yet), expired, revoked, or test (issued in test mode, never valid). |
| `license_type` | string |  | In upper case, for example SINGLE_USE. |
| `usage_type` | string |  | The broad use in upper case: PERSONAL, COMMERCIAL, EDITORIAL or EDUCATIONAL. |
| `identity_name` | string |  | The public display name of the person, or "Verified talent". |
| `identity_id` | string (uuid) \| null |  | The person. |
| `licensee_name` | string |  | The public display name of the license holder, or "Licensed party". |
| `valid_from` | string \| null |  | ISO 8601 with a UTC offset. |
| `valid_until` | string \| null |  | ISO 8601 with a UTC offset. |
| `project_name` | string \| null |  | Who or what the license is for. |
| `certificate_number` | string |  | Like AH-1A2B-3C4D-5E6F. |
| `receipt` | object \| null |  | A receipt signed with ES256: { jws, kid, jwks_url, status_url, expires_at }. The public receipt does not name the license holder account. |
| `test` | boolean |  | true for a test license. |
| `notice` | string |  | Present only when test is true: says the license grants no rights. |

**Errors**

| Status | Code | When |
|---|---|---|
| 404 | `NOT_FOUND` | No license with this id. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/marketplace/licenses/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/verify
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const check = await actorhub.verifyLicense('3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b')
if (!check.isValid) stopUsing(check.id)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

check = client.verify_license("3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b")
print(check.is_valid, check.status)
```

Example response:

```json
{
  "id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "is_valid": true,
  "status": "active",
  "license_type": "SINGLE_USE",
  "usage_type": "COMMERCIAL",
  "identity_name": "Maya Cohen",
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "licensee_name": "Example Studio",
  "valid_from": "2026-11-27T10:15:02.418377+00:00",
  "valid_until": "2027-01-26T10:15:02.418377+00:00",
  "project_name": "Spring launch",
  "certificate_number": "AH-1A2B-3C4D-5E6F",
  "receipt": {
    "jws": "eyJhbGciOiJFUzI1NiIsImtpZCI6ImFjdG9yaHViLXRydXN0LXYyIn0.eyJsaWNlbnNlX2lkIjoiM2YyYjhjMWUifQ.MEUCIQD...",
    "kid": "actorhub-trust-v2",
    "jwks_url": "https://api.actorhub.ai/.well-known/jwks.json",
    "status_url": "https://api.actorhub.ai/api/v1/marketplace/licenses/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/verify",
    "expires_at": "2027-01-26T10:15:02.418377+00:00"
  },
  "test": false
}
```

- No personal data is returned: only public display names.

### POST /agent/license/{license_id}/deliverable

**Hand finished work to the person.** Puts a finished video or image, made under a license, in the gallery of the person. They can then post it on the channels the license allows.

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `license_id` | string (uuid, path) | yes | A license your account holds. |

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `video_url` | string (max 2048) | yes | The http or https address of the finished file. Used for an image too. |
| `kind` | string (max 10) |  | video or image. Default video. Any other value is stored as video. |
| `caption` | string (max 2000) |  | Suggested post text for the person. |
| `aspect_ratio` | string (max 16) |  | For example 9:16, 1:1 or 16:9. |
| `source` | string (max 100) |  | The product or tool that made it, for example your product name. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `deliverable_id` | string (uuid) |  | The id of the delivered item. |
| `identity_id` | string (uuid) |  | The person. |
| `license_id` | string (uuid) |  | The license. |
| `status` | string |  | delivered. |
| `allowed_platforms` | string[] |  | The channels the license allows. |
| `message` | string |  | A plain-text confirmation. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 404 | `NOT_FOUND` | No license with that id for this API key. |
| 409 | `CONFLICT` | The license is not active, or it has expired. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/license/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/deliverable \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "video_url": "https://cdn.example.com/renders/spring-launch.mp4",
    "kind": "video",
    "caption": "My mornings changed.",
    "aspect_ratio": "9:16",
    "source": "Example Studio"
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const delivery = await actorhub.deliver('3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b', {
  videoUrl: 'https://cdn.example.com/renders/spring-launch.mp4',
  kind: 'video',
  caption: 'My mornings changed.',
  aspectRatio: '9:16',
  source: 'Example Studio',
})
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

delivery = client.deliver(
    "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
    "https://cdn.example.com/renders/spring-launch.mp4",
    kind="video",
    caption="My mornings changed.",
    aspect_ratio="9:16",
    source="Example Studio",
)
```

Example response:

```json
{
  "deliverable_id": "a4c1e7d2-3b5f-4c6a-9d8e-7f6a5b4c3d2e",
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "status": "delivered",
  "allowed_platforms": ["instagram", "tiktok"],
  "message": "Delivered to the talent's gallery for publishing."
}
```

- Answers 201.
- The file must stay reachable at video_url: ACTORHUB stores the address, not a copy.

### POST /agent/license/{license_id}/package

**Build the license package.** Starts building the package of a license: one ZIP with the approved photos, video clips and voice recordings of the person, the license certificate and short guides, for use in your own tools. Answers ready at once when an up-to-date package already exists.

- Auth: X-API-Key (server key)
- Test mode: Allowed in demo/test mode for a real license the account holds: it builds a ZIP and charges nothing. A TEST license (from a demo checkout) has no materials package and answers 403: it was never paid, so it opens no person's photos, clips or voice.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `license_id` | string (uuid, path) | yes | An active license your account holds. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `status` | string |  | building or ready. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such license on this account. |
| 403 | `FORBIDDEN` | The license is not active, or the person is no longer available. error.message is not_active. |
| 503 | `INTERNAL_ERROR` | The build could not be queued. error.message is queue_unavailable. Retry. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/license/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/package \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { status } = await actorhub.licensePackage.start('3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

package = client.license_package.start("3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b")
print(package.status)
```

Example response:

```json
{
  "status": "building"
}
```

- Answers 202.
- One build runs at a time per license. A second call while one is running also answers building.

### GET /agent/license/{license_id}/package

**Check the package build.** Says where the build is. Poll it after starting a build, until status is ready. Asking is not downloading: nothing is logged.

- Auth: X-API-Key (server key)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `license_id` | string (uuid, path) | yes | An active license your account holds. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `status` | string |  | none (never built), building, ready, or a failure status. |
| `error` | string |  | Present when the build failed: a short code. |
| `at` | number |  | Present once a build started: Unix time in seconds when it started or ended. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such license on this account. |
| 403 | `FORBIDDEN` | The license is not active. error.message is not_active. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/agent/license/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/package \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { status } = await actorhub.licensePackage.status('3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

package = client.license_package.status("3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b")
print(package.status)
```

Example response:

```json
{
  "status": "ready",
  "at": 1795860902.41
}
```

### POST /agent/license/{license_id}/package/link

**Get a download link for the package.** Returns a fresh download link for a ready package. Each link lasts 24 hours and each request is logged. If the license terms or the files of the person changed since the build, a rebuild starts and this call answers 409.

- Auth: X-API-Key (server key)
- Test mode: Allowed in demo/test mode.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `license_id` | string (uuid, path) | yes | An active license your account holds. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `url` | string |  | The download address of the ZIP. |
| `expires_in` | integer |  | Seconds until the link stops working: 86400. |
| `test` | boolean |  | Present and true only for a test license. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such license on this account. |
| 403 | `FORBIDDEN` | The license is not active. error.message is not_active. |
| 409 | `CONFLICT` | error.message is not_ready: no finished build yet. Or rebuilding: the package was out of date and a new build started. Poll the status, then ask again. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/license/3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b/package/link \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { url, expiresIn } = await actorhub.licensePackage.link('3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

link = client.license_package.link("3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b")
print(link.url)
```

Example response:

```json
{
  "url": "https://storage.actorhub.ai/packages/3f2b8c1e/package.zip?X-Amz-Expires=86400&X-Amz-Signature=5f1c...",
  "expires_in": 86400
}
```

- Do not cache the link. Ask for a new one each time a person downloads.

## Negotiation

Offer a price instead of paying the listed one. You open a negotiation with an opening offer and the terms. The person answers at once through the rules they set: accept, counter or reject. When you accept their offer, the agreed price is charged to the wallet, either at once or after the person approves, as they chose.

### POST /agent/negotiations

**Open a negotiation.** Opens a negotiation with an opening offer. The answer of the person is already in the response: read status, standing_offer and next_step.

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `identity_id` | string (uuid) | yes | The person. |
| `price_usd` | number (greater than 0) | yes | Your opening offer, in USD. |
| `usage_type` | string (max 40) |  | One use. Default commercial. |
| `usage_types` | string[] (1 to 9) |  | Several uses in one negotiated license, in place of usage_type. The same rules as on POST /agent/license. |
| `territory` | string[] |  | ISO country codes, or ["WW"]. Default ["WW"]. |
| `duration_days` | integer (1 to 365) |  | Default 30. A negotiated license runs at most 365 days, or less when the person set a lower ceiling: longer answers 422 duration_too_long. |
| `exclusivity` | boolean |  | Default false. |
| `project_name` | string (max 255) |  | Who or what the license is for. |
| `brand_domain` | string (max 255) |  | The business domain of the brand. Required when the person excludes any brand. |
| `message` | string (max 500) |  | A short note with the offer. |
| `end_user_ref` | string (1 to 200) |  | Optional. Your own id for the end user this call acts for (the same value as a session end_user.ref). The negotiation is recorded on that end user and webhooks carry end_user_ref. Without it nothing changes. In the SDK: endUserRef / end_user_ref. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `negotiation_id` | string (uuid) |  | The id of the negotiation. |
| `status` | string |  | One of OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED, SIGNED. |
| `identity.id` | string (uuid) |  | The person. |
| `identity.name` | string |  | The public display name of the person. |
| `standing_offer` | object \| null |  | The offer on the table: { by, price_usd, terms }. by is BUYER or SELLER. price_usd is a number in USD. terms holds usage_type, territory, duration_days, exclusivity, project_name and brand_domain. |
| `agreed_price_usd` | number \| null |  | The agreed price in USD. Set only when status is ACCEPTED or SIGNED. |
| `license_id` | string (uuid) \| null |  | The license issued for this negotiation, once it is SIGNED. |
| `next_step` | string \| null |  | On write calls: accept_or_counter, rejected, licensed or awaiting_talent_approval. null on GET. |
| `reason` | string \| null |  | Why the person answered this way, in plain words. null on GET. |
| `thread` | array |  | Every offer, oldest first: { by, price_usd, terms, note, at }. at is ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 404 | `NOT_FOUND` | No such person, or the person is not available. |
| 403 | `FORBIDDEN` | The person does not allow commercial use. |
| 400 | `VALIDATION_ERROR` | The person belongs to the account that owns the key. |
| 403 | `talent_stopped` | The person, or their agency, stopped new licenses. |
| 403 | `not_available` | The person is not listed for licensing at the moment. |
| 403 | `region_blocked` | The territory names a country the person excludes, or it is ["WW"] while the person excludes any country. |
| 403 | `usage_blocked` | The person does not license this usage_type, or one of the usage_types. One refused use refuses the whole request: nothing is charged and no license is created. |
| 422 | `brand_required` | The person excludes some brands and the request has no brand_domain. Send the brand domain and retry. |
| 403 | `brand_blocked` | The person does not license this brand. |
| 422 | `duration_too_long` | duration_days is above 365, or above the ceiling the person set. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/negotiations \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "price_usd": 180,
    "usage_type": "social",
    "territory": ["US"],
    "duration_days": 30,
    "project_name": "Spring launch",
    "brand_domain": "example.com",
    "message": "One month of paid social."
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const negotiation = await actorhub.negotiations.open({
  identityId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  priceUsd: 180,
  usageType: 'social',
  territory: ['US'],
  durationDays: 30,
  projectName: 'Spring launch',
  message: 'One month of paid social.',
})
console.log(negotiation.status, negotiation.standingOffer)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

negotiation = client.negotiations.open(
    "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    180,
    usage_type="social",
    territory=["US"],
    duration_days=30,
    project_name="Spring launch",
    message="One month of paid social.",
)
print(negotiation.status, negotiation.standing_offer)
```

Example response:

```json
{
  "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
  "status": "COUNTERED",
  "identity": { "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7", "name": "Maya Cohen" },
  "standing_offer": {
    "by": "SELLER",
    "price_usd": 210.0,
    "terms": {
      "usage_type": "social",
      "territory": ["US"],
      "duration_days": 30,
      "exclusivity": false,
      "project_name": "Spring launch",
      "brand_domain": "example.com"
    }
  },
  "agreed_price_usd": null,
  "license_id": null,
  "next_step": "accept_or_counter",
  "reason": "Above the floor; meeting in the middle.",
  "thread": [
    {
      "by": "BUYER",
      "price_usd": 180.0,
      "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" },
      "note": "One month of paid social.",
      "at": "2026-11-27T10:15:02.418377+00:00"
    },
    {
      "by": "SELLER",
      "price_usd": 210.0,
      "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" },
      "note": "Above the floor; meeting in the middle.",
      "at": "2026-11-27T10:15:02.502911+00:00"
    }
  ]
}
```

- Answers 201.
- A negotiation expires 14 days after it opens. An expired one cannot be settled.
- When the person excludes brands, pass brand_domain. Both SDKs take it: brandDomain in JavaScript (sent as brand_domain), brand_domain in Python.
- The negotiation.* webhooks are sent for negotiations run in the embedded screens. For negotiations opened with this route, read the response and poll GET /agent/negotiations/{negotiation_id}.
- Several uses: the asking price is the sum of the price the person set for each use. A fixed negotiation price the person set is the price of one use and is not applied to several. An offer below the asking price is countered, not accepted. A use with no price set, or a use the person does not offer, rejects the offer. terms carries usage_types next to usage_type (the first use).
- A license that comes out of a negotiation lists its uses with price_usd null for each: the price was agreed as one figure.

### POST /agent/negotiations/{negotiation_id}/offer

**Send a counter-offer.** Sends a new price. The terms stay as they were opened: only the price and the note change. The person answers at once, as on open.

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `negotiation_id` | string (uuid, path) | yes | The negotiation. |

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `price_usd` | number (greater than 0) | yes | Your new offer, in USD. |
| `message` | string (max 500) |  | A short note. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `negotiation_id` | string (uuid) |  | The id of the negotiation. |
| `status` | string |  | One of OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED, SIGNED. |
| `identity.id` | string (uuid) |  | The person. |
| `identity.name` | string |  | The public display name of the person. |
| `standing_offer` | object \| null |  | The offer on the table: { by, price_usd, terms }. by is BUYER or SELLER. price_usd is a number in USD. terms holds usage_type, territory, duration_days, exclusivity, project_name and brand_domain. |
| `agreed_price_usd` | number \| null |  | The agreed price in USD. Set only when status is ACCEPTED or SIGNED. |
| `license_id` | string (uuid) \| null |  | The license issued for this negotiation, once it is SIGNED. |
| `next_step` | string \| null |  | On write calls: accept_or_counter, rejected, licensed or awaiting_talent_approval. null on GET. |
| `reason` | string \| null |  | Why the person answered this way, in plain words. null on GET. |
| `thread` | array |  | Every offer, oldest first: { by, price_usd, terms, note, at }. at is ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 404 | `NOT_FOUND` | No such negotiation on this account. |
| 409 | `CONFLICT` | The negotiation is not OPEN or COUNTERED, or your own offer is still waiting for an answer. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/negotiations/0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f/offer \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "price_usd": 195, "message": "Can we meet at 195?" }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const negotiation = await actorhub.negotiations.offer('0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f', {
  priceUsd: 195,
  message: 'Can we meet at 195?',
})
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

negotiation = client.negotiations.offer(
    "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
    195,
    message="Can we meet at 195?",
)
```

Example response:

```json
{
  "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
  "status": "COUNTERED",
  "identity": { "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7", "name": "Maya Cohen" },
  "standing_offer": {
    "by": "SELLER",
    "price_usd": 210.0,
    "terms": {
      "usage_type": "social",
      "territory": ["US"],
      "duration_days": 30,
      "exclusivity": false,
      "project_name": "Spring launch",
      "brand_domain": "example.com"
    }
  },
  "agreed_price_usd": null,
  "license_id": null,
  "next_step": "accept_or_counter",
  "reason": "Above the floor; meeting in the middle.",
  "thread": [
    {
      "by": "BUYER",
      "price_usd": 180.0,
      "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" },
      "note": "One month of paid social.",
      "at": "2026-11-27T10:15:02.418377+00:00"
    },
    {
      "by": "SELLER",
      "price_usd": 210.0,
      "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" },
      "note": "Above the floor; meeting in the middle.",
      "at": "2026-11-27T10:15:02.502911+00:00"
    }
  ]
}
```

### POST /agent/negotiations/{negotiation_id}/accept

**Accept the standing offer.** Accepts the offer of the person that is on the table. If the person lets agreed deals go through automatically, the license is issued and the wallet is charged now (next_step: licensed). Otherwise the price is locked and the person approves by hand (next_step: awaiting_talent_approval).

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `negotiation_id` | string (uuid, path) | yes | The negotiation. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `negotiation_id` | string (uuid) |  | The id of the negotiation. |
| `status` | string |  | One of OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED, SIGNED. |
| `identity.id` | string (uuid) |  | The person. |
| `identity.name` | string |  | The public display name of the person. |
| `standing_offer` | object \| null |  | The offer on the table: { by, price_usd, terms }. by is BUYER or SELLER. price_usd is a number in USD. terms holds usage_type, territory, duration_days, exclusivity, project_name and brand_domain. |
| `agreed_price_usd` | number \| null |  | The agreed price in USD. Set only when status is ACCEPTED or SIGNED. |
| `license_id` | string (uuid) \| null |  | The license issued for this negotiation, once it is SIGNED. |
| `next_step` | string \| null |  | On write calls: accept_or_counter, rejected, licensed or awaiting_talent_approval. null on GET. |
| `reason` | string \| null |  | Why the person answered this way, in plain words. null on GET. |
| `thread` | array |  | Every offer, oldest first: { by, price_usd, terms, note, at }. at is ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 404 | `NOT_FOUND` | No such negotiation on this account. |
| 409 | `CONFLICT` | The negotiation is not COUNTERED or ACCEPTED, or there is no offer from the person to accept. |
| 402 | `insufficient_credits` | The wallet balance is below the agreed price. error.details carries required_usd and balance_usd. Top up, then accept again. |
| 409 | `expired` | The negotiation has expired. Open a new one. |
| 403 | `talent_stopped` | The person, or their agency, stopped new licenses. |
| 403 | `not_available` | The person is not listed for licensing at the moment. |
| 403 | `region_blocked` | The territory names a country the person excludes, or it is ["WW"] while the person excludes any country. |
| 403 | `usage_blocked` | The person does not license this usage_type, or one of the usage_types. One refused use refuses the whole request: nothing is charged and no license is created. |
| 422 | `brand_required` | The person excludes some brands and the request has no brand_domain. Send the brand domain and retry. |
| 403 | `brand_blocked` | The person does not license this brand. |
| 422 | `duration_too_long` | The agreed duration is above the ceiling. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/negotiations/0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f/accept \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const negotiation = await actorhub.negotiations.accept('0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f')
if (negotiation.nextStep === 'licensed') console.log(negotiation.licenseId)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

negotiation = client.negotiations.accept("0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f")
if negotiation.next_step == "licensed":
    print(negotiation.license_id)
```

Example response:

```json
{
  "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
  "status": "SIGNED",
  "identity": { "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7", "name": "Maya Cohen" },
  "standing_offer": {
    "by": "SELLER",
    "price_usd": 210.0,
    "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" }
  },
  "agreed_price_usd": 210.0,
  "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b",
  "next_step": "licensed",
  "reason": "Policy auto-approved.",
  "thread": [
    {
      "by": "BUYER",
      "price_usd": 180.0,
      "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" },
      "note": "One month of paid social.",
      "at": "2026-11-27T10:15:02.418377+00:00"
    },
    {
      "by": "SELLER",
      "price_usd": 210.0,
      "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" },
      "note": "Above the floor; meeting in the middle.",
      "at": "2026-11-27T10:15:02.502911+00:00"
    }
  ]
}
```

- The terms the person set are checked again at this step. A stop or a new exclusion made after the opening offer wins.
- The SDKs never retry this call automatically.

### GET /agent/negotiations/{negotiation_id}

**Get one negotiation.** Returns the state of a negotiation and its full thread. Poll it while you wait for the person to approve.

- Auth: X-API-Key (server key)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `negotiation_id` | string (uuid, path) | yes | The negotiation. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `negotiation_id` | string (uuid) |  | The id of the negotiation. |
| `status` | string |  | One of OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED, SIGNED. |
| `identity.id` | string (uuid) |  | The person. |
| `identity.name` | string |  | The public display name of the person. |
| `standing_offer` | object \| null |  | The offer on the table: { by, price_usd, terms }. by is BUYER or SELLER. price_usd is a number in USD. terms holds usage_type, territory, duration_days, exclusivity, project_name and brand_domain. |
| `agreed_price_usd` | number \| null |  | The agreed price in USD. Set only when status is ACCEPTED or SIGNED. |
| `license_id` | string (uuid) \| null |  | The license issued for this negotiation, once it is SIGNED. |
| `next_step` | string \| null |  | On write calls: accept_or_counter, rejected, licensed or awaiting_talent_approval. null on GET. |
| `reason` | string \| null |  | Why the person answered this way, in plain words. null on GET. |
| `thread` | array |  | Every offer, oldest first: { by, price_usd, terms, note, at }. at is ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such negotiation on this account. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/agent/negotiations/0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const negotiation = await actorhub.negotiations.get('0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

negotiation = client.negotiations.get("0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f")
```

Example response:

```json
{
  "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
  "status": "COUNTERED",
  "identity": { "id": "7c9e6679-7425-40de-944b-e07fc1f90ae7", "name": "Maya Cohen" },
  "standing_offer": {
    "by": "SELLER",
    "price_usd": 210.0,
    "terms": {
      "usage_type": "social",
      "territory": ["US"],
      "duration_days": 30,
      "exclusivity": false,
      "project_name": "Spring launch",
      "brand_domain": "example.com"
    }
  },
  "agreed_price_usd": null,
  "license_id": null,
  "next_step": null,
  "reason": null,
  "thread": [
    {
      "by": "BUYER",
      "price_usd": 180.0,
      "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" },
      "note": "One month of paid social.",
      "at": "2026-11-27T10:15:02.418377+00:00"
    },
    {
      "by": "SELLER",
      "price_usd": 210.0,
      "terms": { "usage_type": "social", "territory": ["US"], "duration_days": 30, "exclusivity": false, "project_name": "Spring launch", "brand_domain": "example.com" },
      "note": "Above the floor; meeting in the middle.",
      "at": "2026-11-27T10:15:02.502911+00:00"
    }
  ]
}
```

### GET /agent/negotiations

**List your negotiations.** Returns the negotiations your account opened, newest first, a page at a time. Page with the cursor until next_cursor is null.

- Auth: X-API-Key (server key)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `limit` | integer (1 to 200) |  | Default 50. |
| `cursor` | string |  | The next_cursor of the previous page. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `negotiations` | array |  | Up to limit items, newest first. |
| `negotiations[].negotiation_id` | string (uuid) |  | The negotiation. |
| `negotiations[].identity_id` | string (uuid) |  | The person. |
| `negotiations[].status` | string |  | OPEN, COUNTERED, ACCEPTED, REJECTED, EXPIRED or SIGNED. |
| `negotiations[].standing_price_usd` | number \| null |  | The price of the offer on the table, in USD. |
| `negotiations[].license_id` | string (uuid) \| null |  | The license, once issued. |
| `negotiations[].created_at` | string \| null |  | ISO 8601 with a UTC offset. |
| `next_cursor` | string \| null |  | Pass it as cursor for the next page. null on the last page. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 400 | `VALIDATION_ERROR` | The cursor is malformed. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl "https://api.actorhub.ai/api/v1/agent/negotiations?limit=50" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

let cursor: string | null = null
do {
  const page = await actorhub.negotiations.list({ limit: 50, cursor })
  for (const n of page.negotiations) console.log(n.negotiationId, n.status)
  cursor = page.nextCursor
} while (cursor)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

cursor = None
while True:
    page = client.negotiations.list(limit=50, cursor=cursor)
    for n in page.negotiations:
        print(n.negotiation_id, n.status)
    cursor = page.next_cursor
    if cursor is None:
        break
```

Example response:

```json
{
  "negotiations": [
    {
      "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f",
      "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "status": "COUNTERED",
      "standing_price_usd": 210.0,
      "license_id": null,
      "created_at": "2026-11-27T10:15:02.418377+00:00"
    }
  ],
  "next_cursor": null
}
```

- Without limit and cursor the answer is the first 50, as before 0.10.0, now with next_cursor.
- The cursor marks the last row of a page, so a negotiation opened while you page neither repeats nor hides a row.

## Platform Kit: server calls

The Platform Kit shows ACTORHUB screens inside your product, in your colors, logo and font. Your server mints a short session for the person who is signed in, your page puts the returned url in an iframe, and the screens post events to your page. These five routes are everything your server calls. They need a partner key and refuse any request that carries an Origin header.

### POST /agent/embed/sessions

**Mint a session.** Returns the iframe url for one person. Call it from your server each time the screens open, behind your own login. The session token is in the fragment of the url, so it never reaches a server log.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Allowed in demo/test mode. The response carries test_mode: true and the screens then show real people and prices but take no payment, issue no license and send nothing to a person.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `role` | string | yes | client for one of your users, or admin for a member of your own staff. |
| `end_user.ref` | string (1 to 200) |  | Your own stable id for the person. Required when role is client. On an admin session it is the id of the staff member. |
| `end_user.name` | string (max 200) |  | Their name. Stored and refreshed on each session. |
| `end_user.email` | string (max 320) |  | Their email, only once they have verified it with you. It opens their ACTORHUB account without a form, so it must be an address they control. |
| `screens` | string[] (max 30) |  | The screens this session may open. The first one opens first. Leave it out for every screen of the role. A name that does not belong to the role is refused. |
| `locale` | string |  | en or he. Default en. |
| `ttl_minutes` | integer (5 to 720) |  | How long the session lasts. Default 60. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `url` | string |  | The iframe address: https://actorhub.ai/embed/platform?p=<public id>#t=<token>. Do not store, cache or log it. |
| `expires_at` | integer |  | When the session ends: Unix time in seconds. |
| `test_mode` | boolean |  | true when the account is in demo/test mode. Only ACTORHUB changes it. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |
| 422 | `VALIDATION_ERROR` | role is missing or unknown, a client session has no end_user.ref, ttl_minutes is outside 5 to 720, or a field is malformed. |
| 422 | `VALIDATION_ERROR` | screens names a screen that does not belong to the role. error.message lists the known screens. |
| 503 | `unavailable` | The account mode could not be read. Writes are refused until it can. Retry shortly. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/embed/sessions \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "role": "client",
    "end_user": { "ref": "u-42", "name": "Dana Levi", "email": "dana@example.com" },
    "screens": ["marketplace", "talent", "checkout", "negotiations", "licenses", "create", "talent_signup", "talent_home"],
    "locale": "en",
    "ttl_minutes": 60
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { url, expiresAt } = await actorhub.embed.createSession({
  role: 'client',
  endUser: { ref: 'u-42', name: 'Dana Levi', email: 'dana@example.com' },
  // The buyer's side, then the talent's: join as talent, and their dashboard.
  screens: ['marketplace', 'talent', 'checkout', 'negotiations', 'licenses', 'create', 'talent_signup', 'talent_home'],
  locale: 'en',
  ttlMinutes: 60,
})
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

session = client.embed.create_session(
    "client",
    end_user={"ref": "u-42", "name": "Dana Levi", "email": "dana@example.com"},
    # The buyer's side, then the talent's: join as talent, and their dashboard.
    screens=["marketplace", "talent", "checkout", "negotiations", "licenses", "create", "talent_signup", "talent_home"],
    locale="en",
    ttl_minutes=60,
)
print(session.url)
```

Example response:

```json
{
  "url": "https://actorhub.ai/embed/platform?p=pl_k3Jm9aQx2LbT7wZe#t=eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiY2xpZW50In0.s1gn4tur3",
  "expires_at": 1795864502,
  "test_mode": false
}
```

- The first session for a new end_user.ref creates that end user on ACTORHUB. Licenses, negotiations and creations made in the screens are recorded on that end user, and webhooks carry end_user_ref.
- Send end_user.email for anyone who may join as talent, and only an address the person has verified with you: it is what lets talent_signup open their ACTORHUB account with no form, and the account and its password reset follow that address. Keep ref stable for the person; it is the link to that account on every later visit, not the email.
- A client session shows the person only their own records. An admin session shows your whole account.
- Revoking the API key that minted a session ends the session on its next request.

### GET /agent/embed/theme

**Read the theme.** Returns the look of the screens: the saved theme filled in with the defaults.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Works as in a live account.

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `theme.logo_url` | string \| null |  | Your logo, an https address. |
| `theme.brand_name` | string \| null |  | Your platform name, printed on certificates of licenses bought on your screens. |
| `theme.colors` | object |  | Six colors as #rrggbb: primary, background, surface, text, muted, accent. |
| `theme.font` | string |  | A Google Fonts family name. Default Inter. |
| `theme.radius` | integer |  | Corner radius in pixels, 0 to 32. Default 10. |
| `theme.mode` | string |  | light or dark. Default light. |
| `saved` | boolean |  | false when no theme was saved yet and the defaults are shown. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |

```bash
curl https://api.actorhub.ai/api/v1/agent/embed/theme \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { theme, saved } = await actorhub.embed.getTheme()
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

result = client.embed.get_theme()
print(result.theme, result.saved)
```

Example response:

```json
{
  "theme": {
    "logo_url": "https://example.com/logo.svg",
    "colors": {
      "primary": "#5b5bf7",
      "background": "#0b0b10",
      "surface": "#15151d",
      "text": "#f4f4f8",
      "muted": "#8a8aa0",
      "accent": "#22d3ee"
    },
    "font": "Inter",
    "radius": 12,
    "mode": "dark"
  },
  "saved": true
}
```

### PUT /agent/embed/theme

**Set the theme.** Saves the look of the screens. Send the fields you want to change: they are merged over the saved theme. Or send site_url and ACTORHUB reads your site and proposes a theme, which is saved only with save: true.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Sending theme fields is allowed in demo/test mode. Sending site_url is refused with 409 demo_mode, because it makes the server read a URL.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `logo_url` | string (max 1000) \| null |  | An https address. null or an empty string removes the logo. |
| `brand_name` | string (max 60) \| null |  | Your platform name as brands know it. A certificate of a license bought on your screens reads "Purchased on <brand_name>", issued and guaranteed by ACTORHUB. Plain text. Not set: your account name is used. |
| `colors` | object |  | Any of primary, background, surface, text, muted, accent. Each is #rgb or #rrggbb. An unknown key is refused. |
| `font` | string (max 60) |  | A Google Fonts family name: letters, digits and spaces. |
| `radius` | integer |  | Whole pixels, 0 to 32. |
| `mode` | string |  | light or dark. |
| `site_url` | string (max 2000) |  | An http or https address of your site. The theme is read from it. Fields sent next to it win over what was read. |
| `save` | boolean |  | Without site_url the theme is saved unless save is false. With site_url it is only proposed unless save is true. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `theme` | object |  | The full theme: logo_url, colors, font, radius, mode. |
| `saved` | boolean |  | Whether this call saved it. |
| `source` | string |  | given when you sent the fields, site when it was read from site_url. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |
| 409 | `demo_mode` | site_url was sent by an account in demo/test mode. |
| 422 | `VALIDATION_ERROR` | A theme value is wrong (a color that is not hex, an unknown color key, logo_url that is not https, a radius outside 0 to 32), or the site could not be read. error.message says which. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X PUT https://api.actorhub.ai/api/v1/agent/embed/theme \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "logo_url": "https://example.com/logo.svg",
    "colors": { "primary": "#5b5bf7", "background": "#0b0b10", "surface": "#15151d", "text": "#f4f4f8", "muted": "#8a8aa0", "accent": "#22d3ee" },
    "font": "Inter",
    "radius": 12,
    "mode": "dark"
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

await actorhub.embed.setTheme({
  logoUrl: 'https://example.com/logo.svg',
  colors: { primary: '#5b5bf7', background: '#0b0b10', surface: '#15151d', text: '#f4f4f8', muted: '#8a8aa0', accent: '#22d3ee' },
  font: 'Inter',
  radius: 12,
  mode: 'dark',
})

// Or read your site: a proposal first, then save it
const proposal = await actorhub.embed.fromSite('https://example.com', false)
await actorhub.embed.fromSite('https://example.com', true)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

client.embed.set_theme(
    logo_url="https://example.com/logo.svg",
    colors={"primary": "#5b5bf7", "background": "#0b0b10"},
    font="Inter",
    radius=12,
    mode="dark",
)

# Or read your site: a proposal first, then save it
proposal = client.embed.theme_from_site("https://example.com")
client.embed.theme_from_site("https://example.com", save=True)
```

Example response:

```json
{
  "theme": {
    "logo_url": "https://example.com/logo.svg",
    "colors": {
      "primary": "#5b5bf7",
      "background": "#0b0b10",
      "surface": "#15151d",
      "text": "#f4f4f8",
      "muted": "#8a8aa0",
      "accent": "#22d3ee"
    },
    "font": "Inter",
    "radius": 12,
    "mode": "dark"
  },
  "saved": true,
  "source": "given"
}
```

- Your staff can also change the theme in the branding screen, with a live preview.

### GET /agent/embed/origins

**Read the framing origins.** Returns the pages that may show the screens in an iframe.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Works as in a live account.

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `origins` | string[] |  | The allowed origins. Empty means no page may frame the screens. |
| `public_id` | string |  | The public id of your account in the iframe url, like pl_k3Jm9aQx2LbT7wZe. Not a secret. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |

```bash
curl https://api.actorhub.ai/api/v1/agent/embed/origins \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { origins } = await actorhub.embed.getOrigins()
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

result = client.embed.get_origins()
print(result.origins)
```

Example response:

```json
{
  "origins": ["https://app.example.com", "https://*.example.com"],
  "public_id": "pl_k3Jm9aQx2LbT7wZe"
}
```

### PUT /agent/embed/origins

**Set the framing origins.** Replaces the list of pages that may frame the screens. Any other page gets a refusal from the browser. Set it before the first session opens in your product.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: In test mode it only ADDS, and only local origins: http://localhost:<port> or http://127.0.0.1:<port> join the ones ACTORHUB set, and none is removed. An HTTPS origin answers 409 demo_mode: send it to ACTORHUB.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `origins` | string[] (max 10) | yes | Origins as a browser names them: scheme, host and optional port, no path. https only, except http://localhost and http://127.0.0.1 for development. A leading "*." covers every subdomain. A bare "*" is refused. An empty list is allowed: nobody may frame the screens. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `origins` | string[] |  | The saved list, cleaned and without duplicates. |
| `public_id` | string |  | The public id of your account. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 422 | `VALIDATION_ERROR` | origins is missing, or holds more than 10 values. |
| 422 | `VALIDATION_ERROR` | A value is not a valid origin (it has a path, it is http on a public host, or it is a bare "*"). error.message says which. |

```bash
curl -X PUT https://api.actorhub.ai/api/v1/agent/embed/origins \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "origins": ["https://app.example.com", "https://*.example.com"] }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

await actorhub.embed.setOrigins(['https://app.example.com', 'https://*.example.com'])
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

client.embed.set_origins(["https://app.example.com", "https://*.example.com"])
```

Example response:

```json
{
  "origins": ["https://app.example.com", "https://*.example.com"],
  "public_id": "pl_k3Jm9aQx2LbT7wZe"
}
```

- Remove your localhost origin before launch.

## Creation

Have ACTORHUB make the image, the video or the whole ad. Creation uses the approved reference photos of the person, so a licensed person can be used at once. Jobs are asynchronous: the create call answers 202 with a job_id, and you poll the job until it is COMPLETED or FAILED. Jobs are paid from the credits of the account, within a daily credit limit per key. A video with a person needs an active license for that person held by your account.

### POST /agent/products/resolve

**Turn a shop link into a product photo.** Reads a product or shop page and returns the product photo, its title and description. Pass the photo to the ad or talent video call.

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `url` | string (8 to 2048) | yes | A product or shop page. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `product_image_url` | string |  | The product photo. |
| `kind` | string |  | What kind of page was read. |
| `title` | string \| null |  | The product title. |
| `description` | string \| null |  | The product description. |
| `next` | string |  | A plain-text hint on what to call next. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 400 | `invalid` | The page could not be read, or no product photo was found. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/products/resolve \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "url": "https://shop.example.com/products/glow-serum" }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const product = await actorhub.resolveProduct('https://shop.example.com/products/glow-serum')
console.log(product.productImageUrl)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

product = client.resolve_product("https://shop.example.com/products/glow-serum")
print(product.product_image_url)
```

Example response:

```json
{
  "product_image_url": "https://shop.example.com/cdn/glow-serum.jpg",
  "kind": "product",
  "title": "Glow Serum 30ml",
  "description": "A daily vitamin C serum.",
  "next": "Pass product_image_url to create_ad, or to create_talent_video with a person."
}
```

### POST /agent/create/image

**Create an image.** Starts a still image from a prompt. Poll GET /agent/creations/{job_id} for the result.

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `prompt` | string (1 to 4000) | yes | What the image shows. |
| `resolution` | string |  | One of 1K, 2K, 4K. Default 4K. |
| `end_user_ref` | string (1 to 200) |  | Optional. Your own id for the end user this call acts for (the same value as a session end_user.ref). The creation is recorded on that end user and webhooks carry end_user_ref. Without it nothing changes. In the SDK: endUserRef / end_user_ref. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `job_id` | string (uuid) |  | The job to poll. |
| `status` | string |  | started. |
| `check_with` | string |  | check_creation: the name of the status call in the assistant tools. Over REST, poll GET /agent/creations/{job_id}. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 400 | `invalid` | A value is wrong. The message says which. |
| 402 | `insufficient_credits` | The account credits cannot cover the job. |
| 429 | `daily_limit` | The key used its daily credit limit for creation. It resets at midnight UTC. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/create/image \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "prompt": "A glass serum bottle on wet stone, soft morning light", "resolution": "2K" }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const job = await actorhub.createImage({
  prompt: 'A glass serum bottle on wet stone, soft morning light',
  resolution: '2K',
})
const image = await actorhub.waitForCreation(job.jobId)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

job = client.create_image("A glass serum bottle on wet stone, soft morning light", resolution="2K")
image = client.wait_for_creation(job.job_id)
```

Example response:

```json
{
  "job_id": "b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c",
  "status": "started",
  "check_with": "check_creation"
}
```

- Answers 202.
- The SDKs never retry a create call automatically.

### POST /agent/create/talent-video

**Create a video with a licensed person.** Starts a video of a person your account holds an active license for. The person performs the brief, with the product when you send its photo.

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `identity_id` | string (uuid) | yes | The licensed person. |
| `brief` | string (1 to 2000) | yes | What they do and say. |
| `ad_type` | string |  | One of unboxing, review, lifestyle, demo. Default lifestyle. |
| `product_image_url` | string (max 2048) |  | A photo of the product. |
| `resolution` | string |  | One of 480p, 720p, 1080p. Default 720p. |
| `aspect_ratio` | string |  | One of 9:16, 16:9, 1:1. Default 9:16. |
| `language` | string (max 8) |  | The spoken language as a code. Default en. |
| `performance` | string |  | talking: animates their own photograph, which holds the face most exactly. acting: speaks and performs in one pass. Default talking. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `job_id` | string (uuid) |  | The job to poll. |
| `status` | string |  | started. |
| `featuring` | string |  | The display name of the person. |
| `performance` | string |  | talking or acting. |
| `up_to_credits` | number |  | The most this job can cost, in credits. Held now. The unused part comes back when the job is done, all of it when it fails. |
| `charged` | string |  | A plain-text explanation of the hold. |
| `check_with` | string |  | check_creation. Over REST, poll GET /agent/creations/{job_id}. |
| `licence_note` | string |  | A plain-text reminder that the work is made under the terms the person set. |
| `profile` | string |  | The public page of the person. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 404 | `not_found` | No such verified person. |
| 403 | `commercial_off` | The person does not license commercial use. |
| 403 | `licence_required` | Your account holds no active license for this person, or it expired. Create one with POST /agent/license first. |
| 403 | `video_closed` | Video creation is not switched on for this account. |
| 400 | `invalid` | A value is wrong. The message says which. |
| 400 | `consent_required` | The person is held by an agency and its consent for this account is missing. |
| 402 | `insufficient_credits` | The account credits cannot cover the hold. |
| 429 | `busy` | The account already has 2 videos being made. Wait for one to finish. |
| 429 | `daily_limit` | The key used its daily credit limit. It resets at midnight UTC. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/create/talent-video \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "brief": "She unboxes the serum and says it changed her mornings",
    "ad_type": "unboxing",
    "product_image_url": "https://shop.example.com/cdn/glow-serum.jpg",
    "resolution": "720p",
    "aspect_ratio": "9:16",
    "language": "en",
    "performance": "talking"
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const job = await actorhub.createTalentVideo({
  identityId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  brief: 'She unboxes the serum and says it changed her mornings',
  adType: 'unboxing',
  productImageUrl: 'https://shop.example.com/cdn/glow-serum.jpg',
  resolution: '720p',
  aspectRatio: '9:16',
  language: 'en',
  performance: 'talking',
})
const video = await actorhub.waitForCreation(job.jobId)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

job = client.create_talent_video(
    "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "She unboxes the serum and says it changed her mornings",
    ad_type="unboxing",
    product_image_url="https://shop.example.com/cdn/glow-serum.jpg",
    resolution="720p",
    aspect_ratio="9:16",
    language="en",
    performance="talking",
)
video = client.wait_for_creation(job.job_id)
```

Example response:

```json
{
  "job_id": "b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c",
  "status": "started",
  "featuring": "Maya Cohen",
  "performance": "talking",
  "up_to_credits": 204.0,
  "charged": "up_to_credits held now; the unused part comes back when the video is done, all of it if it fails",
  "check_with": "check_creation",
  "licence_note": "This is made under the terms this person set on ACTORHUB. Publishing it commercially is a license, agreed on their profile.",
  "profile": "https://actorhub.ai/marketplace/7c9e6679-7425-40de-944b-e07fc1f90ae7"
}
```

- Answers 202.
- The license is checked again when the job starts. If the person stopped, or the license ended, the call is refused.

### POST /agent/create/ad

**Create a whole ad from a product.** Starts a complete video ad from a product photo: shot list, shots, cut and sound. It takes several minutes.

- Auth: X-API-Key (server key)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `product_image_url` | string (max 2048) | yes | A photo of the product. |
| `brief` | string (max 2000) |  | The message and tone of the ad. |
| `ad_type` | string |  | One of unboxing, review, lifestyle, demo. Default lifestyle. |
| `resolution` | string |  | One of 480p, 720p, 1080p. Default 720p. |
| `identity_id` | string (uuid) |  | Optional licensed person to feature. |
| `end_user_ref` | string (1 to 200) |  | Optional. Your own id for the end user this call acts for (the same value as a session end_user.ref). The creation is recorded on that end user and webhooks carry end_user_ref. Without it nothing changes. In the SDK: endUserRef / end_user_ref. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `job_id` | string (uuid) |  | The job to poll. |
| `status` | string |  | started. |
| `charged` | string |  | A plain-text explanation of the hold. |
| `up_to_credits` | number |  | The most this job can cost, in credits. Held now. The unused part comes back when the ad is done, all of it when it fails. |
| `check_with` | string |  | check_creation. Over REST, poll GET /agent/creations/{job_id}. |
| `note` | string |  | A plain-text reminder that an ad takes several minutes. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 403 | `video_closed` | Video creation is not switched on for this account. |
| 400 | `invalid` | A value is wrong. The message says which. |
| 402 | `insufficient_credits` | The account credits cannot cover the hold. |
| 429 | `busy` | The account already has 2 videos being made. Wait for one to finish. |
| 429 | `daily_limit` | The key used its daily credit limit. It resets at midnight UTC. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/create/ad \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "product_image_url": "https://shop.example.com/cdn/glow-serum.jpg",
    "brief": "Calm morning routine, warm light, one clear benefit",
    "ad_type": "lifestyle",
    "resolution": "720p"
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const job = await actorhub.createAd({
  productImageUrl: 'https://shop.example.com/cdn/glow-serum.jpg',
  brief: 'Calm morning routine, warm light, one clear benefit',
  adType: 'lifestyle',
  resolution: '720p',
})
const ad = await actorhub.waitForCreation(job.jobId)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

job = client.create_ad(
    "https://shop.example.com/cdn/glow-serum.jpg",
    brief="Calm morning routine, warm light, one clear benefit",
    ad_type="lifestyle",
    resolution="720p",
)
ad = client.wait_for_creation(job.job_id)
```

Example response:

```json
{
  "job_id": "b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c",
  "status": "started",
  "charged": "up_to_credits held now; the unused part comes back when the ad is done, all of it if it fails",
  "up_to_credits": 198.0,
  "check_with": "check_creation",
  "note": "An ad takes several minutes. Check the job rather than waiting on it."
}
```

- Answers 202.

### GET /agent/creations

**List recent creations.** Returns the latest jobs of the account, newest first.

- Auth: X-API-Key (server key)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `limit` | integer (1 to 20) |  | Default 8. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `creations` | array |  | The jobs, newest first. |
| `creations[].job_id` | string (uuid) |  | The job. |
| `creations[].what` | string |  | The kind of job, for example ugc-ad. |
| `creations[].status` | string |  | PENDING, PROCESSING, COMPLETED or FAILED. |
| `creations[].result_url` | string \| null |  | The finished file, once COMPLETED. |
| `creations[].credits` | number |  | Credits charged so far. |
| `creations[].made_at` | string \| null |  | ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl "https://api.actorhub.ai/api/v1/agent/creations?limit=8" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { creations } = await actorhub.listCreations({ limit: 8 })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

result = client.list_creations(limit=8)
for creation in result.creations:
    print(creation.job_id, creation.status)
```

Example response:

```json
{
  "creations": [
    {
      "job_id": "b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c",
      "what": "ugc-ad",
      "status": "COMPLETED",
      "result_url": "https://api.actorhub.ai/media/generations/b1946ac9/ad.mp4",
      "credits": 180.0,
      "made_at": "2026-11-27T10:20:41.000000+00:00"
    }
  ]
}
```

### GET /agent/creations/{job_id}

**Check a creation.** Says where a job has got to and returns the file when it is done. Poll it every few seconds after a create call.

- Auth: X-API-Key (server key)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `job_id` | string (uuid, path) | yes | The job_id from a create call. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `job_id` | string (uuid) |  | The job. |
| `status` | string |  | PENDING, PROCESSING, COMPLETED or FAILED. |
| `result_url` | string \| null |  | The finished file, once COMPLETED. |
| `error_message` | string \| null |  | Why it failed, when FAILED. |
| `credits_charged` | number |  | Credits charged for the job. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `not_found` | No such job on this account. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/agent/creations/b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const creation = await actorhub.getCreation('b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c')

// Or poll until it is COMPLETED or FAILED (every 5 seconds, up to 15 minutes by default)
const done = await actorhub.waitForCreation('b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

creation = client.get_creation("b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c")

# Or poll until it is COMPLETED or FAILED (every 5 seconds, up to 15 minutes by default)
done = client.wait_for_creation("b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c")
```

Example response:

```json
{
  "job_id": "b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c",
  "status": "COMPLETED",
  "result_url": "https://api.actorhub.ai/media/generations/b1946ac9/video.mp4",
  "error_message": null,
  "credits_charged": 120.0
}
```

- The creation.completed and creation.failed webhooks are sent for jobs your end users start in the embedded screens. For jobs started with these REST routes, poll this route.

## Bring your own creators

For a signed-in user of yours, use the embedded talent_signup screen instead (Embedded screens): it needs no link, no form and no popup. The calls in this group are the older route, for creators who are not users signed in to your product (a link you email, an invitation): your server mints an onboarding link and your app opens it in a popup. The creator opens an account, uploads photos, records the consent line and passes a camera liveness check, all on ACTORHUB screens. Faces, recorded consent and liveness never pass through your servers. Every creator you bring is attributed to your account. Commercial terms are agreed per partner.

### POST /agent/talents/sessions

**Mint an onboarding link.** Returns a hosted onboarding link for one creator. Open the url in a popup. When they finish, they appear in GET /agent/talents.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `partner_user_id` | string (max 128) |  | Your own id for the creator. Returned later as partner_user_ref. |
| `creator_name` | string (max 120) |  | Shown on the onboarding page. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `session_id` | string (uuid) |  | The id of this onboarding session. |
| `url` | string |  | The onboarding page: https://actorhub.ai/onboard#t=<token>. The token is in the fragment. |
| `expires_in_seconds` | integer |  | How long the link works: 86400 (24 hours). |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 429 | `daily_limit` | The key minted its daily limit of onboarding links. It resets at midnight UTC. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/talents/sessions \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "partner_user_id": "creator-1187", "creator_name": "Maya Cohen" }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const session = await actorhub.partnerTalent.createSession({
  partnerUserId: 'creator-1187',
  creatorName: 'Maya Cohen',
})
// Open session.url in a popup
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

session = client.partner_talent.create_session(
    partner_user_id="creator-1187",
    creator_name="Maya Cohen",
)
print(session.url)
```

Example response:

```json
{
  "session_id": "2b7d1c94-6a3e-4f58-9c0d-8e1f2a3b4c5d",
  "url": "https://actorhub.ai/onboard#t=eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJvbmJvYXJkIn0.s1gn4tur3",
  "expires_in_seconds": 86400
}
```

- Answers 201.
- When the creator finishes, the popup posts { "actorhub": "onboard", "status": "done", "identity_id": "..." } to the window that opened it. Accept it only from https://actorhub.ai and treat it as a hint to refresh: the creator is in review until the identity.verified webhook arrives.

### GET /agent/talents

**List the creators you brought.** Returns the creators attributed to your account, newest first, with where each one stands.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `limit` | integer (1 to 100) |  | Default 50. |
| `offset` | integer (0 or more) |  | Default 0. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `(array)` | array |  | The response is a JSON array, not an object. Each item has the fields below. |
| `[].identity_id` | string (uuid) |  | The creator on ACTORHUB. |
| `[].name` | string |  | Their public display name. |
| `[].partner_user_ref` | string \| null |  | The partner_user_id you sent when you minted their onboarding link. |
| `[].status` | string |  | pending (in review), verified, rejected or removed. |
| `[].listed` | boolean |  | true when they have an active listing and can be licensed. |
| `[].has_voice` | boolean |  | true when a voice is on file for them. |
| `[].training_status` | string \| null |  | Status of an optional asset pack for this person, or null when there is none. Not needed for licensing or creation. |
| `[].created_at` | string \| null |  | ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl "https://api.actorhub.ai/api/v1/agent/talents?limit=50&offset=0" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const talents = await actorhub.partnerTalent.list({ limit: 50 })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

talents = client.partner_talent.list(limit=50)
for talent in talents:
    print(talent.identity_id, talent.status)
```

Example response:

```json
[
  {
    "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
    "name": "Maya Cohen",
    "partner_user_ref": "creator-1187",
    "status": "verified",
    "listed": true,
    "has_voice": true,
    "training_status": null,
    "created_at": "2026-11-21T09:30:11.000000+00:00"
  }
]
```

### GET /agent/talents/{identity_id}

**Get one creator.** Returns one creator you brought.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `identity_id` | string (uuid, path) | yes | The creator. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `identity_id` | string (uuid) |  | The creator on ACTORHUB. |
| `name` | string |  | Their public display name. |
| `partner_user_ref` | string \| null |  | The partner_user_id you sent when you minted their onboarding link. |
| `status` | string |  | pending (in review), verified, rejected or removed. |
| `listed` | boolean |  | true when they have an active listing and can be licensed. |
| `has_voice` | boolean |  | true when a voice is on file for them. |
| `training_status` | string \| null |  | Status of an optional asset pack for this person, or null when there is none. Not needed for licensing or creation. |
| `created_at` | string \| null |  | ISO 8601 with a UTC offset. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 404 | `not_found` | No creator with that id was brought by this account. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/agent/talents/7c9e6679-7425-40de-944b-e07fc1f90ae7 \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const talent = await actorhub.partnerTalent.get('7c9e6679-7425-40de-944b-e07fc1f90ae7')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

talent = client.partner_talent.get("7c9e6679-7425-40de-944b-e07fc1f90ae7")
```

Example response:

```json
{
  "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
  "name": "Maya Cohen",
  "partner_user_ref": "creator-1187",
  "status": "verified",
  "listed": true,
  "has_voice": true,
  "training_status": null,
  "created_at": "2026-11-21T09:30:11.000000+00:00"
}
```

### GET /agent/talents/{identity_id}/summary

**Get a creator summary.** Returns the numbers to show next to a creator in your product: open requests, licenses in force and what they earned this month.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `identity_id` | string (uuid, path) | yes | The creator. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `pending_requests` | integer |  | Consent requests waiting for their answer. |
| `active_licences` | integer |  | Paid licenses in force now. Test licenses are not counted. |
| `earned_this_month_usd` | number |  | What the creator earned from licenses paid since the first day of this month (UTC), in USD. |
| `listed` | boolean |  | true when they have an active listing. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 404 | `not_found` | No creator with that id was brought by this account. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/agent/talents/7c9e6679-7425-40de-944b-e07fc1f90ae7/summary \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const summary = await actorhub.partnerTalent.summary('7c9e6679-7425-40de-944b-e07fc1f90ae7')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

summary = client.partner_talent.summary("7c9e6679-7425-40de-944b-e07fc1f90ae7")
```

Example response:

```json
{
  "pending_requests": 1,
  "active_licences": 3,
  "earned_this_month_usd": 412.5,
  "listed": true
}
```

### POST /agent/talents/{identity_id}/home-link

**Mint a talent home link.** Returns a link to the talent home of a creator you brought: the page where they manage their photos, see who licensed them, answer requests and track earnings. Show it in an iframe inside your product.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise)
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `identity_id` | string (uuid, path) | yes | The creator. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `url` | string |  | The page: https://actorhub.ai/talent-home#t=<token>. The token is in the fragment. |
| `expires_in_hours` | integer |  | How long the link works. Default 72. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 404 | `not_found` | No creator with that id was brought by this account. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/talents/7c9e6679-7425-40de-944b-e07fc1f90ae7/home-link \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { url } = await actorhub.partnerTalent.homeLink('7c9e6679-7425-40de-944b-e07fc1f90ae7')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

link = client.partner_talent.home_link("7c9e6679-7425-40de-944b-e07fc1f90ae7")
print(link.url)
```

Example response:

```json
{
  "url": "https://actorhub.ai/talent-home#t=eyJhbGciOiJIUzI1NiJ9.eyJhdWQiOiJ0YWxlbnQtaG9tZSJ9.s1gn4tur3",
  "expires_in_hours": 72
}
```

- Answers 201.
- Send ACTORHUB the origin of your product first: only approved origins may frame the talent home.

## Shop links

A talent who posts your user's campaign on her Instagram can also link your user's product, and earn a commission on every real sale the link brings. Your user adds it in the embedded checkout, together with her post: the product page and her commission per sale (at least her own minimum, shown on her profile). When the license is paid she is asked; nothing goes live until she approves, and she may decline. Then your user prepays a commission budget, and each sale draws her commission plus ACTORHUB's 2% from it. A sale the budget does not cover waits for the next top-up. The link sends shoppers to the product page with ah_ref and UTM parameters; the store reports each order with a sales key, or a Shopify store sends its order webhook. Pass end_user_ref for one of your users. What the store must do: keep the ah_ref value from the landing page through its checkout (a cookie or the cart) and send it as code with the order; report the amount the commission is owed on, as one number, in USD or ILS (ILS is converted at the day's rate; the Shopify hook-up reports the order's total_price); report each order once (a repeat with the same order_ref is answered duplicate: true and counts once). There is no attribution window on our side: an order counts whenever it is reported with a live link's code. Refunds and cancelled orders are not handled yet: a reported sale stays, so report an order when it is final. To try the store side without money, see test mode on the two sales calls below.

### GET /agent/shop-links

**List a user's shop links.** Each shop link with its state, its tracked link, clicks, sales and budget.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `end_user_ref` | string |  | Your id for the user. Without it, the links your account bought itself. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `shop_links[].state` | string |  | awaiting_talent, live, awaiting_budget, declined or ended. |
| `shop_links[].tracked_url` | string \| null |  | The link she shares. null until she approves. |
| `shop_links[].code` | string |  | The code the store sees as ah_ref on the landing page, or as a coupon. |
| `shop_links[].commission_pct` | number |  | Her commission per sale, in percent. |
| `shop_links[].clicks` | number |  | Clicks on the link. |
| `shop_links[].sales` | number |  | Orders attributed to the link. |
| `shop_links[].sales_waiting_for_budget` | number |  | Orders the budget did not cover yet. |
| `shop_links[].budget_remaining_usd` | number |  | What is left of the budget, in USD. |
| `shop_links[].refund_due_usd` | number |  | After it ended: the unspent budget, refunded to your user. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |

```bash
curl "https://api.actorhub.ai/api/v1/agent/shop-links?end_user_ref=u-42" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { shopLinks } = await actorhub.shopLinks.list({ endUserRef: 'u-42' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

links = client.shop_links.list(end_user_ref="u-42")
```

Example response:

```json
{
  "shop_links": [
    {
      "id": "5b1e7c2a-9d3f-4e6a-8b0c-1d2e3f4a5b6c",
      "state": "live",
      "product_title": "Trail boots",
      "product_url": "https://shop.example.com/products/trail-boots",
      "code": "K7Q2M9XA",
      "tracked_url": "https://api.actorhub.ai/api/v1/promo/r/K7Q2M9XA",
      "commission_pct": 12.0,
      "platform_pct": 2.0,
      "clicks": 412,
      "sales": 9,
      "sales_waiting_for_budget": 0,
      "sales_usd": 1161.0,
      "commission_paid_usd": 139.32,
      "budget_usd": 300.0,
      "budget_remaining_usd": 137.46,
      "refund_due_usd": 0.0
    }
  ]
}
```

### POST /agent/shop-links/{id}/budget

**Add to the commission budget.** A hosted payment page for your user. Only after the talent approved. $50 to $50,000.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Refused: a budget is not paid in test mode.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `end_user_ref` | string |  | Your id for the user. |

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `amount_usd` | number | yes | 50 to 50000. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `checkout_url` | string |  | Open it for your user. The budget grows when the payment is confirmed, and orders that were waiting are paid. |
| `amount_usd` | number |  | In USD. |
| `amount_ils` | number |  | What the card is charged, in ILS. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `not_approved` | She has not approved it yet, or it ended. |

```bash
curl -X POST "https://api.actorhub.ai/api/v1/agent/shop-links/$ID/budget?end_user_ref=u-42" \
  -H "X-API-Key: $ACTORHUB_API_KEY" -H "Content-Type: application/json" \
  -d '{"amount_usd": 300}'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { checkoutUrl } = await actorhub.shopLinks.fundBudget(id, 300, { endUserRef: 'u-42' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

checkout = client.shop_links.fund_budget(link_id, 300, end_user_ref="u-42")
```

Example response:

```json
{ "checkout_url": "https://checkout.payme.io/...", "amount_usd": 300.0, "amount_ils": 1110.0 }
```

### POST /agent/shop-links/{id}/end

**End a shop link.** Closes the link: it stops redirecting and no further sale is attributed. What is left of the budget becomes refund_due_usd, and ACTORHUB refunds it to the card it was paid with.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `end_user_ref` | string |  | Your id for the user. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `state` | string |  | ended. |
| `refund_due_usd` | number |  | The unspent budget. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such shop link of this user. |

```bash
curl -X POST "https://api.actorhub.ai/api/v1/agent/shop-links/$ID/end?end_user_ref=u-42" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const link = await actorhub.shopLinks.end(id, { endUserRef: 'u-42' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

link = client.shop_links.end(link_id, end_user_ref="u-42")
```

Example response:

```json
{ "id": "5b1e7c2a-9d3f-4e6a-8b0c-1d2e3f4a5b6c", "state": "ended", "refund_due_usd": 137.46 }
```

### POST /agent/shop-links/sales-keys

**Create a store's sales key.** The key your user's store reports its orders with. Returned once: hand it to the store's backend, never to a browser. One key serves all of that user's shop links.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Returns a TEST key (it starts ahsk_test_, with test: true and sample_code). Nothing is saved: the key is not listed and cannot be revoked. It reports only against the sample code (see POST /shop-links/sales).

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `end_user_ref` | string |  | Your id for the user. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The key id. |
| `key` | string |  | Starts with ahsk_. Shown only here. |
| `hint` | string |  | Its last four characters. |
| `test` | boolean |  | Test mode only: true. |
| `sample_code` | string |  | Test mode only: the code to report a sale against, TESTLINK. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |

```bash
curl -X POST "https://api.actorhub.ai/api/v1/agent/shop-links/sales-keys?end_user_ref=u-42" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { key } = await actorhub.shopLinks.salesKeys.create({ endUserRef: 'u-42' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

key = client.shop_links.sales_keys.create(end_user_ref="u-42").key
```

Example response:

```json
{ "id": "0c9b8a7d-6e5f-4a3b-9c2d-1e0f9a8b7c6d", "key": "ahsk_...", "hint": "x7Qp" }
```

### GET /agent/shop-links/sales-keys

**List a user's sales keys.** The keys that are not revoked, without the key itself.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Works; a test key is not saved, so it is not listed.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `end_user_ref` | string |  | Your id for the user. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `keys[].id` | string |  | The key id. |
| `keys[].hint` | string |  | Its last four characters. |
| `keys[].shopify` | boolean |  | true when a Shopify secret is saved on it. |
| `keys[].created_at` | string \| null |  | ISO 8601. |
| `keys[].last_used_at` | string \| null |  | The last order it reported. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |

```bash
curl "https://api.actorhub.ai/api/v1/agent/shop-links/sales-keys?end_user_ref=u-42" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { keys } = await actorhub.shopLinks.salesKeys.list({ endUserRef: 'u-42' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

keys = client.shop_links.sales_keys.list(end_user_ref="u-42")
```

Example response:

```json
{ "keys": [{ "id": "0c9b8a7d-6e5f-4a3b-9c2d-1e0f9a8b7c6d", "hint": "x7Qp", "shopify": false, "created_at": "2026-12-02T10:00:00+00:00", "last_used_at": null }] }
```

### PUT /agent/shop-links/sales-keys/{key_id}/shopify

**Hook up a Shopify store.** For a store on Shopify, instead of calling POST /shop-links/sales. Save the store's webhook signing secret on a sales key, then create the webhook the answer names. The secret is the one Shopify shows under Settings, Notifications, Webhooks ("Your webhooks will be signed with..."), or the app's API secret key when the webhook is created by an app. Shopify then sends each paid order to webhook_url, signed in X-Shopify-Hmac-Sha256; an unsigned or wrongly signed call is answered 401.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `key_id` | string (uuid, path) | yes | The sales key. |
| `end_user_ref` | string |  | Your id for the user. |

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `secret` | string (8 to 200) | yes | The store's webhook signing secret. Stored encrypted; never returned. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string |  | The key id. |
| `shopify` | boolean |  | true. |
| `webhook_url` | string |  | Create a webhook to this address in the Shopify admin. It carries the key id; treat it as the address of this store only. |
| `topic` | string |  | orders/paid: the event to subscribe the webhook to, format JSON. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such key of this user, or it was revoked. |

```bash
curl -X PUT "https://api.actorhub.ai/api/v1/agent/shop-links/sales-keys/$KEY_ID/shopify?end_user_ref=u-42" \
  -H "X-API-Key: $ACTORHUB_API_KEY" -H "Content-Type: application/json" \
  -d '{"secret": "shpss_..."}'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { webhookUrl, topic } = await actorhub.shopLinks.salesKeys.setShopifySecret(keyId, secret, { endUserRef: 'u-42' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

setup = client.shop_links.sales_keys.set_shopify_secret(key_id, secret, end_user_ref="u-42")
print(setup.webhook_url, setup.topic)
```

Example response:

```json
{
  "id": "0c9b8a7d-6e5f-4a3b-9c2d-1e0f9a8b7c6d",
  "shopify": true,
  "webhook_url": "https://api.actorhub.ai/api/v1/shop-links/sales/shopify?key_id=0c9b8a7d-6e5f-4a3b-9c2d-1e0f9a8b7c6d",
  "topic": "orders/paid"
}
```

- How a Shopify order is matched to a shop link, in this order: a discount code on the order equal to the link's code; ah_ref in the order's landing_site (the shopper arrived through the tracked link in the same session); a note attribute named ah_ref (for a storefront that carries the value itself). An order with none of these is acknowledged and left alone.
- The amount is the order's total_price in the order's currency (USD or ILS), and the order id is its order_ref. An order of a link that is not live is acknowledged and not counted, so Shopify does not retry it.

### DELETE /agent/shop-links/sales-keys/{key_id}

**Revoke a sales key.** The key stops working at once, for POST /shop-links/sales and for its Shopify webhook.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `key_id` | string (uuid, path) | yes | The sales key. |
| `end_user_ref` | string |  | Your id for the user. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `revoked` | boolean |  | true. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such key of this user. |

```bash
curl -X DELETE "https://api.actorhub.ai/api/v1/agent/shop-links/sales-keys/$KEY_ID?end_user_ref=u-42" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

await actorhub.shopLinks.salesKeys.revoke(keyId, { endUserRef: 'u-42' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

client.shop_links.sales_keys.revoke(key_id, end_user_ref="u-42")
```

Example response:

```json
{ "id": "0c9b8a7d-6e5f-4a3b-9c2d-1e0f9a8b7c6d", "revoked": true }
```

### POST /shop-links/sales

**Report an order (the store).** Called by the store's backend, with its sales key and no API key. code is the ah_ref parameter on the page the shopper landed on, or the coupon they used. An order counts once, by order_ref.

- Auth: X-ActorHub-Sales-Key
- Test mode: With a test key (ahsk_test_...) and the sample code TESTLINK it answers like a paid sale, with test: true, and sends sale.attributed with test: true to your test subscriptions. Nothing is recorded and nobody is paid. Any other code answers 404 unknown_code, as a wrong code does live.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `code` | string | yes | The shop link's code. |
| `amount` | number | yes | What the commission is owed on, greater than 0. One number: we do not add or remove tax or shipping. |
| `currency` | string |  | USD or ILS. Default USD. |
| `order_ref` | string | yes | The store's order id. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `conversion_id` | string |  | The recorded sale. |
| `status` | string |  | paid (drawn from the budget) or waiting_for_budget. |
| `duplicate` | boolean |  | true when this order was already reported. |
| `test` | boolean |  | true when reported with a test key. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `bad_key` | No sales key, or a revoked one. |
| 404 | `unknown_code` | No shop link of this buyer has the code. |
| 409 | `not_live` | Not approved by the talent, or ended. |
| 422 | `invalid` | No order_ref, an amount that is not positive, or a currency other than USD or ILS. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/shop-links/sales \
  -H "X-ActorHub-Sales-Key: $SALES_KEY" -H "Content-Type: application/json" \
  -d '{"code": "K7Q2M9XA", "amount": 129.0, "currency": "USD", "order_ref": "1001"}'
```

```js
import { reportShopLinkSale } from '@actorhubai/sdk'

// ahRef: the ah_ref value your store kept from the landing page
const sale = await reportShopLinkSale({ salesKey: process.env.SALES_KEY ?? '', code: ahRef, amount: 129, orderRef: '1001' })
console.log(sale.status)
```

```python
import os

from actorhub import report_shop_link_sale

# ah_ref: the ah_ref value your store kept from the landing page
sale = report_shop_link_sale(os.environ["SALES_KEY"], code=ah_ref, amount=129, order_ref="1001")
print(sale.status)
```

Example response:

```json
{ "conversion_id": "9a8b7c6d-5e4f-4a3b-2c1d-0e9f8a7b6c5d", "status": "paid" }
```

## Revenue

Your account earns a share on licenses of creators you brought and on licenses your end users buy in the embedded screens. The share is agreed per partner. Read what you earned and ask for a payout. Amounts here are JSON numbers in USD, while POST /pricing/quote answers decimal strings. Parse money as a decimal (Decimal in Python; a decimal library or integer cents in JavaScript), never as a float you add up.

### GET /agent/revenue

**Read your revenue share.** Returns what your account earned, what is available to pay out, a total per month, the entries behind it and your payout requests.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `format` | string |  | json or csv. Default json. With csv the answer is a text/csv file with the columns date, license_id, identity_id, end_user_ref, role, points, sale_usd, share_usd. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `earned_usd` | number |  | Everything your account earned, in USD. |
| `paid_out_usd` | number |  | Payouts already completed, in USD. |
| `pending_payout_usd` | number |  | Payouts requested and not yet paid, in USD. |
| `available_usd` | number |  | What you can request now: earned minus paid and pending, in USD. |
| `currency` | string |  | USD. |
| `min_payout_usd` | number |  | The smallest payout you can request, in USD. |
| `rates` | object |  | The share terms on your account: referred_talent_pct, referred_buyer_pct, both_pct. The values are agreed per partner. |
| `test` | boolean |  | false on this route. |
| `monthly` | array |  | Newest month first: { month, usd, sales, sales_usd }. month is YYYY-MM. usd is your share. sales is the count of sales. sales_usd is their total. |
| `entries` | array |  | Up to 200 entries, newest first: { license_id, identity_id, end_user_ref, role, points, usd, sale_usd, at, month }. usd is your share of that sale. at is ISO 8601. |
| `payouts` | array |  | Your payout requests, newest first: { id, amount_usd, status, requested_at, completed_at, note }. status is pending, processing, completed, failed or canceled. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/agent/revenue \
  -H "X-API-Key: $ACTORHUB_API_KEY"

# The ledger as CSV
curl "https://api.actorhub.ai/api/v1/agent/revenue?format=csv" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const report = await actorhub.revenue.get()
const csv = await actorhub.revenue.csv()
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

report = client.revenue.get()
csv_text = client.revenue.csv()
```

Example response:

```json
{
  "earned_usd": 0.0,
  "paid_out_usd": 0.0,
  "pending_payout_usd": 0.0,
  "available_usd": 0.0,
  "currency": "USD",
  "min_payout_usd": 50.0,
  "rates": {
    "referred_talent_pct": "<agreed per partner>",
    "referred_buyer_pct": "<agreed per partner>",
    "both_pct": "<agreed per partner>"
  },
  "test": false,
  "monthly": [],
  "entries": [],
  "payouts": []
}
```

- The example shows an account before its first sale. The three values in rates are numbers in the real response.
- Test sales and test licenses never appear in this report.

### POST /agent/revenue/payouts

**Request a payout.** Asks ACTORHUB to pay out your available share. A person at ACTORHUB approves it and pays it to the payout destination on your account.

- Auth: X-API-Key (partner key issued by ACTORHUB, tier pro or enterprise). Server only: a request that carries an Origin header is refused with 400.
- Test mode: Refused with 409 and code demo_mode before anything is written. error.details is { "test": true }.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `amount_usd` | number (greater than 0) |  | The amount in USD. Leave it out to request everything available. At least the minimum payout, and at most what is available. |
| `note` | string (max 500) |  | A note for ACTORHUB. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string (uuid) |  | The payout request. |
| `amount_usd` | number |  | The amount requested, in USD. |
| `status` | string |  | pending on creation. Later processing, completed, failed or canceled. |
| `requested_at` | string \| null |  | ISO 8601 with a UTC offset. |
| `completed_at` | string \| null |  | ISO 8601, once paid. |
| `note` | string \| null |  | Your note. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The key is a self-serve key (tier free). This route needs a partner key issued by ACTORHUB. |
| 400 | `VALIDATION_ERROR` | The request carried an Origin header. Call this route from your server, never from a browser. |
| 409 | `demo_mode` | The account is in demo/test mode. Nothing was changed. |
| 400 | `VALIDATION_ERROR` | The amount is below the minimum payout, or above what is available. error.message says which. |
| 404 | `NOT_FOUND` | The account behind the key was not found. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/agent/revenue/payouts \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "amount_usd": 120, "note": "November" }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const payout = await actorhub.revenue.requestPayout({ amountUsd: 120, note: 'November' })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

payout = client.revenue.request_payout(amount_usd=120, note="November")
```

Example response:

```json
{
  "id": "e2f1a0b9-8c7d-4e6f-a5b4-c3d2e1f0a9b8",
  "amount_usd": 120.0,
  "status": "pending",
  "requested_at": "2026-11-27T10:30:00.000000+00:00",
  "completed_at": null,
  "note": "November"
}
```

- Answers 201.
- Set a payout destination with ACTORHUB before the first request.
- A payout.requested webhook is sent.

## Webhook subscriptions

Subscribe a URL on your server to the events you need. ACTORHUB signs every delivery with the secret of the subscription and retries a delivery that did not get a 2xx. Grant access and fulfil orders from verified webhooks, never from a browser event. The same API key that licenses and creates manages the subscriptions. In test mode the account creates TEST subscriptions and can send them signed sample events, so you can build and test your handler before you have a production server (see No server yet? Start here).

### POST /webhooks/subscriptions

**Create a subscription.** Subscribes a URL to a list of event types. The signing secret is returned only here: store it.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works in test mode. The subscription is created as a TEST one (test: true): it receives sample events from POST /webhooks/subscriptions/{webhook_id}/test and the payment.completed and license.created of your demo checkouts, all with test: true, and never a real event. Up to 5 active test subscriptions.

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `url` | string (URL) | yes | Where to send events. Must be a public https address: localhost, private IP ranges and cloud metadata addresses are refused. To receive events on your own machine, use a tunnel URL (for example from ngrok). |
| `events` | string[] (at least 1) | yes | Event types, exactly as listed under Webhook events. Duplicates are dropped. An unknown name is refused. |
| `secret` | string |  | Your own signing secret. When left out, one is generated, like whsec_.... |
| `name` | string (max 255) |  | A label. |
| `description` | string |  | A description. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string (uuid) |  | The id of the subscription. |
| `url` | string |  | Where events are sent. |
| `events` | string[] |  | The event types this subscription receives. |
| `secret` | string \| null |  | The signing secret. Returned only by the create call. null everywhere else. |
| `active` | boolean |  | false when the subscription is paused. |
| `is_failing` | boolean |  | true after 6 failed deliveries in a row. A failing subscription receives no new events until you set active to true again. |
| `name` | string \| null |  | Your label. |
| `description` | string \| null |  | Your description. |
| `total_deliveries` | integer |  | Delivery attempts so far. |
| `successful_deliveries` | integer |  | Attempts answered with a 2xx. |
| `failed_deliveries` | integer |  | Attempts that failed. |
| `last_delivery_at` | string \| null |  | Time of the last attempt, ISO 8601. |
| `created_at` | string |  | ISO 8601. |
| `updated_at` | string |  | ISO 8601. |
| `test` | boolean |  | true for a TEST subscription, made while the account is in test mode. It receives test events only, never a real one. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 403 | `FORBIDDEN` | The account already has its maximum number of active subscriptions (5 test subscriptions in test mode). Delete one, or ask ACTORHUB for more. |
| 400 | `VALIDATION_ERROR` | The URL points at an internal or private address. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/webhooks/subscriptions \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://app.example.com/hooks/actorhub",
    "events": ["license.created", "payment.completed"],
    "name": "Production"
  }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const webhook = await actorhub.webhooks.create({
  url: 'https://app.example.com/hooks/actorhub',
  events: ['license.created', 'payment.completed'],
  name: 'Production',
})
// Store webhook.secret now: it is not returned again
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

webhook = client.webhooks.create(
    "https://app.example.com/hooks/actorhub",
    ["license.created", "payment.completed"],
    name="Production",
)
# Store webhook.secret now: it is not returned again
```

Example response:

```json
{
  "id": "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
  "url": "https://app.example.com/hooks/actorhub",
  "events": ["license.created", "payment.completed"],
  "secret": "whsec_Zk8vQ2pXc1R5TjRhQjd3RWZHaEprTG1OcFFyU3RVdld4",
  "active": true,
  "is_failing": false,
  "name": "Production",
  "description": null,
  "total_deliveries": 0,
  "successful_deliveries": 0,
  "failed_deliveries": 0,
  "last_delivery_at": null,
  "created_at": "2026-11-20T08:00:00.000000Z",
  "updated_at": "2026-11-20T08:00:00.000000Z",
  "test": false
}
```

- Answers 201.
- The number of active subscriptions depends on the tier of the account: 1 on free, 5 on pro, 50 on enterprise.
- In test mode the subscription is a TEST one (test: true in the response) and up to 5 can be active. When the account goes live, register your production URL as a new subscription: a test subscription never receives a real event.

### GET /webhooks/subscriptions

**List subscriptions.** Lists the subscriptions of the account, newest first.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `page` | integer (1 or more) |  | Default 1. |
| `page_size` | integer (1 to 100) |  | Default 20. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `items` | array |  | The subscriptions. Each has the fields of GET /webhooks/subscriptions/{webhook_id}. secret is always null here. |
| `total` | integer |  | How many subscriptions the account has. |
| `page` | integer |  | The page returned. |
| `page_size` | integer |  | The page size used. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl "https://api.actorhub.ai/api/v1/webhooks/subscriptions?page=1&page_size=20" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { items, total } = await actorhub.webhooks.list({ page: 1, pageSize: 20 })
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

result = client.webhooks.list(page=1, page_size=20)
print(result.total)
```

Example response:

```json
{
  "items": [
    {
      "id": "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
      "url": "https://app.example.com/hooks/actorhub",
      "events": ["license.created", "payment.completed"],
      "secret": null,
      "active": true,
      "is_failing": false,
      "name": "Production",
      "description": null,
      "total_deliveries": 12,
      "successful_deliveries": 12,
      "failed_deliveries": 0,
      "last_delivery_at": "2026-11-27T10:15:03.120000Z",
      "created_at": "2026-11-20T08:00:00.000000Z",
      "updated_at": "2026-11-20T08:00:00.000000Z",
      "test": false
    }
  ],
  "total": 1,
  "page": 1,
  "page_size": 20
}
```

### GET /webhooks/subscriptions/{webhook_id}

**Get one subscription.** Returns one subscription with its delivery counters.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `webhook_id` | string (uuid, path) | yes | The subscription. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string (uuid) |  | The id of the subscription. |
| `url` | string |  | Where events are sent. |
| `events` | string[] |  | The event types this subscription receives. |
| `secret` | string \| null |  | The signing secret. Returned only by the create call. null everywhere else. |
| `active` | boolean |  | false when the subscription is paused. |
| `is_failing` | boolean |  | true after 6 failed deliveries in a row. A failing subscription receives no new events until you set active to true again. |
| `name` | string \| null |  | Your label. |
| `description` | string \| null |  | Your description. |
| `total_deliveries` | integer |  | Delivery attempts so far. |
| `successful_deliveries` | integer |  | Attempts answered with a 2xx. |
| `failed_deliveries` | integer |  | Attempts that failed. |
| `last_delivery_at` | string \| null |  | Time of the last attempt, ISO 8601. |
| `created_at` | string |  | ISO 8601. |
| `updated_at` | string |  | ISO 8601. |
| `test` | boolean |  | true for a TEST subscription, made while the account is in test mode. It receives test events only, never a real one. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such subscription on this account. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl https://api.actorhub.ai/api/v1/webhooks/subscriptions/9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const webhook = await actorhub.webhooks.get('9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

webhook = client.webhooks.get("9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d")
```

Example response:

```json
{
  "id": "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
  "url": "https://app.example.com/hooks/actorhub",
  "events": ["license.created", "payment.completed"],
  "secret": null,
  "active": true,
  "is_failing": false,
  "name": "Production",
  "description": null,
  "total_deliveries": 12,
  "successful_deliveries": 12,
  "failed_deliveries": 0,
  "last_delivery_at": "2026-11-27T10:15:03.120000Z",
  "created_at": "2026-11-20T08:00:00.000000Z",
  "updated_at": "2026-11-20T08:00:00.000000Z",
  "test": false
}
```

### PATCH /webhooks/subscriptions/{webhook_id}

**Update a subscription.** Changes the URL, the events, the label, or pauses and resumes a subscription. Setting active to true also clears the failing state.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works in test mode on a TEST subscription. A live subscription the account had before it was put in test mode is shown but refused here with 409 demo_mode.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `webhook_id` | string (uuid, path) | yes | The subscription. |

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `url` | string (URL) |  | A new public address. Checked like on create. |
| `events` | string[] |  | Replaces the whole list of event types. |
| `active` | boolean |  | false pauses the subscription. true resumes it, resets is_failing and counts against the subscription limit. |
| `name` | string (max 255) |  | A new label. |
| `description` | string |  | A new description. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string (uuid) |  | The id of the subscription. |
| `url` | string |  | Where events are sent. |
| `events` | string[] |  | The event types this subscription receives. |
| `secret` | string \| null |  | The signing secret. Returned only by the create call. null everywhere else. |
| `active` | boolean |  | false when the subscription is paused. |
| `is_failing` | boolean |  | true after 6 failed deliveries in a row. A failing subscription receives no new events until you set active to true again. |
| `name` | string \| null |  | Your label. |
| `description` | string \| null |  | Your description. |
| `total_deliveries` | integer |  | Delivery attempts so far. |
| `successful_deliveries` | integer |  | Attempts answered with a 2xx. |
| `failed_deliveries` | integer |  | Attempts that failed. |
| `last_delivery_at` | string \| null |  | Time of the last attempt, ISO 8601. |
| `created_at` | string |  | ISO 8601. |
| `updated_at` | string |  | ISO 8601. |
| `test` | boolean |  | true for a TEST subscription, made while the account is in test mode. It receives test events only, never a real one. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | Test mode only: the subscription is a live one, made before the account was put in test mode. Create a test subscription instead. |
| 404 | `NOT_FOUND` | No such subscription on this account. |
| 400 | `VALIDATION_ERROR` | The new URL points at an internal or private address. |
| 403 | `FORBIDDEN` | active: true would take the account over its subscription limit. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X PATCH https://api.actorhub.ai/api/v1/webhooks/subscriptions/9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "events": ["license.created", "payment.completed", "payment.failed"], "active": true }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const webhook = await actorhub.webhooks.update('9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d', {
  events: ['license.created', 'payment.completed', 'payment.failed'],
  active: true,
})
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

webhook = client.webhooks.update(
    "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
    events=["license.created", "payment.completed", "payment.failed"],
    active=True,
)
```

Example response:

```json
{
  "id": "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
  "url": "https://app.example.com/hooks/actorhub",
  "events": ["license.created", "payment.completed", "payment.failed"],
  "secret": null,
  "active": true,
  "is_failing": false,
  "name": "Production",
  "description": null,
  "total_deliveries": 12,
  "successful_deliveries": 12,
  "failed_deliveries": 0,
  "last_delivery_at": "2026-11-27T10:15:03.120000Z",
  "created_at": "2026-11-20T08:00:00.000000Z",
  "updated_at": "2026-11-20T08:00:00.000000Z",
  "test": false
}
```

- The secret cannot be changed. To rotate it, create a new subscription and delete the old one.

### DELETE /webhooks/subscriptions/{webhook_id}

**Delete a subscription.** Removes a subscription. No more events are sent to it.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works in test mode on a TEST subscription. A live subscription the account had before it was put in test mode is shown but refused here with 409 demo_mode.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `webhook_id` | string (uuid, path) | yes | The subscription. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `(no body)` | none |  | Answers 204 with an empty body. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | Test mode only: the subscription is a live one, made before the account was put in test mode. Create a test subscription instead. |
| 404 | `NOT_FOUND` | No such subscription on this account. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X DELETE https://api.actorhub.ai/api/v1/webhooks/subscriptions/9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d \
  -H "X-API-Key: $ACTORHUB_API_KEY" -i
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

await actorhub.webhooks.delete('9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d')
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

client.webhooks.delete("9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d")
```

Example response:

```json
HTTP/1.1 204 No Content
```

### GET /webhooks/subscriptions/{webhook_id}/deliveries

**List deliveries.** Lists what was sent to a subscription, newest first, with the answer of your endpoint. Use it to debug.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `webhook_id` | string (uuid, path) | yes | The subscription. |
| `page` | integer (1 or more) |  | Default 1. |
| `page_size` | integer (1 to 100) |  | Default 20. |
| `status` | string |  | Only deliveries in this status: pending, success, failed or retrying. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `items` | array |  | The deliveries. Each has the fields listed under the retry call. |
| `total` | integer |  | How many deliveries match. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 404 | `NOT_FOUND` | No such subscription on this account. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl "https://api.actorhub.ai/api/v1/webhooks/subscriptions/9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d/deliveries?status=failed" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { items } = await actorhub.webhooks.deliveries('9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d', {
  status: 'failed',
})
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

result = client.webhooks.deliveries("9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d", status="failed")
```

Example response:

```json
{
  "items": [
    {
      "id": "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d",
      "webhook_id": "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
      "event_id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
      "event_type": "license.created",
      "status": "failed",
      "attempt": 6,
      "max_attempts": 6,
      "status_code": 500,
      "response_time_ms": 212,
      "error_message": "HTTP 500",
      "scheduled_at": "2026-11-26T10:15:03.000000Z",
      "attempted_at": "2026-11-27T12:52:10.000000Z",
      "next_retry_at": null,
      "completed_at": null,
      "test": false
    }
  ],
  "total": 1
}
```

### POST /webhooks/subscriptions/{webhook_id}/deliveries/{delivery_id}/retry

**Retry a delivery.** Queues a delivery that was not successful to be sent again. The same payload, with the same event id, goes out on the next retry run.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works in test mode on a TEST subscription. A live subscription the account had before it was put in test mode is shown but refused here with 409 demo_mode.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `webhook_id` | string (uuid, path) | yes | The subscription. |
| `delivery_id` | string (uuid, path) | yes | The delivery row, from the deliveries list. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `id` | string (uuid) |  | The id of this delivery row. |
| `webhook_id` | string (uuid) |  | The subscription. |
| `event_id` | string |  | The event id, like evt_1f0c.... The same on every retry of the event. |
| `event_type` | string |  | The event type. |
| `status` | string |  | One of pending, success, failed, retrying. |
| `attempt` | integer |  | Attempts made so far, starting at 1. |
| `max_attempts` | integer |  | Attempts allowed. Default 6. |
| `status_code` | integer \| null |  | The HTTP status your endpoint answered on the last attempt. |
| `response_time_ms` | integer \| null |  | How long your endpoint took on the last attempt. |
| `error_message` | string \| null |  | Why the last attempt failed, for example "HTTP 500" or "Request timed out". |
| `scheduled_at` | string |  | ISO 8601. |
| `attempted_at` | string \| null |  | ISO 8601. |
| `next_retry_at` | string \| null |  | When the next attempt is due, ISO 8601. |
| `completed_at` | string \| null |  | When it was delivered, ISO 8601. |
| `test` | boolean |  | true when the event payload carries "test": true. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | Test mode only: the subscription is a live one, made before the account was put in test mode. Create a test subscription instead. |
| 404 | `NOT_FOUND` | No such subscription, or no such delivery on it. |
| 400 | `VALIDATION_ERROR` | The delivery already succeeded. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/webhooks/subscriptions/9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d/deliveries/5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d/retry \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const delivery = await actorhub.webhooks.retryDelivery(
  '9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d',
  '5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d'
)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

delivery = client.webhooks.retry_delivery(
    "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
    "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d",
)
```

Example response:

```json
{
  "id": "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d",
  "webhook_id": "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
  "event_id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
  "event_type": "license.created",
  "status": "retrying",
  "attempt": 6,
  "max_attempts": 7,
  "status_code": 500,
  "response_time_ms": 212,
  "error_message": "HTTP 500",
  "scheduled_at": "2026-11-27T13:05:00.000000Z",
  "attempted_at": "2026-11-27T12:52:10.000000Z",
  "next_retry_at": "2026-11-27T13:05:00.000000Z",
  "completed_at": null,
  "test": false
}
```

- A delivery that used all its attempts gets one more.
- Your handler must be idempotent: dedupe on the event id.

### POST /webhooks/subscriptions/{webhook_id}/test

**Send a test event.** Sends one signed event to the URL of the subscription right away and reports how your endpoint answered. Use it to check your signature code. A test subscription gets a sample of a real event type, marked test: true.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works in test mode on a TEST subscription: it sends a sample event of a real type, signed exactly like a real delivery (X-ActorHub-Signature-V2 and the legacy header), with test: true, and lists it in the deliveries. A live subscription is refused with 409 demo_mode.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `webhook_id` | string (uuid, path) | yes | The subscription. |

**Body**

| Field | Type | Required | Description |
|---|---|---|---|
| `event_type` | string |  | Test subscriptions only, optional. The sample to send: license.created (the default), or any type the subscription listens to, for example payment.completed. Send no body for the default. In the SDK: webhooks.test(id, { eventType }) in Node, webhooks.test(id, event_type=...) in Python. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `success` | boolean |  | true when your endpoint answered with a 2xx. |
| `status_code` | integer \| null |  | The HTTP status your endpoint answered. |
| `response_time_ms` | integer \| null |  | How long it took. |
| `error` | string \| null |  | Why it failed, for example "HTTP 500" or "Request timed out". |
| `test` | boolean |  | Test subscriptions only: true. |
| `event_id` | string |  | Test subscriptions only: the id of the sample event, like evt_test_.... |
| `event_type` | string |  | Test subscriptions only: the type that was sent. |
| `delivery_id` | string (uuid) \| null |  | Test subscriptions only: its row in the deliveries list. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 409 | `demo_mode` | Test mode only: the subscription is a live one, made before the account was put in test mode. Create a test subscription instead. |
| 404 | `NOT_FOUND` | No such subscription on this account. |
| 400 | `VALIDATION_ERROR` | The subscription is paused. |
| 422 | `VALIDATION_ERROR` | event_type is unknown, or the subscription does not listen to it. |
| 429 | `RATE_LIMITED` | More than 10 test events in a minute on this account. Retry-After says when to try again. |

```bash
curl -X POST https://api.actorhub.ai/api/v1/webhooks/subscriptions/9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d/test \
  -H "X-API-Key: $ACTORHUB_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{ "event_type": "payment.completed" }'
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const result = await actorhub.webhooks.test('9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d', { eventType: 'payment.completed' })
console.log(result.success, result.statusCode)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

result = client.webhooks.test("9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d", event_type="payment.completed")
print(result.success, result.status_code)
```

Example response:

```json
{
  "success": true,
  "status_code": 200,
  "response_time_ms": 148,
  "error": null,
  "test": true,
  "event_id": "evt_test_5d2c4a6b8f0e1d1f0c9a7b3e",
  "event_type": "payment.completed",
  "delivery_id": "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d"
}
```

- On a test subscription the body is the envelope of a real event with test: true: { "id": "evt_test_...", "type": "payment.completed", "timestamp": "...", "identity_id": null, "license_id": "3f2b8c1e-...", "data": { ...the fields of that event, with sample values... }, "test": true }. The ids in it are samples, not records. It is listed in the deliveries; a failed one is not retried on its own (retry it, or send again).
- On a live subscription the body is { "id": "evt_test_...", "type": "test", "timestamp": "...", "data": { "message": "...", "webhook_id": "..." } }. It is signed like a real delivery and it is not stored in the deliveries list.

### GET /webhooks/deliveries

**Delivery log.** Every delivery to every subscription of your account, newest first, with what your endpoint answered. Find out whether an event reached you, and why not.

- Auth: X-API-Key (server key), or a signed-in ACTORHUB session
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `limit` | integer (1 to 100) |  | Default 50. |
| `event_id` | string |  | Every delivery of one event, retries included. |
| `status` | string |  | pending, success, failed or retrying. |
| `subscription_id` | string (uuid) |  | One subscription only. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `items[].delivery_id` | string (uuid) |  | The delivery row. |
| `items[].event_id` | string |  | The event id: the same on every retry. Dedupe on it. |
| `items[].event_type` | string |  | The event type. |
| `items[].subscription_id` | string (uuid) |  | The subscription it went to. |
| `items[].attempt` | integer |  | Attempts so far. |
| `items[].status` | string |  | pending, success, failed or retrying. |
| `items[].http_status` | integer \| null |  | What your endpoint answered on the last attempt. |
| `items[].response_body_snippet` | string \| null |  | The first 500 characters your endpoint answered. |
| `items[].latency_ms` | integer \| null |  | How long the last attempt took. |
| `items[].error` | string \| null |  | Why the last attempt failed. |
| `items[].created_at` | string |  | ISO 8601. |
| `items[].next_retry_at` | string \| null |  | When the next retry is due. |
| `items[].test` | boolean |  | true for a test event. |
| `limit` | integer |  | The limit used. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl "https://api.actorhub.ai/api/v1/webhooks/deliveries?status=failed&limit=20" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

const { items } = await actorhub.webhooks.allDeliveries({ status: 'failed', limit: 20 })
for (const d of items) console.log(d.eventType, d.httpStatus, d.error)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

log = client.webhooks.all_deliveries(status="failed", limit=20)
for d in log.items:
    print(d.event_type, d.http_status, d.error)
```

Example response:

```json
{
  "items": [
    {
      "delivery_id": "5a6b7c8d-9e0f-4a1b-8c2d-3e4f5a6b7c8d",
      "event_id": "evt_1f0c9a7b3e5d2c4a6b8f0e1d",
      "event_type": "payment.completed",
      "subscription_id": "9d2c7b1a-4e3f-4a5b-8c6d-7e8f9a0b1c2d",
      "attempt": 2,
      "status": "retrying",
      "http_status": 500,
      "response_body_snippet": "Internal Server Error",
      "latency_ms": 212,
      "error": "HTTP 500",
      "created_at": "2026-11-27T12:50:00.000000Z",
      "next_retry_at": "2026-11-27T12:55:00.000000Z",
      "test": false
    }
  ],
  "limit": 20
}
```

- Only your own subscriptions are listed, whatever filter is sent.

## Audit events

A read-only stream of the audit and security events recorded for your API key, made for one-way sync into your own log or SIEM. You only ever see events tied to the key that makes the call.

### GET /audit/events

**Read audit events.** Returns the events recorded for the calling key inside a time window. Page with the cursor until next_cursor is null, then use the time of the last event as since on the next poll.

- Auth: X-API-Key (server key)
- Test mode: Works as in a live account.

**Query and path parameters**

| Field | Type | Required | Description |
|---|---|---|---|
| `since` | string (ISO 8601) |  | Lower bound, inclusive. Default: 24 hours ago. |
| `until` | string (ISO 8601) |  | Upper bound, exclusive. Default: now. Must be after since. |
| `kind` | string |  | audit (business events), security (auth and access) or both. Default both. |
| `severity` | string |  | Lowest severity for security events: debug, info, warning or critical. |
| `action` | string (max 100) |  | Only events with this action. |
| `limit` | integer (1 to 1000) |  | Default 100. |
| `cursor` | string |  | The next_cursor of the previous page. |

**Response**

| Field | Type | Required | Description |
|---|---|---|---|
| `events` | array |  | The events on this page. |
| `events[].id` | string |  | The id of the event. |
| `events[].kind` | string |  | audit or security. |
| `events[].timestamp` | string |  | ISO 8601, UTC. |
| `events[].action` | string |  | What happened. |
| `events[].resource_type` | string \| null |  | What it happened to. |
| `events[].resource_id` | string \| null |  | Its id. |
| `events[].user_id` | string \| null |  | The account involved. |
| `events[].api_key_id` | string \| null |  | The key involved. |
| `events[].severity` | string \| null |  | Security events only. |
| `events[].outcome` | string \| null |  | Security events only. |
| `events[].success` | boolean \| null |  | Audit events only. |
| `events[].description` | string \| null |  | A plain-text description. |
| `events[].ip_address` | string \| null |  | The caller address. |
| `events[].user_agent` | string \| null |  | The caller user agent. |
| `events[].request_id` | string \| null |  | The request id. |
| `events[].request_path` | string \| null |  | The path called. |
| `events[].request_method` | string \| null |  | The HTTP method. Audit events only. |
| `events[].metadata` | object |  | Extra data of the event. |
| `events[].row_hash` | string |  | sha256:<hex> of the canonical JSON of the event. Chain these on your side to detect a changed or missing row. |
| `events[].prev_hash` | string \| null |  | The stored hash of the previous event of the same key, when recorded. |
| `events[].server_row_hash` | string \| null |  | The hash stored when the event was written, when recorded. |
| `count` | integer |  | How many events are on this page. |
| `next_cursor` | string \| null |  | Pass it as cursor for the next page. null on the last page. |
| `since` | string |  | The lower bound used, ISO 8601. |
| `until` | string |  | The upper bound used, ISO 8601. |

**Errors**

| Status | Code | When |
|---|---|---|
| 401 | `UNAUTHORIZED` | The key is unknown, revoked or expired, or the account that owns it is inactive. Also a read (GET) sent with no X-API-Key header. A write (POST, PUT, PATCH, DELETE) sent with no X-API-Key header at all is refused one step earlier, with 403 and a flat body, { "error": "csrf_validation_failed", "message": "..." }, not this envelope: send the header. |
| 400 | `VALIDATION_ERROR` | until is not after since, or the cursor is malformed. |
| 422 | `VALIDATION_ERROR` | The body or a parameter does not match the schema. error.details.errors lists each field, message and type. |

```bash
curl "https://api.actorhub.ai/api/v1/audit/events?since=2026-11-27T00:00:00Z&kind=both&limit=100" \
  -H "X-API-Key: $ACTORHUB_API_KEY"
```

```js
import { ActorHub } from '@actorhubai/sdk'
const actorhub = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY })

let cursor
do {
  const page = await actorhub.auditEvents({ since: '2026-11-27T00:00:00Z', limit: 100, cursor })
  for (const event of page.events) store(event)
  cursor = page.nextCursor
} while (cursor)
```

```python
import os
from actorhub import ActorHub
client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

cursor = None
while True:
    page = client.audit_events(since="2026-11-27T00:00:00Z", limit=100, cursor=cursor)
    for event in page.events:
        store(event)
    cursor = page.next_cursor
    if not cursor:
        break
```

Example response:

```json
{
  "events": [
    {
      "id": "f3a1c2d4-5b6e-4f70-8a9b-0c1d2e3f4a5b",
      "kind": "audit",
      "timestamp": "2026-11-27T10:15:02.418377+00:00",
      "action": "VERIFY",
      "resource_type": "identity",
      "resource_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7",
      "user_id": null,
      "api_key_id": "c1a2b3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d",
      "severity": null,
      "outcome": null,
      "success": true,
      "description": null,
      "ip_address": "203.0.113.10",
      "user_agent": "actorhub-js/0.10.1",
      "request_id": "req_8f2k1m9x",
      "request_path": "/api/v1/identity/verify",
      "request_method": "POST",
      "metadata": {},
      "row_hash": "sha256:9b74c9897bac770ffc029102a200c5de8f3a1c2d45b6e4f708a9b0c1d2e3f4a5",
      "prev_hash": null,
      "server_row_hash": null
    }
  ],
  "count": 1,
  "next_cursor": null,
  "since": "2026-11-27T00:00:00+00:00",
  "until": "2026-11-27T10:20:00.000000+00:00"
}
```

