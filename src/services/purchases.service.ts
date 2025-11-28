import { supabase, getCurrentTenantId, getCurrentUser } from '../lib/supabase'
import type { Database } from '../lib/supabase'

type Purchase = Database['public']['Tables']['purchases']['Row']
type PurchaseInsert = Database['public']['Tables']['purchases']['Insert']

// ============================================
// CRÉER UN ACHAT FOURNISSEUR
// ============================================

export async function createPurchase(purchase: {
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
}) {
  const tenantId = await getCurrentTenantId()
  const user = await getCurrentUser()

  if (!tenantId || !user) {
    throw new Error('Utilisateur non authentifié')
  }

  console.log('Création achat:', purchase)

  // Récupérer les noms des produits
  const productsData = await Promise.all(
    purchase.items.map(async (item) => {
      const { data: product, error } = await supabase
        .from('products')
        .select('name')
        .eq('id', item.product_id)
        .single()
      
      if (error) {
        console.error('Erreur récupération produit:', error)
        throw new Error(`Produit ${item.product_id} introuvable`)
      }
      
      return { 
        ...item, 
        product_name: product.name
      }
    })
  )

  // Calculer remaining_amount
  const remainingAmount = purchase.total_amount - purchase.paid_amount

  // Créer l'achat
  const { data: purchaseData, error: purchaseError } = await supabase
    .from('purchases')
    .insert({
      tenant_id: tenantId,
      supplier_id: purchase.supplier_id || null,
      total_amount: purchase.total_amount,
      paid_amount: purchase.paid_amount,
      remaining_amount: remainingAmount,
      payment_status: purchase.payment_status,
      note: purchase.note,
      date: new Date().toISOString()
    })
    .select()
    .single()

  if (purchaseError) {
    console.error('Erreur création achat:', purchaseError)
    throw new Error(purchaseError.message)
  }

  console.log('Achat créé:', purchaseData)

  // Créer les lignes d'achat
  const purchaseItems = productsData.map(item => ({
    purchase_id: purchaseData.id,
    product_id: item.product_id,
    product_name_at_time: item.product_name,
    quantity: item.quantity,
    purchase_price: item.purchase_price
  }))

  console.log('Insertion purchase_items:', purchaseItems)

  const { error: itemsError } = await supabase
    .from('purchase_items')
    .insert(purchaseItems)

  if (itemsError) {
    console.error('Erreur création lignes achat:', itemsError)
    throw new Error(itemsError.message)
  }

  // Mettre à jour le stock (INCRÉMENTER)
  for (const item of purchase.items) {
    const { data: product } = await supabase
      .from('products')
      .select('quantity, purchase_price')
      .eq('id', item.product_id)
      .single()

    if (product) {
      // Incrémenter le stock et mettre à jour le prix d'achat
      await supabase
        .from('products')
        .update({ 
          quantity: product.quantity + item.quantity,
          purchase_price: item.purchase_price // Mettre à jour avec le dernier prix d'achat
        })
        .eq('id', item.product_id)
    }
  }

  console.log('Stock mis à jour')

  return purchaseData
}

// ============================================
// RÉCUPÉRER TOUS LES ACHATS
// ============================================

export async function getPurchases() {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  const { data, error } = await supabase
    .from('purchases')
    .select(`
      *,
      suppliers (
        id,
        name,
        phone,
        email
      ),
      purchase_items (
        id,
        product_id,
        product_name_at_time,
        quantity,
        purchase_price
      )
    `)
    .eq('tenant_id', tenantId)
    .order('date', { ascending: false })

  if (error) {
    console.error('Erreur récupération achats:', error)
    throw new Error(error.message)
  }

  return data || []
}

// ============================================
// RÉCUPÉRER UN ACHAT PAR ID
// ============================================

export async function getPurchase(id: string) {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  const { data, error } = await supabase
    .from('purchases')
    .select(`
      *,
      suppliers (
        id,
        name,
        phone,
        email
      ),
      purchase_items (
        id,
        product_id,
        product_name_at_time,
        quantity,
        purchase_price
      )
    `)
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .single()

  if (error) {
    console.error('Erreur récupération achat:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// ENREGISTRER UN PAIEMENT SUR UN ACHAT
// ============================================

export async function recordPurchasePayment(
  purchaseId: string,
  paymentAmount: number,
  note?: string
) {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  // Récupérer l'achat actuel
  const { data: purchase, error: fetchError } = await supabase
    .from('purchases')
    .select('total_amount, paid_amount, remaining_amount')
    .eq('id', purchaseId)
    .eq('tenant_id', tenantId)
    .single()

  if (fetchError || !purchase) {
    throw new Error('Achat introuvable')
  }

  const newPaidAmount = purchase.paid_amount + paymentAmount
  const newRemainingAmount = purchase.total_amount - newPaidAmount

  // Déterminer le nouveau statut
  let newStatus: 'paid' | 'unpaid' | 'partial' = 'unpaid'
  if (newPaidAmount >= purchase.total_amount) {
    newStatus = 'paid'
  } else if (newPaidAmount > 0) {
    newStatus = 'partial'
  }

  // Enregistrer le paiement dans le journal (pour suivi en caisse)
  const { error: logError } = await supabase
    .from('purchase_payment_logs')
    .insert({
      tenant_id: tenantId,
      purchase_id: purchaseId,
      amount: paymentAmount,
      payment_date: new Date().toISOString(),
      note: note || null
    })

  if (logError) {
    console.error('Erreur enregistrement log paiement:', logError)
    // On continue quand même pour mettre à jour l'achat
  }

  // Mettre à jour l'achat
  const { data, error } = await supabase
    .from('purchases')
    .update({
      paid_amount: newPaidAmount,
      remaining_amount: newRemainingAmount,
      payment_status: newStatus
    })
    .eq('id', purchaseId)
    .eq('tenant_id', tenantId)
    .select()
    .single()

  if (error) {
    console.error('Erreur mise à jour paiement achat:', error)
    throw new Error(error.message)
  }

  console.log('Paiement achat enregistré:', data)

  return data
}

// ============================================
// SUPPRIMER UN ACHAT (avec restauration stock)
// ============================================

export async function deletePurchase(id: string) {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  // Récupérer les items avant suppression pour restaurer le stock
  const { data: purchase } = await supabase
    .from('purchases')
    .select(`
      purchase_items (
        product_id,
        quantity,
        purchase_price
      )
    `)
    .eq('id', id)
    .eq('tenant_id', tenantId)
    .single()

  if (purchase?.purchase_items) {
    // Restaurer le stock (DÉCRÉMENTER car on annule l'achat)
    for (const item of purchase.purchase_items) {
      const { data: product } = await supabase
        .from('products')
        .select('quantity')
        .eq('id', item.product_id)
        .single()

      if (product) {
        await supabase
          .from('products')
          .update({ quantity: product.quantity - item.quantity })
          .eq('id', item.product_id)
      }
    }
  }

  // Supprimer l'achat (les items seront supprimés automatiquement par CASCADE)
  const { error } = await supabase
    .from('purchases')
    .delete()
    .eq('id', id)
    .eq('tenant_id', tenantId)

  if (error) {
    console.error('Erreur suppression achat:', error)
    throw new Error(error.message)
  }
}
