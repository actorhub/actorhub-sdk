// Server only: this module reads the API key. Import it from route handlers, never from a client component.
import { ActorHub } from '@actorhubai/sdk'

let client: ActorHub | undefined

export function actorhub(): ActorHub {
  // Leave baseUrl unset: the SDK already points at https://api.actorhub.ai.
  client ??= new ActorHub({ apiKey: process.env.ACTORHUB_API_KEY ?? '' })
  return client
}

export type User = { id: string; name: string; email: string }

/**
 * The signed-in user. A stand-in: replace it with your own auth.
 * Never take the id, name or role from the browser.
 */
export async function currentUser(): Promise<User | null> {
  return { id: 'demo-user-1', name: 'Demo User', email: 'demo@example.com' }
}
