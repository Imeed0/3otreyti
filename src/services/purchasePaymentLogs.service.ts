import { supabase } from '../lib/supabase'

export interface PurchasePaymentLog {
  id: string
  tenant_id: string
  purchase_id: string
  amount: number
  payment_date: string
  note: string | null
  created_at: string
}

/**
 * Récupérer tous les logs de paiements fournisseurs
 */
export async function getPurchasePaymentLogs(): Promise<PurchasePaymentLog[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()
  
  if (!profile) throw new Error('Profil utilisateur introuvable')

  const { data, error } = await supabase
    .from('purchase_payment_logs')
    .select('*')
    .eq('tenant_id', profile.tenant_id)
    .order('payment_date', { ascending: false })

  if (error) {
    console.error('Erreur récupération logs paiements:', error)
    // Si la table n'existe pas encore, retourner un tableau vide
    return []
  }
  
  return data || []
}

/**
 * Récupérer les logs de paiements pour un achat spécifique
 */
export async function getPurchasePaymentLogsByPurchaseId(purchaseId: string): Promise<PurchasePaymentLog[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data, error } = await supabase
    .from('purchase_payment_logs')
    .select('*')
    .eq('purchase_id', purchaseId)
    .order('payment_date', { ascending: false })

  if (error) {
    console.error('Erreur récupération logs paiements:', error)
    return []
  }
  
  return data || []
}
