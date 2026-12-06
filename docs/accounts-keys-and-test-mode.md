# Accounts, keys and test mode

SDK 0.10.1, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

## Your account and your first key

The API key belongs to an ACTORHUB account, and that account is your platform: licenses, revenue, webhook subscriptions and framing origins are recorded on it.

1. **Open an account** at https://actorhub.ai with an address your team shares (a group mailbox is better than one person's address: the account outlives whoever set it up).
2. **Tell ACTORHUB that address.** We approve it for Platform Kit access. Until then the account cannot create a platform key.
3. **Create the key yourself**: https://actorhub.ai/settings?tab=developer (Profile settings, Developer, "Platform key"). It is shown once. ACTORHUB never sees it and never sends a key by email or chat.
4. **Store it as a server secret** in `ACTORHUB_API_KEY`.

Later keys are created, rotated and revoked in the admin `keys` screen of the Platform Kit, or on the same settings page. Revoking a key stops its calls at once, and every session minted with it stops on its next request. If a key was ever pasted somewhere it should not be, revoke it and create another: nothing else has to change.

## Credentials

| Credential | Where it lives | What it does |
|---|---|---|
| **Secret API key** | Your server only, in the `X-API-Key` header | Every REST call. A call to a session or embed route that carries a browser `Origin` header is refused, so a key that leaked into a page stops working there |
| **Session url** | Minted per user per visit, handed to the iframe | Opens the screens for one user with one role (`client` or `admin`) for 5 to 720 minutes. The token sits in the url fragment, so it never reaches a server log or a Referer. Do not store, cache or log it |
| **Webhook secret** | Your server only | Verifies that a webhook came from ACTORHUB and was not replayed |
| **Sales key** (`ahsk_...`) | Your user's store | Reports the orders a shop link brought. It can report sales and nothing else |

- A key acts for its account. If the account is suspended or closed, its keys answer `401`.
- The key ACTORHUB approves for you is a partner key. The Platform Kit calls (sessions, licenses, revenue, shop links) need it; an ordinary account key answers `403`.
- Every response carries an `X-Request-ID` header. Send it to support with any question about a specific call.
- ACTORHUB counts each key's calls per day, the calls that failed and the sessions it opened. When something looks wrong on your side, support can see what your server sent.

## Test mode and live

There is one base URL, `https://api.actorhub.ai/api/v1`, and one codebase. Test mode is a property of the account, not a different host or key prefix. In test mode you get the real catalogue, the real prices and the real screens, and nothing is charged. Build and review the whole integration against it. When you are ready to launch, ACTORHUB switches the account to live. The integration you built stays as it is; what you add is your production settings: your domains and your production webhook address.

| | Test mode | Live |
|---|---|---|
| Reads (search, prices, licenses, reports) | Real catalogue and real prices | Same |
| Sessions and screens | Open normally, marked as a demo | Open normally |
| Checkout | Answers `status: "demo"`. No payment is taken. A TEST license is written that only your test account can read, and your test webhook subscriptions receive `payment.completed` and `license.created` with `test: true` | Hosted payment, then the license is issued |
| Writes with the API key (license, top-up, creation, keys) | Refused with `409` and code `demo_mode` (a `ConflictError` in the SDK: expected, do not retry) | Performed |
| Framing origins | Only adds, and only `http://localhost` or `http://127.0.0.1` origins. An HTTPS origin answers `409 demo_mode` | Replaces the list. HTTPS origins, and localhost for development |
| Talent signup | A walkthrough of the steps. No account, photo or identity check is kept | A real account, a real live check, a real profile on the marketplace |
| `talent_home` | A sample talent, read only | The person's own dashboard |
| Webhook subscriptions | Created as TEST subscriptions: signed sample events on request, and the events of your demo checkouts, all with `test: true` | Real events |
| Shop links, store side | A test sales key and a sample code answer like a paid sale with `test: true`. Nothing is recorded | Real orders, real commissions |
| Licenses you can inspect | One seeded TEST license on a fictional person, and the TEST licenses of your demo checkouts (kept 30 days). Their certificates, verify links and packages say TEST and `is_valid` is false | Real licenses |

In a live account everything is real: a purchase charges a card, an offer reaches a real person, and creating content spends credits. Walk the flow in test mode first.
