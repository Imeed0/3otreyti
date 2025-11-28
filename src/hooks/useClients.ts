import { useState, useEffect } from 'react'
import { 
  getClients, 
  createClient, 
  updateClient, 
  deleteClient,
  updateClientCredit,
  type Client,
  type ClientInsert,
  type ClientUpdate
} from '../services/clients.service'

export function useClients() {
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadClients = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getClients()
      setClients(data)
    } catch (err: any) {
      setError(err.message)
      throw err
    } finally {
      setLoading(false)
    }
  }

  const addClient = async (client: ClientInsert) => {
    try {
      setError(null)
      const newClient = await createClient(client)
      setClients(prev => [...prev, newClient])
      return newClient
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const updateClientById = async (id: string, updates: ClientUpdate) => {
    try {
      setError(null)
      const updated = await updateClient(id, updates)
      setClients(prev => prev.map(c => c.id === id ? updated : c))
      return updated
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const deleteClientById = async (id: string) => {
    try {
      setError(null)
      await deleteClient(id)
      setClients(prev => prev.filter(c => c.id !== id))
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const updateCredit = async (id: string, newCredit: number) => {
    try {
      setError(null)
      const updated = await updateClientCredit(id, newCredit)
      setClients(prev => prev.map(c => c.id === id ? updated : c))
      return updated
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  useEffect(() => {
    loadClients()
  }, [])

  return {
    clients,
    loading,
    error,
    loadClients,
    addClient,
    updateClient: updateClientById,
    deleteClient: deleteClientById,
    updateCredit
  }
}
