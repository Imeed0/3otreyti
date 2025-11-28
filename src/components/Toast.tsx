import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

type Toast = { id: number; kind: 'success' | 'info' | 'error'; message: string }

type ToastContextType = {
  push: (kind: Toast['kind'], message: string, timeoutMs?: number) => void
}

const ToastContext = createContext<ToastContextType | null>(null)

export function ToastProvider({ children }: { children: React.ReactNode }){
  const [toasts, setToasts] = useState<Toast[]>([])
  const idRef = useRef(1)

  const push = useCallback((kind: Toast['kind'], message: string, timeoutMs = 2500) => {
    const id = idRef.current++
    setToasts(prev => [...prev, { id, kind, message }])
    if (timeoutMs > 0) {
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), timeoutMs)
    }
  }, [])

  const value = useMemo(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-container">
        {toasts.map(t => (
          <div key={t.id} className={`toast ${t.kind}`}>{t.message}</div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(){
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
