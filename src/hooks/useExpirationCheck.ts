import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

type ExpirationInfo = {
  has_access: boolean
  expires_at: string | null
  days_remaining: number | null
  is_unlimited: boolean
}

export function useExpirationCheck(tenantId?: string) {
  const [info, setInfo] = useState<ExpirationInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!tenantId) {
      setLoading(false)
      return
    }

    checkExpiration()
    
    // Vérifier toutes les 5 minutes
    const interval = setInterval(checkExpiration, 5 * 60 * 1000)
    
    return () => clearInterval(interval)
  }, [tenantId])

  async function checkExpiration() {
    if (!tenantId) return

    try {
      setLoading(true)
      setError(null)

      const { data, error: rpcError } = await supabase
        .rpc('get_tenant_expiration_info', { p_tenant_id: tenantId })
        .single()

      if (rpcError) throw rpcError

      setInfo(data as ExpirationInfo)
    } catch (err) {
      console.error('Error checking expiration:', err)
      setError(err instanceof Error ? err.message : 'Failed to check expiration')
    } finally {
      setLoading(false)
    }
  }

  return {
    info,
    loading,
    error,
    reload: checkExpiration
  }
}
