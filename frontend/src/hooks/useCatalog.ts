import { useEffect, useState } from 'react'

import { api, type Catalog } from '../api/client'

export function useCatalog() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    api
      .catalog()
      .then((payload) => {
        if (!cancelled) {
          setCatalog(payload)
          setLoading(false)
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Falha ao carregar catálogo')
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  return { catalog, error, loading }
}
