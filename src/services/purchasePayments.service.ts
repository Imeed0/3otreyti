import { supabase } from '../lib/supabase'

export interface PurchasePayment {
  id: string
  tenant_id: string
  purchase_id: string
  amount: number
  date: string
  note: string | null
  created_at: string
}

export interface CreatePurchasePaymentDto {
  purchase_id: string
  amount: number
  date?: string
  note?: string | null
}

/**
 * Créer un paiement partiel pour un achat
 */
export async function createPurchasePayment(data: CreatePurchasePaymentDto): Promise<PurchasePayment> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()
  
  if (!profile) throw new Error('Profil utilisateur introuvable')

  const { data: payment, error } = await supabase
    .from('purchase_payments')
    .insert({
      tenant_id: profile.tenant_id,
      purchase_id: data.purchase_id,
      amount: data.amount,
      date: data.date || new Date().toISOString(),
      note: data.note || null
    })
    .select()
    .single()

  if (error) throw error
  return payment
}

/**
 * Récupérer tous les paiements d'achats
 */
export async function getPurchasePayments(): Promise<PurchasePayment[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()
  
  if (!profile) throw new Error('Profil utilisateur introuvable')

  const { data, error } = await supabase
    .from('purchase_payments')
    .select('*')
    .eq('tenant_id', profile.tenant_id)
    .order('date', { ascending: false })

  if (error) throw error
  return data || []
}

/**
 * Récupérer les paiements pour un achat spécifique
 */
export async function getPurchasePaymentsByPurchaseId(purchaseId: string): Promise<PurchasePayment[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data, error } = await supabase
    .from('purchase_payments')
    .select('*')
    .eq('purchase_id', purchaseId)
    .order('date', { ascending: false })

  if (error) throw error
  return data || []
}

/**
 * Supprimer un paiement d'achat
 */
export async function deletePurchasePayment(id: string): Promise<void> {
  const { error } = await supabase
    .from('purchase_payments')
    .delete()
    .eq('id', id)

  if (error) throw error
}
