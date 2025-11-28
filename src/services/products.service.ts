import { supabase, getCurrentTenantId } from '../lib/supabase'
import type { Database } from '../lib/supabase'

export type Product = Database['public']['Tables']['products']['Row']
export type ProductInsert = Database['public']['Tables']['products']['Insert']
export type ProductUpdate = Database['public']['Tables']['products']['Update']

// ============================================
// CRÉER UN PRODUIT
// ============================================

export async function createProduct(product: Omit<ProductInsert, 'tenant_id'>) {
  const tenantId = await getCurrentTenantId()
  
  const { data, error } = await supabase
    .from('products')
    .insert({
      ...product,
      tenant_id: tenantId
    })
    .select('*, category:categories(*), supplier:suppliers(*)')
    .single()

  if (error) {
    console.error('Erreur création produit:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// LISTE DES PRODUITS
// ============================================

export async function getProducts(filters?: {
  search?: string
  categoryId?: string
  supplierId?: string
  lowStock?: boolean
}) {
  let query = supabase
    .from('products')
    .select('*, category:categories(*), supplier:suppliers(*)')
    .eq('is_active', true)
    .order('name', { ascending: true })

  // Filtre par recherche
  if (filters?.search) {
    query = query.or(`name.ilike.%${filters.search}%,barcode.ilike.%${filters.search}%`)
  }

  // Filtre par catégorie
  if (filters?.categoryId) {
    query = query.eq('category_id', filters.categoryId)
  }

  // Filtre par fournisseur
  if (filters?.supplierId) {
    query = query.eq('supplier_id', filters.supplierId)
  }

  // Filtre stock faible
  if (filters?.lowStock) {
    // Récupérer tous les produits et filtrer côté client car Supabase ne supporte pas la comparaison de colonnes directement
    const { data: allData } = await query
    const filtered = allData?.filter(p => p.quantity <= (p.low_stock_threshold || 0)) || []
    return filtered
  }

  const { data, error } = await query

  if (error) {
    console.error('Erreur récupération produits:', error)
    throw new Error(error.message)
  }

  return data as Product[]
}

// ============================================
// RÉCUPÉRER UN PRODUIT
// ============================================

export async function getProduct(id: string) {
  const { data, error } = await supabase
    .from('products')
    .select('*, category:categories(*), supplier:suppliers(*)')
    .eq('id', id)
    .single()

  if (error) {
    console.error('Erreur récupération produit:', error)
    throw new Error(error.message)
  }

  return data as Product
}

// ============================================
// METTRE À JOUR UN PRODUIT
// ============================================

export async function updateProduct(id: string, updates: ProductUpdate) {
  const { data, error } = await supabase
    .from('products')
    .update(updates)
    .eq('id', id)
    .select('*, category:categories(*), supplier:suppliers(*)')
    .single()

  if (error) {
    console.error('Erreur mise à jour produit:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// SUPPRIMER UN PRODUIT (soft delete)
// ============================================

export async function deleteProduct(id: string) {
  const { error } = await supabase
    .from('products')
    .update({ is_active: false })
    .eq('id', id)

  if (error) {
    console.error('Erreur suppression produit:', error)
    throw new Error(error.message)
  }

  return true
}

// ============================================
// METTRE À JOUR LE STOCK
// ============================================

export async function updateStock(id: string, quantity: number) {
  const { data, error } = await supabase
    .from('products')
    .update({ quantity })
    .eq('id', id)
    .select()
    .single()

  if (error) {
    console.error('Erreur mise à jour stock:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// DÉCRÉMENTER LE STOCK (pour ventes)
// ============================================

export async function decrementStock(productId: string, quantity: number) {
  // Utiliser une transaction RPC pour garantir l'atomicité
  const { data, error } = await supabase.rpc('decrement_product_stock', {
    product_id: productId,
    qty: quantity
  })

  if (error) {
    console.error('Erreur décrémentation stock:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// PRODUITS EN STOCK FAIBLE
// ============================================

export async function getLowStockProducts() {
  const { data, error } = await supabase
    .from('products')
    .select('*, category:categories(*)')
    .eq('is_active', true)
    .order('quantity', { ascending: true })

  if (error) {
    console.error('Erreur produits stock faible:', error)
    throw new Error(error.message)
  }

  // Filtrer côté client: quantity <= low_stock_threshold
  const lowStock = data?.filter(p => p.quantity <= (p.low_stock_threshold || 0)) || []
  return lowStock as Product[]
}
