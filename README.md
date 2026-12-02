# ACTORHUB Platform SDK

Version **0.7.6** (2026-12-02). Private: shared with each partner's developers, never published.

## Install

JavaScript, from the GitHub Packages registry of this organisation. Add to the project's `.npmrc`
a token with `read:packages` of a GitHub account that has access to this repository:

```
@actorhubai:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```bash
npm install @actorhubai/sdk@0.7.6
npm install @actorhubai/embed@0.7.6   # browser
```

Python:

```bash
pip install "git+https://github.com/actorhubai/actorhub-sdk.git@v0.7.6#subdirectory=python"
```

Every release also carries the built `.tgz` and `.whl` files.

## Folders

- `js/`: its README, AGENTS.md (for coding agents) and CHANGELOG.
- `python/`: its README, AGENTS.md (for coding agents) and CHANGELOG.
- `embed/`: its README, AGENTS.md (for coding agents) and CHANGELOG.

## New versions

- Watch this repository, Custom, Releases: GitHub tells you about each one.
- Dependabot or Renovate open the update for you.
- Your webhook endpoint receives `sdk.released`, and the SDK warns once when a newer version exists.

## This release

- Tells you when a newer version exists: every API answer carries X-ActorHub-SDK-Latest, and the client warns once and calls onUpdateAvailable (Python on_update_available).
- Your webhook endpoint receives sdk.released when we publish a version, signed like every other event.
