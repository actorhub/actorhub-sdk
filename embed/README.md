# @actorhubai/embed

Mount ACTORHUB Platform Kit screens (marketplace, checkout, licences, creation, your admin
panel) inside your web app. This is the browser half of the kit. The server half is
`@actorhubai/platform-sdk` (or the `actorhub-platform` Python package), which mints the session
url.

Private package, licensed to approved partners only (see `LICENSE`). It is not on public npm. It
comes from the private repository `actorhubai/actorhub-sdk`, attached to each release:

```bash
gh release download v0.8.0 --repo actorhubai/actorhub-sdk --dir vendor --pattern 'actorhubai-embed-*.tgz'
npm install ./vendor/actorhubai-embed-0.8.0.tgz
```

A coding agent should read `AGENTS.md` in this package first.

## How it fits together

1. Your **server** calls `client.embed.createSession({ role, endUser, screens })` with your
   secret API key and gets a `url`. The session token is in the url's fragment.
2. Your **page** fetches that url from your server and mounts it with this package.
3. The screens post **events** (`license.created`, `resize`, ...) to your page, and ACTORHUB
   sends signed **webhooks** to your server.

Mint a fresh session every time the screens open. Never store, log or share the url.

## Vanilla JS

```js
import { mount } from '@actorhubai/embed';

const { url } = await fetch('/api/actorhub/session?screen=marketplace').then((r) => r.json());

const embed = mount(document.getElementById('actorhub'), {
  url,
  onEvent(event) {
    if (event.type === 'license.created') showToast('Licence ready');
  },
});

// Later: embed.setUrl(newUrl) after re-minting, or embed.destroy().
```

Without a bundler, serve `node_modules/@actorhubai/embed/dist` as static files and map the
package name with an import map before your module script:

```html
<script type="importmap">
  { "imports": { "@actorhubai/embed": "/vendor/actorhub-embed/index.mjs" } }
</script>
```

(`/vendor/actorhub-embed/` is wherever you serve that `dist` folder.)

## React

```tsx
import { ActorHubEmbed } from '@actorhubai/embed/react';

export function TalentTab({ url }: { url: string }) {
  return (
    <ActorHubEmbed
      url={url}
      className="w-full"
      onEvent={(e) => {
        if (e.type === 'navigate') console.log('now on', e.screen);
      }}
    />
  );
}
```

`react` is an optional peer dependency (17 or newer). Changing `url` reuses the same iframe.

## Options

| Option | Default | |
|---|---|---|
| `url` | required | The session url from your server. |
| `onEvent` | none | Called for each event below. |
| `autoResize` | `true` | Keep the iframe as tall as its content, so your page scrolls, not the frame. |
| `minHeight` | `640` | Height before the first `resize`, and when `autoResize` is off. |
| `allowedOrigins` | `['https://actorhub.ai']` | Where the screens may be served from. Messages from any other origin are ignored, and a url on another origin is refused. |
| `title` | `ACTORHUB` | The iframe's accessible title. |
| `className` | none | A class for the iframe (vanilla) or the wrapping div (React). |

The iframe gets `allow="payment; clipboard-write; camera; microphone"` and no `sandbox`. `payment` is what lets
Apple Pay and Google Pay run inside the hosted checkout; card payment works without it. `camera`
and `microphone` are used only for the live identity check when a talent signs up inside your
product; no other screen asks for them. If
your page sends a `Permissions-Policy` header, allow them for the frame: `camera=(self "https://actorhub.ai"), microphone=(self "https://actorhub.ai")`.

### Hosted, so fixes reach you without a release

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

## Events

| `type` | Fields | When |
|---|---|---|
| `ready` | `screen` | The screens loaded. |
| `resize` | `height` | The content height changed (handled for you). |
| `navigate` | `screen` | The person moved to another screen. |
| `license.created` | `license_id` (`string \| null`), `test?` | A licence was issued after a confirmed payment. In test mode `license_id` is null and `test` is true. |
| `negotiation.updated` | `negotiation_id` | An offer changed. |
| `creation.completed` | `creation_id` | An image, talent video or ad finished. |
| `talent.signed_up` | `identity_id` (`string \| null`), `test?` | The person finished signing up as talent. In test mode `identity_id` is null and `test` is true. |
| `agency.signed_up` | `test` (always true) | Test mode only: the agency walkthrough was finished. Nothing is saved. |

Browser events are for your UI only. Grant access from the signed `payment.completed`
**webhook** on your server (it carries `data.end_user_ref`), verified with the server SDK's
`verifyWebhookV2` / `verify_webhook_v2`. `license.created` is confirmation only. Never grant
access, bill or fulfil from a browser event.

## Framing

The screens only render inside pages your account registered (`client.embed.getOrigins()` on
your server reads them). Any other page gets a refusal.

Origins are `https://host[:port]`. `http://localhost:<port>` and `http://127.0.0.1:<port>` are
allowed for development; any other `http://` origin is refused. Add your dev origin while you
build and remove it before launch.

Changing the list (`client.embed.setOrigins([...])`, on your server) changes account settings:
do it only with the account owner's go-ahead. In test mode it only adds, and only local origins
(`http://localhost:<port>`, `http://127.0.0.1:<port>`); an HTTPS origin answers 409 `demo_mode`
there, so send your production origins to ACTORHUB.
