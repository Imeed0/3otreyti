import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useStore } from '../store/useStore'

type SubscriptionPlan = {
  type: 'trial_7days' | '6months' | '1year'
  name: string
  duration: string
  price: string
  description: string
  color: string
  icon: string
}

const PLANS: SubscriptionPlan[] = [
  {
    type: 'trial_7days',
    name: 'Starter',
    duration: '7 jours d\'essai',
    price: 'GRATUIT',
    description: 'Démarrez sans risque ! Testez toutes les fonctionnalités premium',
    color: '#3b82f6',
    icon: '🚀'
  },
  {
    type: '6months',
    name: 'Professionnel',
    duration: '6 mois',
    price: '1500 TND',
    description: 'Le choix intelligent pour gérer votre commerce efficacement',
    color: '#10b981',
    icon: '💼'
  },
  {
    type: '1year',
    name: 'Premium',
    duration: '12 mois',
    price: '2500 TND',
    description: 'Économisez 500 TND et boostez votre business toute l\'année',
    color: '#f59e0b',
    icon: '👑'
  }
]

export default function SubscriptionSelectionPage() {
  const [loading, setLoading] = useState(false)
  const [requested, setRequested] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<string>('')
  const [tenantInfo, setTenantInfo] = useState<{ name: string; email?: string; phone?: string } | null>(null)
  const logout = useStore(s => s.logout)

  useEffect(() => {
    loadTenantInfo()
  }, [])

  async function loadTenantInfo() {
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('tenant_id, email')
        .eq('id', user.id)
        .single()

      if (profile?.tenant_id) {
        const { data: tenant } = await supabase
          .from('tenants')
          .select('name, email, phone')
          .eq('id', profile.tenant_id)
          .single()

        if (tenant) {
          setTenantInfo({
            name: tenant.name,
            email: tenant.email || profile.email,
            phone: tenant.phone
          })
        }
      }
    } catch (err) {
      console.error('Error loading tenant info:', err)
    }
  }

  async function handleRequestSubscription(planType: string) {
    try {
      setLoading(true)

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('tenant_id')
        .eq('id', user.id)
        .single()

      if (!profile?.tenant_id) throw new Error('No tenant found')

      // Vérifier s'il y a déjà une demande en attente
      const { data: existing } = await supabase
        .from('subscription_requests')
        .select('id')
        .eq('tenant_id', profile.tenant_id)
        .eq('status', 'pending')
        .limit(1)

      if (existing && existing.length > 0) {
        alert('Vous avez déjà une demande en attente')
        setLoading(false)
        return
      }

      // Créer la demande
      const { error } = await supabase
        .from('subscription_requests')
        .insert({
          tenant_id: profile.tenant_id,
          tenant_name: tenantInfo?.name,
          user_email: tenantInfo?.email,
          user_phone: tenantInfo?.phone,
          plan_type: planType,
          status: 'pending'
        })

      if (error) throw error

      setSelectedPlan(planType)
      setRequested(true)
    } catch (err) {
      console.error('Error requesting subscription:', err)
      alert('Erreur lors de la demande d\'abonnement')
    } finally {
      setLoading(false)
    }
  }

  async function handleLogout() {
    try {
      // 1. Déconnecter de Supabase
      await supabase.auth.signOut()
      
      // 2. Nettoyer localStorage
      localStorage.removeItem('supabase_user')
      
      // 3. Déconnecter du store Zustand
      logout()
      
      // 4. Forcer le rechargement complet de la page
      window.location.href = '/'
    } catch (error) {
      console.error('Erreur lors de la déconnexion:', error)
      // Forcer la déconnexion même en cas d'erreur
      localStorage.removeItem('supabase_user')
      logout()
      window.location.href = '/'
    }
  }

  if (requested) {
    const plan = PLANS.find(p => p.type === selectedPlan)
    
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
        padding: '20px',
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
          textAlign: 'center',
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.5), 0 0 50px rgba(255, 117, 31, 0.1)',
          position: 'relative',
          zIndex: 1
        }}>
          {/* Icône de succès animée */}
          <div style={{ marginBottom: '24px' }}>
            <svg width="120" height="120" viewBox="0 0 120 120" style={{ margin: '0 auto' }}>
              <circle cx="60" cy="60" r="50" fill="#10b981" opacity="0.2">
                <animate attributeName="r" from="45" to="55" dur="2s" repeatCount="indefinite"/>
              </circle>
              <circle cx="60" cy="60" r="45" fill="#10b981" opacity="0.4">
                <animate attributeName="opacity" from="0.4" to="0.1" dur="2s" repeatCount="indefinite"/>
              </circle>
              <path 
                d="M40 60 L55 75 L80 45" 
                stroke="white" 
                strokeWidth="6" 
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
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
            Demande Envoyée !
          </h1>

          <p style={{
            fontSize: '18px',
            color: 'rgba(255, 255, 255, 0.8)',
            marginBottom: '32px',
            lineHeight: '1.6'
          }}>
            Votre demande pour l'offre <strong style={{ color: '#ff751f' }}>{plan?.name}</strong> a été enregistrée.
          </p>

          <div style={{
            background: 'rgba(255, 117, 31, 0.15)',
            border: '2px solid rgba(255, 117, 31, 0.4)',
            borderRadius: '12px',
            padding: '24px',
            marginBottom: '32px',
            textAlign: 'left'
          }}>
            <div style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '12px'
            }}>
              <div style={{ fontSize: '32px', flexShrink: 0 }}>⚠️</div>
              <div>
                <h3 style={{
                  fontSize: '18px',
                  fontWeight: 700,
                  color: '#ff751f',
                  marginBottom: '12px'
                }}>
                  Prochaines étapes
                </h3>
                <ol style={{
                  color: 'rgba(255, 255, 255, 0.9)',
                  fontSize: '15px',
                  lineHeight: '1.8',
                  paddingLeft: '20px',
                  margin: 0
                }}>
                  <li><strong style={{ color: '#ff751f' }}>Contactez le propriétaire de l'application</strong></li>
                  <li>Informez-le de votre choix : <strong style={{ color: '#ff751f' }}>{plan?.name}</strong></li>
                  <li>Effectuez le paiement selon ses instructions</li>
                  <li>Votre compte sera activé après validation du paiement</li>
                </ol>
              </div>
            </div>
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '1px solid rgba(255, 117, 31, 0.3)',
            borderRadius: '12px',
            padding: '20px',
            marginBottom: '32px'
          }}>
            <div style={{
              fontSize: '14px',
              color: 'rgba(255, 255, 255, 0.6)',
              marginBottom: '8px'
            }}>
              Plan sélectionné
            </div>
            <div style={{
              fontSize: '24px',
              fontWeight: 700,
              color: '#ff751f',
              marginBottom: '4px'
            }}>
              {plan?.icon} {plan?.name}
            </div>
            <div style={{
              fontSize: '16px',
              color: 'rgba(255, 255, 255, 0.7)'
            }}>
              {plan?.duration} • {plan?.price}
            </div>
          </div>

          <div style={{
            background: 'rgba(255, 255, 255, 0.05)',
            border: '2px solid rgba(255, 117, 31, 0.4)',
            borderRadius: '12px',
            padding: '16px',
            marginBottom: '24px'
          }}>
            <div style={{ fontSize: '14px', color: '#ff751f', fontWeight: 600 }}>
              📧 Vos informations enregistrées :
            </div>
            <div style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.9)', marginTop: '8px' }}>
              {tenantInfo?.name && <div>Entreprise : <strong>{tenantInfo.name}</strong></div>}
              {tenantInfo?.email && <div>Email : <strong>{tenantInfo.email}</strong></div>}
              {tenantInfo?.phone && <div>Téléphone : <strong>{tenantInfo.phone}</strong></div>}
            </div>
          </div>

          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '16px',
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '16px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'transform 0.2s',
              boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)'
            }}
            onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
          >
            🚪 Se Déconnecter
          </button>
        </div>
      </div>
    )
  }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
      padding: '20px',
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
        padding: '56px 48px',
        maxWidth: '1200px',
        width: '100%',
        boxShadow: '0 30px 80px rgba(0, 0, 0, 0.5), 0 0 50px rgba(255, 117, 31, 0.1)',
        position: 'relative',
        zIndex: 1
      }}>
        {/* Header avec badge de confiance */}
        <div style={{ textAlign: 'center', marginBottom: '48px' }}>
          <div style={{
            display: 'inline-block',
            background: 'linear-gradient(135deg, #ff751f, #e66510)',
            color: 'white',
            padding: '8px 20px',
            borderRadius: '50px',
            fontSize: '13px',
            fontWeight: 700,
            marginBottom: '24px',
            boxShadow: '0 4px 12px rgba(255, 117, 31, 0.4)'
          }}>
            ✓ Utilisé par +500 commerçants en Tunisie
          </div>
          
          <h1 style={{
            fontSize: '42px',
            fontWeight: 800,
            marginBottom: '16px',
            background: 'linear-gradient(135deg, #ff751f, #ffa559)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            lineHeight: '1.2'
          }}>
            Transformez votre 3otreya<br />en business digital
          </h1>
          <p style={{
            fontSize: '19px',
            color: 'rgba(255, 255, 255, 0.8)',
            maxWidth: '700px',
            margin: '0 auto',
            lineHeight: '1.6'
          }}>
            Gérez vos stocks, ventes et crédits en temps réel. Gagnez du temps et augmentez vos profits dès aujourd'hui.
          </p>
        </div>

        {/* Features banner */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '48px',
          padding: '24px',
          background: 'rgba(255, 117, 31, 0.1)',
          borderRadius: '16px',
          border: '1px solid rgba(255, 117, 31, 0.2)'
        }}>
          {[
            { 
              icon: (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <rect x="3" y="3" width="18" height="18" rx="2" stroke="#3b82f6" strokeWidth="2"/>
                  <path d="M3 8 L21 8" stroke="#3b82f6" strokeWidth="2"/>
                  <path d="M8 3 L8 21" stroke="#3b82f6" strokeWidth="2"/>
                  <circle cx="15" cy="15" r="3" fill="#3b82f6" opacity="0.6">
                    <animate attributeName="r" values="2;3.5;2" dur="2s" repeatCount="indefinite"/>
                  </circle>
                </svg>
              ), 
              text: 'Statistiques en temps réel' 
            },
            { 
              icon: (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="9" stroke="#10b981" strokeWidth="2"/>
                  <path d="M12 6 L12 12 L16 14" stroke="#10b981" strokeWidth="2" strokeLinecap="round"/>
                  <circle cx="12" cy="12" r="2" fill="#10b981"/>
                  <path d="M12 2 L12 4 M12 20 L12 22 M2 12 L4 12 M20 12 L22 12" stroke="#10b981" strokeWidth="1.5" opacity="0.5"/>
                </svg>
              ), 
              text: 'Gestion des crédits' 
            },
            { 
              icon: (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <rect x="4" y="8" width="16" height="13" rx="2" stroke="#f59e0b" strokeWidth="2"/>
                  <path d="M8 8 L8 6 C8 4.5 9 3 12 3 C15 3 16 4.5 16 6 L16 8" stroke="#f59e0b" strokeWidth="2"/>
                  <circle cx="12" cy="15" r="2" fill="#f59e0b">
                    <animate attributeName="opacity" values="0.5;1;0.5" dur="2s" repeatCount="indefinite"/>
                  </circle>
                </svg>
              ), 
              text: 'Suivi des stocks' 
            },
            { 
              icon: (
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none">
                  <rect x="5" y="11" width="14" height="10" rx="2" stroke="#8b5cf6" strokeWidth="2"/>
                  <path d="M12 11 L12 7 C12 5 10.5 3 12 3 C13.5 3 12 5 12 7" stroke="#8b5cf6" strokeWidth="2"/>
                  <circle cx="12" cy="16" r="1.5" fill="#8b5cf6"/>
                  <path d="M8 8 L8 11 M16 8 L16 11" stroke="#8b5cf6" strokeWidth="1.5" opacity="0.5"/>
                </svg>
              ), 
              text: 'Données sécurisées' 
            }
          ].map((feature, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ flexShrink: 0 }}>{feature.icon}</div>
              <span style={{ fontSize: '14px', fontWeight: 600, color: 'rgba(255, 255, 255, 0.9)' }}>
                {feature.text}
              </span>
            </div>
          ))}
        </div>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: '28px',
          marginBottom: '40px'
        }}>
          {PLANS.map((plan, index) => (
            <div
              key={plan.type}
              style={{
                background: index === 2 
                  ? 'linear-gradient(135deg, rgba(255, 117, 31, 0.15), rgba(230, 101, 16, 0.15))' 
                  : 'rgba(255, 255, 255, 0.05)',
                border: index === 2 
                  ? '2px solid rgba(255, 117, 31, 0.6)' 
                  : '1px solid rgba(255, 117, 31, 0.2)',
                borderRadius: '20px',
                padding: '36px',
                textAlign: 'center',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                cursor: 'pointer',
                position: 'relative',
                overflow: 'hidden',
                transform: index === 2 ? 'scale(1.05)' : 'scale(1)',
                boxShadow: index === 2 
                  ? '0 20px 40px rgba(255, 117, 31, 0.3)' 
                  : '0 4px 12px rgba(0, 0, 0, 0.3)'
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = index === 2 ? 'scale(1.08)' : 'scale(1.03)'
                e.currentTarget.style.boxShadow = `0 20px 40px ${plan.color}40`
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = index === 2 ? 'scale(1.05)' : 'scale(1)'
                e.currentTarget.style.boxShadow = index === 2 
                  ? '0 20px 40px rgba(245, 158, 11, 0.3)' 
                  : '0 4px 12px rgba(0, 0, 0, 0.08)'
              }}
            >
              {/* Most Popular Badge */}
              {index === 2 && (
                <div style={{
                  position: 'absolute',
                  top: '-2px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                  color: 'white',
                  padding: '8px 24px',
                  borderRadius: '0 0 12px 12px',
                  fontSize: '12px',
                  fontWeight: 800,
                  letterSpacing: '0.5px',
                  boxShadow: '0 4px 12px rgba(245, 158, 11, 0.4)'
                }}>
                  ⭐ PLUS POPULAIRE
                </div>
              )}

              {/* Free Badge */}
              {index === 0 && (
                <div style={{
                  position: 'absolute',
                  top: '20px',
                  right: '20px',
                  background: '#10b981',
                  color: 'white',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: 800,
                  letterSpacing: '0.5px'
                }}>
                  SANS RISQUE
                </div>
              )}

              {/* Savings Badge */}
              {index === 2 && (
                <div style={{
                  position: 'absolute',
                  top: '64px',
                  right: '20px',
                  background: '#ef4444',
                  color: 'white',
                  padding: '6px 14px',
                  borderRadius: '8px',
                  fontSize: '11px',
                  fontWeight: 800,
                  letterSpacing: '0.5px',
                  animation: 'pulse 2s ease-in-out infinite'
                }}>
                  -500 TND
                </div>
              )}

              <div style={{ 
                fontSize: '56px', 
                marginBottom: '16px',
                marginTop: index === 2 ? '24px' : '0',
                position: 'relative'
              }}>
                {/* SVG Icons professionnels */}
                {index === 0 && (
                  <svg width="80" height="80" viewBox="0 0 100 100" style={{ margin: '0 auto' }}>
                    <defs>
                      <linearGradient id="rocketGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style={{ stopColor: '#3b82f6', stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: '#1d4ed8', stopOpacity: 1 }} />
                      </linearGradient>
                      <filter id="glow">
                        <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                        <feMerge>
                          <feMergeNode in="coloredBlur"/>
                          <feMergeNode in="SourceGraphic"/>
                        </feMerge>
                      </filter>
                    </defs>
                    {/* Rocket body */}
                    <path d="M45 70 L45 35 Q45 20, 50 20 Q55 20, 55 35 L55 70 Z" fill="url(#rocketGrad)" filter="url(#glow)"/>
                    {/* Window */}
                    <circle cx="50" cy="40" r="6" fill="#dbeafe" opacity="0.9"/>
                    {/* Flames */}
                    <path d="M45 70 L40 85 L45 80 Z" fill="#f97316" opacity="0.8">
                      <animate attributeName="opacity" values="0.8;1;0.8" dur="0.5s" repeatCount="indefinite"/>
                    </path>
                    <path d="M55 70 L60 85 L55 80 Z" fill="#fb923c" opacity="0.8">
                      <animate attributeName="opacity" values="1;0.8;1" dur="0.5s" repeatCount="indefinite"/>
                    </path>
                    <path d="M50 70 L50 88 L45 80 L55 80 Z" fill="#fdba74" opacity="0.9">
                      <animate attributeName="opacity" values="0.9;1;0.9" dur="0.4s" repeatCount="indefinite"/>
                    </path>
                    {/* Stars */}
                    <circle cx="25" cy="25" r="2" fill="#fbbf24">
                      <animate attributeName="opacity" values="0.3;1;0.3" dur="2s" repeatCount="indefinite"/>
                    </circle>
                    <circle cx="75" cy="30" r="2" fill="#fbbf24">
                      <animate attributeName="opacity" values="1;0.3;1" dur="2.5s" repeatCount="indefinite"/>
                    </circle>
                    <circle cx="70" cy="15" r="1.5" fill="#fbbf24">
                      <animate attributeName="opacity" values="0.5;1;0.5" dur="3s" repeatCount="indefinite"/>
                    </circle>
                  </svg>
                )}
                
                {index === 1 && (
                  <svg width="80" height="80" viewBox="0 0 100 100" style={{ margin: '0 auto' }}>
                    <defs>
                      <linearGradient id="briefcaseGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style={{ stopColor: '#10b981', stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: '#059669', stopOpacity: 1 }} />
                      </linearGradient>
                      <linearGradient id="handleGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" style={{ stopColor: '#34d399', stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: '#10b981', stopOpacity: 1 }} />
                      </linearGradient>
                    </defs>
                    {/* Handle */}
                    <path d="M35 35 Q35 25, 50 25 Q65 25, 65 35" stroke="url(#handleGrad)" strokeWidth="4" fill="none" strokeLinecap="round"/>
                    {/* Body */}
                    <rect x="25" y="35" width="50" height="35" rx="4" fill="url(#briefcaseGrad)" filter="url(#glow)"/>
                    {/* Lock accent */}
                    <circle cx="50" cy="52" r="5" fill="#d1fae5" opacity="0.9"/>
                    <rect x="48" y="52" width="4" height="8" rx="1" fill="#d1fae5" opacity="0.9"/>
                    {/* Bottom accent */}
                    <rect x="25" y="60" width="50" height="4" fill="#059669" opacity="0.5"/>
                    {/* Success checkmark */}
                    <circle cx="70" cy="25" r="8" fill="#10b981">
                      <animate attributeName="r" values="7;9;7" dur="2s" repeatCount="indefinite"/>
                    </circle>
                    <path d="M66 25 L69 28 L74 22" stroke="white" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                )}
                
                {index === 2 && (
                  <svg width="80" height="80" viewBox="0 0 100 100" style={{ margin: '0 auto' }}>
                    <defs>
                      <linearGradient id="crownGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" style={{ stopColor: '#fbbf24', stopOpacity: 1 }} />
                        <stop offset="50%" style={{ stopColor: '#f59e0b', stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: '#d97706', stopOpacity: 1 }} />
                      </linearGradient>
                      <radialGradient id="gemGrad">
                        <stop offset="0%" style={{ stopColor: '#fef3c7', stopOpacity: 1 }} />
                        <stop offset="100%" style={{ stopColor: '#fbbf24', stopOpacity: 1 }} />
                      </radialGradient>
                    </defs>
                    {/* Crown base */}
                    <path d="M25 45 L75 45 L70 70 L30 70 Z" fill="url(#crownGrad)" filter="url(#glow)"/>
                    {/* Crown points */}
                    <path d="M25 45 L30 25 L35 45 Z" fill="url(#crownGrad)"/>
                    <path d="M40 45 L50 20 L60 45 Z" fill="url(#crownGrad)"/>
                    <path d="M65 45 L70 25 L75 45 Z" fill="url(#crownGrad)"/>
                    {/* Gems on points */}
                    <circle cx="30" cy="28" r="3" fill="url(#gemGrad)">
                      <animate attributeName="opacity" values="0.7;1;0.7" dur="1.5s" repeatCount="indefinite"/>
                    </circle>
                    <circle cx="50" cy="23" r="4" fill="url(#gemGrad)">
                      <animate attributeName="opacity" values="1;0.7;1" dur="1.5s" repeatCount="indefinite"/>
                    </circle>
                    <circle cx="70" cy="28" r="3" fill="url(#gemGrad)">
                      <animate attributeName="opacity" values="0.7;1;0.7" dur="1.5s" repeatCount="indefinite"/>
                    </circle>
                    {/* Base band */}
                    <rect x="28" y="65" width="44" height="6" rx="2" fill="#d97706"/>
                    {/* Decorative diamonds on band */}
                    <circle cx="38" cy="68" r="2" fill="#fef3c7"/>
                    <circle cx="50" cy="68" r="2" fill="#fef3c7"/>
                    <circle cx="62" cy="68" r="2" fill="#fef3c7"/>
                    {/* Sparkles */}
                    <g opacity="0.8">
                      <path d="M20 35 L22 37 L20 39 L18 37 Z" fill="#fbbf24">
                        <animate attributeName="opacity" values="0;1;0" dur="2s" repeatCount="indefinite"/>
                      </path>
                      <path d="M80 40 L82 42 L80 44 L78 42 Z" fill="#fbbf24">
                        <animate attributeName="opacity" values="1;0;1" dur="2.5s" repeatCount="indefinite"/>
                      </path>
                      <path d="M85 25 L86 26 L85 27 L84 26 Z" fill="#fbbf24">
                        <animate attributeName="opacity" values="0.5;1;0.5" dur="3s" repeatCount="indefinite"/>
                      </path>
                    </g>
                  </svg>
                )}
              </div>

              <h3 style={{
                fontSize: '26px',
                fontWeight: 800,
                color: 'white',
                marginBottom: '8px',
                letterSpacing: '-0.5px'
              }}>
                {plan.name}
              </h3>

              <div style={{
                fontSize: '15px',
                color: 'rgba(255, 255, 255, 0.7)',
                marginBottom: '20px',
                fontWeight: 600
              }}>
                {plan.duration}
              </div>

              <div style={{
                fontSize: '48px',
                fontWeight: 900,
                color: plan.color,
                marginBottom: '8px',
                letterSpacing: '-2px'
              }}>
                {plan.price}
              </div>

              {index > 0 && (
                <div style={{
                  fontSize: '14px',
                  color: '#9ca3af',
                  marginBottom: '24px'
                }}>
                  soit {index === 1 ? '250' : '210'} TND/mois
                </div>
              )}

              <p style={{
                fontSize: '15px',
                color: 'rgba(255, 255, 255, 0.8)',
                marginBottom: '28px',
                minHeight: '48px',
                lineHeight: '1.6',
                fontWeight: 500
              }}>
                {plan.description}
              </p>

              {/* Features list */}
              <div style={{
                textAlign: 'left',
                marginBottom: '28px',
                padding: '20px',
                background: index === 2 
                  ? 'rgba(255, 117, 31, 0.1)' 
                  : 'rgba(255, 255, 255, 0.05)',
                borderRadius: '12px',
                border: '1px solid rgba(255, 117, 31, 0.15)'
              }}>
                {[
                  '✓ Gestion complète des stocks',
                  '✓ Suivi des ventes en temps réel',
                  '✓ Gestion des crédits clients',
                  '✓ Statistiques détaillées',
                  index > 0 ? '✓ Support prioritaire' : '✓ Support par email'
                ].map((feature, i) => (
                  <div key={i} style={{
                    fontSize: '13px',
                    color: 'rgba(255, 255, 255, 0.9)',
                    marginBottom: '8px',
                    fontWeight: 600
                  }}>
                    {feature}
                  </div>
                ))}
              </div>

              <button
                onClick={() => handleRequestSubscription(plan.type)}
                disabled={loading}
                style={{
                  width: '100%',
                  padding: '16px',
                  background: loading ? '#d1d5db' : 
                    index === 2 
                      ? 'linear-gradient(135deg, #f59e0b, #d97706)' 
                      : `linear-gradient(135deg, ${plan.color}, ${plan.color}dd)`,
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontSize: '17px',
                  fontWeight: 800,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  transition: 'all 0.3s',
                  letterSpacing: '0.3px',
                  boxShadow: loading ? 'none' : `0 8px 16px ${plan.color}40`,
                  textTransform: 'uppercase'
                }}
                onMouseOver={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = `0 12px 24px ${plan.color}60`
                  }
                }}
                onMouseOut={(e) => {
                  if (!loading) {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = `0 8px 16px ${plan.color}40`
                  }
                }}
              >
                {loading ? '⏳ Envoi...' : index === 0 ? '🎯 Essayer Gratuitement' : '🚀 Choisir ce Plan'}
              </button>
            </div>
          ))}
        </div>

        {/* Trust section */}
        <div style={{
          background: 'rgba(255, 117, 31, 0.1)',
          border: '1px solid rgba(255, 117, 31, 0.3)',
          borderRadius: '16px',
          padding: '24px',
          marginBottom: '32px',
          textAlign: 'center'
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '48px', flexWrap: 'wrap' }}>
            <div>
              <div style={{ marginBottom: '8px' }}>
                <svg width="48" height="48" viewBox="0 0 24 24" style={{ margin: '0 auto' }}>
                  <circle cx="12" cy="12" r="10" fill="#10b981" opacity="0.2"/>
                  <path d="M16 8 L10 14 L8 12" stroke="#10b981" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M12 2 C12 2, 20 6, 20 12 C20 18, 12 22, 12 22 C12 22, 4 18, 4 12 C4 6, 12 2, 12 2" stroke="#10b981" strokeWidth="1.5" fill="none"/>
                </svg>
              </div>
              <div style={{ fontSize: '32px', fontWeight: 800, color: '#ff751f' }}>+500</div>
              <div style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.8)', fontWeight: 600 }}>Clients satisfaits</div>
            </div>
            <div>
              <div style={{ marginBottom: '8px' }}>
                <svg width="48" height="48" viewBox="0 0 24 24" style={{ margin: '0 auto' }}>
                  <circle cx="12" cy="12" r="10" stroke="#10b981" strokeWidth="2" fill="none"/>
                  <path d="M12 6 L12 12 L16 14" stroke="#10b981" strokeWidth="2" strokeLinecap="round"/>
                  <circle cx="12" cy="12" r="2" fill="#10b981">
                    <animate attributeName="r" values="1.5;2.5;1.5" dur="2s" repeatCount="indefinite"/>
                  </circle>
                </svg>
              </div>
              <div style={{ fontSize: '32px', fontWeight: 800, color: '#ff751f' }}>24/7</div>
              <div style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.8)', fontWeight: 600 }}>Support disponible</div>
            </div>
            <div>
              <div style={{ marginBottom: '8px' }}>
                <svg width="48" height="48" viewBox="0 0 24 24" style={{ margin: '0 auto' }}>
                  <path d="M12 2 L15 8 L22 9 L17 14 L18 21 L12 18 L6 21 L7 14 L2 9 L9 8 Z" fill="#10b981" opacity="0.3" stroke="#10b981" strokeWidth="1.5"/>
                  <circle cx="12" cy="12" r="3" fill="#10b981">
                    <animate attributeName="opacity" values="0.5;1;0.5" dur="2s" repeatCount="indefinite"/>
                  </circle>
                </svg>
              </div>
              <div style={{ fontSize: '32px', fontWeight: 800, color: '#ff751f' }}>99.9%</div>
              <div style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.8)', fontWeight: 600 }}>Disponibilité</div>
            </div>
          </div>
        </div>

        {/* Guarantee badge */}
        <div style={{
          textAlign: 'center',
          marginBottom: '24px'
        }}>
          <div style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '12px',
            background: 'rgba(255, 117, 31, 0.1)',
            border: '1px solid rgba(255, 117, 31, 0.3)',
            borderRadius: '50px',
            padding: '12px 24px'
          }}>
            <svg width="32" height="32" viewBox="0 0 24 24">
              <path d="M12 2 C12 2, 20 6, 20 11 C20 16, 12 22, 12 22 C12 22, 4 16, 4 11 C4 6, 12 2, 12 2" fill="#fbbf24" opacity="0.3" stroke="#fbbf24" strokeWidth="2"/>
              <path d="M9 12 L11 14 L15 9" stroke="#fbbf24" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <animate attributeName="stroke-dasharray" values="0,20;20,0" dur="2s" repeatCount="indefinite"/>
              </path>
              <circle cx="12" cy="11" r="1" fill="#fbbf24">
                <animate attributeName="opacity" values="0.5;1;0.5" dur="1.5s" repeatCount="indefinite"/>
              </circle>
            </svg>
            <span style={{ fontSize: '14px', fontWeight: 700, color: 'rgba(255, 255, 255, 0.9)' }}>
              Garantie satisfait ou remboursé pendant 7 jours
            </span>
          </div>
        </div>

        <div style={{
          textAlign: 'center',
          paddingTop: '24px',
          borderTop: '1px solid rgba(255, 117, 31, 0.2)'
        }}>
          <p style={{ fontSize: '13px', color: 'rgba(255, 255, 255, 0.6)', marginBottom: '16px' }}>
            Besoin d'aide pour choisir ?{' '}
            <a 
              href="mailto:contact@3otreya.com" 
              style={{ 
                color: '#ff751f', 
                textDecoration: 'none', 
                fontWeight: 600 
              }}
            >
              Contactez-nous
            </a>
          </p>
          <button
            onClick={handleLogout}
            style={{
              padding: '12px 28px',
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              border: 'none',
              borderRadius: '10px',
              color: 'white',
              fontSize: '14px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.3s',
              boxShadow: '0 4px 12px rgba(239, 68, 68, 0.3)'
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
            🚪 Se Déconnecter
          </button>
        </div>
      </div>
    </div>
  )
}
