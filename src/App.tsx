import { Route, Routes, NavLink, useLocation } from 'react-router-dom'
import ProductsPage from './pages/ProductsPage'
import SalesPage2 from './pages/SalesPage2'
import CashManagementPage from './pages/CashManagementPage'
import CreditsPage from './pages/CreditsPage'
import StockPage from './pages/StockPage'
import HistoryStatsPage from './pages/HistoryStatsPage'
import InventoryPage from './pages/InventoryPage'
import YouTubePage from './pages/YouTubePage'
import PurchasesPage from './pages/PurchasesPage'
import RegisterPage from './pages/RegisterPage'
import { useStore, selectors } from './store/useStore'
import { ToastProvider } from './components/Toast'
import SettingsPage from './pages/SettingsPage'
import FloatingYouTubePlayer from './components/FloatingYouTubePlayer'
import AuthGuard from './components/AuthGuard'
import ExpirationGuard from './components/ExpirationGuard'
import SmoothScroll from './components/SmoothScroll'
import logoImage from './assets/3otreyti_logo.png'
import youtubeLogo from './assets/youtube_logo.png'

export default function App() {
  const location = useLocation()
  const isPublicRoute = location.pathname === '/register'
  
  const lowStockCount = useStore(s => selectors.lowStock(s as any).length)
  const currentVideo = useStore(s => s.currentYouTubeVideo)
  const currentUser = useStore(s => s.currentUser)
  const logout = useStore(s => s.logout)
  
  // Si route publique, afficher uniquement cette route
  if (isPublicRoute) {
    return (
      <ToastProvider>
        <SmoothScroll />
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
        </Routes>
      </ToastProvider>
    )
  }
  
  // Sinon, afficher l'app protégée
  return (
    <ToastProvider>
      <AuthGuard>
        <ExpirationGuard>
          <SmoothScroll />
          <div className="app-root">
          <header className="app-header">
            <div className="brand">
              <img src={logoImage} alt="3otreyti" style={{ height: '50px', width: 'auto' }} />
            </div>
            <nav className="nav" style={{ display: 'flex', alignItems: 'center', gap: '0', flex: 1 }}>
              <NavLink to="/" end className={({isActive}) => isActive ? 'active' : ''}>
                Produits {lowStockCount > 0 && <span className="badge warn" style={{marginLeft:6}}>Stock faible</span>}
              </NavLink>
              <NavLink to="/gestion-caisse" className={({isActive}) => isActive ? 'active' : ''}>
                Gestion Caisse
              </NavLink>
              <NavLink to="/ventes2" className={({isActive}) => isActive ? 'active' : ''}>Ventes</NavLink>
              <NavLink to="/credits" className={({isActive}) => isActive ? 'active' : ''}>
                Crédits
              </NavLink>
              <NavLink to="/achats" className={({isActive}) => isActive ? 'active' : ''}>Achats</NavLink>
              <NavLink to="/stock" className={({isActive}) => isActive ? 'active' : ''}>Stock</NavLink>
              <NavLink to="/inventaire" className={({isActive}) => isActive ? 'active' : ''}>Inventaire</NavLink>
              <NavLink to="/historique" className={({isActive}) => isActive ? 'active' : ''}>Historique & Statistiques</NavLink>
              <NavLink to="/youtube" className={({isActive}) => isActive ? 'active' : ''}>
                YouTube {currentVideo && (
                  <img 
                    src={youtubeLogo} 
                    alt="Playing" 
                    style={{
                      height: '24px',
                      marginLeft: '6px',
                      verticalAlign: 'middle',
                      animation: 'pulse 2s ease-in-out infinite'
                    }}
                  />
                )}
              </NavLink>
              <NavLink to="/parametres" className={({isActive}) => isActive ? 'active' : ''}>Paramètres</NavLink>
              
              {/* User Menu - Inside Nav */}
              <div style={{ 
                marginLeft: 'auto',
                display: 'flex', 
                alignItems: 'center', 
                gap: '8px',
                padding: '0 12px',
                flexShrink: 0,
                whiteSpace: 'nowrap'
              }}>
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 10px',
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderRadius: '6px',
                  border: '1px solid rgba(255, 117, 31, 0.3)',
                  flexShrink: 0
                }}>
                  <div style={{
                    width: '24px',
                    height: '24px',
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #ff751f, #e66510)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    fontWeight: 'bold',
                    color: 'white',
                    boxShadow: '0 2px 8px rgba(255, 117, 31, 0.4)',
                    flexShrink: 0
                  }}>
                    {currentUser?.charAt(0).toUpperCase()}
                  </div>
                  <span style={{ 
                    fontSize: '12px', 
                    color: 'black',
                    fontWeight: 600,
                    whiteSpace: 'nowrap'
                  }}>
                    {currentUser}
                  </span>
                </div>
                <button 
                  onClick={logout}
                  style={{
                    padding: '6px 12px',
                    background: 'transparent',
                    border: '1px solid rgba(239, 68, 68, 0.6)',
                    borderRadius: '6px',
                    color: '#ef4444',
                    cursor: 'pointer',
                    fontSize: '11px',
                    fontWeight: 600,
                    transition: 'all 0.2s',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    flexShrink: 0,
                    whiteSpace: 'nowrap'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.background = 'rgba(239, 68, 68, 0.1)'
                    e.currentTarget.style.borderColor = '#ef4444'
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.background = 'transparent'
                    e.currentTarget.style.borderColor = 'rgba(239, 68, 68, 0.6)'
                  }}
                >
                  <span style={{ fontSize: '14px' }}>🚪</span>
                  Déconnexion
                </button>
              </div>
            </nav>
          </header>

        <main className="container">
          <Routes>
            <Route path="/" element={<ProductsPage />} />
            <Route path="/gestion-caisse" element={<CashManagementPage />} />
            <Route path="/credits" element={<CreditsPage />} />
            <Route path="/ventes2" element={<SalesPage2 />} />
            <Route path="/achats" element={<PurchasesPage />} />
            <Route path="/stock" element={<StockPage />} />
            <Route path="/inventaire" element={<InventoryPage />} />
            <Route path="/historique" element={<HistoryStatsPage />} />
            <Route path="/youtube" element={<YouTubePage />} />
            <Route path="/parametres" element={<SettingsPage />} />
          </Routes>
        </main>

        <footer className="app-footer">
          <small>© {new Date().getFullYear()} Developed by Zayet Imed</small>
        </footer>
        
        <FloatingYouTubePlayer />
      </div>
        </ExpirationGuard>
      </AuthGuard>
    </ToastProvider>
  )
}
