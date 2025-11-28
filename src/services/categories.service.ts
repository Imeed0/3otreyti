import { supabase, getCurrentTenantId } from '../lib/supabase'

export type Category = {
  id: string
  tenant_id: string
  name: string
  color: string | null
  created_at: string
}

export type CategoryInsert = Omit<Category, 'id' | 'created_at' | 'tenant_id'>
export type CategoryUpdate = Partial<CategoryInsert>

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('name')

  if (error) throw new Error(error.message)
  return data || []
}

export async function createCategory(category: CategoryInsert): Promise<Category> {
  const tenantId = await getCurrentTenantId()
  if (!tenantId) throw new Error('Tenant ID manquant')

  const { data, error } = await supabase
    .from('categories')
    .insert({
      ...category,
      tenant_id: tenantId
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateCategory(id: string, updates: CategoryUpdate): Promise<Category> {
  const { data, error } = await supabase
    .from('categories')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteCategory(id: string): Promise<void> {
  const { error } = await supabase
    .from('categories')
    .delete()
    .eq('id', id)

  if (error) throw new Error(error.message)
}
