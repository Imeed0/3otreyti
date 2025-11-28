import { useState, useEffect, useRef } from 'react'
import { useStore } from '../store/useStore'
import { signIn } from '../services/auth.service'
import logo from '../assets/3otreyti_logo.png'

export default function LoginPage() {
  const { login } = useStore()
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [shake, setShake] = useState(false)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  // Animation de particules en arrière-plan
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const ctx = canvas.getContext('2d')
    if (!ctx) return

    canvas.width = window.innerWidth
    canvas.height = window.innerHeight

    const particles: Array<{
      x: number
      y: number
      size: number
      speedX: number
      speedY: number
      opacity: number
    }> = []

    // Créer des particules
    for (let i = 0; i < 50; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 3 + 1,
        speedX: (Math.random() - 0.5) * 0.5,
        speedY: (Math.random() - 0.5) * 0.5,
        opacity: Math.random() * 0.5 + 0.2
      })
    }

    let animationFrameId: number

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height)

      // Dessiner les particules
      particles.forEach((particle, index) => {
        ctx.beginPath()
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
        ctx.fillStyle = `rgba(255, 117, 31, ${particle.opacity})`
        ctx.fill()

        // Mouvement
        particle.x += particle.speedX
        particle.y += particle.speedY

        // Rebond sur les bords
        if (particle.x < 0 || particle.x > canvas.width) particle.speedX *= -1
        if (particle.y < 0 || particle.y > canvas.height) particle.speedY *= -1

        // Connexions entre particules proches
        particles.slice(index + 1).forEach(otherParticle => {
          const dx = particle.x - otherParticle.x
          const dy = particle.y - otherParticle.y
          const distance = Math.sqrt(dx * dx + dy * dy)

          if (distance < 100) {
            ctx.beginPath()
            ctx.strokeStyle = `rgba(255, 117, 31, ${0.1 * (1 - distance / 100)})`
            ctx.lineWidth = 1
            ctx.moveTo(particle.x, particle.y)
            ctx.lineTo(otherParticle.x, otherParticle.y)
            ctx.stroke()
          }
        })
      })

      animationFrameId = requestAnimationFrame(animate)
    }

    animate()

    const handleResize = () => {
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
    }

    window.addEventListener('resize', handleResize)

    return () => {
      cancelAnimationFrame(animationFrameId)
      window.removeEventListener('resize', handleResize)
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setIsLoading(true)

    try {
      // Connexion via Supabase
      const result = await signIn(username.trim(), password)
      
      // Stocker les infos utilisateur dans Zustand
      login(result.profile.full_name)
      
      // Stocker les métadonnées supplémentaires dans localStorage
      localStorage.setItem('supabase_user', JSON.stringify({
        id: result.user.id,
        email: result.user.email,
        fullName: result.profile.full_name,
        role: result.profile.role,
        tenantId: result.profile.tenant_id,
        tenantName: result.profile.tenant.name
      }))
      
    } catch (err: any) {
      console.error('Erreur connexion:', err)
      
      // Messages d'erreur personnalisés
      let errorMessage = 'Erreur lors de la connexion'
      
      if (err.message.includes('Invalid login credentials')) {
        errorMessage = 'Email ou mot de passe incorrect'
      } else if (err.message.includes('Email not confirmed')) {
        errorMessage = 'Veuillez confirmer votre email'
      } else if (err.message.includes('Compte désactivé')) {
        errorMessage = 'Votre compte a été désactivé'
      } else if (err.message.includes('Abonnement expiré')) {
        errorMessage = 'Votre abonnement a expiré. Contactez l\'administrateur.'
      } else if (err.message) {
        errorMessage = err.message
      }
      
      setError(errorMessage)
      setShake(true)
      setTimeout(() => setShake(false), 500)
      setIsLoading(false)
    }
  }

  return (
    <div style={{
      height: '100vh',
      width: '100vw',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Canvas pour animation de particules */}
      <canvas 
        ref={canvasRef}
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 0
        }}
      />

      {/* Cercles animés en arrière-plan */}
      <div style={{
        position: 'absolute',
        top: '10%',
        left: '10%',
        width: '300px',
        height: '300px',
        background: 'radial-gradient(circle, rgba(255, 117, 31, 0.15), transparent)',
        borderRadius: '50%',
        animation: 'float 6s ease-in-out infinite',
        zIndex: 0
      }} />
      <div style={{
        position: 'absolute',
        bottom: '10%',
        right: '10%',
        width: '400px',
        height: '400px',
        background: 'radial-gradient(circle, rgba(230, 101, 16, 0.1), transparent)',
        borderRadius: '50%',
        animation: 'float 8s ease-in-out infinite reverse',
        zIndex: 0
      }} />

      <style>{`
        @keyframes float {
          0%, 100% { transform: translate(0, 0) scale(1); }
          50% { transform: translate(30px, -30px) scale(1.1); }
        }

        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          10%, 30%, 50%, 70%, 90% { transform: translateX(-10px); }
          20%, 40%, 60%, 80% { transform: translateX(10px); }
        }

        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes glow {
          0%, 100% { box-shadow: 0 0 5px rgba(255, 117, 31, 0.5), 0 0 10px rgba(255, 117, 31, 0.3); }
          50% { box-shadow: 0 0 20px rgba(255, 117, 31, 0.8), 0 0 30px rgba(255, 117, 31, 0.5); }
        }

        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.05); }
        }

        @keyframes fadeInScale {
          from {
            opacity: 0;
            transform: scale(0.9);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
      `}</style>

      <div 
        className="card" 
        style={{
          width: '100%',
          maxWidth: 420,
          padding: '40px',
          background: 'rgba(26, 26, 46, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 117, 31, 0.2)',
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.5), 0 0 50px rgba(255, 117, 31, 0.1)',
          position: 'relative',
          zIndex: 1,
          animation: shake ? 'shake 0.5s' : 'slideUp 0.6s ease-out',
          borderRadius: '20px'
        }}
      >
        {/* Logo/Titre */}
        <div style={{ 
          textAlign: 'center', 
          marginBottom: '24px',
          animation: 'fadeInScale 0.8s ease-out 0.2s both'
        }}>
          <div style={{
            width: '70px',
            height: '70px',
            margin: '0 auto 15px',
            background: 'linear-gradient(135deg, #f3f3f3ff, #cfbeb3ff)',
            borderRadius: '16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'glow 2s ease-in-out infinite',
            boxShadow: '0 8px 25px rgba(255, 117, 31, 0.4)',
            padding: '8px',
            overflow: 'hidden'
          }}>
            <img 
              src={logo} 
              alt="3otreya Logo" 
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain'
              }}
            />
          </div>
          <h1 style={{
            fontSize: '20px',
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #ff751f, #ffa559)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '4px',
            letterSpacing: '1px'
          }}>
            3OTREYA
          </h1>
          <p style={{ 
            fontSize: '11px',
            color: 'rgba(255, 255, 255, 0.6)',
            fontWeight: 500,
            letterSpacing: '1.5px',
            textTransform: 'uppercase'
          }}>
            Mte3i ngeriha wa7di !!  
          </p>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit} style={{ animation: 'fadeInScale 0.8s ease-out 0.4s both' }}>
          <div className="form-row" style={{ marginBottom: '16px' }}>
            <label style={{ 
              color: 'rgba(255, 255, 255, 0.9)', 
              fontWeight: 600,
              marginBottom: '6px',
              display: 'block',
              fontSize: '13px'
            }}>
              📧 Email
            </label>
            <input
              type="email"
              value={username}
              onChange={e => setUsername(e.target.value)}
              placeholder="votre@email.com"
              autoFocus
              required
              disabled={isLoading}
              style={{ 
                fontSize: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '2px solid rgba(255, 117, 31, 0.3)',
                color: 'white',
                padding: '11px 13px',
                borderRadius: '10px',
                transition: 'all 0.3s ease',
                outline: 'none',
                width: '100%'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'rgba(255, 117, 31, 0.8)'
                e.target.style.background = 'rgba(255, 255, 255, 0.08)'
                e.target.style.transform = 'translateY(-2px)'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(255, 117, 31, 0.3)'
                e.target.style.background = 'rgba(255, 255, 255, 0.05)'
                e.target.style.transform = 'translateY(0)'
              }}
            />
          </div>

          <div className="form-row" style={{ marginBottom: '16px' }}>
            <label style={{ 
              color: 'rgba(255, 255, 255, 0.9)', 
              fontWeight: 600,
              marginBottom: '6px',
              display: 'block',
              fontSize: '13px'
            }}>
              🔒 Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              disabled={isLoading}
              style={{ 
                fontSize: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '2px solid rgba(255, 117, 31, 0.3)',
                color: 'white',
                padding: '11px 13px',
                borderRadius: '10px',
                transition: 'all 0.3s ease',
                outline: 'none',
                width: '100%'
              }}
              onFocus={(e) => {
                e.target.style.borderColor = 'rgba(255, 117, 31, 0.8)'
                e.target.style.background = 'rgba(255, 255, 255, 0.08)'
                e.target.style.transform = 'translateY(-2px)'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = 'rgba(255, 117, 31, 0.3)'
                e.target.style.background = 'rgba(255, 255, 255, 0.05)'
                e.target.style.transform = 'translateY(0)'
              }}
            />
          </div>

          {error && (
            <div 
              style={{
                background: 'rgba(239, 68, 68, 0.1)',
                border: '2px solid rgba(239, 68, 68, 0.5)',
                color: '#fca5a5',
                padding: '10px 12px',
                borderRadius: '10px',
                marginBottom: '14px',
                fontSize: '12px',
                fontWeight: 500,
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                animation: 'shake 0.5s, fadeInScale 0.3s'
              }}
            >
              <span style={{ fontSize: '16px' }}>⚠️</span>
              <span>{error}</span>
            </div>
          )}

          <button 
            type="submit" 
            style={{
              width: '100%',
              padding: '13px',
              fontSize: '15px',
              fontWeight: 700,
              background: isLoading 
                ? 'linear-gradient(135deg, #6b7280, #4b5563)' 
                : 'linear-gradient(135deg, #ff751f, #e66510)',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              border: 'none',
              borderRadius: '10px',
              color: 'white',
              letterSpacing: '0.5px',
              boxShadow: isLoading 
                ? 'none' 
                : '0 8px 25px rgba(255, 117, 31, 0.4)',
              transition: 'all 0.3s ease'
            }}
            disabled={isLoading}
            onMouseEnter={(e) => {
              if (!isLoading) {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 12px 35px rgba(255, 117, 31, 0.6)'
              }
            }}
            onMouseLeave={(e) => {
              if (!isLoading) {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 8px 25px rgba(255, 117, 31, 0.4)'
              }
            }}
          >
            {isLoading ? (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <span style={{ animation: 'pulse 1s infinite' }}>🔐</span>
                Connexion...
              </span>
            ) : (
              <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                <span>🔓</span>
                Se connecter
              </span>
            )}
          </button>
        </form>

        {/* Footer */}
        <div style={{
          marginTop: '20px',
          paddingTop: '16px',
          borderTop: '1px solid rgba(255, 117, 31, 0.2)',
          textAlign: 'center',
          fontSize: '11px',
          color: 'rgba(255, 255, 255, 0.5)',
          animation: 'fadeInScale 0.8s ease-out 0.6s both'
        }}>
          <p style={{ margin: 0, marginBottom: '8px' }}>
            <a 
              href="/register"
              style={{
                color: '#ff751f',
                textDecoration: 'none',
                fontWeight: 600,
                fontSize: '12px'
              }}
            >
              Pas encore de compte ? Créer un compte →
            </a>
          </p>
          <p style={{ margin: 0, fontWeight: 500 }}>
            © 2025 by <span style={{ 
              color: '#ff751f',
              fontWeight: 700
            }}>Zayet Imed</span>
          </p>
          <div style={{
            marginTop: '8px',
            display: 'flex',
            justifyContent: 'center',
            gap: '6px',
            fontSize: '18px'
          }}>
            <span style={{ opacity: 0.6, transition: 'all 0.3s', cursor: 'pointer' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '1'
                e.currentTarget.style.transform = 'scale(1.15) rotate(10deg)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '0.6'
                e.currentTarget.style.transform = 'scale(1) rotate(0deg)'
              }}
            >🔐</span>
            <span style={{ opacity: 0.6, transition: 'all 0.3s', cursor: 'pointer' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '1'
                e.currentTarget.style.transform = 'scale(1.15) rotate(-10deg)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '0.6'
                e.currentTarget.style.transform = 'scale(1) rotate(0deg)'
              }}
            >🛡️</span>
            <span style={{ opacity: 0.6, transition: 'all 0.3s', cursor: 'pointer' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.opacity = '1'
                e.currentTarget.style.transform = 'scale(1.15) rotate(10deg)'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.opacity = '0.6'
                e.currentTarget.style.transform = 'scale(1) rotate(0deg)'
              }}
            >⚡</span>
          </div>
        </div>
      </div>
    </div>
  )
}
