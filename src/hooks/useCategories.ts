import { useState, useEffect } from 'react'
import { 
  getCategories, 
  createCategory, 
  updateCategory, 
  deleteCategory,
  type Category,
  type CategoryInsert,
  type CategoryUpdate
} from '../services/categories.service'

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadCategories = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getCategories()
      setCategories(data)
    } catch (err: any) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  const addCategory = async (category: CategoryInsert) => {
    try {
      setError(null)
      const newCategory = await createCategory(category)
      setCategories(prev => [...prev, newCategory])
      return newCategory
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const updateCategoryById = async (id: string, updates: CategoryUpdate) => {
    try {
      setError(null)
      const updated = await updateCategory(id, updates)
      setCategories(prev => prev.map(c => c.id === id ? updated : c))
      return updated
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const deleteCategoryById = async (id: string) => {
    try {
      setError(null)
      await deleteCategory(id)
      setCategories(prev => prev.filter(c => c.id !== id))
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  return {
    categories,
    loading,
    error,
    loadCategories,
    addCategory,
    updateCategory: updateCategoryById,
    deleteCategory: deleteCategoryById
  }
}
