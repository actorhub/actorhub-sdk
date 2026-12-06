# Changelog

## 0.10.1

Safer retries and clearer errors. No breaking changes.

### Changed
- Backoff between attempts is now full jitter (a random wait up to
  `retryBaseDelay * 2^attempt`, capped at `retryMaxDelay`), so clients that
  failed together do not retry together. Both are new config options, in
  milliseconds (defaults 500 and 10000).
- `maxRetries: 1` now means one attempt. Before, any falsy value fell back to 3.
- A network failure (no answer at all) is retried on calls that are safe to
  repeat, the same as a 5xx. Calls that spend money or start work still never
  retry without an idempotency key.
- A `Retry-After` on a 503 is honoured as on a 429 (seconds or an HTTP date,
  capped at 30 s).

### Added
- `ServerError.retryAfter`.
- `ValidationError.fieldErrors`: `{field: message}` from either validation
  shape the API sends (a mapping, or FastAPI's `detail` list).

## 0.10.0

The SDK is now published as `@actorhubai/sdk` on npm, the name of the earlier consent client,
which it replaces. `@actorhubai/platform-sdk` was never published to npm, so there is nothing to
migrate from it: change the import to `@actorhubai/sdk`. Consent checks are part of this SDK as
`checkConsent`. The install from npm will work once the package is published there; until then,
and after, the GitHub Release link installs the same package. The Python package is now `actorhub`
on PyPI the same way.

```diff
- import { ActorHub } from '@actorhubai/platform-sdk'
+ import { ActorHub } from '@actorhubai/sdk'
```

### Added
- `webhooks.allDeliveries({ limit, eventId, status, subscriptionId })`: the delivery log of every
  subscription of the account (`GET /webhooks/deliveries`), newest first, with what your endpoint
  answered. Types `WebhookDeliveryLogItem`, `WebhookDeliveryLogResponse`, `WebhookDeliveryLogOptions`.
- `negotiations.list({ limit, cursor })`: pages through every negotiation (limit 1 to 200, default
  50). The answer has `nextCursor`, null on the last page. With no options it returns the first 50,
  as before.

### Changed
- `topUpWallet` sends `amount_usd` in the JSON body. The API still accepts the query parameter.
- Error codes: a 4xx answer no longer carries `INTERNAL_ERROR`. Accepting a negotiation the wallet
  cannot cover is `insufficient_credits` (as for `license`), and a refused value on the embed
  session, theme or origins calls is `VALIDATION_ERROR`. The HTTP status and the error class are
  unchanged, and the docs told you to branch on the status for these, so code written that way
  keeps working.

### Documentation
- `brandDomain` is named for licenses and negotiations (the SDK always sent it).
- In test mode the browser event `license.created` has `license_id: null`, while the webhook
  carries the real id of the TEST license, readable with `licenses.list`. The browser event is UI
  only.
- `POST /pricing/quote` answers money as decimal strings, the license, wallet and revenue calls as
  numbers. Parse money as a decimal.

## 0.9.0

No API change. The SDK is open source under the MIT license, and the repository
`actorhub/actorhub-sdk` is public. Install straight from the GitHub Release of each version, with
no GitHub login. An API key is still issued by ACTORHUB: a test key on request, a live key after
approval.

A plain `npm install` in a clean copy of this folder works again. It used to stop with an internal
npm error: vite 8, pulled in by vitest, declares optional peers whose own peers resolve to the
newest vitest, which conflicts with the vitest 4 used here. vite is now pinned to 7 for the whole
tree, and `package-lock.json` is part of the package source. The unused ESLint setup (no config,
and ESLint 8 is out of support) and its `lint` script are gone.

## 0.8.1

No API change. The repository is now `actorhub/actorhub-sdk` (the old address redirects), and
support and licensing questions go to shilo@actorhub.ai. The install commands, the update notice
and the LICENSE name both.

## 0.8.0

Found by integrating from the repository alone, with no other source. Nothing you call today
changes its name; one behaviour changes: `reportShopLinkSale` now throws `ActorHubError`
(it threw a plain `Error`).

### Added
- `ConflictError` for HTTP 409. In test mode its `code` is `demo_mode`: expected, do not retry.
- `webhooks.test(id, { eventType })`: the sample event a test subscription gets.
- `PlatformLicense.test`, and `'test'` in `PlatformLicenseStatus`: the licence of a demo checkout.
- `WebhookEvent.test`, and types for the payloads a platform acts on: `PaymentCompletedData`,
  `IdentityLifecycleData`, `PromotionDecisionData`, `PromotionBudgetLowData`.
- `identity.created` and `identity.verified` are in `PLATFORM_KIT_EVENTS`. Their `data.end_user_ref`
  is your own id for the user who became talent, so your server learns it from a signed webhook.
- `apiKey` may be `string | undefined`, so `process.env.ACTORHUB_API_KEY` passes as it is; the
  constructor throws `ActorHubError` (`missing_api_key`) when it is empty.
- Shop links in test mode: `shopLinks.salesKeys.create()` returns a TEST key with `sampleCode`,
  and a sale reported with it answers `test: true`. Nothing is recorded.

### Fixed
- A flat error body (`{ "error": "rate_limit_exceeded", "message" }`, also the 403
  `csrf_validation_failed`) lost its code: `err.code` was undefined and the message generic.
- `reportShopLinkSale` carries the API's `code` (`bad_key`, `unknown_code`, `not_live`, `invalid`),
  `statusCode` and `responseData`.

### Documentation
- Install commands lead with the release assets and name this version; the registry route is gone
  until the packages are published there.
- `setOrigins` in test mode, the base URL, the webhook path and the test event are described once,
  the same way everywhere.

## 0.7.9

No API change. The documentation now covers a partner's signed-in user joining as talent:

- `endUser.email` (Python `end_user["email"]`) is recommended, and only an address the person verified with you: with it, a person who opens `talent_signup` gets their ACTORHUB account with no sign-up form, and is known by `ref` on later visits.
- The talent's own dashboard (`talent_home`) opens inside your page with a short-lived frame token, not a cookie, so it works in Safari and on iPhone.
- In test mode `talent_home` shows a read-only sample talent dashboard.

## 0.7.8

The package is now `@actorhubai/platform-sdk` (it was `@actorhubai/sdk`). Nothing else changed: the same
classes, methods and imports from the new name. The public `@actorhubai/sdk` on npm is a different package,
the open consent client; keep the two apart.

```diff
- npm install @actorhubai/sdk
+ npm install @actorhubai/platform-sdk
- import { ActorHub } from '@actorhubai/sdk'
+ import { ActorHub } from '@actorhubai/platform-sdk'
```

## 0.7.7

Shop links: the talent's post links your user's product, and she earns a commission on every sale.

### Added
- `shopLinks.list / fundBudget / end` and `shopLinks.salesKeys.list / create / setShopifySecret / revoke`, each
  with `endUserRef` for one of your users. Your users add a shop link in the embedded checkout, with her post.
- `reportShopLinkSale({ salesKey, code, amount, currency, orderRef })`: the store reports an order with its
  sales key, no API key. A Shopify store can send its orders/paid webhook instead.
- Webhook events `promotion.approved`, `promotion.declined`, `sale.attributed` (`SaleAttributedData`) and
  `promotion.budget_low`, in `WebhookEvents` and `PLATFORM_KIT_EVENTS`.

## 0.7.6

You hear about a new version without having to look for one.

### Added
- Every API answer to the SDK carries `X-ActorHub-SDK-Latest` and `X-ActorHub-SDK-Minimum`. When the
  latest is newer than the installed SDK, the client calls `onUpdateAvailable({ current, latest, minimum,
  required })` once, or writes one `console.warn` when you did not pass it.
- The `sdk.released` webhook event (`WebhookEvents.SDK_RELEASED`, data `SdkReleasedData`). It is sent to every
  subscription of your account when we publish a version, whether or not the subscription lists it. A
  subscription that does not list it gets one attempt, and a refusal does not count against it.
- `isOlderVersion(a, b)`.

## 0.7.5

### Docs
- README: test mode adds local origins and creates TEST webhook subscriptions (it said both answer 409).
- `revenue` is described without figures; the terms are in your agreement.

## 0.7.4

Versioned with `@actorhubai/embed` 0.7.4. No API change; `AGENTS.md` describes the hosted embed.

## 0.7.3

### Added
- `InvalidResponseError` (code `invalid_response`): a 2xx answer whose body is not JSON now raises it, where it
  used to return an empty object. Error bodies are still read leniently.

### Removed
- `getIdentity`, `getMyLicenses`, `purchaseLicense`, `getActorPack` and `DeprecatedMethodError`.
  These methods have thrown since 0.4.0; use `listTalent`, `quote`, `license` and `actorPack`.
- The `cross-fetch` dependency. The SDK uses the built-in `fetch` and has no runtime dependencies.

### Changed
- Requires Node 18 or later.
- `RateLimitError.retryAfter` is read from `Retry-After` given as seconds or as an HTTP date.

## 0.7.2

End-user attribution on the REST calls.

### Added
- `endUserRef` (optional) on `license`, `negotiations.open`, `createImage`, `createTalentVideo` and
  `createAd`: your own id for the end user the call acts for (the embed session's `endUser.ref`).
  ACTORHUB records the result for that user and returns `end_user_ref` in webhook data.
- Keys minted for a platform account now start `ah_test_` (test mode) or `ah_live_` (live). Older
  `ah_` keys keep working. A test key on a live account, or a live key on a test account, is refused
  with 403 `key_mode_mismatch`.

## 0.7.1

Webhook verification that cannot be replayed, and instructions that match the docs page.

### Added
- `verifyWebhookV2(rawBody, header, secret, { now?, toleranceSeconds? })`: true when the
  `X-ActorHub-Signature-V2` header (`t=<unix seconds>,v1=<hex>`) is the HMAC-SHA256 of
  `"<t>.<raw body>"` under the secret and `t` is within 300 seconds (default) of `now`. Constant-time
  compare; never throws. `now` (Unix seconds) can be passed in tests.
- `constructWebhookEventV2(rawBody, headers, secret, options)`: the same check on a header bag
  (plain object or Fetch `Headers`); returns the parsed event or throws `WebhookVerificationError`.
- `WEBHOOK_SIGNATURE_V2_HEADER`, `WEBHOOK_EVENT_ID_HEADER`, `WEBHOOK_V2_TOLERANCE_SECONDS`,
  `VerifyWebhookV2Options`.
- `EmbedSession.testMode`: the server returns `test_mode` with every session.
- `EmbedTheme.brandName` (`brand_name` on the wire): the name printed on certificates of licences
  bought in your product.
- `agency_signup` in `ClientScreen` and `CLIENT_SCREENS`: the server already accepted it.
- `WebhookEvents.IDENTITY_DELETED` (`identity_deleted`): sent when a person removes their identity.

### Deprecated
- `verifyWebhookSignature` and `verifyWebhook`: they check the legacy `X-ActorHub-Signature`
  header (the body only), which can be replayed. They keep working; use the V2 helpers.
- `WebhookEvents.IDENTITY_REJECTED`, `LICENSE_EXPIRED` and `LICENSE_RENEWED`: a subscription
  accepts them, but ACTORHUB does not send these events today. Kept so existing code compiles.

### Docs
- `AGENTS.md` and `README.md` rewritten to agree with the docs page: install from the files in
  `vendor/`, no partner docs link to ask for, the API key from the environment on the server
  only, V2 webhook verification with 401 on failure, access granted from `payment.completed`
  (`data.end_user_ref`) with `license.created` as confirmation only, account settings changed
  only with the developer's confirmation (409 `demo_mode` in test mode is expected), localhost
  allowed as a development origin, and an import map for plain JS without a bundler.

## 0.7.0

Several uses in one licence.

### Added
- `license({ usageTypes: ['tv', 'social'], ... })`: one licence, one charge and one certificate
  for several uses. Each use is priced by the person's own price for it; `priceUsd` is their sum,
  worked out on the server. One use that is not allowed refuses the whole request.
- `scope.usageTypes` and `scope.usages` (`LicenseUse[]`: each use with its price) on the response.
- `negotiations.open({ usageTypes })`: the asking price is the sum of the person's price for each use.
- `brandDomain` on `license` and `negotiations.open`, for people who exclude brands.

### Changed
- `usageType` is optional on `license` when `usageTypes` is sent. A call with one `usageType`
  behaves exactly as before. With neither, `license` throws `ValidationError` before any request.

## 0.6.0

The Platform Kit: ACTORHUB screens inside your product. Every new partner-server route has a
typed method. Browser code goes in the separate `@actorhubai/embed` package.

### Added
- `embed.createSession({ role, endUser, screens, locale, ttlMinutes })`: a signed session for
  one of your users (`client`) or your staff (`admin`). Put the returned `url` in an iframe.
- `embed.getTheme / setTheme / fromSite(siteUrl, save)`: brand the screens, or let ACTORHUB
  read your site and propose a theme.
- `embed.getOrigins / setOrigins`: the pages allowed to frame the screens.
- `licenses.list / get / pdf`: the licences your account holds, filterable by `endUserRef`.
  `pdf` returns a `Uint8Array`.
- `revenue.get / csv / requestPayout`: your revenue share and payout requests.
- `licensePackage.start / status / link`: the ZIP package of a licence.
- `CLIENT_SCREENS`, `ADMIN_SCREENS`, and the `ClientScreen` / `AdminScreen` types.
- `WebhookEvents`, `PLATFORM_KIT_EVENTS`, and the new event names in `WebhookEventType`:
  payment, licence request, negotiation, creation, wallet and payout events.
- `verifyWebhook(rawBody, headers, secret)`: checks signature and freshness and returns the
  parsed event, or throws `WebhookVerificationError`. Takes a plain header object or `Headers`.

## 0.5.0

Every route that accepts an API key and is meant for a platform now has a method.

### Added
- `negotiations.open / list / get / offer / accept`: negotiate a licence price. The agreed
  price is charged to the platform wallet. `offer` and `accept` are never retried on 5xx.
- `partnerTalent.createSession / list / get / summary / homeLink`: bring your own creators
  to ACTORHUB. Needs a partner key issued by ACTORHUB.
- `requestCustomProfile`: a performance profile for a register you describe in words.
- `webhooks.deliveries / retryDelivery / test`, and `verifyWebhookSignature` to check the
  `X-ActorHub-Signature` header of a delivery.
- `verifyConsentCode` (the GET form of a consent token check), `verifyNonce` and the
  `nonce` option of `verify` for replay protection.
- `keyStatus`: the key's tier, limits and today's usage.
- `auditEvents`: the events recorded for the key, with cursor paging, for a SIEM.
- `listMarketplace` filters: `country`, `language`, `gender`, `agency`.
- `license.created` in `WebhookEventType`.

### Not included, on purpose
- `/embed/*` is the storefront widget's own API and uses a publishable widget key.
- `/brand-studio/*` uses a brand site's secret key, not a platform API key.
- `/cip/*` and `/robotics/*` are liveness and device products with their own clients.

## 0.4.0

### Added
- Platform flow on an API key: `listTalent`, `quote`, `wallet`, `topUpWallet`,
  `license` (sends an `Idempotency-Key`, so retries never charge twice),
  `verifyLicense`, `deliver`.
- ActorPack on an API key: `actorPack`, `profiles`, `pullProfile`, `speech`.
- Creation on credits: `resolveProduct`, `createImage`, `createTalentVideo`,
  `createAd`, `listCreations`, `getCreation`, and the `waitForCreation` polling helper.
- `webhooks.create / list / get / update / delete` for webhook subscriptions.
- `verifyConsentToken` for consent tokens issued by a person.
- `code` on every `ActorHubError` (e.g. `insufficient_credits`, `licence_required`,
  `daily_limit`, `busy`), plus `PaymentRequiredError` (402),
  `PermissionDeniedError` (403), `DeprecatedMethodError` and `CreationTimeoutError`.

### Changed
- Error messages are read from the API's `{"error": {"code", "message"}}` body.
- Calls that spend credits or start work are no longer retried on 5xx or timeout.
- A JSON array response (e.g. `listMarketplace`) is now returned as an array.

### Removed
- `getIdentity`, `getMyLicenses`, `purchaseLicense` and `getActorPack` called routes
  that need a signed-in session, so an API key always got 401. They now throw
  `DeprecatedMethodError` naming the replacement: `listTalent`/`quote`, keep the
  `licenseId` from `license()` and check it with `verifyLicense()`, `license()`,
  and `actorPack()`.
