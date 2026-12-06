# Changelog

## 0.10.1

Versioned with `@actorhubai/sdk` 0.10.1. No change to `mount` or to the package contents.

## 0.10.0

Versioned with `@actorhubai/sdk` 0.10.0 (the server SDK's new name: it takes the npm name of the
earlier consent client, which it replaces). No change to `mount`. The package is set to publish to
the public npm registry; until it is published there, the GitHub Release link installs it. The
type comment of `license.created` says why its `license_id` is null in test mode: the event is UI
only, and the TEST license id is in the webhook and in GET /agent/licenses.

## 0.9.0

Versioned with `@actorhubai/platform-sdk` 0.9.0. No change to `mount`. Open source under the MIT
license; the repository `actorhub/actorhub-sdk` is public, and the install command downloads the
package from its GitHub Release with no GitHub login. A plain `npm install` in a clean copy of this
folder works again (vite pinned to 7, `package-lock.json` included).

## 0.8.1

Versioned with `@actorhubai/platform-sdk` 0.8.1. No change to `mount`. The install command names
the repository `actorhub/actorhub-sdk`, and the LICENSE names shilo@actorhub.ai.

## 0.8.0

Versioned with `@actorhubai/platform-sdk` 0.8.0. No change to `mount`. The README and `AGENTS.md` name
this version in their install commands, and `setOrigins` in test mode is described as it behaves.

## 0.7.9

Versioned with `@actorhubai/platform-sdk` 0.7.9. No change to `mount`.

## 0.7.8

Versioned with `@actorhubai/platform-sdk` 0.7.8 (the server SDK's new name). No change to `mount`.

## 0.7.7

Versioned with `@actorhubai/sdk` 0.7.7. No change to `mount`.

## 0.7.6

Versioned with `@actorhubai/sdk` 0.7.6. No change to `mount`.

## 0.7.5

Versioned with the server SDKs 0.7.5. No change.

## 0.7.4

### Added
- `@actorhubai/embed/hosted`: `loadHostedEmbed()` loads the same `mount` from
  `https://actorhub.ai/embed/v1.js`, so a fix on our side reaches your page without a release on
  yours. The bundled `mount` is unchanged and stays the choice where third-party scripts are not
  allowed.

## 0.7.3

Released with the server SDKs at the same version.

### Changed
- The error for a url on an origin that is not allowed no longer repeats the url's origin.

## 0.7.2

### Fixed
- The iframe now gets `allow="payment; clipboard-write; camera; microphone"`. Without `camera` the browser refused the camera inside
  the frame, so a talent signing up through a partner could never pass the live selfie check
  ("Permission denied").

### Docs
- `AGENTS.md`: version 0.7.2; in test mode framing origins can be added.

## 0.7.1

Versioned with the server SDKs again (0.6.0 to 0.7.1; there is no embed 0.7.0).

### Added
- The `agency.signed_up` event (`{ type: 'agency.signed_up'; test: true }`), sent in test mode
  when the agency walkthrough is finished. Earlier versions dropped it.
- `AGENTS.md`: instructions for a coding agent, shipped in the package.

### Changed
- `license.created`: `license_id` is `string | null`, and `test?: true` is present in test mode
  (the demo checkout sends `license_id: null, test: true`).
- `talent.signed_up`: `identity_id` is `string | null`, and `test?: true` is present in test mode.
  Code that read the id as a `string` now has to handle `null`.

### Docs
- README: install from the file in `vendor/`; plain JS without a bundler through an import map;
  `http://localhost:<port>` and `http://127.0.0.1:<port>` ARE allowed framing origins for
  development (the old line said localhost was refused); grant access from the
  `payment.completed` webhook, verified with V2.

## 0.6.0

First release, versioned with the server SDKs it pairs with.

- `mount(element, { url, onEvent, autoResize, minHeight, allowedOrigins, title, className })`:
  the iframe with `allow="payment; clipboard-write"`, origin-checked events and auto-resize.
- `<ActorHubEmbed url onEvent className />` from `@actorhubai/embed/react` (React 17+).
- `ActorHubEmbedEvent`: `ready`, `resize`, `navigate`, `license.created`, `negotiation.updated`,
  `creation.completed`, `talent.signed_up`.
