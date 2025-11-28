import { supabase, getCurrentTenantId, getCurrentUser } from '../lib/supabase'
import type { Database } from '../lib/supabase'

type Sale = Database['public']['Tables']['sales']['Row']
type SaleInsert = Database['public']['Tables']['sales']['Insert']

// ============================================
// CRÉER UNE VENTE
// ============================================

export async function createSale(sale: {
  items: Array<{
    product_id: string
    quantity: number
    unit_price: number
    total_price: number
  }>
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
  const tenantId = await getCurrentTenantId()
  const user = await getCurrentUser()

  if (!tenantId || !user) {
    throw new Error('Utilisateur non authentifié')
  }

  // Récupérer les noms et prix d'achat des produits
  const productsData = await Promise.all(
    sale.items.map(async (item) => {
      const { data: product, error } = await supabase
        .from('products')
        .select('name, purchase_price')
        .eq('id', item.product_id)
        .single()
      
      if (error) {
        console.error('Erreur récupération produit:', error)
        throw new Error(`Produit ${item.product_id} introuvable`)
      }
      
      return { 
        ...item, 
        product_name: product.name,
        purchase_price: product.purchase_price
      }
    })
  )

  // Transaction pour garantir la cohérence
  const { data: saleData, error: saleError } = await supabase
    .from('sales')
    .insert({
      tenant_id: tenantId,
      user_id: user.id,
      client_id: sale.customer_id || null,
      total: sale.total,
      profit: sale.profit,
      customer_name: sale.customer_name,
      note: sale.note,
      discount_type: sale.discount_amount ? 'amount' : null,
      discount_value: sale.discount_amount || null,
      payment_method: sale.payment_method,
      payment_status: sale.payment_status,
      paid_amount: sale.paid_amount,
      credit_amount: sale.credit_amount || 0,
      date: new Date().toISOString()
    })
    .select()
    .single()

  if (saleError) {
    console.error('Erreur création vente:', saleError)
    throw new Error(saleError.message)
  }

  // Créer les lignes de vente
  const saleItems = productsData.map(item => ({
    sale_id: saleData.id,
    product_id: item.product_id,
    product_name_at_time: item.product_name,
    quantity: item.quantity,
    sale_price_at_time: item.unit_price,
    purchase_price_at_time: item.purchase_price
  }))

  console.log('Inserting sale_items:', saleItems)

  const { error: itemsError } = await supabase
    .from('sale_items')
    .insert(saleItems)

  if (itemsError) {
    console.error('Erreur création lignes vente:', itemsError)
    console.error('Items qui ont causé l\'erreur:', saleItems)
    throw new Error(itemsError.message)
  }

  // Mettre à jour le stock
  for (const item of sale.items) {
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

  // Si crédit, mettre à jour le total crédit du client
  if (sale.credit_amount && sale.credit_amount > 0 && sale.customer_id) {
    const { data: client } = await supabase
      .from('clients')
      .select('total_credit')
      .eq('id', sale.customer_id)
      .single()

    if (client) {
      await supabase
        .from('clients')
        .update({ total_credit: client.total_credit + sale.credit_amount })
        .eq('id', sale.customer_id)
    }
  }

  return saleData
}

// ============================================
// LISTE DES VENTES
// ============================================

export async function getSales(filters?: {
  startDate?: string
  endDate?: string
  clientId?: string
  paymentStatus?: string
}) {
  let query = supabase
    .from('sales')
    .select(`
      *,
      items:sale_items(*),
      client:clients(*),
      user:user_profiles(full_name),
      credit_payments:credit_payments(*)
    `)
    .order('date', { ascending: false })

  if (filters?.startDate && filters?.endDate) {
    query = query
      .gte('date', filters.startDate)
      .lte('date', filters.endDate)
  }

  if (filters?.clientId) {
    query = query.eq('client_id', filters.clientId)
  }

  if (filters?.paymentStatus) {
    query = query.eq('payment_status', filters.paymentStatus)
  }

  const { data, error } = await query

  if (error) {
    console.error('Erreur récupération ventes:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// DÉTAILS D'UNE VENTE
// ============================================

export async function getSale(id: string) {
  const { data, error } = await supabase
    .from('sales')
    .select(`
      *,
      items:sale_items(
        *,
        product:products(*)
      ),
      client:clients(*),
      user:user_profiles(*),
      credit_payments:credit_payments(*)
    `)
    .eq('id', id)
    .single()

  if (error) {
    console.error('Erreur récupération vente:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// ENREGISTRER UN PAIEMENT DE CRÉDIT
// ============================================

export async function recordCreditPayment(data: {
  saleId: string
  clientId: string
  amount: number
  note?: string
}) {
  const tenantId = await getCurrentTenantId()

  if (!tenantId) {
    throw new Error('Utilisateur non authentifié')
  }

  // Créer le paiement
  const { data: payment, error: paymentError } = await supabase
    .from('credit_payments')
    .insert({
      tenant_id: tenantId,
      sale_id: data.saleId,
      client_id: data.clientId,
      amount: data.amount,
      note: data.note,
      date: new Date().toISOString()
    })
    .select()
    .single()

  if (paymentError) {
    console.error('Erreur paiement crédit:', paymentError)
    throw new Error(paymentError.message)
  }

  // Mettre à jour la vente
  const { data: sale } = await supabase
    .from('sales')
    .select('paid_amount, credit_amount')
    .eq('id', data.saleId)
    .single()

  if (sale) {
    const newPaidAmount = sale.paid_amount + data.amount
    const newCreditAmount = sale.credit_amount - data.amount
    const newStatus = newCreditAmount <= 0 ? 'paid' : 'partial'

    await supabase
      .from('sales')
      .update({
        paid_amount: newPaidAmount,
        credit_amount: newCreditAmount,
        payment_status: newStatus
      })
      .eq('id', data.saleId)
  }

  // Mettre à jour le crédit du client
  const { data: client } = await supabase
    .from('clients')
    .select('total_credit')
    .eq('id', data.clientId)
    .single()

  if (client) {
    await supabase
      .from('clients')
      .update({ total_credit: Math.max(0, client.total_credit - data.amount) })
      .eq('id', data.clientId)
  }

  return payment
}
