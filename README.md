# ACTORHUB Platform SDK

Version **0.7.7** (2026-12-02). Private: shared with each partner's developers, never published.

## Install

JavaScript, from the GitHub Packages registry of this organisation. Add to the project's `.npmrc`
a token with `read:packages` of a GitHub account that has access to this repository:

```
@actorhubai:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```bash
npm install @actorhubai/sdk@0.7.7
npm install @actorhubai/embed@0.7.7   # browser
```

Python:

```bash
pip install "git+https://github.com/actorhubai/actorhub-sdk.git@v0.7.7#subdirectory=python"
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

- Shop links: your users add a tracked link to their product in the talent's Instagram post, and she earns a commission on every sale, from a budget they prepay. Manage them with shopLinks (Python shop_links).
- reportShopLinkSale (Python report_shop_link_sale): a store reports an order with its sales key. Shopify stores can send their order webhook instead.
- New webhook events: promotion.approved, promotion.declined, sale.attributed, promotion.budget_low.
