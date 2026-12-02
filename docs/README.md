# Documentation

SDK 0.8.1, updated 2 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

Read them in this order the first time.

| File | What is in it |
|---|---|
| [architecture.md](architecture.md) | How the four pieces fit, who is responsible for what, how a user of yours joins as talent with no sign-up form, and why the screens need no cookies |
| [accounts-keys-and-test-mode.md](accounts-keys-and-test-mode.md) | Opening your account, creating the API key, every credential and where it lives, and what test mode does and does not do |
| [getting-started.md](getting-started.md) | Install, the integration step by step, and how to start without a server |
| [embedded-screens.md](embedded-screens.md) | Every screen and its role, the events it sends to your page, mounting (React, plain JS, hosted), CSP and permissions, and your team's roles |
| [webhooks.md](webhooks.md) | Signing, a test vector for your verifier, and every event with its payload |
| [api-reference.md](api-reference.md) | Every REST call: fields, errors, curl, Node and Python examples, and the SDK method for each |
| [errors-and-limits.md](errors-and-limits.md) | The error envelope, every code and what to do about it, rate limits, idempotency, retries and timeouts |
| [security-and-go-live.md](security-and-go-live.md) | What protects your users and the talent, the go-live checklist, and how versions are announced |

The package folders (js/, python/, embed/) each carry a README and an AGENTS.md checklist for a coding agent. This folder is the reference they follow. It is regenerated from ACTORHUB's own source on every release and whenever the docs change.
