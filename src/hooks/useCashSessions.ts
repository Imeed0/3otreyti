import { useState, useEffect } from 'react'
import { 
  getCashSessions, 
  getActiveSession,
  openCashSession, 
  closeCashSession,
  deleteCashSession,
  type CashSession 
} from '../services/cashSessions.service'

export function useCashSessions() {
  const [sessions, setSessions] = useState<CashSession[]>([])
  const [activeSession, setActiveSession] = useState<CashSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSessions = async () => {
    try {
      setLoading(true)
      setError(null)
      const data = await getCashSessions()
      setSessions(data)
    } catch (err: any) {
      setError(err.message)
      console.error('Erreur chargement sessions:', err)
    } finally {
      setLoading(false)
    }
  }

  const loadActiveSession = async () => {
    try {
      const data = await getActiveSession()
      setActiveSession(data)
    } catch (err: any) {
      console.error('Erreur chargement session active:', err)
      setActiveSession(null)
    }
  }

  const openSession = async (openingBalance: number = 0) => {
    try {
      setError(null)
      const newSession = await openCashSession(openingBalance)
      setActiveSession(newSession)
      await loadSessions()
      return newSession
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const closeSession = async (
    sessionId: string,
    actualCash: number,
    expectedCash: number,
    note?: string
  ) => {
    try {
      setError(null)
      const closedSession = await closeCashSession(sessionId, actualCash, expectedCash, note)
      setActiveSession(null)
      await loadSessions()
      return closedSession
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  const deleteSession = async (sessionId: string) => {
    try {
      setError(null)
      await deleteCashSession(sessionId)
      await loadSessions()
    } catch (err: any) {
      setError(err.message)
      throw err
    }
  }

  useEffect(() => {
    loadSessions()
    loadActiveSession()
  }, [])

  return {
    sessions,
    activeSession,
    loading,
    error,
    openSession,
    closeSession,
    deleteSession,
    refresh: loadSessions
  }
}
