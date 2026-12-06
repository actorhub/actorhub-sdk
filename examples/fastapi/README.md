# ACTORHUB in a FastAPI app

The three pieces of an integration, in one small FastAPI app:

```
main.py              GET /api/actorhub/session opens an embed session; POST /hooks/actorhub verifies webhooks
static/index.html    mounts the screens with the embed's plain-JS mount(), no bundler
```

## Run it

You need Python 3.9 or newer and a test key (see [docs/accounts-keys-and-test-mode.md](../../docs/accounts-keys-and-test-mode.md)).
`requirements.txt` installs the SDK (`actorhub`, imported as `actorhub`) from this repository's
GitHub Release, with no login: it points at the release this example came with. That address works
today. Once the version is published on PyPI, `pip install actorhub` works as well. Until then, keep the release
address: the name on PyPI still holds an older package.

```bash
cd examples/fastapi
python -m venv .venv && . .venv/bin/activate
pip install -r requirements.txt
export ACTORHUB_API_KEY=...      # your test key; never commit it
uvicorn main:app --reload --port 3000
```

The screens open only on origins registered for your account. Add `http://localhost:3000` once
(a test account can add localhost origins):

```bash
python -c "import os; from actorhub import ActorHub; c = ActorHub(api_key=os.environ['ACTORHUB_API_KEY']); print(c.embed.set_origins(c.embed.get_origins().origins + ['http://localhost:3000']))"
```

Open http://localhost:3000. In test mode the checkout takes no payment and answers as a demo.

## Webhooks

ACTORHUB does not deliver to localhost. Expose port 3000 with a tunnel, then create a test
subscription for `<tunnel url>/hooks/actorhub` with the events `payment.completed` and
`license.created` (`client.webhooks.create`), set the secret it returns once as
`ACTORHUB_WEBHOOK_SECRET`, restart, and send a sample event with
`client.webhooks.test(id, event_type="payment.completed")`. The route prints `grant access` with
your user's `ref`. [docs/quickstart.md](../../docs/quickstart.md) has the exact calls.

## What to change in your product

- `current_user()`: your real auth. The `ref` you send must be your stable id for the person.
- The `payment.completed` branch: grant access in your own database, and deduplicate on `event["id"]` there.
- The page loads `mount()` from `https://actorhub.ai/embed/v1.js`. If your policy forbids
  third-party scripts, serve `dist/` of `@actorhubai/embed` yourself and import `mount` from its `index.mjs`.
- Before going live: production origins and a production webhook subscription ([docs/security-and-go-live.md](../../docs/security-and-go-live.md)).
