import { supabase, getCurrentTenantId } from '../lib/supabase'

export type Client = {
  id: string
  tenant_id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  total_credit: number
  created_at: string
}

export type ClientInsert = Omit<Client, 'id' | 'created_at' | 'tenant_id' | 'total_credit'>
export type ClientUpdate = Partial<ClientInsert>

export async function getClients(): Promise<Client[]> {
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .order('name')

  if (error) throw new Error(error.message)
  return data || []
}

export async function createClient(client: ClientInsert): Promise<Client> {
  const tenantId = await getCurrentTenantId()
  if (!tenantId) throw new Error('Tenant ID manquant')

  const { data, error } = await supabase
    .from('clients')
    .insert({
      ...client,
      tenant_id: tenantId,
      total_credit: 0
    })
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function updateClient(id: string, updates: ClientUpdate): Promise<Client> {
  const { data, error } = await supabase
    .from('clients')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

export async function deleteClient(id: string): Promise<void> {
  const { error } = await supabase
    .from('clients')
    .delete()
    .eq('id', id)

  if (error) throw new Error(error.message)
}

// Mettre à jour le crédit total d'un client
export async function updateClientCredit(id: string, newCredit: number): Promise<Client> {
  const { data, error } = await supabase
    .from('clients')
    .update({ total_credit: newCredit })
    .eq('id', id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}
