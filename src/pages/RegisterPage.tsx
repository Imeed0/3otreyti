import { useState } from 'react'
import { signUp } from '../services/auth.service'
import { useToast } from '../components/Toast'
import logo from '../assets/3otreyti_logo.png'

export default function RegisterPage() {
  const { push } = useToast()
  const [formData, setFormData] = useState({
    tenantName: '',
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    phone: '',
    subdomain: ''
  })
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    setError('')
    
    // Auto-générer subdomain basé sur le nom du magasin
    if (field === 'tenantName' && !formData.subdomain) {
      const subdomain = value
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') // Enlever accents
        .replace(/[^a-z0-9]/g, '-') // Remplacer chars spéciaux par -
        .replace(/-+/g, '-') // Enlever - multiples
        .replace(/^-|-$/g, '') // Enlever - au début/fin
      setFormData(prev => ({ ...prev, subdomain }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    // Validation
    if (formData.password !== formData.confirmPassword) {
      setError('Les mots de passe ne correspondent pas')
      return
    }

    if (formData.password.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères')
      return
    }

    setIsLoading(true)

    try {
      await signUp({
        tenantName: formData.tenantName,
        email: formData.email,
        password: formData.password,
        fullName: formData.fullName,
        phone: formData.phone || undefined,
        subdomain: formData.subdomain || undefined
      })

      push('success', '✅ Inscription réussie ! Vérifiez votre email pour confirmer votre compte.')
      
      // Rediriger vers login après 3 secondes
      setTimeout(() => {
        window.location.href = '/login'
      }, 3000)

    } catch (err: any) {
      console.error('Erreur inscription:', err)
      
      let errorMessage = 'Erreur lors de l\'inscription'
      
      if (err.message.includes('already registered')) {
        errorMessage = 'Cet email est déjà utilisé'
      } else if (err.message.includes('Invalid email')) {
        errorMessage = 'Email invalide'
      } else if (err.message) {
        errorMessage = err.message
      }
      
      setError(errorMessage)
      setIsLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: '100vh',
      width: '100vw',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'linear-gradient(135deg, #1a1a2e 0%, #0f0f1e 100%)',
      padding: '20px'
    }}>
      <div 
        className="card" 
        style={{
          width: '100%',
          maxWidth: 500,
          padding: '40px',
          background: 'rgba(26, 26, 46, 0.95)',
          backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255, 117, 31, 0.2)',
          boxShadow: '0 30px 80px rgba(0, 0, 0, 0.5)',
          borderRadius: '20px'
        }}
      >
        {/* Logo/Titre */}
        <div style={{ textAlign: 'center', marginBottom: '30px' }}>
          <div style={{
            width: '60px',
            height: '60px',
            margin: '0 auto 12px',
            background: 'linear-gradient(135deg, #f3f3f3ff, #cfbeb3ff)',
            borderRadius: '14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '6px'
          }}>
            <img 
              src={logo} 
              alt="3otreya Logo" 
              style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          </div>
          <h1 style={{
            fontSize: '24px',
            fontWeight: 'bold',
            background: 'linear-gradient(135deg, #ff751f, #ffa559)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            marginBottom: '6px'
          }}>
            Créer votre épicerie
          </h1>
          <p style={{ 
            fontSize: '13px',
            color: 'rgba(255, 255, 255, 0.6)',
            fontWeight: 500
          }}>
            Commencez à gérer votre magasin en quelques minutes
          </p>
        </div>

        {/* Formulaire */}
        <form onSubmit={handleSubmit}>
          <div className="form-row" style={{ marginBottom: '14px' }}>
            <label style={{ 
              color: 'rgba(255, 255, 255, 0.9)', 
              fontWeight: 600,
              marginBottom: '5px',
              display: 'block',
              fontSize: '12px'
            }}>
              🏪 Nom du magasin *
            </label>
            <input
              type="text"
              value={formData.tenantName}
              onChange={e => handleChange('tenantName', e.target.value)}
              placeholder="Ex: 3otreya de Imed"
              required
              disabled={isLoading}
              style={{ 
                fontSize: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '2px solid rgba(255, 117, 31, 0.3)',
                color: 'white',
                padding: '10px 12px',
                borderRadius: '8px',
                width: '100%'
              }}
            />
          </div>

          <div className="form-row" style={{ marginBottom: '14px' }}>
            <label style={{ 
              color: 'rgba(255, 255, 255, 0.9)', 
              fontWeight: 600,
              marginBottom: '5px',
              display: 'block',
              fontSize: '12px'
            }}>
              👤 Votre nom complet *
            </label>
            <input
              type="text"
              value={formData.fullName}
              onChange={e => handleChange('fullName', e.target.value)}
              placeholder="Ex: Imed Zayet"
              required
              disabled={isLoading}
              style={{ 
                fontSize: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '2px solid rgba(255, 117, 31, 0.3)',
                color: 'white',
                padding: '10px 12px',
                borderRadius: '8px',
                width: '100%'
              }}
            />
          </div>

          <div className="form-row" style={{ marginBottom: '14px' }}>
            <label style={{ 
              color: 'rgba(255, 255, 255, 0.9)', 
              fontWeight: 600,
              marginBottom: '5px',
              display: 'block',
              fontSize: '12px'
            }}>
              📧 Email *
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={e => handleChange('email', e.target.value)}
              placeholder="votre@email.com"
              required
              disabled={isLoading}
              style={{ 
                fontSize: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '2px solid rgba(255, 117, 31, 0.3)',
                color: 'white',
                padding: '10px 12px',
                borderRadius: '8px',
                width: '100%'
              }}
            />
          </div>

          <div className="form-row" style={{ marginBottom: '14px' }}>
            <label style={{ 
              color: 'rgba(255, 255, 255, 0.9)', 
              fontWeight: 600,
              marginBottom: '5px',
              display: 'block',
              fontSize: '12px'
            }}>
              📱 Téléphone (optionnel)
            </label>
            <input
              type="tel"
              value={formData.phone}
              onChange={e => handleChange('phone', e.target.value)}
              placeholder="+216 XX XXX XXX"
              disabled={isLoading}
              style={{ 
                fontSize: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '2px solid rgba(255, 117, 31, 0.3)',
                color: 'white',
                padding: '10px 12px',
                borderRadius: '8px',
                width: '100%'
              }}
            />
          </div>

          <div className="form-row" style={{ marginBottom: '14px' }}>
            <label style={{ 
              color: 'rgba(255, 255, 255, 0.9)', 
              fontWeight: 600,
              marginBottom: '5px',
              display: 'block',
              fontSize: '12px'
            }}>
              🔒 Mot de passe *
            </label>
            <input
              type="password"
              value={formData.password}
              onChange={e => handleChange('password', e.target.value)}
              placeholder="Minimum 6 caractères"
              required
              disabled={isLoading}
              style={{ 
                fontSize: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '2px solid rgba(255, 117, 31, 0.3)',
                color: 'white',
                padding: '10px 12px',
                borderRadius: '8px',
                width: '100%'
              }}
            />
          </div>

          <div className="form-row" style={{ marginBottom: '20px' }}>
            <label style={{ 
              color: 'rgba(255, 255, 255, 0.9)', 
              fontWeight: 600,
              marginBottom: '5px',
              display: 'block',
              fontSize: '12px'
            }}>
              🔒 Confirmer le mot de passe *
            </label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={e => handleChange('confirmPassword', e.target.value)}
              placeholder="Répétez le mot de passe"
              required
              disabled={isLoading}
              style={{ 
                fontSize: '14px',
                background: 'rgba(255, 255, 255, 0.05)',
                border: '2px solid rgba(255, 117, 31, 0.3)',
                color: 'white',
                padding: '10px 12px',
                borderRadius: '8px',
                width: '100%'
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
                borderRadius: '8px',
                marginBottom: '16px',
                fontSize: '12px',
                fontWeight: 500
              }}
            >
              ⚠️ {error}
            </div>
          )}

          <button 
            type="submit" 
            style={{
              width: '100%',
              padding: '12px',
              fontSize: '15px',
              fontWeight: 700,
              background: isLoading 
                ? 'linear-gradient(135deg, #6b7280, #4b5563)' 
                : 'linear-gradient(135deg, #ff751f, #e66510)',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              border: 'none',
              borderRadius: '10px',
              color: 'white',
              boxShadow: isLoading ? 'none' : '0 8px 25px rgba(255, 117, 31, 0.4)',
              marginBottom: '16px'
            }}
            disabled={isLoading}
          >
            {isLoading ? '⏳ Création en cours...' : '✨ Créer mon compte'}
          </button>

          <div style={{ textAlign: 'center' }}>
            <a 
              href="/login"
              style={{
                color: '#ff751f',
                fontSize: '13px',
                textDecoration: 'none',
                fontWeight: 600
              }}
            >
              ← Retour à la connexion
            </a>
          </div>
        </form>
      </div>
    </div>
  )
}
