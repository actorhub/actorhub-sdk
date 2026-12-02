# Embedded screens

SDK 0.8.0, updated 2 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

## Embedded screens

A session opens on the first screen in its `screens` list, and the person moves between the ones it lists. There is no address for one record yet: a session cannot open on a given talent or license. One session with `['talent_home', 'talent_signup']` serves a user who is talent and one who is not.

| Screen id | Role | What it does |
|---|---|---|
| `marketplace` | client | Talent: Search verified people in English or Hebrew and filter them. Cards show the starting price. Also available to an admin session. |
| `talent` | client | Profile: One person: photos, description, what is allowed and what is excluded, a price calculator by use, period and territory, and the buy and make-an-offer actions. The buyer can tick more than one use: the price shown is the sum, with the price of each use under it. Also available to an admin session. |
| `checkout` | client | Checkout: The use or uses, who it is licensed for, the price and the hosted payment. Several uses are one license and one payment. For a person who approves each license, it becomes a request. With her own Instagram post (a reel, a story), and with it a shop link: a tracked link to your user's product and her commission per sale. |
| `negotiations` | client | Offers: Offer, counter-offer, short messages, accept and go to checkout, with a timeline. |
| `licenses` | client | Licenses: The licenses of this person: the certificate, the public verify link, the license package and delivery of finished work. |
| `create` | client | Create: Image, talent video, an ad from a product, a product from a shop link, and the list of jobs with downloads. Only with a person this end user holds an active license for. |
| `talent_signup` | client | Join as talent: Your user becomes a licensed person: photos, recorded consent and liveness, on ACTORHUB screens in your branding. No sign-up form: the account is opened from the endUser your server sent (ref, name, email). A returning person is signed in by your ref. If the email already has an ACTORHUB account, the person signs in to it once (Google or password) and it is connected; an existing account is never opened on the word of a platform. ACTORHUB itself runs the live check, always. |
| `agency_signup` | client | Join as an agency: A model or talent agency joins and brings its people. ACTORHUB approves the agency once; each person confirms with a live check and their own consent before they can be licensed, and is then available on your platform and in the ACTORHUB pool. In demo/test mode the steps run inline and nothing is saved; live, the agency opens its account on ACTORHUB. |
| `talent_home` | client | My talent page: One screen for both cases, so your server does not decide which to show. For a user who has not joined, it says so and offers "Join as talent" (it opens talent_signup when the session lists it). For a user who is talent: their own ACTORHUB dashboard inside your page, with what is allowed, price, requests and deals, licenses sold, promotions, payouts and bank details, settings and notifications. All of it stays inside your page. It is signed in by a short-lived token the screen passes in the frame address, not by a cookie, so it works in Safari and on every iPhone, where cookies inside another site are blocked. In demo/test mode it shows a sample talent (Lea, an AI character), read only: every screen opens, nothing is saved, and payments, payouts and bank details are off in the demo only. |
| `notifications` | client | Notifications: New offer, license active, creation finished. |
| `overview` | admin | Overview: Wallet balance, spend, revenue share, active licenses, the talent you brought and creations, across the account. |
| `wallet` | admin | Wallet: Balance, top-up, transaction history and the low-balance alert threshold. |
| `licenses` | admin | Licenses: Every license bought through your account, filterable by end user. |
| `negotiations` | admin | Offers: Every open and closed negotiation on the account. |
| `talents` | admin | Your talent: The creators you brought: status, listed or not, and a link to their talent home. |
| `creations` | admin | Creations: Every creation job on the account, with its status and the end user who made it. |
| `revenue` | admin | Revenue: Your revenue share by month, the entries behind it, a CSV export and payout requests. |
| `keys` | admin | Keys: API keys and the origins that may frame the screens. |
| `webhooks` | admin | Webhooks: Subscriptions, deliveries, retry and test. |
| `team` | admin | Team: Your staff and their roles. |
| `branding` | admin | Branding: Logo, colors, font, radius and light or dark mode, with a live preview of the screens. |

## Events in your page (onEvent)

### ready

The screens loaded and show their first screen.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | ready. |
| `screen` | string |  | The screen that opened. |

```json
{ "source": "platform-embed", "type": "ready", "screen": "marketplace" }
```

### resize

The height of the content changed. The embed package resizes the iframe for you.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | resize. |
| `height` | number |  | The content height in CSS pixels. |

```json
{ "source": "platform-embed", "type": "resize", "height": 1240 }
```

### navigate

The person moved to another screen.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | navigate. |
| `screen` | string |  | The screen they moved to. |

```json
{ "source": "platform-embed", "type": "navigate", "screen": "checkout" }
```

### license.created

A license was issued after a confirmed payment in the checkout screen. In demo/test mode it is sent after the demo checkout with license_id null and test true.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | license.created. |
| `license_id` | string (uuid) \| null |  | The license. null in demo/test mode. |
| `test` | boolean |  | Present and true only in demo/test mode: nothing was paid or issued. |

```json
{ "source": "platform-embed", "type": "license.created", "license_id": "3f2b8c1e-5d4a-4e6f-9a7b-1c2d3e4f5a6b" }
```

### negotiation.updated

An offer in a negotiation changed.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | negotiation.updated. |
| `negotiation_id` | string (uuid) |  | The negotiation. |

```json
{ "source": "platform-embed", "type": "negotiation.updated", "negotiation_id": "0e8f3a52-6c1d-4b7e-8f90-2a3b4c5d6e7f" }
```

### creation.completed

A creation (image, talent video or ad) finished in the create screen.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | creation.completed. |
| `creation_id` | string (uuid) |  | The job id of the creation. |

```json
{ "source": "platform-embed", "type": "creation.completed", "creation_id": "b1946ac9-2f3d-4c8e-a5b7-6d8e9f0a1b2c" }
```

### talent.signed_up

The person finished signing up as talent. In demo/test mode it is sent with identity_id null and test true, and nothing is saved.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | talent.signed_up. |
| `identity_id` | string (uuid) \| null |  | The new creator. null in demo/test mode. |
| `test` | boolean |  | Present and true only in demo/test mode. |

```json
{ "source": "platform-embed", "type": "talent.signed_up", "identity_id": "7c9e6679-7425-40de-944b-e07fc1f90ae7" }
```

### agency.signed_up

Demo/test mode only: the agency walkthrough was finished. Nothing is saved.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | agency.signed_up. |
| `test` | boolean |  | Always true. |

```json
{ "source": "platform-embed", "type": "agency.signed_up", "test": true }
```

