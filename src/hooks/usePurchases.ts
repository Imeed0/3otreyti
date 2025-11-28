import { useState, useEffect } from 'react'
import {
  getPurchases,
  getPurchase,
  createPurchase as createPurchaseService,
  recordPurchasePayment,
  deletePurchase as deletePurchaseService
} from '../services/purchases.service'

export function usePurchases() {
  const [purchases, setPurchases] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Charger les achats au montage
  useEffect(() => {
    loadPurchases()
  }, [])

  const loadPurchases = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getPurchases()
      setPurchases(data)
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des achats')
      console.error('Erreur loadPurchases:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadPurchase = async (id: string) => {
    try {
      setError(null)
      const data = await getPurchase(id)
      return data
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement de l\'achat')
      console.error('Erreur loadPurchase:', err)
      throw err
    }
  }

  const createPurchase = async (purchase: {
    items: Array<{
      product_id: string
      quantity: number
      purchase_price: number
    }>
    supplier_id?: string
    total_amount: number
    paid_amount: number
    payment_status: 'paid' | 'unpaid' | 'partial'
    note?: string
  }) => {
    try {
      setError(null)
      const newPurchase = await createPurchaseService(purchase)
      
      // Recharger la liste complète pour avoir toutes les données
      await loadPurchases()
      
      return newPurchase
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création de l\'achat')
      console.error('Erreur createPurchase:', err)
      throw err
    }
  }

  const recordPayment = async (
    purchaseId: string,
    paymentAmount: number,
    note?: string
  ) => {
    try {
      setError(null)
      await recordPurchasePayment(purchaseId, paymentAmount, note)
      
      // Recharger les achats après paiement
      await loadPurchases()
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'enregistrement du paiement')
      console.error('Erreur recordPayment:', err)
      throw err
    }
  }

  const deletePurchase = async (id: string) => {
    try {
      setError(null)
      await deletePurchaseService(id)
      
      // Retirer l'achat de l'état local
      setPurchases(prev => prev.filter(p => p.id !== id))
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la suppression de l\'achat')
      console.error('Erreur deletePurchase:', err)
      throw err
    }
  }

  return {
    purchases,
    loading,
    error,
    createPurchase,
    loadPurchases,
    loadPurchase,
    recordPayment,
    deletePurchase
  }
}
