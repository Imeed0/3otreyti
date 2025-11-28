import { supabase } from '../lib/supabase'

// ============================================
// INSCRIPTION (Nouveau Tenant + Admin)
// ============================================

export async function signUp(data: {
  tenantName: string
  email: string
  password: string
  fullName: string
  phone?: string
  subdomain?: string
}) {
  // Créer le compte utilisateur dans Supabase Auth
  // Le trigger handle_new_user() créera automatiquement tenant + profil
  const { data: authData, error: authError } = await supabase.auth.signUp({
    email: data.email,
    password: data.password,
    options: {
      data: {
        full_name: data.fullName,
        tenant_name: data.tenantName,
        phone: data.phone,
        subdomain: data.subdomain
      }
    }
  })

  if (authError) {
    console.error('Erreur inscription auth:', authError)
    throw new Error(authError.message)
  }

  if (!authData.user) {
    throw new Error('Erreur lors de la création du compte')
  }

  // Attendre un peu que le trigger s'exécute
  await new Promise(resolve => setTimeout(resolve, 1000))

  // Récupérer le profil créé par le trigger
  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('*, tenant:tenants(*)')
    .eq('id', authData.user.id)
    .single()

  if (profileError) {
    console.error('Erreur récupération profil:', profileError)
    // Profil pas encore créé, c'est normal si email non confirmé
    return {
      user: authData.user,
      session: authData.session,
      profile: null,
      tenant: null
    }
  }

  return {
    user: authData.user,
    session: authData.session,
    profile,
    tenant: profile.tenant
  }
}

// ============================================
// CONNEXION
// ============================================

export async function signIn(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password
  })

  if (error) {
    console.error('Erreur connexion:', error)
    throw new Error(error.message)
  }

  // Récupérer le profil avec le tenant
  const { data: profile, error: profileError } = await supabase
    .from('user_profiles')
    .select('*, tenant:tenants(*)')
    .eq('id', data.user.id)
    .single()

  if (profileError) {
    console.error('Erreur récupération profil:', profileError)
    throw new Error(profileError.message)
  }

  // Vérifier que l'utilisateur est actif
  if (!profile.is_active) {
    throw new Error('Compte désactivé')
  }

  // Vérifier que le tenant est actif
  if (profile.tenant.status !== 'active') {
    throw new Error('Abonnement expiré ou suspendu')
  }

  // Mettre à jour last_login
  await supabase
    .from('user_profiles')
    .update({ last_login: new Date().toISOString() })
    .eq('id', data.user.id)

  return {
    user: data.user,
    profile,
    session: data.session
  }
}

// ============================================
// DÉCONNEXION
// ============================================

export async function signOut() {
  const { error } = await supabase.auth.signOut()
  
  if (error) {
    console.error('Erreur déconnexion:', error)
    throw new Error(error.message)
  }
}

// ============================================
// RÉCUPÉRER SESSION ACTUELLE
// ============================================

export async function getCurrentSession() {
  const { data: { session }, error } = await supabase.auth.getSession()
  
  if (error) {
    console.error('Erreur récupération session:', error)
    return null
  }

  return session
}

// ============================================
// RÉCUPÉRER UTILISATEUR ACTUEL
// ============================================

export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error || !user) {
    return null
  }

  // Récupérer le profil complet
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*, tenant:tenants(*)')
    .eq('id', user.id)
    .single()

  return profile
}

// ============================================
// RÉINITIALISATION MOT DE PASSE
// ============================================

export async function resetPassword(email: string) {
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${window.location.origin}/reset-password`
  })

  if (error) {
    console.error('Erreur réinitialisation:', error)
    throw new Error(error.message)
  }
}

// ============================================
// METTRE À JOUR MOT DE PASSE
// ============================================

export async function updatePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({
    password: newPassword
  })

  if (error) {
    console.error('Erreur mise à jour mot de passe:', error)
    throw new Error(error.message)
  }
}
