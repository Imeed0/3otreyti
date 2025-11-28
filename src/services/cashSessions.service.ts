import { supabase } from '../lib/supabase'

export interface CashSession {
  id: string
  tenant_id: string
  user_id: string
  opening_date: string
  closing_date: string | null
  opening_balance: number
  expected_cash: number | null
  actual_cash: number | null
  difference: number | null
  status: 'open' | 'closed'
  note: string | null
  created_at: string
  user?: {
    full_name: string
  }
}

// ============================================
// OUVRIR UNE SESSION DE CAISSE
// ============================================

export async function openCashSession(openingBalance: number = 0) {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('id, tenant_id')
    .eq('id', user.id)
    .single()

  if (!profile) throw new Error('Profil utilisateur introuvable')

  // Vérifier qu'il n'y a pas déjà une session ouverte
  const { data: existingSession } = await supabase
    .from('cash_sessions')
    .select('id')
    .eq('tenant_id', profile.tenant_id)
    .eq('status', 'open')
    .maybeSingle()

  if (existingSession) {
    throw new Error('Une session de caisse est déjà ouverte')
  }

  const { data, error } = await supabase
    .from('cash_sessions')
    .insert({
      tenant_id: profile.tenant_id,
      user_id: profile.id,
      opening_balance: openingBalance,
      status: 'open'
    })
    .select()
    .single()

  if (error) {
    console.error('Erreur ouverture caisse:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// CLÔTURER UNE SESSION DE CAISSE
// ============================================

export async function closeCashSession(
  sessionId: string,
  actualCash: number,
  expectedCash: number,
  note?: string
) {
  const difference = actualCash - expectedCash

  const { data, error } = await supabase
    .from('cash_sessions')
    .update({
      closing_date: new Date().toISOString(),
      expected_cash: expectedCash,
      actual_cash: actualCash,
      difference: difference,
      status: 'closed',
      note: note || null
    })
    .eq('id', sessionId)
    .select()
    .single()

  if (error) {
    console.error('Erreur clôture caisse:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// RÉCUPÉRER LES SESSIONS DE CAISSE
// ============================================

export async function getCashSessions() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (!profile) throw new Error('Profil utilisateur introuvable')

  const { data, error } = await supabase
    .from('cash_sessions')
    .select(`
      *,
      user:user_profiles(full_name)
    `)
    .eq('tenant_id', profile.tenant_id)
    .order('opening_date', { ascending: false })

  if (error) {
    console.error('Erreur récupération sessions:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// RÉCUPÉRER LA SESSION ACTIVE
// ============================================

export async function getActiveSession() {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Non authentifié')

  const { data: profile } = await supabase
    .from('user_profiles')
    .select('tenant_id')
    .eq('id', user.id)
    .single()

  if (!profile) throw new Error('Profil utilisateur introuvable')

  const { data, error } = await supabase
    .from('cash_sessions')
    .select(`
      *,
      user:user_profiles(full_name)
    `)
    .eq('tenant_id', profile.tenant_id)
    .eq('status', 'open')
    .maybeSingle()

  if (error) {
    console.error('Erreur récupération session active:', error)
    throw new Error(error.message)
  }

  return data
}

// ============================================
// SUPPRIMER UNE SESSION DE CAISSE
// ============================================

export async function deleteCashSession(sessionId: string) {
  const { error } = await supabase
    .from('cash_sessions')
    .delete()
    .eq('id', sessionId)

  if (error) {
    console.error('Erreur suppression session:', error)
    throw new Error(error.message)
  }
}
