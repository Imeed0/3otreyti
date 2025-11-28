import { useState, useMemo } from 'react'
import { useCashSessions } from '../hooks/useCashSessions'
import { useSales } from '../hooks/useSales'
import { usePurchases } from '../hooks/usePurchases'
import { usePurchasePaymentLogs } from '../hooks/usePurchasePaymentLogs'
import { currency } from '../utils/format'

export default function CashManagementPage() {
  const { sessions, activeSession, loading: loadingSessions, openSession, closeSession } = useCashSessions()
  const { sales, loading: loadingSales } = useSales()
  const { purchases, loading: loadingPurchases } = usePurchases()
  const { paymentLogs, loading: loadingLogs } = usePurchasePaymentLogs()
  
  const [openingBalance, setOpeningBalance] = useState(0)
  const [actualCash, setActualCash] = useState(0)
  const [closingNotes, setClosingNotes] = useState('')
  const [showOpenModal, setShowOpenModal] = useState(false)
  const [showCloseModal, setShowCloseModal] = useState(false)

  const isLoading = loadingSessions || loadingSales || loadingPurchases || loadingLogs

  // Ventes de la session active
  const sessionSales = useMemo(() => {
    if (!activeSession) return []
    return sales.filter(sale => 
      new Date(sale.date) >= new Date(activeSession.opening_date)
    )
  }, [sales, activeSession])

  // Achats de la session active (sorties d'argent)
  const sessionPurchases = useMemo(() => {
    if (!activeSession) return []
    return purchases.filter(purchase => 
      new Date(purchase.date) >= new Date(activeSession.opening_date)
    )
  }, [purchases, activeSession])

  // Paiements de crédits de la session active (entrées d'argent)
  const sessionCreditPayments = useMemo(() => {
    if (!activeSession) return []
    
    // Récupérer tous les paiements de crédits depuis la base
    // On va utiliser les sales qui ont des credit_payments
    const payments: any[] = []
    
    sales.forEach(sale => {
      if (sale.credit_payments && Array.isArray(sale.credit_payments)) {
        sale.credit_payments.forEach((payment: any) => {
          // Ne compter que les paiements faits pendant cette session
          if (new Date(payment.date) >= new Date(activeSession.opening_date)) {
            payments.push({
              ...payment,
              sale_id: sale.id
            })
          }
        })
      }
    })
    
    return payments
  }, [sales, activeSession])

  // Paiements aux fournisseurs de la session active (sorties d'argent)
  const sessionPurchasePayments = useMemo(() => {
    if (!activeSession) return []
    
    // Récupérer tous les logs de paiements fournisseurs effectués pendant cette session
    return paymentLogs.filter(log => 
      new Date(log.payment_date) >= new Date(activeSession.opening_date)
    )
  }, [paymentLogs, activeSession])

  // Stats de la session active
  const sessionStats = useMemo(() => {
    const totalSales = sessionSales.reduce((sum, s) => sum + s.total, 0)
    // Entrées en espèces (ventes payées)
    const totalCash = sessionSales.reduce((sum, s) => sum + s.paid_amount, 0)
    
    // Entrées des paiements de crédits clients
    const totalCreditPayments = sessionCreditPayments.reduce((sum, p) => sum + p.amount, 0)
    
    // Sorties en espèces : achats payés pendant la session (paid_amount initial)
    const totalPurchases = sessionPurchases.reduce((sum, p) => sum + p.paid_amount, 0)
    
    // Sorties pour paiements ultérieurs sur anciens achats
    // On ne compte que les paiements sur des achats CRÉÉS AVANT la session
    const sessionPurchaseIds = new Set(sessionPurchases.map(p => p.id))
    const totalPurchasePayments = sessionPurchasePayments
      .filter(log => !sessionPurchaseIds.has(log.purchase_id))
      .reduce((sum, p) => sum + p.amount, 0)
    
    // Arrondir à 3 décimales pour éviter les erreurs d'arrondi
    const expectedCash = Math.round(((activeSession?.opening_balance || 0) + totalCash + totalCreditPayments - totalPurchases - totalPurchasePayments) * 1000) / 1000
    
    return {
      totalSales: Math.round(totalSales * 1000) / 1000,
      totalCash: Math.round(totalCash * 1000) / 1000,
      totalCreditPayments: Math.round(totalCreditPayments * 1000) / 1000,
      totalPurchases: Math.round(totalPurchases * 1000) / 1000,
      totalPurchasePayments: Math.round(totalPurchasePayments * 1000) / 1000,
      expectedCash
    }
  }, [sessionSales, sessionPurchases, sessionCreditPayments, sessionPurchasePayments, activeSession])

  // Ouvrir la caisse
  const openCashRegister = async () => {
    try {
      await openSession(openingBalance)
      setShowOpenModal(false)
      setOpeningBalance(0)
    } catch (err: any) {
      console.error('Erreur ouverture caisse:', err)
      alert(err.message)
    }
  }

  // Fermer la caisse
  const closeCashRegister = async () => {
    if (!activeSession) return

    try {
      await closeSession(
        activeSession.id,
        actualCash,
        sessionStats.expectedCash,
        closingNotes.trim() || undefined
      )
      setShowCloseModal(false)
      setActualCash(0)
      setClosingNotes('')
    } catch (err: any) {
      console.error('Erreur clôture caisse:', err)
      alert(err.message)
    }
  }

  const currency = (n: number) => n.toFixed(3) + ' TND'

  if (isLoading) {
    return (
      <div className="page">
        <div className="page-header">
          <h1>💰 Gestion de Caisse</h1>
        </div>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: '400px',
          flexDirection: 'column',
          gap: '16px'
        }}>
          <div style={{
            width: '48px',
            height: '48px',
            border: '4px solid #e2e8f0',
            borderTopColor: '#10b981',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ color: '#64748b', fontSize: '14px' }}>Chargement des données...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>💰 Gestion de Caisse</h1>
          <p className="page-description">
            Fond de caisse, ouverture et clôture journalière
          </p>
        </div>
        {activeSession ? (
          <button
            className="btn-primary"
            onClick={() => setShowCloseModal(true)}
            style={{ 
              background: 'linear-gradient(135deg, #ef4444, #dc2626)',
              fontSize: '16px',
              fontWeight: 700,
              padding: '14px 28px',
              boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)',
              transition: 'all 0.3s ease',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              color: 'white'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)'
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(239, 68, 68, 0.5)'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = '0 4px 15px rgba(239, 68, 68, 0.4)'
            }}
          >
            🔒 Clôturer la Caisse
          </button>
        ) : (
          <button
            className="btn-primary"
            onClick={() => setShowOpenModal(true)}
            style={{ 
              background: 'linear-gradient(135deg, #10b981, #059669)',
              fontSize: '16px',
              fontWeight: 700,
              padding: '14px 28px',
              boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)',
              transition: 'all 0.3s ease',
              border: 'none',
              borderRadius: '10px',
              cursor: 'pointer',
              color: 'white'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)'
              e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.5)'
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = '0 4px 15px rgba(16, 185, 129, 0.4)'
            }}
          >
            🔓 Ouvrir la Caisse
          </button>
        )}
      </div>

      {/* Session active */}
      {activeSession && (
        <div style={{
          background: 'linear-gradient(135deg, #10b981, #059669)',
          color: 'white',
          padding: '24px',
          borderRadius: '12px',
          marginBottom: '30px',
          boxShadow: '0 4px 20px rgba(16, 185, 129, 0.3)'
        }}>
          <h3 style={{ margin: '0 0 20px 0', fontSize: '20px', fontWeight: 700 }}>
            ✔️ Caisse Ouverte
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
            <div>
              <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: 4 }}>Ouverture</div>
              <div style={{ fontSize: '16px', fontWeight: 600 }}>
                {new Date(activeSession.opening_date).toLocaleString('fr-TN')}
              </div>
              <div style={{ fontSize: '13px', opacity: 0.8, marginTop: 2 }}>
                Par {activeSession.user?.full_name || 'Utilisateur'}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: 4 }}>Fond de caisse</div>
              <div style={{ fontSize: '20px', fontWeight: 700 }}>
                {currency(activeSession.opening_balance)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: 4 }}>Ventes (CA total)</div>
              <div style={{ fontSize: '20px', fontWeight: 700 }}>
                {currency(sessionStats.totalSales)}
              </div>
              <div style={{ fontSize: '11px', opacity: 0.8, marginTop: 2 }}>
                dont {currency(sessionStats.totalCash)} payés
              </div>
            </div>
            <div>
              <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: 4 }}>Espèces attendues</div>
              <div style={{ fontSize: '20px', fontWeight: 700 }}>
                {currency(sessionStats.expectedCash)}
              </div>
            </div>
          </div>

          {/* Détail des mouvements */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(5, 1fr)',
            gap: 15,
            marginTop: 20,
            paddingTop: 20,
            borderTop: '1px solid rgba(255,255,255,0.2)'
          }}>
            <div style={{
              background: 'rgba(255,255,255,0.15)',
              padding: '12px',
              borderRadius: '8px'
            }}>
              <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: 4 }}>💰 Fond initial</div>
              <div style={{ fontSize: '18px', fontWeight: 700 }}>
                {currency(activeSession.opening_balance)}
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.15)',
              padding: '12px',
              borderRadius: '8px'
            }}>
              <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: 4 }}>📈 Ventes</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#d1fae5' }}>
                +{currency(sessionStats.totalCash)}
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.15)',
              padding: '12px',
              borderRadius: '8px'
            }}>
              <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: 4 }}>💳 Remb. crédits clients</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#d1fae5' }}>
                +{currency(sessionStats.totalCreditPayments)}
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.15)',
              padding: '12px',
              borderRadius: '8px'
            }}>
              <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: 4 }}>📉 Achats</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#fecaca' }}>
                -{currency(sessionStats.totalPurchases)}
              </div>
            </div>
            <div style={{
              background: 'rgba(255,255,255,0.15)',
              padding: '12px',
              borderRadius: '8px'
            }}>
              <div style={{ fontSize: '12px', opacity: 0.9, marginBottom: 4 }}>💸 Paiements fournisseurs</div>
              <div style={{ fontSize: '18px', fontWeight: 700, color: '#fecaca' }}>
                -{currency(sessionStats.totalPurchasePayments)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Historique des sessions */}
      <div className="card">
        <h3 style={{ margin: '0 0 20px 0', fontSize: '18px', fontWeight: 700 }}>
          📊 Historique des Sessions
        </h3>

        {sessions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
            <div style={{ fontSize: '48px', marginBottom: 10 }}>💰</div>
            <p>Aucune session enregistrée</p>
            <p style={{ fontSize: '13px' }}>Ouvrez une caisse pour commencer</p>
          </div>
        ) : (
          <div className="table-container">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Ouverture</th>
                  <th>Fermeture</th>
                  <th>Utilisateur</th>
                  <th>Fond Initial</th>
                  <th>Espèces Attendues</th>
                  <th>Espèces Réelles</th>
                  <th>Écart</th>
                  <th>Statut</th>
                </tr>
              </thead>
              <tbody>
                {[...sessions].reverse().map(session => (
                  <tr key={session.id}>
                    <td>{new Date(session.opening_date).toLocaleDateString('fr-TN')}</td>
                    <td>
                      {session.closing_date 
                        ? new Date(session.closing_date).toLocaleDateString('fr-TN')
                        : '-'
                      }
                    </td>
                    <td>
                      <div style={{ fontSize: '13px' }}>
                        {session.user?.full_name || 'Utilisateur'}
                      </div>
                    </td>
                    <td>{currency(session.opening_balance)}</td>
                    <td>
                      {session.expected_cash !== null && session.expected_cash !== undefined
                        ? currency(session.expected_cash)
                        : '-'
                      }
                    </td>
                    <td>
                      {session.actual_cash !== null && session.actual_cash !== undefined
                        ? currency(session.actual_cash)
                        : '-'
                      }
                    </td>
                    <td>
                      {session.difference !== null && session.difference !== undefined ? (
                        <span style={{
                          color: session.difference === 0 ? '#10b981' : session.difference > 0 ? '#3b82f6' : '#ef4444',
                          fontWeight: 600
                        }}>
                          {session.difference > 0 ? '+' : ''}{currency(session.difference)}
                        </span>
                      ) : '-'}
                    </td>
                    <td>
                      {session.closing_date ? (
                        <span className="badge success">Fermée</span>
                      ) : (
                        <span className="badge" style={{ background: '#10b981', color: 'white' }}>
                          Active
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal d'ouverture */}
      {showOpenModal && (
        <div className="modal-overlay" onClick={() => setShowOpenModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🔓 Ouvrir la Caisse</h3>
              <button className="modal-close" onClick={() => setShowOpenModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-row">
                <label>Fond de caisse (espèces)</label>
                <input
                  type="number"
                  min={0}
                  step={0.001}
                  value={openingBalance || ''}
                  onChange={e => setOpeningBalance(e.target.valueAsNumber || 0)}
                  placeholder="0.000"
                  autoFocus
                  style={{ fontSize: '18px', textAlign: 'right', fontWeight: 600 }}
                />
                <small>Montant en espèces dans la caisse au début</small>
              </div>

              <div style={{
                background: '#fef3c7',
                padding: '12px',
                borderRadius: '8px',
                marginTop: 15,
                fontSize: '14px',
                color: '#92400e'
              }}>
                ℹ️ L'ouverture de la caisse permet de suivre toutes les transactions jusqu'à la clôture.
              </div>
            </div>
            <div className="modal-footer" style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button
                className="btn-secondary"
                onClick={() => setShowOpenModal(false)}
                style={{
                  flex: 1,
                  padding: '14px 24px',
                  fontSize: '15px',
                  fontWeight: 600,
                  transition: 'all 0.2s ease',
                  background: 'white',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  color: '#6b7280',
                  cursor: 'pointer'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = '#f9fafb'
                  e.currentTarget.style.borderColor = '#d1d5db'
                  e.currentTarget.style.transform = 'translateY(-1px)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = 'white'
                  e.currentTarget.style.borderColor = '#e5e7eb'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                ⛔ Annuler
              </button>
              <button
                className="btn-primary"
                onClick={openCashRegister}
                style={{
                  flex: 2,
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  padding: '14px 32px',
                  fontSize: '16px',
                  fontWeight: 700,
                  boxShadow: '0 4px 15px rgba(16, 185, 129, 0.4)',
                  transition: 'all 0.3s ease',
                  border: 'none',
                  borderRadius: '10px',
                  color: 'white',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.5)'
                  e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.boxShadow = '0 4px 15px rgba(16, 185, 129, 0.4)'
                  e.currentTarget.style.transform = 'translateY(0) scale(1)'
                }}
              >
                <span style={{ fontSize: '18px' }}>✔️</span>
                <span>Ouvrir</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de clôture */}
      {showCloseModal && activeSession && (
        <div className="modal-overlay" onClick={() => setShowCloseModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '600px' }}>
            <div className="modal-header">
              <h3>🔒 Clôture de Caisse</h3>
              <button className="modal-close" onClick={() => setShowCloseModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {/* Résumé */}
              <div style={{
                background: '#f8fafc',
                padding: '16px',
                borderRadius: '10px',
                marginBottom: 20
              }}>
                <h4 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 700 }}>
                  📊 Résumé de la Session
                </h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '14px' }}>
                  <div>
                    <span style={{ color: 'var(--muted)' }}>Fond de caisse :</span>
                    <strong style={{ float: 'right' }}>{currency(activeSession.opening_balance)}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--muted)' }}>Ventes totales :</span>
                    <strong style={{ float: 'right' }}>{currency(sessionStats.totalSales)}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--muted)' }}>💰 Entrées (ventes) :</span>
                    <strong style={{ float: 'right', color: '#10b981' }}>+{currency(sessionStats.totalCash)}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--muted)' }}>💳 Remboursements crédits anciens :</span>
                    <strong style={{ float: 'right', color: '#10b981' }}>+{currency(sessionStats.totalCreditPayments)}</strong>
                  </div>
                  <div>
                    <span style={{ color: 'var(--muted)' }}>�📦 Sorties (achats) :</span>
                    <strong style={{ float: 'right', color: '#ef4444' }}>-{currency(sessionStats.totalPurchases)}</strong>
                  </div>
                  <div style={{ gridColumn: '1 / -1', paddingTop: 10, borderTop: '2px dashed var(--border)' }}>
                    <span style={{ fontSize: '15px', fontWeight: 600 }}>Espèces attendues :</span>
                    <strong style={{ 
                      float: 'right', 
                      fontSize: '18px', 
                      color: 'var(--primary)' 
                    }}>
                      {currency(sessionStats.expectedCash)}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Saisie du montant réel */}
              <ClosureForm 
                expectedCash={sessionStats.expectedCash}
                actualCash={actualCash}
                setActualCash={setActualCash}
                onSubmit={closeCashRegister}
                notes={closingNotes}
                setNotes={setClosingNotes}
              />
            </div>
            <div className="modal-footer" style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button
                className="btn-secondary"
                onClick={() => setShowCloseModal(false)}
                style={{
                  flex: 1,
                  padding: '14px 24px',
                  fontSize: '15px',
                  fontWeight: 600,
                  transition: 'all 0.2s ease',
                  background: 'white',
                  border: '2px solid #e5e7eb',
                  borderRadius: '10px',
                  color: '#6b7280',
                  cursor: 'pointer'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = '#f9fafb'
                  e.currentTarget.style.borderColor = '#d1d5db'
                  e.currentTarget.style.transform = 'translateY(-1px)'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = 'white'
                  e.currentTarget.style.borderColor = '#e5e7eb'
                  e.currentTarget.style.transform = 'translateY(0)'
                }}
              >
                ⛔ Annuler
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// Composant de formulaire de clôture
function ClosureForm({ 
  expectedCash, 
  actualCash,
  setActualCash,
  onSubmit,
  notes,
  setNotes
}: { 
  expectedCash: number
  actualCash: number
  setActualCash: (value: number) => void
  onSubmit: () => void
  notes: string
  setNotes: (notes: string) => void
}) {
  const difference = actualCash - expectedCash

  const currency = (n: number) => n.toFixed(3) + ' TND'

  return (
    <>
      <div className="form-row">
        <label>Montant réel en caisse (espèces comptées)</label>
        <input
          type="number"
          min={0}
          step={0.001}
          value={actualCash || ''}
          onChange={e => setActualCash(e.target.valueAsNumber || 0)}
          placeholder="0.000"
          autoFocus
          style={{ 
            fontSize: '20px', 
            textAlign: 'right', 
            fontWeight: 700,
            borderColor: Math.abs(difference) > 0.01 ? '#ef4444' : '#10b981'
          }}
        />
      </div>

      {/* Écart */}
      {Math.abs(difference) > 0.01 && (
        <div style={{
          background: difference > 0 ? '#dbeafe' : '#fee2e2',
          padding: '14px',
          borderRadius: '8px',
          marginTop: 15,
          fontSize: '15px',
          fontWeight: 600,
          color: difference > 0 ? '#1e40af' : '#991b1b',
          textAlign: 'center'
        }}>
          {difference > 0 ? '📈 Surplus' : '📉 Manquant'} : {currency(Math.abs(difference))}
        </div>
      )}

      {Math.abs(difference) < 0.01 && (
        <div style={{
          background: '#d1fae5',
          padding: '14px',
          borderRadius: '8px',
          marginTop: 15,
          fontSize: '15px',
          fontWeight: 600,
          color: '#065f46',
          textAlign: 'center'
        }}>
          ✔️ Caisse conforme !
        </div>
      )}

      {/* Notes */}
      <div className="form-row" style={{ marginTop: 20 }}>
        <label>Notes (optionnel)</label>
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Remarques, justifications d'écarts..."
          rows={3}
          style={{ resize: 'vertical' }}
        />
      </div>

      <button
        className="btn-primary"
        onClick={() => onSubmit()}
        style={{
          width: '100%',
          marginTop: 20,
          background: 'linear-gradient(135deg, #ef4444, #dc2626)',
          fontSize: '17px',
          fontWeight: 700,
          padding: '16px',
          boxShadow: '0 4px 15px rgba(239, 68, 68, 0.4)',
          transition: 'all 0.3s ease',
          border: 'none',
          borderRadius: '10px',
          cursor: 'pointer',
          color: 'white'
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.transform = 'translateY(-2px)'
          e.currentTarget.style.boxShadow = '0 6px 20px rgba(239, 68, 68, 0.5)'
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.transform = 'translateY(0)'
          e.currentTarget.style.boxShadow = '0 4px 15px rgba(239, 68, 68, 0.4)'
        }}
      >
        🔒 Clôturer la Caisse
      </button>
    </>
  )
}
