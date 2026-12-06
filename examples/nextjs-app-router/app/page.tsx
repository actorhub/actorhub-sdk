'use client'

import { useEffect, useState } from 'react'
import { ActorHubEmbed, type ActorHubEmbedEvent } from '@actorhubai/embed/react'

export default function Page() {
  const [url, setUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // A fresh session each time the screens open.
    fetch('/api/actorhub/session', { cache: 'no-store' })
      .then(async (r) => {
        const body = await r.json()
        if (!r.ok) throw new Error(body.error ?? `HTTP ${r.status}`)
        setUrl(body.url)
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  // UI only: toasts, badges, refreshes. Access is granted from the webhook on the server.
  const onEvent = (event: ActorHubEmbedEvent) => {
    if (event.type === 'license.created') console.log('license created (UI event)', event.license_id)
  }

  return (
    <main style={{ maxWidth: 1100, margin: '0 auto', padding: 16 }}>
      <h1>Your product</h1>
      {error && <p role="alert">{error}</p>}
      {!url && !error && <p>Loading...</p>}
      {url && <ActorHubEmbed url={url} onEvent={onEvent} />}
    </main>
  )
}
