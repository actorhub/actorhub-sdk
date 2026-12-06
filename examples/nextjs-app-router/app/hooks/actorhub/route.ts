// POST /hooks/actorhub: signed webhooks from ACTORHUB. This is where access is granted.
import { WebhookEvents, WebhookVerificationError, constructWebhookEventV2 } from '@actorhubai/sdk'

export const runtime = 'nodejs'

// Use your database in production: an event can arrive more than once, always with the same id.
const seen = new Set<string>()

export async function POST(request: Request) {
  const secret = process.env.ACTORHUB_WEBHOOK_SECRET
  if (!secret) return new Response('ACTORHUB_WEBHOOK_SECRET is not set', { status: 503 })

  // The signature covers the exact bytes received: read them before any JSON parsing.
  const raw = new Uint8Array(await request.arrayBuffer())
  let event
  try {
    event = constructWebhookEventV2(raw, request.headers, secret)
  } catch (err) {
    if (err instanceof WebhookVerificationError) return new Response('Bad signature', { status: 401 })
    throw err
  }

  if (seen.has(event.id)) return new Response(null, { status: 200 })
  seen.add(event.id)

  switch (event.type) {
    case WebhookEvents.PAYMENT_COMPLETED:
      // The source of truth: give this user access to this license in your product.
      console.log('grant access', {
        user: event.data.end_user_ref,
        license: event.data.license_id,
        test: event.test === true,
      })
      break
    case WebhookEvents.LICENSE_CREATED:
      // Confirmation only. Access comes from payment.completed.
      console.log('license confirmed', event.license_id)
      break
    default:
      // Answer 200 to every type you do not handle: sdk.released reaches every subscription.
      break
  }
  return new Response(null, { status: 200 })
}
