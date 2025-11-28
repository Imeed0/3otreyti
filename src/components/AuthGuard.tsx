import { ReactNode } from 'react'
import { useStore } from '../store/useStore'
import LoginPage from '../pages/LoginPage'

type Props = {
  children: ReactNode
}

export default function AuthGuard({ children }: Props) {
  const isAuthenticated = useStore(s => s.isAuthenticated)

  if (!isAuthenticated) {
    return <LoginPage />
  }

  return <>{children}</>
}
