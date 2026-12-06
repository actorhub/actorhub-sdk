# For coding agents

This is the ACTORHUB Platform SDK 0.10.0, open source under MIT. Read in this order:

1. `README.md`: what it does and how to install it.
2. `docs/quickstart.md`: the shortest working integration, in test mode.
3. `docs/getting-started.md`: the integration step by step, as a checklist.
4. The `AGENTS.md` of the package you are integrating: `js/` (Node server), `python/` (Python server), `embed/` (browser). Follow its checklist.
5. `docs/`: the full reference. Where a package file and `docs/` disagree, follow `docs/`.
6. `examples/`: two small runnable apps (Next.js, FastAPI) to copy from.

Rules that hold for every integration:

- The API key stays on your server. The browser gets a short session your server opens, never the key.
- Build in test mode first. A test key charges nothing, makes no content and reaches no real person.
- A person appears in content only under an active license, and a withdrawal (webhook) is acted on.

The whole reference in one file: https://raw.githubusercontent.com/actorhub/actorhub-sdk/main/llms-full.txt
