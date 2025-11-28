import { useEffect, useState } from 'react'
import { useStore } from '../store/useStore'
import { supabase } from '../lib/supabase'
import { useExpirationCheck } from '../hooks/useExpirationCheck'
import SubscriptionSelectionPage from '../pages/SubscriptionSelectionPage'

type UserProfile = {
  role: 'super_admin' | 'admin' | 'manager' | 'cashier'
  tenant_id: string
}

export default function ExpirationGuard({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [hasPendingRequest, setHasPendingRequest] = useState(false)
  const logout = useStore(s => s.logout)
  
  const { info: expirationInfo, loading: checkingExpiration } = useExpirationCheck(profile?.tenant_id)

  useEffect(() => {
    loadProfile()
  }, [])

  useEffect(() => {
    if (profile?.tenant_id && expirationInfo && !expirationInfo.has_access) {
      checkPendingRequest()
    }
  }, [profile, expirationInfo])

  async function loadProfile() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('user_profiles')
        .select('role, tenant_id')
        .eq('id', user.id)
        .single()

      if (error) throw error
      setProfile(data)
    } catch (err) {
      console.error('Error loading profile:', err)
    } finally {
      setLoading(false)
    }
  }

  async function checkPendingRequest() {
    try {
      const { data, error } = await supabase
        .from('subscription_requests')
        .select('id')
        .eq('tenant_id', profile?.tenant_id)
        .eq('status', 'pending')
        .limit(1)

      if (error) throw error
      setHasPendingRequest(data && data.length > 0)
    } catch (err) {
      console.error('Error checking pending request:', err)
    }
  }

  // Super admin bypass
  if (profile?.role === 'super_admin') {
    return <>{children}</>
  }

  // Loading state
  if (loading || checkingExpiration) {
    return (
      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
        position: 'relative',
        overflow: 'hidden'
      }}>
        {/* Animated background elements */}
        <div style={{
          position: 'absolute',
          top: '-50%',
          right: '-10%',
          width: '600px',
          height: '600px',
          background: 'radial-gradient(circle, rgba(255, 117, 31, 0.15) 0%, transparent 70%)',
          borderRadius: '50%',
          animation: 'float 6s ease-in-out infinite'
        }}></div>
        <div style={{
          position: 'absolute',
          bottom: '-30%',
          left: '-5%',
          width: '500px',
          height: '500px',
          background: 'radial-gradient(circle, rgba(230, 101, 16, 0.1) 0%, transparent 70%)',
          borderRadius: '50%',
          animation: 'float 8s ease-in-out infinite reverse'
        }}></div>

        <div className="spinner" style={{ width: '60px', height: '60px', position: 'relative', zIndex: 1 }}></div>
        <p style={{ marginTop: '24px', color: 'rgba(255, 255, 255, 0.9)', fontSize: '18px', fontWeight: 600, position: 'relative', zIndex: 1 }}>
          Vérification de l'accès...
        </p>
      </div>
    )
  }

  // Accès expiré ou pas d'abonnement
  if (expirationInfo && !expirationInfo.has_access) {
    // Si demande en attente, afficher message d'attente
    if (hasPendingRequest) {
      return (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
          padding: '24px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          {/* Animated background elements */}
          <div style={{
            position: 'absolute',
            top: '-50%',
            right: '-10%',
            width: '600px',
            height: '600px',
            background: 'radial-gradient(circle, rgba(255, 117, 31, 0.15) 0%, transparent 70%)',
            borderRadius: '50%',
            animation: 'float 6s ease-in-out infinite'
          }}></div>
          <div style={{
            position: 'absolute',
            bottom: '-30%',
            left: '-5%',
            width: '500px',
            height: '500px',
            background: 'radial-gradient(circle, rgba(230, 101, 16, 0.1) 0%, transparent 70%)',
            borderRadius: '50%',
            animation: 'float 8s ease-in-out infinite reverse'
          }}></div>

          <div style={{
            background: 'rgba(26, 26, 46, 0.95)',
            backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255, 117, 31, 0.2)',
            borderRadius: '24px',
            padding: '48px',
            maxWidth: '600px',
            width: '100%',
            boxShadow: '0 30px 80px rgba(0, 0, 0, 0.5), 0 0 50px rgba(255, 117, 31, 0.1)',
            textAlign: 'center',
            position: 'relative',
            zIndex: 1
          }}>
            <div style={{ marginBottom: '24px' }}>
              <svg width="120" height="120" viewBox="0 0 120 120" style={{ margin: '0 auto' }}>
                <circle cx="60" cy="60" r="50" fill="#f59e0b" opacity="0.2">
                  <animate attributeName="r" from="45" to="55" dur="2s" repeatCount="indefinite"/>
                </circle>
                <path d="M60 30 L60 65 L75 50" stroke="#f59e0b" strokeWidth="6" fill="none" strokeLinecap="round"/>
                <circle cx="60" cy="60" r="45" stroke="#f59e0b" strokeWidth="4" fill="none"/>
              </svg>
            </div>

            <h1 style={{
              fontSize: '32px',
              fontWeight: 700,
              marginBottom: '16px',
              background: 'linear-gradient(135deg, #ff751f, #ffa559)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              Demande En Cours
            </h1>

            <p style={{
              fontSize: '16px',
              color: 'rgba(255, 255, 255, 0.8)',
              marginBottom: '32px',
              lineHeight: 1.6
            }}>
              Votre demande d'abonnement a été enregistrée et est en attente de validation.
            </p>

            <div style={{
              background: 'rgba(255, 117, 31, 0.15)',
              border: '2px solid rgba(255, 117, 31, 0.4)',
              borderRadius: '12px',
              padding: '20px',
              marginBottom: '32px'
            }}>
              <p style={{
                fontSize: '15px',
                color: '#ff751f',
                margin: 0,
                fontWeight: 600
              }}>
                ⏳ Veuillez contacter le propriétaire pour finaliser le paiement et activer votre compte.
              </p>
            </div>

            <button
              onClick={logout}
              style={{
                width: '100%',
                padding: '12px 24px',
                background: 'linear-gradient(135deg, #ef4444, #dc2626)',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                fontSize: '15px',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)',
                transition: 'all 0.3s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(239, 68, 68, 0.5)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 4px 12px rgba(239, 68, 68, 0.3)'
              }}
            >
              🚪 Déconnexion
            </button>
          </div>
        </div>
      )
    }

    // Sinon, afficher la page de sélection d'abonnement
    return <SubscriptionSelectionPage />
  }

  // Si expiré (a déjà eu un abonnement qui a expiré)
  if (expirationInfo && expirationInfo.expires_at && !expirationInfo.has_access) {
    return (
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        padding: '24px'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '16px',
          padding: '48px',
          maxWidth: '600px',
          width: '100%',
          boxShadow: '0 20px 60px rgba(0, 0, 0, 0.3)',
          textAlign: 'center'
        }}>
          {/* Icône de cadenas */}
          <div style={{ marginBottom: '32px' }}>
            <svg width="120" height="120" viewBox="0 0 24 24" style={{ margin: '0 auto' }}>
              <circle cx="12" cy="12" r="11" fill="#ef4444" opacity="0.2">
                <animate attributeName="r" values="10;11;10" dur="2s" repeatCount="indefinite"/>
              </circle>
              <path 
                d="M12 2C9.243 2 7 4.243 7 7v3H6c-1.103 0-2 .897-2 2v8c0 1.103.897 2 2 2h12c1.103 0 2-.897 2-2v-8c0-1.103-.897-2-2-2h-1V7c0-2.757-2.243-5-5-5zm3 8V7c0-1.654-1.346-3-3-3S9 5.346 9 7v3h6z" 
                fill="#ef4444"
              />
              <path 
                d="M16 2L8 22" 
                stroke="#ef4444" 
                strokeWidth="2" 
                strokeLinecap="round"
              />
            </svg>
          </div>

          <h1 style={{
            fontSize: '32px',
            fontWeight: 700,
            color: '#1f2937',
            marginBottom: '16px'
          }}>
            Accès Expiré
          </h1>

          <p style={{
            fontSize: '16px',
            color: '#6b7280',
            marginBottom: '32px',
            lineHeight: 1.6
          }}>
            Votre période d'accès à l'application a expiré.
            {expirationInfo.expires_at && (
              <>
                <br />
                <strong style={{ color: '#ef4444' }}>
                  Date d'expiration : {new Date(expirationInfo.expires_at).toLocaleDateString('fr-FR')}
                </strong>
              </>
            )}
          </p>

          <div style={{
            background: '#fef2f2',
            border: '2px solid #fecaca',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '32px'
          }}>
            <p style={{
              fontSize: '15px',
              color: '#991b1b',
              margin: 0,
              fontWeight: 600
            }}>
              ⚠️ Pour renouveler votre accès, veuillez contacter l'administrateur système.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
            <a
              href="mailto:support@3otreya.com"
              style={{
                padding: '12px 24px',
                background: 'linear-gradient(135deg, #667eea, #764ba2)',
                color: 'white',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '15px',
                fontWeight: 700,
                transition: 'transform 0.2s',
                display: 'inline-block'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 8px 20px rgba(102, 126, 234, 0.4)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              📧 Contacter le Support
            </a>
            <button
              onClick={logout}
              style={{
                padding: '12px 24px',
                background: 'white',
                color: '#6b7280',
                border: '2px solid #e5e7eb',
                borderRadius: '8px',
                fontSize: '15px',
                fontWeight: 700,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = '#9ca3af'
                e.currentTarget.style.color = '#1f2937'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = '#e5e7eb'
                e.currentTarget.style.color = '#6b7280'
              }}
            >
              🚪 Déconnexion
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Avertissement si expiration proche (< 7 jours)
  if (expirationInfo && expirationInfo.has_access && !expirationInfo.is_unlimited) {
    const daysRemaining = expirationInfo.days_remaining || 0
    if (daysRemaining <= 7 && daysRemaining > 0) {
      return (
        <>
          {children}
          <div style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: 'linear-gradient(135deg, #f59e0b, #d97706)',
            color: 'white',
            padding: '16px 24px',
            borderRadius: '12px',
            boxShadow: '0 8px 24px rgba(245, 158, 11, 0.4)',
            zIndex: 9999,
            maxWidth: '400px',
            animation: 'slideUp 0.3s ease-out'
          }}>
            <div style={{ display: 'flex', alignItems: 'start', gap: '12px' }}>
              <span style={{ fontSize: '24px' }}>⚠️</span>
              <div>
                <div style={{ fontWeight: 700, fontSize: '16px', marginBottom: '4px' }}>
                  Accès expire bientôt
                </div>
                <div style={{ fontSize: '14px', opacity: 0.95 }}>
                  Votre accès expire dans <strong>{daysRemaining} jour{daysRemaining > 1 ? 's' : ''}</strong>
                  {expirationInfo.expires_at && (
                    <> ({new Date(expirationInfo.expires_at).toLocaleDateString('fr-FR')})</>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )
    }
  }

  // Accès OK
  return <>{children}</>
}
