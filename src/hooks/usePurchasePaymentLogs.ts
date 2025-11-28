import { useState, useEffect } from 'react'
import { getPurchasePaymentLogs } from '../services/purchasePaymentLogs.service'
import type { PurchasePaymentLog } from '../services/purchasePaymentLogs.service'

export function usePurchasePaymentLogs() {
  const [paymentLogs, setPaymentLogs] = useState<PurchasePaymentLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadPaymentLogs()
  }, [])

  const loadPaymentLogs = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getPurchasePaymentLogs()
      setPaymentLogs(data)
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des paiements')
      console.error('Erreur loadPaymentLogs:', err)
      setPaymentLogs([]) // En cas d'erreur, utiliser un tableau vide
    } finally {
      setLoading(false)
    }
  }

  return {
    paymentLogs,
    loading,
    error,
    loadPaymentLogs
  }
}
