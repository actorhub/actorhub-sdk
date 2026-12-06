# Changelog

## 0.10.1

Safer retries and clearer errors. No breaking changes.

### Changed
- Backoff between attempts is now full jitter (a random wait up to
  `retry_base_delay * 2**attempt`, capped at `retry_max_delay`), so clients
  that failed together do not retry together. Both are new client arguments,
  in seconds (defaults 0.5 and 10).
- A `Retry-After` on a 503 is honoured as on a 429 (seconds or an HTTP date,
  capped at 30 s).

### Added
- `ServerError.retry_after`.
- `ValidationError.field_errors`: `{field: message}` from either validation
  shape the API sends (a mapping, or FastAPI's `detail` list).

## 0.10.0

The package is now published as `actorhub` on PyPI, the name of the earlier consent client, which
it replaces; consent checks are part of this SDK as `check_consent`. The import stays `actorhub`,
so no code changes. If `actorhub-platform` is installed, uninstall it and install `actorhub`. The
install from PyPI will work once the package is published there; until then, and after, the GitHub
Release wheel installs the same package. The Node package is now `@actorhubai/sdk` on npm the same
way.

### Added
- `webhooks.all_deliveries(limit=, event_id=, status=, subscription_id=)` (sync and async): the
  delivery log of every subscription of the account (`GET /webhooks/deliveries`), newest first,
  with what your endpoint answered. Models `WebhookDeliveryLog`, `WebhookDeliveryLogItem`.
- `negotiations.list(limit=, cursor=)`: pages through every negotiation (limit 1 to 200, default
  50). The answer has `next_cursor`, None on the last page. With no arguments it returns the first
  50, as before.

### Changed
- `top_up_wallet` sends `amount_usd` in the JSON body. The API still accepts the query parameter.
- Error codes: a 4xx answer no longer carries `INTERNAL_ERROR`. Accepting a negotiation the wallet
  cannot cover is `insufficient_credits` (as for `license`), and a refused value on the embed
  session, theme or origins calls is `VALIDATION_ERROR`. The HTTP status and the exception class
  are unchanged, and the docs told you to branch on the status for these, so code written that way
  keeps working.

### Documentation
- In test mode the browser event `license.created` has `license_id: null`, while the webhook
  carries the real id of the TEST license, readable with `licenses.list()`. The browser event is
  UI only.
- `POST /pricing/quote` answers money as decimal strings, the license, wallet and revenue calls as
  numbers. Parse money as `Decimal`.

## 0.9.0

No API change. The SDK is open source under the MIT license, and the repository
`actorhub/actorhub-sdk` is public. Install the wheel straight from the GitHub Release of each
version, or from the tag, with no GitHub login. An API key is still issued by ACTORHUB: a test key
on request, a live key after approval.

## 0.8.1

No API change. The repository is now `actorhub/actorhub-sdk` (the old address redirects), and
support and licensing questions go to shilo@actorhub.ai. The install commands, the update notice
and the LICENSE name both.

## 0.8.0

Found by integrating from the repository alone, with no other source. Three calls now return a
model where they returned a dict: `shop_links.fund_budget` (`ShopLinkBudgetCheckout`),
`shop_links.sales_keys.set_shopify_secret` (`ShopifyWebhookSetup`) and `report_shop_link_sale`
(`ShopLinkSaleResult`). Read `.checkout_url` where you read `["checkout_url"]`.

### Added
- `ConflictError` for HTTP 409. In test mode its `code` is `demo_mode`: expected, do not retry.
- `webhooks.test(id, event_type=...)`: the sample event a test subscription gets.
- `PlatformLicense.test`, and status `test`: the licence of a demo checkout.
- `identity.created` and `identity.verified` are in `PLATFORM_KIT_EVENTS`. Their
  `data["end_user_ref"]` is your own id for the user who became talent.
- Shop links in test mode: `shop_links.sales_keys.create()` returns a TEST key with `sample_code`,
  and a sale reported with it answers `test=True`. Nothing is recorded.
- The package ships `py.typed` and passes `mypy --strict`. `SDK_VERSION` is exported.

### Fixed
- A flat error body (`{"error": "rate_limit_exceeded", "message"}`, also the 403
  `csrf_validation_failed`) lost its code.

### Documentation
- Install commands lead with the release wheel and name this version; the git route says to run
  `gh auth setup-git` first.

## 0.7.9

No API change. The documentation now covers a partner's signed-in user joining as talent:

- `endUser.email` (Python `end_user["email"]`) is recommended, and only an address the person verified with you: with it, a person who opens `talent_signup` gets their ACTORHUB account with no sign-up form, and is known by `ref` on later visits.
- The talent's own dashboard (`talent_home`) opens inside your page with a short-lived frame token, not a cookie, so it works in Safari and on iPhone.
- In test mode `talent_home` shows a read-only sample talent dashboard.

## 0.7.8

The distribution is now `actorhub-platform` (it was `actorhub`). The import stays `from actorhub import ...`.
Nothing else changed. The public `actorhub` on PyPI is a different package, the open consent client;
uninstall it first if it is in the same environment, since both provide the `actorhub` module.

## 0.7.7

Shop links: the talent's post links your user's product, and she earns a commission on every sale.

### Added
- `shop_links.list / fund_budget / end` and `shop_links.sales_keys.list / create / set_shopify_secret /
  revoke`, each with `end_user_ref` for one of your users. Models `ShopLink` and `SalesKey`.
- `report_shop_link_sale(sales_key, code, amount, order_ref, currency)`: the store reports an order with
  its sales key, no API key. A Shopify store can send its orders/paid webhook instead.
- Webhook events `promotion.approved`, `promotion.declined`, `sale.attributed` and `promotion.budget_low`.

## 0.7.6

You hear about a new version without having to look for one.

### Added
- Every API answer to the SDK carries `X-ActorHub-SDK-Latest` and `X-ActorHub-SDK-Minimum`. When the
  latest is newer than the installed SDK, the client calls `on_update_available(SdkUpdate)` once, or
  logs one warning on the `actorhub` logger when you did not pass it.
- The `sdk.released` webhook event (`WebhookEvents.SDK_RELEASED`). It is sent to every subscription of
  your account when we publish a version, whether or not the subscription lists it. A subscription that
  does not list it gets one attempt, and a refusal does not count against it.
- `SdkUpdate`, `is_older_version(a, b)`.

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
- `get_identity`, `get_my_licenses`, `purchase_license`, `train_actor_pack`, `get_actor_pack` and
  `DeprecatedMethodError`. These methods have raised since 0.4.0; use `list_talent`, `quote`,
  `license` and `actor_pack`.

### Changed
- Requires Python 3.9 or later.
- `RateLimitError.retry_after` is read from `Retry-After` given as seconds or as an HTTP date.

## 0.7.2

End-user attribution on the REST calls.

### Added
- `end_user_ref` (optional) on `license`, `negotiations.open`, `create_image`,
  `create_talent_video` and `create_ad` (sync and async): your own id for the end user the call
  acts for (the embed session's `end_user.ref`). ACTORHUB records the result for that user and
  returns `end_user_ref` in webhook data.
- Keys minted for a platform account now start `ah_test_` (test mode) or `ah_live_` (live). Older
  `ah_` keys keep working. A test key on a live account, or a live key on a test account, is refused
  with 403 `key_mode_mismatch`.

## 0.7.1

Webhook verification that cannot be replayed, and instructions that match the docs page.

### Added
- `verify_webhook_v2(raw_body, header, secret, now=None, tolerance_seconds=300)`: True when the
  `X-ActorHub-Signature-V2` header (`t=<unix seconds>,v1=<hex>`) is the HMAC-SHA256 of
  `"<t>.<raw body>"` under the secret and `t` is within the tolerance of `now`. Constant-time
  compare; never raises. `now` (Unix seconds) can be passed in tests. Module level, so it serves
  sync and async code alike.
- `construct_webhook_event_v2(raw_body, headers, secret, now=None, tolerance_seconds=300)`: the
  same check on the request headers (any case); returns the parsed event or raises
  `WebhookVerificationError`.
- `WEBHOOK_SIGNATURE_V2_HEADER`, and in `actorhub.webhooks` also `WEBHOOK_EVENT_ID_HEADER` and
  `WEBHOOK_V2_TOLERANCE_SECONDS`.
- `EmbedSession.test_mode`: the server returns it with every session.
- `EmbedTheme.brand_name`: the name printed on certificates of licences bought in your product.
- `agency_signup` in `CLIENT_SCREENS`: the server already accepted it.
- `WebhookEvents.IDENTITY_DELETED` (`identity_deleted`): sent when a person removes their identity.

### Deprecated
- `verify_webhook_signature` and `verify_webhook`: they check the legacy `X-ActorHub-Signature`
  header (the body only), which can be replayed. They keep working; use the V2 helpers.
- `WebhookEvents.IDENTITY_REJECTED`, `LICENSE_EXPIRED` and `LICENSE_RENEWED`: a subscription
  accepts them, but ACTORHUB does not send these events today. Kept so existing code runs.

### Docs
- `AGENTS.md` and `README.md` rewritten to agree with the docs page: install from the files in
  `vendor/`, no partner docs link to ask for, the API key from the environment on the server
  only, V2 webhook verification with 401 on failure, access granted from `payment.completed`
  (`data.end_user_ref`) with `license.created` as confirmation only, account settings changed
  only with the developer's confirmation (409 `demo_mode` in test mode is expected), localhost
  allowed as a development origin.

## 0.7.0

Several uses in one licence, on both `ActorHub` and `AsyncActorHub`.

### Added
- `license(identity_id, license_type, usage_types=["tv", "social"], ...)`: one licence, one charge
  and one certificate for several uses. Each use is priced by the person's own price for it;
  `price_usd` is their sum, worked out on the server. One use that is not allowed refuses the
  whole request.
- `scope.usage_types` and `scope.usages` (each use with its price) on `AgentLicense`.
- `negotiations.open(..., usage_types=[...])`: the asking price is the sum of the person's price
  for each use.
- `brand_domain` on `license` and `negotiations.open`, for people who exclude brands.

### Changed
- `usage_type` is optional on `license` when `usage_types` is sent. A call with one `usage_type`,
  positional or by keyword, behaves exactly as before. With neither, `license` raises
  `ValidationError` before any request.

## 0.6.0

The Platform Kit: ACTORHUB screens inside your product. Every new partner-server route has a
method on both `ActorHub` and `AsyncActorHub`.

### Added
- `embed.create_session(role, end_user, screens, locale, ttl_minutes)`: a signed session for one
  of your users (`client`) or your staff (`admin`). Put the returned `url` in an iframe.
- `embed.get_theme / set_theme / theme_from_site(site_url, save)`: brand the screens, or let
  ACTORHUB read your site and propose a theme.
- `embed.get_origins / set_origins`: the pages allowed to frame the screens.
- `licenses.list / get / pdf`: the licences your account holds, filterable by `end_user_ref`.
- `revenue.get / csv / request_payout`: your revenue share and payout requests.
- `license_package.start / status / link`: the ZIP package of a licence.
- `CLIENT_SCREENS`, `ADMIN_SCREENS`: the screen names a session can open.
- `WebhookEvents`, `PLATFORM_KIT_EVENTS`: event name constants, including the new payment,
  licence request, negotiation, creation, wallet and payout events.
- `verify_webhook(raw_body, headers, secret)`: checks signature and freshness and returns the
  parsed event, or raises `WebhookVerificationError`.

## 0.5.0

Every route that accepts an API key and is meant for a platform now has a method, on both
`ActorHub` and `AsyncActorHub`.

### Added
- `negotiations.open / list / get / offer / accept`: negotiate a licence price. The agreed
  price is charged to the platform wallet. `offer` and `accept` are never retried on 5xx.
- `partner_talent.create_session / list / get / summary / home_link`: bring your own
  creators to ACTORHUB. Needs a partner key issued by ACTORHUB.
- `request_custom_profile`: a performance profile for a register you describe in words.
- `webhooks.deliveries / retry_delivery / test`, and `verify_webhook_signature` to check
  the `X-ActorHub-Signature` header of a delivery.
- `verify_consent_code` (the GET form of a consent token check), `verify_nonce` and the
  `nonce` argument of `verify` for replay protection.
- `key_status`: the key's tier, limits and today's usage.
- `audit_events`: the events recorded for the key, with cursor paging, for a SIEM.
- `list_marketplace` filters: `country`, `language`, `gender`, `agency`.

### Not included, on purpose
- `/embed/*` is the storefront widget's own API and uses a publishable widget key.
- `/brand-studio/*` uses a brand site's secret key, not a platform API key.
- `/cip/*` and `/robotics/*` are liveness and device products with their own clients.

## 0.4.0

### Added (sync `ActorHub` and async `AsyncActorHub`)
- Platform flow on an API key: `list_talent`, `quote`, `wallet`, `top_up_wallet`,
  `license` (sends an `Idempotency-Key`, so retries never charge twice),
  `verify_license`, `deliver`.
- ActorPack on an API key: `actor_pack`, `profiles`, `pull_profile`, `speech`.
- Creation on credits: `resolve_product`, `create_image`, `create_talent_video`,
  `create_ad`, `list_creations`, `get_creation`, and the `wait_for_creation` polling helper.
- `client.webhooks.create / list / get / update / delete` for webhook subscriptions.
- `verify_consent_token` for consent tokens issued by a person.
- `code` on every `ActorHubError` (e.g. `insufficient_credits`, `licence_required`,
  `daily_limit`, `busy`), plus `PaymentRequiredError` (402), `PermissionDeniedError` (403),
  `DeprecatedMethodError` and `CreationTimeoutError`.

### Changed
- Error messages are read from the API's `{"error": {"code", "message"}}` body.
- Calls that spend credits or start work are no longer retried on 5xx or network errors.
- The `tenacity` dependency is gone; retries are built in.

### Removed
- `get_identity`, `get_my_licenses`, `purchase_license`, `get_actor_pack` and
  `train_actor_pack` called routes that need a signed-in session, so an API key always
  got 401. They now raise `DeprecatedMethodError` naming the replacement.
