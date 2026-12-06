# @actorhubai/embed: instructions for an AI coding agent

This package is the browser half of the ACTORHUB Platform Kit: it mounts ACTORHUB's screens
(marketplace, checkout, licenses, creation, talent signup, an admin panel) in an iframe inside
this product, reports their events and keeps the iframe as tall as its content. It is written for
version 0.10.0, the version of the package it ships in.

The server half is the server SDK (`@actorhubai/sdk` for Node, `actorhub` for
Python). Its
`AGENTS.md` has the whole integration, step by step. The reference is the `docs/` folder of the
public repository `actorhub/actorhub-sdk`: where this file disagrees with it, follow `docs/`.
You need no other link.

## Rules you must keep

1. **No secrets in the browser.** This package never needs an API key. `ACTORHUB_API_KEY` and
   `ACTORHUB_WEBHOOK_SECRET` stay on the server, read from environment variables. Never put them
   in frontend code or a client bundle.
2. **Install from the GitHub Release.** The package is attached to each release of the public
   repository `actorhub/actorhub-sdk`, and downloads with no GitHub login:

   ```bash
   npm install https://github.com/actorhub/actorhub-sdk/releases/download/v0.10.0/actorhubai-embed-0.10.0.tgz
   ```
3. **The url comes from your server.** A server route (for example `GET /api/actorhub/session`,
   behind the product's own login) mints a session with the server SDK and returns `{ url }` with
   `Cache-Control: no-store`. Mint a new one every time the screens open. Never store, cache or
   log the url: its fragment holds the session token.
4. **Events are for UI only.** Toasts, badges, refreshes. Grant access only from the signed
   `payment.completed` webhook on the server (it carries `data.end_user_ref`), verified with the
   server SDK's `verifyWebhookV2` / `verify_webhook_v2` and answered with 401 when it fails.
   `license.created` is confirmation only, in the browser and in webhooks.
5. **Account settings only with confirmation.** Which pages may frame the screens is set on the
   server (`embed.setOrigins` / `embed.set_origins`). That changes account settings: only with
   the developer's explicit confirmation. In test mode it only ADDS local origins to the ones
   ACTORHUB set (HTTPS is 409 `demo_mode`), so adding `http://localhost:<port>` for development is
   allowed once the developer confirms the port.

## Mount the screens

React 17 or newer:

```tsx
import { ActorHubEmbed } from '@actorhubai/embed/react';

export function ActorHubPage() {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    fetch('/api/actorhub/session').then((r) => r.json()).then((d) => setUrl(d.url));
  }, []);
  if (!url) return null;
  return <ActorHubEmbed url={url} onEvent={handleActorHubEvent} />;
}
```

Plain JS with a bundler:

```js
import { mount } from '@actorhubai/embed';

const { url } = await fetch('/api/actorhub/session').then((r) => r.json());
const embed = mount(document.getElementById('actorhub'), { url, onEvent: handleActorHubEvent });
// Later: embed.setUrl(newUrl) after minting a new session, or embed.destroy().
```

Plain JS without a bundler: serve `node_modules/@actorhubai/embed/dist` as static files and map
the package name with an import map before your module script:

```html
<script type="importmap">
  { "imports": { "@actorhubai/embed": "/vendor/actorhub-embed/index.mjs" } }
</script>
<script type="module">
  import { mount } from '@actorhubai/embed';
  const { url } = await fetch('/api/actorhub/session').then((r) => r.json());
  mount(document.getElementById('actorhub'), { url, onEvent: (e) => console.log(e.type) });
</script>
```

(`/vendor/actorhub-embed/` is wherever you serve that `dist` folder.)

The package sets `allow="payment; clipboard-write; camera; microphone"` on the iframe (Apple Pay and Google Pay in the
checkout need `payment`; the talent signup's live selfie needs `camera`), checks every message's
origin and source, and resizes the iframe. If you write your own iframe, use the same `allow`.

If the app sends a `Permissions-Policy` header, allow the camera and microphone for the frame:
`camera=(self "https://actorhub.ai"), microphone=(self "https://actorhub.ai")`. Without it the talent signup shows "Permission denied" at the selfie step.

If the app sets a Content-Security-Policy, add `https://actorhub.ai` to its `frame-src`.

### Hosted or bundled

```ts
import { loadHostedEmbed } from '@actorhubai/embed/hosted';

const { mount } = await loadHostedEmbed();
mount(document.getElementById('actorhub'), { url, onEvent });
```

`loadHostedEmbed()` loads the same `mount` from `https://actorhub.ai/embed/v1.js` (once per page).
A fix on our side reaches your page within minutes, with no new package. `v1` is a compatibility
promise: `mount` does not change under that path. Without the package, a plain
`<script src="https://actorhub.ai/embed/v1.js">` defines `window.ActorHubEmbed.mount`.

This runs a script from actorhub.ai in your page. With a Content-Security-Policy, add
`https://actorhub.ai` to `script-src`. Where third-party scripts are not allowed, use the bundled
`mount` above: it is the same code, fixed at the version you installed.

Ask the developer which one their policy allows; when they have no preference, use the hosted one.

## Events

```ts
import type { ActorHubEmbedEvent } from '@actorhubai/embed';

function handleActorHubEvent(e: ActorHubEmbedEvent) {
  switch (e.type) {
    case 'license.created':     // e.license_id: string | null; e.test: true in test mode
    case 'talent.signed_up':    // e.identity_id: string | null; e.test: true in test mode
    case 'agency.signed_up':    // test mode only; e.test is always true
    case 'creation.completed':  // e.creation_id
    case 'negotiation.updated': // e.negotiation_id
    case 'ready':               // e.screen
    case 'navigate':            // e.screen
    case 'resize':              // e.height (handled for you)
      break;
  }
}
```

In test mode the account reads the real catalogue and prices, and nothing is paid:
`license.created` and `talent.signed_up` arrive with a null id and `test: true`. A demo checkout
does write a TEST license (never valid); its id is in the signed `license.created` webhook and in
GET /agent/licenses. The browser event leaves it out because it is for UI only.

## Framing origins

The screens render only inside pages the account registered. Origins are `https://host[:port]`;
`http://localhost:<port>` and `http://127.0.0.1:<port>` are allowed for development, any other
`http://` origin is refused, and `https://*.example.com` covers subdomains. Remove localhost
before launch.

## Check

1. The session route returns `{ url }` for a logged-in user (a `https://actorhub.ai/embed/platform`
   url) with `Cache-Control: no-store`, and refuses a logged-out one.
2. A search of the frontend bundle for `ACTORHUB_API_KEY` finds nothing.
3. A `ready` event reaches `onEvent`, and the iframe grows with its content (no inner scrollbar).
