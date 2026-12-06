# Embedded screens

SDK 0.10.1, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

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
| `talent_signup` | client | Join as talent: Your user becomes a licensed person: photos, recorded consent and liveness, on ACTORHUB screens in your branding. No sign-up form: the account is opened from the endUser your server sent (ref, name, email). A returning person is signed in by your ref. If the email already has an ACTORHUB account, the person signs in to it once (Google or password) and it is connected; an existing account is never opened on the word of a platform. ACTORHUB itself runs the live check, always. Once the check matches, the person is verified and listed, and the same screen goes on to three short steps: their social accounts (optional), their country and languages (what buyers filter by) and their price. Each step saves on its own; talent.signed_up is sent when the person is verified, before those steps. |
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

A license was issued after a confirmed payment in the checkout screen. In demo/test mode it is sent after the demo checkout with license_id null and test true. The webhook of the same name is different: in test mode it carries the real id of the TEST license the demo checkout wrote, and GET /agent/licenses lists that license. The browser event is for the UI only (a toast, a refresh) and never grants anything, so in test mode it does not carry the id: a page cannot mistake a test license for a real one. Read the id from the signed webhook or from GET /agent/licenses.

**Payload**

| Field | Type | Required | Description |
|---|---|---|---|
| `source` | string |  | Always platform-embed. |
| `type` | string |  | license.created. |
| `license_id` | string (uuid) \| null |  | The license. null in demo/test mode, even though a TEST license was written: its id is in the license.created webhook and in GET /agent/licenses. |
| `test` | boolean |  | Present and true only in demo/test mode: nothing was paid, and the license written is a TEST one, never valid. |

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


## Mounting the screens

React:

```tsx
import { ActorHubEmbed } from '@actorhubai/embed/react'

<ActorHubEmbed url={url} className="w-full" onEvent={(e) => console.log(e.type, e)} />
```

Any page:

```js
import { mount } from '@actorhubai/embed'

const { url } = await fetch('/api/actorhub/session').then((r) => r.json())
const frame = mount(document.getElementById('actorhub'), { url, onEvent: console.log })
// frame.setUrl(newUrl) after minting a new session, frame.destroy() to remove it
```

Hosted, so fixes reach you without a release:

```js
import { loadHostedEmbed } from '@actorhubai/embed/hosted'

const { mount } = await loadHostedEmbed() // the same mount, from https://actorhub.ai/embed/v1.js
mount(document.getElementById('actorhub'), { url, onEvent: console.log })
```

- **Hosted or bundled is your choice.** The hosted `mount` is served by us, so a fix reaches your page within minutes and `v1` never changes its contract. It runs a script from actorhub.ai in your page, so add `https://actorhub.ai` to `script-src`. The bundled `mount` is the same code, fixed at the version you installed.
- **Your own iframe.** The package creates the iframe with `allow="payment; clipboard-write; camera; microphone"` and no sandbox, accepts messages only from `https://actorhub.ai` and only from that frame, and keeps the frame as tall as its content. If you write your own `<iframe>`, do the same three things.
- **Content-Security-Policy.** Allow `frame-src https://actorhub.ai`.
- **Permissions-Policy.** If you send that header, allow `camera=(self "https://actorhub.ai"), microphone=(self "https://actorhub.ai")`: the talent signup's live selfie needs the camera inside the frame. Without it the selfie step shows "Permission denied".
- **Payments.** `allow="payment"` is required for Apple Pay and Google Pay. Card payment works without it.
- **Framing origins.** Only the origins you registered may frame the screens: https only, except `http://localhost` for development; `*.` covers subdomains; at most 10. Remove your localhost origin before launch.
- **Expiry.** When a session expires, mint another and call `setUrl` on the mounted frame. Do not swap the session under a half-filled form (checkout, sign-up): renew when the person moves on.
- **Width.** The screens are responsive and follow the width you give the frame. On a phone, give them the full width of the screen: a bordered box around them costs a tenth of a narrow display.
- **Language.** `locale: 'en'` or `'he'` on the session. Hebrew is right-to-left throughout.

## Your team (admin sessions)

On an admin session, `endUser.ref` is the staff member's id in your product, and the `team` screen gives each one a role. While the team is empty, whoever opens it is the owner and sets it up. After that, a ref that is not on the team is refused. Give admin sessions only to your own staff, checked on your server, on a route separate from the one your users call.

| Role | Can |
|---|---|
| owner | Everything, including adding or removing owners |
| admin | See everything; manage wallet, keys, webhooks, team (except owners) and branding |
| finance | See everything; top up and manage the wallet |
| viewer | See everything; change nothing |
