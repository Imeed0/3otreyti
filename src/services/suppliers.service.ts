import { supabase, getCurrentTenantId } from '../lib/supabase'

export type Supplier = {
  id: string
  tenant_id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  created_at: string
}

export type SupplierInsert = Omit<Supplier, 'id' | 'created_at' | 'tenant_id'>
export type SupplierUpdate = Partial<SupplierInsert>

export async function getSuppliers(): Promise<Supplier[]> {
  const { data, error } = await supabase
    .from('suppliers')
    .select('*')
    .order('name')

  if (error) throw new Error(error.message)
  return data || []
}

export async function createSupplier(supplier: SupplierInsert): Promise<Supplier> {
  const tenantId = await getCurrentTenantId()
  if (!tenantId) throw new Error('Tenant ID manquant')

  const { data, error } = await supabase
    .from('suppliers')
    .insert({
      ...supplier,
      tenant_id: tenantId
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateSupplier(id: string, updates: SupplierUpdate): Promise<Supplier> {
  const { data, error } = await supabase
    .from('suppliers')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteSupplier(id: string): Promise<void> {
  const { error } = await supabase
    .from('suppliers')
    .delete()
    .eq('id', id)

  if (error) throw new Error(error.message)
}
