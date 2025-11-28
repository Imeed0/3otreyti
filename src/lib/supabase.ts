import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error(
    '⚠️ Variables Supabase manquantes !\n' +
    'Créez un fichier .env.local avec :\n' +
    'VITE_SUPABASE_URL=votre_url\n' +
    'VITE_SUPABASE_ANON_KEY=votre_cle'
  )
}

// Client Supabase singleton
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true
  },
  db: {
    schema: 'public'
  },
  global: {
    headers: {
      'x-application': '3otreya'
    }
  }
})

// Types helper pour auto-complétion
export type Database = {
  public: {
    Tables: {
      tenants: {
        Row: {
          id: string
          name: string
          subdomain: string | null
          phone: string | null
          email: string | null
          address: string | null
          logo_url: string | null
          subscription: 'free' | 'basic' | 'premium'
          status: 'active' | 'suspended' | 'cancelled'
          max_users: number
          max_products: number
          storage_limit_mb: number
          expires_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['tenants']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['tenants']['Insert']>
      }
      user_profiles: {
        Row: {
          id: string
          tenant_id: string
          full_name: string
          role: 'super_admin' | 'admin' | 'manager' | 'cashier'
          phone: string | null
          avatar_url: string | null
          is_active: boolean
          last_login: string | null
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['user_profiles']['Row'], 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['user_profiles']['Insert']>
      }
      products: {
        Row: {
          id: string
          tenant_id: string
          name: string
          category_id: string | null
          supplier_id: string | null
          barcode: string | null
          purchase_price: number
          sale_price: number
          quantity: number
          low_stock_threshold: number
          image_url: string | null
          description: string | null
          is_active: boolean
          created_at: string
          updated_at: string
        }
        Insert: Omit<Database['public']['Tables']['products']['Row'], 'id' | 'created_at' | 'updated_at'>
        Update: Partial<Database['public']['Tables']['products']['Insert']>
      }
      sales: {
        Row: {
          id: string
          tenant_id: string
          user_id: string
          client_id: string | null
          date: string
          total: number
          profit: number
          customer_name: string | null
          note: string | null
          discount_type: 'percent' | 'amount' | null
          discount_value: number | null
          payment_method: 'cash' | 'card' | 'mobile'
          payment_status: 'paid' | 'credit' | 'partial'
          paid_amount: number
          credit_amount: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['sales']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['sales']['Insert']>
      }
      purchases: {
        Row: {
          id: string
          tenant_id: string
          supplier_id: string | null
          date: string
          total_amount: number
          paid_amount: number
          remaining_amount: number
          payment_status: 'paid' | 'unpaid' | 'partial'
          note: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['purchases']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['purchases']['Insert']>
      }
      purchase_items: {
        Row: {
          id: string
          purchase_id: string
          product_id: string
          product_name_at_time: string
          quantity: number
          purchase_price: number
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['purchase_items']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['purchase_items']['Insert']>
      }
      inventory_counts: {
        Row: {
          id: string
          tenant_id: string
          user_id: string
          product_id: string
          date: string
          system_quantity: number
          actual_quantity: number
          difference: number
          reason: string | null
          created_at: string
        }
        Insert: Omit<Database['public']['Tables']['inventory_counts']['Row'], 'id' | 'created_at'>
        Update: Partial<Database['public']['Tables']['inventory_counts']['Insert']>
      }
      // Ajoutez les autres tables au besoin
    }
  }
}

// Helper pour obtenir l'utilisateur connecté
export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error || !user) {
    return null
  }

  // Récupérer le profil complet avec tenant_id
  const { data: profile } = await supabase
    .from('user_profiles')
    .select('*, tenant:tenants(*)')
    .eq('id', user.id)
    .single()

  return profile
}

// Helper pour obtenir le tenant_id de l'utilisateur connecté
export async function getCurrentTenantId(): Promise<string | null> {
  const profile = await getCurrentUser()
  return profile?.tenant_id || null
}

// Vérifier si l'utilisateur a un rôle spécifique
export async function hasRole(role: 'super_admin' | 'admin' | 'manager' | 'cashier'): Promise<boolean> {
  const profile = await getCurrentUser()
  return profile?.role === role
}

// Vérifier si l'utilisateur a au moins un certain niveau de rôle
export async function hasMinimumRole(minRole: 'super_admin' | 'admin' | 'manager' | 'cashier'): Promise<boolean> {
  const profile = await getCurrentUser()
  if (!profile) return false

  const roleHierarchy = {
    'super_admin': 4,
    'admin': 3,
    'manager': 2,
    'cashier': 1
  }

  const userLevel = roleHierarchy[profile.role as keyof typeof roleHierarchy] || 0
  const requiredLevel = roleHierarchy[minRole]

  return userLevel >= requiredLevel
}
