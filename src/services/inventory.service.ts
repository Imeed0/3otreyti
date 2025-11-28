import { supabase, getCurrentTenantId, getCurrentUser } from '../lib/supabase'
import type { Database } from '../lib/supabase'

type InventoryCount = Database['public']['Tables']['inventory_counts']['Row']

// ============================================
// RÉCUPÉRER TOUS LES COMPTAGES D'INVENTAIRE
// ============================================

export async function getInventoryCounts() {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  const { data, error } = await supabase
    .from('inventory_counts')
    .select(`
      *,
      product:products (
        id,
        name,
        image_url,
        quantity
      ),
      user:user_profiles (
        id,
        full_name
      )
    `)
    .eq('tenant_id', tenantId)
    .order('date', { ascending: false })

  if (error) {
    console.error('Erreur récupération inventaires:', error)
    throw new Error(error.message)
  }

  return data || []
}

// ============================================
// ENREGISTRER UN COMPTAGE D'INVENTAIRE
// ============================================

export async function recordInventoryCount(
  product_id: string,
  actual_quantity: number,
  reason?: string
) {
  const tenantId = await getCurrentTenantId()
  const user = await getCurrentUser()

  if (!tenantId || !user) {
    throw new Error('Utilisateur non authentifié')
  }

  // Récupérer la quantité système actuelle
  const { data: product, error: productError } = await supabase
    .from('products')
    .select('quantity')
    .eq('id', product_id)
    .eq('tenant_id', tenantId)
    .single()

  if (productError || !product) {
    throw new Error('Produit introuvable')
  }

  const system_quantity = product.quantity
  const difference = actual_quantity - system_quantity

  // Enregistrer le comptage
  const { data, error } = await supabase
    .from('inventory_counts')
    .insert({
      tenant_id: tenantId,
      user_id: user.id,
      product_id,
      system_quantity,
      actual_quantity,
      difference,
      reason: reason || null,
      date: new Date().toISOString()
    })
    .select(`
      *,
      product:products (
        id,
        name,
        image_url,
        quantity
      ),
      user:user_profiles (
        id,
        full_name
      )
    `)
    .single()

  if (error) {
    console.error('Erreur enregistrement comptage:', error)
    throw new Error(error.message)
  }

  console.log('Comptage enregistré:', data)

  return data
}

// ============================================
// APPLIQUER UN AJUSTEMENT D'INVENTAIRE
// ============================================

export async function applyInventoryAdjustment(
  product_id: string,
  new_quantity: number
) {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  // Mettre à jour la quantité du produit
  const { data, error } = await supabase
    .from('products')
    .update({ quantity: new_quantity })
    .eq('id', product_id)
    .eq('tenant_id', tenantId)
    .select()
    .single()

  if (error) {
    console.error('Erreur ajustement stock:', error)
    throw new Error(error.message)
  }

  console.log('Stock ajusté:', data)

  return data
}

// ============================================
// EFFACER TOUS LES COMPTAGES D'INVENTAIRE
// ============================================

export async function clearInventoryCounts() {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  const { error } = await supabase
    .from('inventory_counts')
    .delete()
    .eq('tenant_id', tenantId)

  if (error) {
    console.error('Erreur suppression comptages:', error)
    throw new Error(error.message)
  }

  console.log('Tous les comptages supprimés')
}

// ============================================
// SUPPRIMER UN COMPTAGE D'INVENTAIRE
// ============================================

export async function deleteInventoryCount(id: string) {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  const { error } = await supabase
    .from('inventory_counts')
    .delete()
    .eq('id', id)
    .eq('tenant_id', tenantId)

  if (error) {
    console.error('Erreur suppression comptage:', error)
    throw new Error(error.message)
  }
}
