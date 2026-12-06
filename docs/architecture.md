# Architecture

SDK 0.10.1, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

## How the pieces fit

You own sign-in and product access. ACTORHUB owns identity checks, recorded consent, pricing and checkout. Your users never open an ACTORHUB account to buy: you pass your own stable id for each person, and every license, offer and creation maps back to it. Start with the embedded screens to ship fast, and use the REST API where you want your own backend flows.

| # | Piece | What it does | Carries |
|---|---|---|---|
| 1 | Your server | Holds the secret API key. Mints a short session for the signed-in user, calls the REST API, receives signed webhooks | `X-API-Key` |
| 2 | Your page | Mounts the session url in an iframe with `@actorhubai/embed`. Receives UI events from the screens. Never sees the API key | `mount(el, { url })` |
| 3 | ACTORHUB screens | Run the flow for that user: search, price, pay, license, create. Identity checks, recorded consent and payment happen here, not on your servers | `actorhub.ai/embed/platform` |
| 4 | ACTORHUB to your server | Signed, timestamped webhooks for every payment, license, offer and creation. This is what you grant access from | `X-ActorHub-Signature-V2` |

The README of the repository draws the same four pieces, a license purchase, a shop link and a talent joining, as diagrams.

There are two ways to integrate, and they combine. **Embedded screens** (the Platform Kit) put the whole flow in your product in days: search, profile, checkout, offers, licenses, creation, talent signup and your team's admin, in your colours, with no ACTORHUB name on them. The **REST API** and the server SDK let your own backend and UI do the same things call by call. Most platforms start with the screens and use the API for sessions, webhooks and reporting.

## What each side is responsible for

- **Your users never open an ACTORHUB account to buy.** You pass your own stable id for each person (`endUser.ref`). Every license, offer and creation is recorded on your account and on that person.
- **The server is the authority.** Prices, eligibility, license validity and payment status are decided by ACTORHUB's server. Nothing sent from a browser can change them.
- **Money.** In the embedded checkout the end user pays ACTORHUB directly and the person is paid from that. For server-side licensing you prepay a wallet in US dollars. You earn a share of every license sold on the marketplace for a talent who joined through you, of every license your users buy in your screens, and more when both are yours. The rate is agreed with you, prices are never raised for it, and every share is reported in the API and the admin screens.

## A user of yours who joins as talent

A person signed in to your product does not sign up again. When they open `talent_signup`, the ACTORHUB account they need (it holds their consent and their earnings, and stays theirs if they leave your product) is decided from the `endUser` your server sent when it opened the session: `ref`, `name` and `email`.

| Who they are | What happens |
|---|---|
| Joined through you before | Signed in by your `ref`. No form, no email |
| Nobody at ACTORHUB has their email | An account is opened from `ref`, `name` and `email`, and they go straight to the photo and the live check |
| Their email already has an ACTORHUB account | They sign in to it once (Google or password) and it is connected to your `ref`. An existing account is never opened on a platform's word alone |
| They are already a verified talent on ACTORHUB | No second photo or live check and no second profile. Their account is connected and their dashboard opens in `talent_home`. You did not bring them, so they are not credited to you and no `identity.verified` is sent for them |
| You sent no email | The ordinary sign-up form. Always send the email when you have it |

Rules that follow from this:

- Send `email` only when the person verified that address with you. ACTORHUB treats it as your word, not as proof: the person proves it later with "forgot password" or Google.
- Keep `ref` stable for the person. The link to their ACTORHUB account is your `ref`, never the email.
- The photo and the live check are always ACTORHUB's. Nothing your server sends makes somebody a talent.
- Your server learns that a user became talent from the `identity.verified` webhook: `data.end_user_ref` is your `ref`, and the envelope's `identity_id` is their ACTORHUB identity. The browser event `talent.signed_up` is for the interface only.
- You do not have to know in advance who is talent. A session with `screens: ['talent_home', 'talent_signup']` shows a talent their dashboard and offers everyone else "Join as talent".

## No cookies inside your page

The screens are an iframe on your domain, where a cookie of ours is a third-party cookie: Safari (every iPhone), Brave and Firefox in strict mode block it. So the screens never rely on one. When `talent_signup` signs the person in, and every time `talent_home` opens their dashboard, the frame gets a short-lived token in its address (the fragment, which no server or log sees). The page keeps it in that tab only, sends it as a bearer header and renews it while the person works, for up to 8 hours. It opens the talent's own area and nothing else: no admin, credits, keys or account security. There is nothing to build on your side.

In test mode `talent_home` shows a sample talent (an AI character), read only: every screen opens and nothing is saved. Payments, payouts and bank details work in live mode.
