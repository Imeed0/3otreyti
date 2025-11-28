import { useState, useEffect } from 'react'
import { getProducts, createProduct, updateProduct, deleteProduct, Product } from '../services/products.service'

export function useProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Charger les produits au démarrage
  useEffect(() => {
    loadProducts()
  }, [])

  async function loadProducts() {
    try {
      setLoading(true)
      setError(null)
      const data = await getProducts()
      setProducts(data)
    } catch (err: any) {
      console.error('Erreur chargement produits:', err)
      setError(err.message || 'Erreur de chargement')
    } finally {
      setLoading(false)
    }
  }

  async function addProductAsync(product: Omit<Product, 'id' | 'created_at' | 'updated_at' | 'tenant_id' | 'is_active'>) {
    try {
      const newProduct = await createProduct(product as any)
      setProducts(prev => [...prev, newProduct])
      return newProduct
    } catch (err: any) {
      console.error('Erreur ajout produit:', err)
      throw err
    }
  }

  async function updateProductAsync(product: Partial<Product> & { id: string }) {
    try {
      const updated = await updateProduct(product.id, product)
      setProducts(prev => prev.map(p => p.id === product.id ? { ...p, ...updated } : p))
      return updated
    } catch (err: any) {
      console.error('Erreur mise à jour produit:', err)
      throw err
    }
  }

  async function deleteProductAsync(id: string) {
    try {
      await deleteProduct(id)
      setProducts(prev => prev.filter(p => p.id !== id))
    } catch (err: any) {
      console.error('Erreur suppression produit:', err)
      throw err
    }
  }

  return {
    products,
    loading,
    error,
    loadProducts,
    addProduct: addProductAsync,
    updateProduct: updateProductAsync,
    deleteProduct: deleteProductAsync,
  }
}
