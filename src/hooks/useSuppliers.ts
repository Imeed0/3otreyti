import { useState, useEffect } from 'react'
import { 
  getSuppliers, 
  createSupplier, 
  updateSupplier, 
  deleteSupplier,
  type Supplier,
  type SupplierInsert,
  type SupplierUpdate
} from '../services/suppliers.service'

export function useSuppliers() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSuppliers = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getSuppliers()
      setSuppliers(data)
    } catch (err: any) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  const addSupplier = async (supplier: SupplierInsert) => {
    try {
      setError(null)
      const newSupplier = await createSupplier(supplier)
      setSuppliers(prev => [...prev, newSupplier])
      return newSupplier
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const updateSupplierById = async (id: string, updates: SupplierUpdate) => {
    try {
      setError(null)
      const updated = await updateSupplier(id, updates)
      setSuppliers(prev => prev.map(s => s.id === id ? updated : s))
      return updated
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const deleteSupplierById = async (id: string) => {
    try {
      setError(null)
      await deleteSupplier(id)
      setSuppliers(prev => prev.filter(s => s.id !== id))
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  useEffect(() => {
    loadSuppliers()
  }, [])

  return {
    suppliers,
    loading,
    error,
    loadSuppliers,
    addSupplier,
    updateSupplier: updateSupplierById,
    deleteSupplier: deleteSupplierById
  }
}
