import { useState, useEffect } from 'react'
import { createSale, getSales, getSale, recordCreditPayment } from '../services/sales.service'

export function useSales() {
  const [sales, setSales] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function createSaleAsync(saleData: {
    items: Array<{ product_id: string; quantity: number; unit_price: number; total_price: number }>
    total: number
    profit: number
    discount_amount?: number
    customer_name?: string
    customer_id?: string
    payment_method: 'cash' | 'card' | 'mobile'
    payment_status: 'paid' | 'credit' | 'partial'
    paid_amount: number
    credit_amount?: number
    note?: string
  }) {
    try {
      setLoading(true)
      setError(null)
      const sale = await createSale(saleData)
      setSales(prev => [sale, ...prev])
      return sale
    } catch (err: any) {
      console.error('Erreur création vente:', err)
      setError(err.message || 'Erreur de création')
      throw err
    } finally {
      setLoading(false)
    }
  }

  async function loadSales(filters?: {
    startDate?: string
    endDate?: string
    clientId?: string
    paymentStatus?: 'paid' | 'credit' | 'partial'
  }) {
    try {
      setLoading(true)
      setError(null)
      const data = await getSales(filters)
      setSales(data)
      return data
    } catch (err: any) {
      console.error('Erreur chargement ventes:', err)
      setError(err.message || 'Erreur de chargement')
      throw err
    } finally {
      setLoading(false)
    }
  }

  async function loadSale(id: string) {
    try {
      setLoading(true)
      setError(null)
      const sale = await getSale(id)
      return sale
    } catch (err: any) {
      console.error('Erreur chargement vente:', err)
      setError(err.message || 'Erreur de chargement')
      throw err
    } finally {
      setLoading(false)
    }
  }

  async function recordPayment(saleId: string, clientId: string, amount: number, note?: string) {
    try {
      setLoading(true)
      setError(null)
      await recordCreditPayment({ saleId, clientId, amount, note })
      // Recharger les ventes après paiement
      await loadSales()
    } catch (err: any) {
      console.error('Erreur enregistrement paiement:', err)
      setError(err.message || 'Erreur d\'enregistrement')
      throw err
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadSales()
  }, [])

  return {
    sales,
    loading,
    error,
    createSale: createSaleAsync,
    loadSales,
    loadSale,
    recordPayment,
  }
}
