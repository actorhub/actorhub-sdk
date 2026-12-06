# ACTORHUB JavaScript/TypeScript SDK

Official JavaScript/TypeScript client for the [ACTORHUB](https://actorhub.ai) platform API.

ACTORHUB is where real people become licensed AI talent: they verify who they are and set
the terms their likeness may be used on. A platform uses this SDK to find those people,
price and license a use, make content with them, deliver it back to them, and check
consent before anything is generated.

Every method authenticates with your platform API key (sent as `X-API-Key`).

## Installation

Straight from the GitHub Release of this version in the public repository
`github.com/actorhub/actorhub-sdk`. No GitHub account is needed:

```bash
npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-sdk-0.10.0.tgz
```

Since 0.10.0 this SDK is published under the name `@actorhubai/sdk`, the name of the earlier
consent client, which it replaces; consent checks are part of this SDK as `checkConsent`.

The code is open source under the MIT license. To call the API you need an API key, issued by
ACTORHUB: a test key on request (shilo@actorhub.ai), a live key after approval.

Read the API key from the environment (`ACTORHUB_API_KEY`) on your server only. Never put it in
browser code.

## Quick start: the platform flow

```typescript
import { ActorHub, PaymentRequiredError } from '@actorhubai/sdk';

const client = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY! });

// 1. Find a person
const { identities } = await client.listTalent({ query: 'chef', limit: 10 });
const person = identities[0];

// 2. Price the use
const quote = await client.quote({
  identityId: person.id,
  durationUnit: 'month',
  durationValue: 1,
  usageType: 'social',
  territory: ['US'],
});
if (!quote.match) throw new Error('No price for that scope');
console.log(`Price: $${Number(quote.finalPriceUsd)}`);

// 3. License it (charged to your prepaid platform wallet)
let lic;
try {
  lic = await client.license({
    identityId: person.id,
    licenseType: 'single_use',
    usageType: 'social',
    durationUnit: 'month',
    durationValue: 1,
    territory: ['US'],
  });
} catch (err) {
  if (err instanceof PaymentRequiredError) {
    const { checkoutUrl } = await client.topUpWallet(100);
    console.log(`Top up the wallet first: ${checkoutUrl}`);
  }
  throw err;
}
// Keep lic.licenseId: it is how you deliver content and prove the licence later.

// 4a. Make a video of the person (spends account credits) ...
const job = await client.createTalentVideo({
  identityId: person.id,
  brief: 'Tastes the sauce, smiles, says it is the best she has had',
  aspectRatio: '9:16',
  resolution: '720p',
});
const creation = await client.waitForCreation(job.jobId, { interval: 5000, timeout: 15 * 60 * 1000 });
if (creation.status !== 'COMPLETED') throw new Error(creation.errorMessage ?? 'Creation failed');

// 4b. ... or pull the trained ActorPack and render on your own stack
// const pack = await client.actorPack(person.id);

// 5. Deliver the finished piece to the person's gallery
await client.deliver(lic.licenseId, {
  videoUrl: creation.resultUrl!,
  kind: 'video',
  caption: 'New recipe drop',
});

// 6. Anyone can check the licence
const check = await client.verifyLicense(lic.licenseId);
console.log(check.isValid, check.status, check.certificateNumber);
```

## Platform Kit: our screens inside your product

Call these from your server only. A request that carries a browser `Origin` header is refused.

```typescript
import { ActorHub, verifyWebhookV2 } from '@actorhubai/sdk';

const client = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY! });

await client.embed.getOrigins(); // the pages that may frame the screens
// Changing account settings (setOrigins, fromSite(url, true), setTheme, webhooks.create/test)
// only with the developer's explicit go-ahead. In test mode setOrigins adds local origins only,
// webhooks.create makes a TEST subscription, and fromSite answers 409 demo_mode (do not retry).

// Each time a logged-in user opens the screens:
const { url } = await client.embed.createSession({
  role: 'client',
  endUser: { ref: user.id, name: user.name, email: user.email },
  screens: ['marketplace', 'talent', 'checkout', 'licenses', 'create'],
});
// Send `url` to the browser and mount it with @actorhubai/embed.

const page = await client.licenses.list({ endUserRef: user.id });
const pdf = await client.licenses.pdf(page.items[0].id); // Uint8Array
const report = await client.revenue.get();

// In the webhook route, on the raw body: answer 401 when it is false.
const ok = verifyWebhookV2(rawBody, req.get('X-ActorHub-Signature-V2'), process.env.ACTORHUB_WEBHOOK_SECRET!);
// Grant access from payment.completed (event.data.end_user_ref); license.created is confirmation only.
```

See `AGENTS.md` for the full, step-by-step integration.

## Talent and pricing

```typescript
const page = await client.listTalent({ query: 'runner', page: 1, limit: 20 });

const quote = await client.quote({
  identityId,
  durationUnit: 'year',          // day | week | month | year | perpetual
  durationValue: 1,
  usageType: 'commercial',       // private | commercial | tv | cinema | streaming | social | print | oohp | training
  territory: ['WW'],             // ISO codes, or WW for worldwide
});
```

`quote.match` is `false` when the person has not priced that scope. Decimal amounts can
arrive as strings, so wrap them in `Number()` before arithmetic.

## Wallet and licensing

```typescript
const wallet = await client.wallet();          // { balanceUsd, currency, recent: [...] }
const topUp = await client.topUpWallet(250);   // { checkoutUrl, amountUsd, ... }

const lic = await client.license(
  { identityId, licenseType: 'single_use', usageType: 'social', durationDays: 30 },
  { idempotencyKey: 'order-8841' },             // optional; one is generated per call otherwise
);
```

`license()` throws `PaymentRequiredError` (HTTP 402) when the wallet balance is below the
price, and `PermissionDeniedError` (403: `commercial_off` or `approval_required`) when the person does not allow commercial use or
requires per-licence approval.

## Creating content

Creation spends the credits on your account. Each call returns a job; follow it with
`waitForCreation` or `getCreation`.

```typescript
const product = await client.resolveProduct('https://shop.example.com/products/mug');

const ad = await client.createAd({
  productImageUrl: product.productImageUrl,
  brief: 'Morning light, steam rising',
  resolution: '720p',
});

const image = await client.createImage({ prompt: 'A ceramic mug on a wooden table', resolution: '2K' });

const recent = await client.listCreations({ limit: 20 });
const one = await client.getCreation(ad.jobId);
const done = await client.waitForCreation(ad.jobId);   // resolves on COMPLETED or FAILED
```

`createTalentVideo` needs an active licence for that person; without one it throws
`PermissionDeniedError` with `code === 'licence_required'`.

## ActorPack

With an active licence for the person:

```typescript
const pack = await client.actorPack(identityId);             // signed download URLs + licence proof
const { profiles } = await client.profiles(identityId);      // performance profiles and their status
const pulled = await client.pullProfile(identityId, profiles[0].profileKey);  // ready | training | failed | awaiting_footage
const audio = await client.speech(identityId, { text: 'Hello from the kitchen' });
```

## Negotiating a price

A person can set rules for the price they accept. `negotiations` lets you make an offer and
get their answer at once. Nothing is charged until you accept, and then only when the
person approves (or their rules approve for them). The price comes from the platform wallet.

```typescript
let deal = await client.negotiations.open({ identityId, priceUsd: 400, usageType: 'social', durationDays: 30 });

if (deal.nextStep === 'accept_or_counter') {
  // deal.standingOffer is the person's counter
  deal = await client.negotiations.offer(deal.negotiationId, { priceUsd: 430 });
  deal = await client.negotiations.accept(deal.negotiationId);
}
// deal.nextStep: 'licensed' (deal.licenseId is set) or 'awaiting_talent_approval'

await client.negotiations.get(deal.negotiationId);
const page = await client.negotiations.list({ limit: 50 });   // newest first; page.nextCursor -> { cursor }
```

## Custom performance profiles

```typescript
const asked = await client.requestCustomProfile(identityId, { name: 'Calm host', prompt: 'slow, warm, direct to camera' });
// It trains in the background: follow it in (await client.profiles(identityId)).custom
```

## Bringing your own creators

For a user who is signed in to your product, use the embedded `talent_signup` screen instead
(Platform Kit, above): no link, no form. The calls here are for creators who are not signed-in
users of yours, such as an invitation you email. Either way your webhook gets `identity.verified`
with `data.end_user_ref`, your own id for the person.

For platforms with a partner key issued by ACTORHUB. A key made on the developers page gets
`PermissionDeniedError` here.

```typescript
const session = await client.partnerTalent.createSession({ partnerUserId: 'user-812', creatorName: 'Dana' });
// Send session.url to the creator. They register and give consent there themselves.

const mine = await client.partnerTalent.list({ limit: 50 });
const one = await client.partnerTalent.get(mine[0].identityId);        // pending | verified | rejected | removed
const summary = await client.partnerTalent.summary(one.identityId);   // requests, licences, this month's earnings
const home = await client.partnerTalent.homeLink(one.identityId);     // the creator's own page, to show in your product
```

## Shop links: her post links your user's product

A talent who posts on her Instagram can also link your user's product, and earn a commission on every
real sale it brings. Your user adds it in the embedded checkout, with her post; she approves or
declines; then your user prepays a commission budget and each sale draws from it.

```typescript
const { shopLinks } = await client.shopLinks.list({ endUserRef: 'u-42' });
// state: awaiting_talent, live, awaiting_budget, declined, ended
const { checkoutUrl } = await client.shopLinks.fundBudget(shopLinks[0].id, 200, { endUserRef: 'u-42' });

// The store reports its orders with a sales key (shown once):
const { key } = await client.shopLinks.salesKeys.create({ endUserRef: 'u-42' });
```

On the store's server, no API key needed:

```typescript
import { reportShopLinkSale } from '@actorhubai/sdk';
await reportShopLinkSale({ salesKey: key, code: ahRef, amount: 129.9, currency: 'USD', orderRef: order.id });
```

`code` is the `ah_ref` parameter on the page the shopper landed on (the link adds it), or the coupon
they used: the store keeps it through its checkout and sends it with the order. A refusal throws
`ActorHubError` with `code` `bad_key`, `unknown_code`, `not_live` or `invalid`. A Shopify store
sends its orders/paid webhook instead: `shopLinks.salesKeys.setShopifySecret(keyId, secret)` takes
the store's webhook signing secret and returns `{ webhookUrl, topic }` to create in Shopify. Your
webhook endpoint receives `promotion.approved`, `promotion.declined`, `sale.attributed` and
`promotion.budget_low`.

**Trying it in test mode.** `salesKeys.create()` returns a TEST key (`test: true`, `sampleCode`).
Report a sale with it against `sampleCode`: the answer reads like a paid sale with `test: true`,
your test webhook subscription gets `sale.attributed`, and nothing is recorded.

## Webhooks

```typescript
const hook = await client.webhooks.create({
  url: 'https://platform.example.com/hooks/actorhub',
  events: ['consent_revoked', 'license.created'],
});
// hook.secret is returned only now: store it to check signatures.

const { items } = await client.webhooks.list();
await client.webhooks.update(hook.id, { active: false });
await client.webhooks.delete(hook.id);

await client.webhooks.test(hook.id);                               // send a test event now
await client.webhooks.deliveries(hook.id, { status: 'failed' });   // what failed and why
await client.webhooks.allDeliveries({ status: 'failed' });         // the same, across every subscription
await client.webhooks.retryDelivery(hook.id, deliveryId);
```

Check every delivery before trusting it, on the raw request body (not the parsed JSON), with
`X-ActorHub-Signature-V2` (`t=<unix seconds>,v1=<hex>`, v1 = HMAC-SHA256 of `"<t>.<raw body>"`).
A `t` more than 300 seconds from your clock is refused. Answer 401 when it fails:

```typescript
import express from 'express';
import { verifyWebhookV2, constructWebhookEventV2, WebhookVerificationError } from '@actorhubai/sdk';

app.post('/hooks/actorhub', express.raw({ type: '*/*' }), (req, res) => {
  if (!verifyWebhookV2(req.body, req.get('X-ActorHub-Signature-V2'), process.env.ACTORHUB_WEBHOOK_SECRET!)) {
    return res.sendStatus(401);
  }
  const event = JSON.parse(req.body.toString('utf8'));
  // Dedupe on event.id. Grant access from payment.completed (event.data.end_user_ref).
  res.sendStatus(200);
});

// Or the throwing variant, which returns the parsed event:
// const event = constructWebhookEventV2(rawBody, req.headers, secret); // throws WebhookVerificationError

// In tests, pass the time in (Unix seconds):
verifyWebhookV2(body, header, secret, { now: 1767225600, toleranceSeconds: 300 });
```

`verifyWebhookSignature` and `verifyWebhook` are deprecated: they check the legacy
`X-ActorHub-Signature` header (the body only), which can be replayed. They keep working for
existing receivers; use V2 in new code.

## Consent checks

```typescript
// Does this face belong to a verified person, and what did they agree to?
const consent = await client.checkConsent({
  imageUrl: 'https://example.com/face.jpg',
  platform: 'my-platform',
  intendedUse: 'video',
});

const verified = await client.verify({ imageUrl: 'https://example.com/image.jpg' });

// A consent token a person gave you
const token = await client.verifyConsentToken({ shortCode: 'AB12CD34', platform: 'my-platform', useType: 'video' });
const same = await client.verifyConsentCode('AB12CD34', { platform: 'my-platform', useType: 'video' });

// Replay protection: a single-use nonce sent with the check
const { nonce } = await client.verifyNonce();
await client.verify({ imageUrl: 'https://example.com/image.jpg', nonce });
```

## Your key and your audit trail

```typescript
const key = await client.keyStatus();          // tier, limits, key.usage.dailyRemaining

// Events recorded for this key, for a SIEM. Page until nextCursor is null.
let page = await client.auditEvents({ since: '2026-11-01T00:00:00Z', kind: 'both' });
while (page.nextCursor) {
  page = await client.auditEvents({ cursor: page.nextCursor });
}
```

## Error handling

Every error extends `ActorHubError` and carries `statusCode`, `code` and `requestId`.

```typescript
import {
  ActorHubError,
  ConflictError,
  PaymentRequiredError,
  PermissionDeniedError,
  RateLimitError,
} from '@actorhubai/sdk';

try {
  await client.createTalentVideo({ identityId, brief: '...' });
} catch (err) {
  if (err instanceof PermissionDeniedError && err.code === 'licence_required') {
    // license the person first
  } else if (err instanceof PaymentRequiredError) {
    // code 'insufficient_credits': add credits
  } else if (err instanceof RateLimitError) {
    // code 'daily_limit', 'busy' or 'rate_limit_exceeded'; err.retryAfter in seconds
  } else if (err instanceof ConflictError && err.code === 'demo_mode') {
    // test mode: the call would have charged, issued or sent something real. Expected; do not retry.
  } else if (err instanceof ActorHubError) {
    console.error(err.code, err.message);
  }
}
```

Codes the creation routes return: `invalid`, `insufficient_credits`, `licence_required`,
`commercial_off`, `video_closed`, `not_found`, `daily_limit`, `busy`.

## Configuration

```typescript
const client = new ActorHub({
  apiKey: 'your-api-key',
  baseUrl: 'https://api.actorhub.ai', // the default. The host only: the SDK adds /api/v1 itself
  timeout: 30000,     // ms per request
  maxRetries: 3,      // reads and licence calls; calls that spend credits are not retried on 5xx
  onUpdateAvailable: (u) => alertTeam(`ACTORHUB SDK ${u.latest} is out (we run ${u.current})`),
});
```

### Knowing when to update

Every API answer names the newest SDK (`X-ActorHub-SDK-Latest`) and the oldest still supported
(`X-ActorHub-SDK-Minimum`). When the newest is newer than yours, the client calls `onUpdateAvailable`
once with `{ current, latest, minimum, required }`, or writes one `console.warn` without it. Your
webhook endpoint also receives `sdk.released` when we publish a version, whatever events it lists.

## Requirements

- Node.js 18+. Keep the API key on your server.

## License

MIT. See [LICENSE](LICENSE).

## Links

- The full reference: `docs/` in the repository `actorhub/actorhub-sdk` (`docs/api-reference.md`, `docs/webhooks.md`)
- [Repository and releases](https://github.com/actorhub/actorhub-sdk)
