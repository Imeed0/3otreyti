import { useState, useEffect } from 'react'
import {
  getInventoryCounts,
  recordInventoryCount as recordInventoryCountService,
  applyInventoryAdjustment as applyInventoryAdjustmentService,
  clearInventoryCounts as clearInventoryCountsService,
  deleteInventoryCount as deleteInventoryCountService
} from '../services/inventory.service'

export function useInventory() {
  const [inventoryCounts, setInventoryCounts] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Charger les comptages au montage
  useEffect(() => {
    loadInventoryCounts()
  }, [])

  const loadInventoryCounts = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getInventoryCounts()
      setInventoryCounts(data)
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des comptages')
      console.error('Erreur loadInventoryCounts:', err)
    } finally {
      setLoading(false)
    }
  }

  const recordInventoryCount = async (
    product_id: string,
    actual_quantity: number,
    reason?: string
  ) => {
    try {
      setError(null)
      const newCount = await recordInventoryCountService(product_id, actual_quantity, reason)
      
      // Ajouter le comptage à l'état local
      setInventoryCounts(prev => [newCount, ...prev])
      
      return newCount
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'enregistrement du comptage')
      console.error('Erreur recordInventoryCount:', err)
      throw err
    }
  }

  const applyInventoryAdjustment = async (
    product_id: string,
    new_quantity: number
  ) => {
    try {
      setError(null)
      const updatedProduct = await applyInventoryAdjustmentService(product_id, new_quantity)
      
      return updatedProduct
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'ajustement du stock')
      console.error('Erreur applyInventoryAdjustment:', err)
      throw err
    }
  }

  const clearInventoryCounts = async () => {
    try {
      setError(null)
      await clearInventoryCountsService()
      
      // Vider l'état local
      setInventoryCounts([])
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la suppression des comptages')
      console.error('Erreur clearInventoryCounts:', err)
      throw err
    }
  }

  const deleteInventoryCount = async (id: string) => {
    try {
      setError(null)
      await deleteInventoryCountService(id)
      
      // Retirer le comptage de l'état local
      setInventoryCounts(prev => prev.filter(c => c.id !== id))
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la suppression du comptage')
      console.error('Erreur deleteInventoryCount:', err)
      throw err
    }
  }

  return {
    inventoryCounts,
    loading,
    error,
    recordInventoryCount,
    applyInventoryAdjustment,
    clearInventoryCounts,
    deleteInventoryCount,
    loadInventoryCounts
  }
}
