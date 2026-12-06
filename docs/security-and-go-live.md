# Security and going live

SDK 0.10.0, updated 6 December 2026. API base https://api.actorhub.ai/api/v1. Generated from the ACTORHUB docs; do not edit by hand.

## Security and data

- **Verified people only.** Every person in the catalogue passed a live identity check matched to their own photo, is 18 or over, and gave recorded consent. A face that is already registered is refused.
- **Their terms are enforced on every sale.** Each person sets what is allowed, what is blocked (regions, uses, brands) and the price. A sale outside those terms is refused by the server with a specific code, on every path: the screens, the API and negotiation. If a person stops taking new licenses, new sales stop at once and licenses already bought stay valid until they end. If they withdraw consent or delete their identity, their active licenses are revoked and refunded: see Lifecycle and policies.
- **Biometric data never passes through your servers.** Photos, the live check and recorded consent happen only on ACTORHUB screens. Face data is stored encrypted, never sold, and deleted when the person deletes their identity.
- **Creation is tied to a license.** Content of a person is created only for a user who holds an active, paid, in-date license for that person, from the person's approved reference photos.
- **Tenant isolation.** A client session sees only that user's own records. An admin session sees your whole account and never another platform's. Your API key cannot read or use another platform's licenses.
- **Framing.** Only the origins you registered can frame the screens.
- **Every license is checkable.** A license has a public verify link that anyone can open, which states whether it is valid, expired, revoked or a test.
- **The talent's account is theirs.** A person who joined through you can also sign in on actorhub.ai directly. Inside your page they reach only their own talent area, never admin, credits, keys or account security.

## Go-live checklist

1. The API key and the webhook secret are stored as server secrets, and never reach browser code.
2. The session route is behind your own login, and admin sessions are minted only for your staff.
3. The session sends `endUser.ref`, `name` and the verified `email` of the signed-in user, and `ref` is stable for the person.
4. Framing origins list only your production pages. The localhost origin is removed.
5. Your Content-Security-Policy allows `frame-src https://actorhub.ai`, and your Permissions-Policy (if you send one) allows the camera and microphone for it.
6. The webhook endpoint verifies the V2 signature on the raw bytes, answers 2xx fast, and deduplicates on the event id.
7. Your production webhook URL is registered as a new subscription once the account is live, with its own secret. The test subscription and the tunnel are removed.
8. Access in your product is granted from verified webhooks (`payment.completed` carries your user id and the license), not from page events.
9. A user is marked as talent from a verified `identity.verified` webhook, not from `talent.signed_up`.
10. Paid calls from your server send an `Idempotency-Key` and are not blindly retried.
11. Your code branches on error codes, including the eligibility codes (region, use, brand, stop).
12. When you license for an end client from your server, you send the brand's domain (`brand_domain`).
13. Theme, logo and font are set, and reviewed on a phone-width screen.
14. Your team is set up in the `team` screen with the right roles.
15. You walked the full flow in test mode: search, profile, checkout, offer, license, creation, talent signup.
16. The key you tested with is not the key you launch with if it was ever shared outside your secret store.

## Versioning

- **API.** Versioned in the path (`/api/v1`). Within v1, changes are additive: new fields, new events, new optional parameters. Ignore fields you do not know. A breaking change gets a new version and notice in advance.
- **SDK.** Semantic versioning. Each release is a tagged GitHub Release in https://github.com/actorhub/actorhub-sdk, with its changes and the built packages attached. Watch the repository (Watch, Custom, Releases), or let Dependabot or Renovate open the update. Your webhook endpoint also receives `sdk.released`, and the SDK warns once when a newer version exists.
- **Docs.** This folder is the reference. It is regenerated from ACTORHUB's own source on every release and whenever the docs change, so what you read here is current.

## Support

shilo@actorhub.ai. Include the request id of the call, the time and what you expected.
