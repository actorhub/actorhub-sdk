# ACTORHUB in a Next.js app (App Router)

The three pieces of an integration, in one small Next.js app:

```
lib/actorhub.ts                     the server client, and a stand-in for your signed-in user
app/api/actorhub/session/route.ts   GET: opens an embed session for that user, returns { url }
app/page.tsx                        mounts the screens with <ActorHubEmbed> from @actorhubai/embed/react
app/hooks/actorhub/route.ts         POST: verifies the webhook signature, grants access on payment.completed
```

## Run it

You need Node 18.18 or newer and a test key (see [docs/accounts-keys-and-test-mode.md](../../docs/accounts-keys-and-test-mode.md)).
`npm install` downloads both SDK packages (`@actorhubai/sdk` and `@actorhubai/embed`) from this
repository's GitHub Release, with no login: `package.json` points at the release this example came
with. Those release addresses work today. Once the packages are published on npm, plain versions
(`npm install @actorhubai/sdk @actorhubai/embed`) work as well. Until then, keep the release
addresses: the name on npm still holds an older package.

```bash
cd examples/nextjs-app-router
cp .env.example .env.local       # put your test key in ACTORHUB_API_KEY
npm install
npm run dev                      # http://localhost:3000
```

The screens open only on origins registered for your account. Add `http://localhost:3000` once,
from a server shell (a test account can add localhost origins):

```bash
node -e "import('@actorhubai/sdk').then(async ({ ActorHub }) => { const a = new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY }); const { origins } = await a.embed.getOrigins(); console.log(await a.embed.setOrigins([...origins, 'http://localhost:3000'])) })"
```

Open http://localhost:3000. In test mode the checkout takes no payment and answers as a demo.

## Webhooks

ACTORHUB does not deliver to localhost. Expose port 3000 with a tunnel, then create a test
subscription for `<tunnel url>/hooks/actorhub` with the events `payment.completed` and
`license.created` (`actorhub.webhooks.create`), put the secret it returns once in
`ACTORHUB_WEBHOOK_SECRET`, restart, and send a sample event with `actorhub.webhooks.test(id, { eventType: 'payment.completed' })`.
The route logs `grant access` with your user's `ref`.
[docs/quickstart.md](../../docs/quickstart.md) has the exact calls.

## What to change in your product

- `currentUser()`: your real auth. The `ref` you send must be your stable id for the person.
- The `payment.completed` branch: grant access in your own database, and deduplicate on `event.id` there.
- Your Content-Security-Policy, if you send one: `frame-src https://actorhub.ai`.
- Before going live: production origins and a production webhook subscription ([docs/security-and-go-live.md](../../docs/security-and-go-live.md)).
