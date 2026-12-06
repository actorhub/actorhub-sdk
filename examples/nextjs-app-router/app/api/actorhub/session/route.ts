// GET /api/actorhub/session: opens an embed session for the signed-in user and returns { url }.
import { actorhub, currentUser } from '@/lib/actorhub'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const noStore = { 'Cache-Control': 'no-store' }

export async function GET() {
  const user = await currentUser()
  if (!user) return Response.json({ error: 'Sign in first.' }, { status: 401, headers: noStore })

  try {
    const { url, expiresAt, testMode } = await actorhub().embed.createSession({
      role: 'client',
      // ref is your own stable id for the person. Send an email you verified: talent_signup uses it.
      endUser: { ref: String(user.id), name: user.name, email: user.email },
      // Buying, then the talent's side: join as talent, and their dashboard.
      screens: ['marketplace', 'talent', 'checkout', 'licenses', 'talent_signup', 'talent_home'],
      locale: 'en',
      ttlMinutes: 60,
    })
    // The url carries a short-lived token in its fragment: never store, cache or log it.
    return Response.json({ url, expiresAt, testMode }, { headers: noStore })
  } catch (err) {
    console.error('ACTORHUB createSession failed:', (err as Error).message)
    return Response.json({ error: 'Could not open the screens.' }, { status: 502, headers: noStore })
  }
}
