# ACTORHUB Python SDK

Official Python client for the [ACTORHUB](https://actorhub.ai) platform API.

ACTORHUB is where real people become licensed AI talent: they verify who they are and set
the terms their likeness may be used on. A platform uses this SDK to find those people,
price and license a use, make content with them, deliver it back to them, and check
consent before anything is generated.

Every call authenticates with your platform API key (sent as `X-API-Key`). Both a sync
client (`ActorHub`) and an async client (`AsyncActorHub`) are included, with the same methods.

## Installation

From the private repository `github.com/actorhubai/actorhub-sdk` (we give your developers read
access). Each release carries the built wheel:

```bash
gh release download v0.8.0 --repo actorhubai/actorhub-sdk --dir vendor --pattern '*.whl'
pip install ./vendor/actorhub_platform-0.8.0-py3-none-any.whl
```

`gh` must be signed in to a GitHub account that was given access (`gh auth login`). Or straight
from the tag; pip runs plain git, which uses the GitHub CLI's login only after
`gh auth setup-git` (once per machine):

```bash
gh auth setup-git
pip install "git+https://github.com/actorhubai/actorhub-sdk.git@v0.8.0#subdirectory=python"
```

The distribution is `actorhub-platform`; the import is `actorhub`. It ships type information
(`py.typed`).

This SDK is private and licensed to approved partners only. The public `actorhub` on PyPI is a
different package, the open consent client, and provides a module of the same name: do not
install it in the same environment.

Read the API key from the environment (`ACTORHUB_API_KEY`) on your server only. Never put it in
browser code.

## Quick start: the platform flow

```python
import os
from actorhub import ActorHub, PaymentRequiredError

client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

# 1. Find a person
person = client.list_talent(query="chef", limit=10).identities[0]

# 2. Price the use
quote = client.quote(person.id, duration_unit="month", duration_value=1,
                     usage_type="social", territory=["US"])
if not quote.match:
    raise SystemExit("No price for that scope")
print(f"Price: ${quote.final_price_usd}")

# 3. License it (charged to your prepaid platform wallet)
try:
    lic = client.license(person.id, license_type="single_use", usage_type="social",
                         duration_unit="month", duration_value=1, territory=["US"])
except PaymentRequiredError:
    print("Top up first:", client.top_up_wallet(100).checkout_url)
    raise
# Keep lic.license_id: it is how you deliver content and prove the licence later.

# 4a. Make a video of the person (spends account credits) ...
job = client.create_talent_video(person.id,
                                 brief="Tastes the sauce, smiles, says it is the best she has had",
                                 aspect_ratio="9:16", resolution="720p")
creation = client.wait_for_creation(job.job_id, interval=5, timeout=900)
if creation.status != "COMPLETED":
    raise SystemExit(creation.error_message or "Creation failed")

# 4b. ... or pull the trained ActorPack and render on your own stack
# pack = client.actor_pack(person.id)

# 5. Deliver the finished piece to the person's gallery
client.deliver(lic.license_id, video_url=creation.result_url, kind="video",
               caption="New recipe drop")

# 6. Anyone can check the licence
check = client.verify_license(lic.license_id)
print(check.is_valid, check.status, check.certificate_number)
```

### Async

```python
from actorhub import AsyncActorHub

async with AsyncActorHub(api_key="...") as client:
    talent = await client.list_talent(query="chef")
    job = await client.create_image("A ceramic mug on a wooden table", resolution="2K")
    done = await client.wait_for_creation(job.job_id)
```

## Platform Kit: our screens inside your product

Call these from your server only. A request that carries a browser `Origin` header is refused.

```python
from actorhub import ActorHub, verify_webhook_v2

client = ActorHub(api_key=os.environ["ACTORHUB_API_KEY"])

client.embed.get_origins()   # the pages that may frame the screens
# Changing account settings (set_origins, theme_from_site(url, save=True), set_theme,
# webhooks.create/test) only with the developer's explicit go-ahead. In test mode set_origins
# adds local origins only, webhooks.create makes a TEST subscription, and theme_from_site
# answers 409 demo_mode (do not retry).

# Each time a logged-in user opens the screens:
session = client.embed.create_session(
    "client",
    end_user={"ref": user.id, "name": user.name, "email": user.email},
    screens=["marketplace", "talent", "checkout", "licenses", "create"],
)
# Put session.url in <iframe allow="payment; clipboard-write; camera; microphone">, or use @actorhubai/embed.

page = client.licenses.list(end_user_ref=user.id)
pdf_bytes = client.licenses.pdf(page.items[0].id)
report = client.revenue.get()
csv_text = client.revenue.csv()

# In the webhook route, on the raw body: answer 401 when it is False.
ok = verify_webhook_v2(raw_body, headers.get("X-ActorHub-Signature-V2"), os.environ["ACTORHUB_WEBHOOK_SECRET"])
# Grant access from payment.completed (event["data"]["end_user_ref"]); license.created is confirmation only.
```

See `AGENTS.md` for the full, step-by-step integration.

## Talent and pricing

```python
page = client.list_talent(query="runner", page=1, limit=20)

quote = client.quote(
    identity_id,
    duration_unit="year",       # day | week | month | year | perpetual
    duration_value=1,
    usage_type="commercial",    # private | commercial | tv | cinema | streaming | social | print | oohp | training
    territory=["WW"],           # ISO codes, or WW for worldwide (default)
)
```

`quote.match` is `False` when the person has not priced that scope.

## Wallet and licensing

```python
client.wallet()                 # balance_usd, currency, recent transactions
client.top_up_wallet(250)       # checkout_url: the wallet is credited after payment

lic = client.license(identity_id, "single_use", "social", duration_days=30,
                     idempotency_key="order-8841")   # optional; generated per call otherwise
```

`license()` raises `PaymentRequiredError` (HTTP 402) when the wallet balance is below the
price, and `PermissionDeniedError` (403) when the person does not allow commercial use or
requires per-licence approval.

## Creating content

Creation spends the credits on your account. Each call returns a job; follow it with
`wait_for_creation` or `get_creation`.

```python
product = client.resolve_product("https://shop.example.com/products/mug")
ad = client.create_ad(product.product_image_url, brief="Morning light, steam rising", resolution="720p")
image = client.create_image("A ceramic mug on a wooden table", resolution="2K")

client.list_creations(limit=20)
client.get_creation(ad.job_id)
client.wait_for_creation(ad.job_id)     # returns on COMPLETED or FAILED
```

`create_talent_video` needs an active licence for that person; without one it raises
`PermissionDeniedError` with `code == "licence_required"`.

## ActorPack

With an active licence for the person:

```python
pack = client.actor_pack(identity_id)                 # signed download URLs + licence proof
profiles = client.profiles(identity_id)               # performance profiles and their status
pulled = client.pull_profile(identity_id, profiles.profiles[0].profile_key)
audio = client.speech(identity_id, "Hello from the kitchen")
```

## Negotiating a price

A person can set rules for the price they accept. `negotiations` lets you make an offer and
get their answer at once. Nothing is charged until you accept, and then only when the
person approves (or their rules approve for them). The price comes from the platform wallet.

```python
deal = client.negotiations.open(identity_id, 400, usage_type="social", duration_days=30)

if deal.next_step == "accept_or_counter":
    # deal.standing_offer is the person's counter
    deal = client.negotiations.offer(deal.negotiation_id, 430)
    deal = client.negotiations.accept(deal.negotiation_id)
# deal.next_step: "licensed" (deal.license_id is set) or "awaiting_talent_approval"

client.negotiations.get(deal.negotiation_id)
client.negotiations.list()
```

## Custom performance profiles

```python
asked = client.request_custom_profile(identity_id, "Calm host", "slow, warm, direct to camera")
# It trains in the background: follow it in client.profiles(identity_id).custom
```

## Bringing your own creators

For platforms with a partner key issued by ACTORHUB. A key made on the developers page gets
`PermissionDeniedError` here.

```python
session = client.partner_talent.create_session(partner_user_id="user-812", creator_name="Dana")
# Send session.url to the creator. They register and give consent there themselves.

mine = client.partner_talent.list(limit=50)
one = client.partner_talent.get(mine[0].identity_id)          # pending | verified | rejected | removed
summary = client.partner_talent.summary(one.identity_id)      # requests, licences, this month's earnings
home = client.partner_talent.home_link(one.identity_id)       # the creator's own page, to show in your product
```

## Shop links: her post links your user's product

A talent who posts on her Instagram can also link your user's product, and earn a commission on every
real sale it brings. Your user adds it in the embedded checkout, with her post; she approves or
declines; then your user prepays a commission budget and each sale draws from it.

```python
links = client.shop_links.list(end_user_ref="u-42")   # state: awaiting_talent, live, awaiting_budget, ...
checkout = client.shop_links.fund_budget(links[0].id, 200, end_user_ref="u-42")
key = client.shop_links.sales_keys.create(end_user_ref="u-42").key   # shown once
```

On the store's server, no API key needed:

```python
from actorhub import report_shop_link_sale
report_shop_link_sale(key, code=ah_ref, amount=129.9, order_ref=order_id, currency="USD")
```

`code` is the `ah_ref` parameter on the page the shopper landed on (the link adds it), or the coupon
they used: the store keeps it through its checkout and sends it with the order. A refusal raises
`ActorHubError` with `code` `bad_key`, `unknown_code`, `not_live` or `invalid`. A Shopify store
sends its orders/paid webhook instead: `shop_links.sales_keys.set_shopify_secret(key_id, secret)`
takes the store's webhook signing secret and returns `webhook_url` and `topic` to create in
Shopify. Your webhook endpoint receives `promotion.approved`, `promotion.declined`,
`sale.attributed` and `promotion.budget_low`.

**Trying it in test mode.** `sales_keys.create()` returns a TEST key (`test=True`, `sample_code`).
Report a sale with it against `sample_code`: the answer reads like a paid sale with `test=True`,
your test webhook subscription gets `sale.attributed`, and nothing is recorded.

## Webhooks

```python
hook = client.webhooks.create("https://platform.example.com/hooks/actorhub",
                              events=["consent_revoked", "license.created"])
# hook.secret is returned only now: store it to check signatures.

client.webhooks.list()
client.webhooks.update(hook.id, active=False)
client.webhooks.delete(hook.id)

client.webhooks.test(hook.id)                           # send a test event now
client.webhooks.deliveries(hook.id, status="failed")    # what failed and why
client.webhooks.retry_delivery(hook.id, delivery_id)
```

Check every delivery before trusting it, on the raw request body (not the parsed JSON), with
`X-ActorHub-Signature-V2` (`t=<unix seconds>,v1=<hex>`, v1 = HMAC-SHA256 of `"<t>.<raw body>"`).
A `t` more than 300 seconds from your clock is refused. Answer 401 when it fails:

```python
import json, os
from flask import abort, request
from actorhub import verify_webhook_v2, construct_webhook_event_v2, WebhookVerificationError

@app.post("/hooks/actorhub")
def actorhub_hook():
    raw = request.get_data()
    if not verify_webhook_v2(raw, request.headers.get("X-ActorHub-Signature-V2"),
                             os.environ["ACTORHUB_WEBHOOK_SECRET"]):
        abort(401)
    event = json.loads(raw)
    # Dedupe on event["id"]. Grant access from payment.completed (event["data"]["end_user_ref"]).
    return "", 200

# Or the raising variant, which returns the parsed event:
# event = construct_webhook_event_v2(raw, request.headers, secret)  # raises WebhookVerificationError

# In tests, pass the time in (Unix seconds):
verify_webhook_v2(body, header, secret, now=1767225600, tolerance_seconds=300)
```

`verify_webhook_signature` and `verify_webhook` are deprecated: they check the legacy
`X-ActorHub-Signature` header (the body only), which can be replayed. They keep working for
existing receivers; use V2 in new code.

## Consent checks

```python
consent = client.check_consent(platform="my-platform", intended_use="video",
                               image_url="https://example.com/face.jpg")
verified = client.verify(image_url="https://example.com/image.jpg")
token = client.verify_consent_token(platform="my-platform", short_code="AB12CD34", use_type="video")
same = client.verify_consent_code("AB12CD34", "my-platform", use_type="video")

# Replay protection: a single-use nonce sent with the check
nonce = client.verify_nonce().nonce
client.verify(image_url="https://example.com/image.jpg", nonce=nonce)
```

## Your key and your audit trail

```python
key = client.key_status()          # tier, limits, key.usage["daily_remaining"]

# Events recorded for this key, for a SIEM. Page until next_cursor is None.
page = client.audit_events(since="2026-11-01T00:00:00Z", kind="both")
while page.next_cursor:
    page = client.audit_events(cursor=page.next_cursor)
```

## Error handling

Every error subclasses `ActorHubError` and carries `status_code`, `code` and `request_id`.

```python
from actorhub import (
    ActorHubError, ConflictError, PaymentRequiredError, PermissionDeniedError, RateLimitError,
)

try:
    client.create_talent_video(identity_id, "...")
except PermissionDeniedError as e:
    if e.code == "licence_required":
        ...  # license the person first
except PaymentRequiredError:
    ...      # code "insufficient_credits": add credits
except RateLimitError as e:
    ...      # code "daily_limit", "busy" or "rate_limit_exceeded"; e.retry_after in seconds
except ConflictError as e:
    ...      # code "demo_mode" in test mode: expected, do not retry
except ActorHubError as e:
    print(e.code, e.message)
```

Codes the creation routes return: `invalid`, `insufficient_credits`, `licence_required`,
`commercial_off`, `video_closed`, `not_found`, `daily_limit`, `busy`.

## Configuration

```python
client = ActorHub(
    api_key="your-api-key",
    base_url="https://api.actorhub.ai",  # the default. The host only: the SDK adds /api/v1 itself
    timeout=30.0,       # seconds per request
    max_retries=3,      # reads and licence calls; calls that spend credits are not retried on 5xx
    on_update_available=lambda u: alert_team(f"ACTORHUB SDK {u.latest} is out (we run {u.current})"),
)
```

### Knowing when to update

Every API answer names the newest SDK (`X-ActorHub-SDK-Latest`) and the oldest still supported
(`X-ActorHub-SDK-Minimum`). When the newest is newer than yours, the client calls
`on_update_available` once with an `SdkUpdate` (`current`, `latest`, `minimum`, `required`), or
logs one warning on the `actorhub` logger without it. Your webhook endpoint also receives
`sdk.released` when we publish a version, whatever events it lists.

## Requirements

- Python 3.9+
- httpx, pydantic 2

## License

Proprietary: licensed only to approved ACTORHUB partners, not for redistribution. See [LICENSE](LICENSE).
