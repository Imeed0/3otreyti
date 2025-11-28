import { useState, useMemo } from 'react'
import { useClients } from '../hooks/useClients'
import { useSales } from '../hooks/useSales'
import { useProducts } from '../hooks/useProducts'
import { currency } from '../utils/format'
import { useToast } from '../components/Toast'

export default function CreditsPage() {
  const { clients } = useClients()
  const { sales, recordPayment } = useSales()
  const { products } = useProducts()
  const { push } = useToast()
  
  const creditPayments: any[] = [] // TODO: à implémenter avec credit_payments.service
  
  const [selectedClientId, setSelectedClientId] = useState('')
  const [showPaymentModal, setShowPaymentModal] = useState(false)
  const [selectedSaleId, setSelectedSaleId] = useState('')
  const [paymentAmount, setPaymentAmount] = useState(0)
  const [paymentNote, setPaymentNote] = useState('')
  const [filterStatus, setFilterStatus] = useState<'all' | 'credit' | 'partial'>('all')
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  const [selectedSale, setSelectedSale] = useState<any>(null)

  // Clients avec crédit
  const clientsWithCredit = useMemo(() => {
    return clients
      .filter(c => c.total_credit > 0)
      .sort((a, b) => b.total_credit - a.total_credit)
  }, [clients])

  // Ventes avec crédit (filtrées par client si sélectionné)
  const creditSales = useMemo(() => {
    let filtered = sales.filter(s => s.payment_status === 'credit' || s.payment_status === 'partial')
    
    if (selectedClientId) {
      filtered = filtered.filter(s => s.client_id === selectedClientId)
    }
    
    if (filterStatus !== 'all') {
      filtered = filtered.filter(s => s.payment_status === filterStatus)
    }
    
    return filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [sales, selectedClientId, filterStatus])

  // Statistiques
  const stats = useMemo(() => {
    const totalCredit = clientsWithCredit.reduce((sum, c) => sum + c.total_credit, 0)
    const totalSales = creditSales.reduce((sum, s) => sum + s.total, 0)
    const totalPaid = creditSales.reduce((sum, s) => sum + s.paid_amount, 0)
    const totalRemaining = creditSales.reduce((sum, s) => sum + s.credit_amount, 0)
    
    // Arrondir tous les montants à 3 décimales
    return {
      totalCredit: Math.round(totalCredit * 1000) / 1000,
      totalSales: Math.round(totalSales * 1000) / 1000,
      totalPaid: Math.round(totalPaid * 1000) / 1000,
      totalRemaining: Math.round(totalRemaining * 1000) / 1000,
      clientsCount: clientsWithCredit.length,
      salesCount: creditSales.length
    }
  }, [clientsWithCredit, creditSales])

  // Historique des paiements pour un client
  const clientPayments = useMemo(() => {
    if (!selectedClientId) return []
    return creditPayments
      .filter(p => p.clientId === selectedClientId)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [creditPayments, selectedClientId])

  // Ouvrir le modal de paiement
  const openPaymentModal = (sale: any) => {
    setSelectedSaleId(sale.id)
    // Arrondir à 3 décimales pour éviter les erreurs d'arrondi
    const roundedCreditAmount = Math.round(sale.credit_amount * 1000) / 1000
    setPaymentAmount(roundedCreditAmount)
    setPaymentNote('')
    setShowPaymentModal(true)
  }

  // Enregistrer un paiement
  const handlePayment = () => {
    if (!selectedSaleId) return
    
    const sale = sales.find(s => s.id === selectedSaleId)
    if (!sale || !sale.client_id) return
    
    // Arrondir les montants à 3 décimales
    const roundedPaymentAmount = Math.round(paymentAmount * 1000) / 1000
    const roundedCreditAmount = Math.round(sale.credit_amount * 1000) / 1000
    
    if (roundedPaymentAmount <= 0) {
      push('error', 'Montant invalide')
      return
    }
    
    if (roundedPaymentAmount > roundedCreditAmount) {
      push('error', `Montant maximum : ${currency(roundedCreditAmount)}`)
      return
    }
    
    recordPayment(selectedSaleId, sale.client_id, roundedPaymentAmount, paymentNote.trim() || undefined)
    push('success', `Paiement de ${currency(roundedPaymentAmount)} enregistré`)
    
    setShowPaymentModal(false)
    setSelectedSaleId('')
    setPaymentAmount(0)
    setPaymentNote('')
  }

  // Ouvrir modal de détails
  const openDetailsModal = (sale: any) => {
    setSelectedSale(sale)
    setShowDetailsModal(true)
  }

  const selectedClient = selectedClientId ? clients.find(c => c.id === selectedClientId) : null

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <h1>📝 Gestion des Crédits</h1>
          <p className="page-description">
            Suivi des crédits clients et remboursements
          </p>
        </div>
      </div>

      {/* Statistiques globales */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 16,
        marginBottom: 24
      }}>
        <div className="card" style={{
          background: 'linear-gradient(135deg, #f59e0b, #d97706)',
          color: 'white',
          padding: 20
        }}>
          <div style={{ fontSize: 13, opacity: 0.9, marginBottom: 8 }}>Crédit Total</div>
          <div style={{ fontSize: 28, fontWeight: 700 }}>{currency(stats.totalCredit)}</div>
          <div style={{ fontSize: 12, opacity: 0.8, marginTop: 4 }}>
            {stats.clientsCount} client{stats.clientsCount > 1 ? 's' : ''}
          </div>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>Ventes à crédit</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--primary)' }}>
            {currency(stats.totalSales)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
            {stats.salesCount} vente{stats.salesCount > 1 ? 's' : ''}
          </div>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>Déjà payé</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#10b981' }}>
            {currency(stats.totalPaid)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
            {stats.totalSales > 0 ? Math.round((stats.totalPaid / stats.totalSales) * 100) : 0}%
          </div>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ fontSize: 13, color: 'var(--muted)', marginBottom: 8 }}>Reste à payer</div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#ef4444' }}>
            {currency(stats.totalRemaining)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--muted)', marginTop: 4 }}>
            {stats.totalSales > 0 ? Math.round((stats.totalRemaining / stats.totalSales) * 100) : 0}%
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '350px 1fr', gap: 24, alignItems: 'start' }}>
        {/* Colonne gauche : Liste des clients */}
        <div className="card">
          <h3 style={{ margin: '0 0 16px 0', fontSize: 18, fontWeight: 700 }}>
            👥 Clients ({clientsWithCredit.length})
          </h3>

          {clientsWithCredit.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 10, animation: 'bounce 2s infinite' }}>
                <svg width="64" height="64" viewBox="0 0 24 24" fill="none" style={{ filter: 'drop-shadow(0 4px 8px rgba(16, 185, 129, 0.3))' }}>
                  <circle cx="12" cy="12" r="10" fill="#10b981" opacity="0.2">
                    <animate attributeName="r" from="8" to="12" dur="1.5s" repeatCount="indefinite" />
                  </circle>
                  <circle cx="12" cy="12" r="9" stroke="#10b981" strokeWidth="2" fill="none" />
                  <path d="M7 12l3 3 7-7" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>
              <p>Aucun crédit en cours</p>
              <p style={{ fontSize: 13 }}>Tous les clients sont à jour !</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {clientsWithCredit.map(client => (
                <button
                  key={client.id}
                  onClick={() => setSelectedClientId(client.id === selectedClientId ? '' : client.id)}
                  style={{
                    padding: 12,
                    background: selectedClientId === client.id 
                      ? 'linear-gradient(135deg, #ff751f, #e66510)'
                      : 'white',
                    color: selectedClientId === client.id ? 'white' : 'var(--text)',
                    border: `2px solid ${selectedClientId === client.id ? '#ff751f' : 'var(--border)'}`,
                    borderRadius: 8,
                    cursor: 'pointer',
                    textAlign: 'left',
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14, marginBottom: 4 }}>
                        {client.name}
                      </div>
                      {client.phone && (
                        <div style={{
                          fontSize: 12,
                          opacity: selectedClientId === client.id ? 0.9 : 0.6
                        }}>
                          📞 {client.phone}
                        </div>
                      )}
                    </div>
                    <div style={{
                      fontSize: 16,
                      fontWeight: 700,
                      color: selectedClientId === client.id ? 'white' : '#f59e0b'
                    }}>
                      {currency(client.total_credit)}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Colonne droite : Détails et actions */}
        <div>
          {selectedClient ? (
            <>
              {/* Info client sélectionné */}
              <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                  <div>
                    <h3 style={{ margin: '0 0 12px 0', fontSize: 20, fontWeight: 700 }}>
                      {selectedClient.name}
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 14 }}>
                      {selectedClient.phone && (
                        <div style={{ color: 'var(--muted)' }}>
                          📞 {selectedClient.phone}
                        </div>
                      )}
                      {selectedClient.email && (
                        <div style={{ color: 'var(--muted)' }}>
                          ✉️ {selectedClient.email}
                        </div>
                      )}
                      {selectedClient.address && (
                        <div style={{ color: 'var(--muted)' }}>
                          📍 {selectedClient.address}
                        </div>
                      )}
                    </div>
                  </div>
                  <div style={{
                    padding: '12px 20px',
                    background: '#fef3c7',
                    borderRadius: 8,
                    textAlign: 'right'
                  }}>
                    <div style={{ fontSize: 12, color: '#92400e', marginBottom: 4 }}>
                      Crédit total
                    </div>
                    <div style={{ fontSize: 24, fontWeight: 700, color: '#f59e0b' }}>
                      {currency(selectedClient.total_credit)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Filtres */}
              <div className="card" style={{ marginBottom: 20 }}>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                  <span style={{ fontSize: 14, fontWeight: 600 }}>Afficher :</span>
                  <button
                    onClick={() => setFilterStatus('all')}
                    className={filterStatus === 'all' ? 'btn primary' : 'btn'}
                    style={{ fontSize: 13, padding: '6px 12px' }}
                  >
                    Toutes
                  </button>
                  <button
                    onClick={() => setFilterStatus('credit')}
                    className={filterStatus === 'credit' ? 'btn primary' : 'btn'}
                    style={{ fontSize: 13, padding: '6px 12px' }}
                  >
                    Crédit complet
                  </button>
                  <button
                    onClick={() => setFilterStatus('partial')}
                    className={filterStatus === 'partial' ? 'btn primary' : 'btn'}
                    style={{ fontSize: 13, padding: '6px 12px' }}
                  >
                    Paiement partiel
                  </button>
                </div>
              </div>

              {/* Ventes à crédit */}
              <div className="card" style={{ marginBottom: 20 }}>
                <h3 style={{ margin: '0 0 16px 0', fontSize: 18, fontWeight: 700 }}>
                  🧾 Ventes à crédit ({creditSales.length})
                </h3>

                {creditSales.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--muted)' }}>
                    <p>Aucune vente à crédit</p>
                  </div>
                ) : (
                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Client</th>
                          <th>Total</th>
                          <th>Payé</th>
                          <th>Reste</th>
                          <th>Statut</th>
                          <th style={{ textAlign: 'right' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {creditSales.map(sale => {
                          const client = clients.find(c => c.id === sale.client_id)
                          return (
                            <tr key={sale.id}>
                              <td 
                                onClick={() => openDetailsModal(sale)}
                                style={{ cursor: 'pointer', color: 'var(--primary)', textDecoration: 'underline' }}
                              >
                                {new Date(sale.date).toLocaleDateString('fr-TN')}
                              </td>
                              <td>
                                <strong>{client?.name || sale.customer_name || 'Client'}</strong>
                              </td>
                              <td style={{ fontWeight: 600 }}>{currency(sale.total)}</td>
                              <td style={{ color: '#10b981', fontWeight: 600 }}>
                                {currency(sale.paid_amount)}
                              </td>
                              <td style={{ color: '#f59e0b', fontWeight: 600 }}>
                                {currency(sale.credit_amount)}
                              </td>
                              <td>
                                <span className={`badge ${sale.payment_status === 'credit' ? 'warn' : ''}`}>
                                  {sale.payment_status === 'credit' ? '📝 Crédit' : '⚠️ Partiel'}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button
                                  onClick={() => openPaymentModal(sale)}
                                  className="btn primary"
                                  style={{ 
                                    fontSize: 13, 
                                    padding: '8px 16px',
                                    background: 'linear-gradient(135deg, #10b981, #059669)',
                                    border: 'none',
                                    fontWeight: 600,
                                    boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
                                    transition: 'all 0.2s ease',
                                    borderRadius: '6px'
                                  }}
                                  disabled={sale.credit_amount <= 0}
                                  onMouseOver={(e) => {
                                    if (sale.credit_amount > 0) {
                                      e.currentTarget.style.transform = 'translateY(-1px)'
                                      e.currentTarget.style.boxShadow = '0 4px 12px rgba(16, 185, 129, 0.4)'
                                    }
                                  }}
                                  onMouseOut={(e) => {
                                    e.currentTarget.style.transform = 'translateY(0)'
                                    e.currentTarget.style.boxShadow = '0 2px 8px rgba(16, 185, 129, 0.3)'
                                  }}
                                >
                                  💰 Rembourser
                                </button>
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Historique des paiements */}
              {clientPayments.length > 0 && (
                <div className="card">
                  <h3 style={{ margin: '0 0 16px 0', fontSize: 18, fontWeight: 700 }}>
                    💳 Historique des paiements ({clientPayments.length})
                  </h3>

                  <div className="table-container">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Vente</th>
                          <th>Montant</th>
                          <th>Note</th>
                        </tr>
                      </thead>
                      <tbody>
                        {clientPayments.map(payment => {
                          const sale = sales.find(s => s.id === payment.saleId)
                          return (
                            <tr key={payment.id}>
                              <td>{new Date(payment.date).toLocaleDateString('fr-TN')}</td>
                              <td>
                                {sale ? new Date(sale.date).toLocaleDateString('fr-TN') : '—'}
                              </td>
                              <td style={{ color: '#10b981', fontWeight: 600 }}>
                                +{currency(payment.amount)}
                              </td>
                              <td style={{ fontSize: 13, color: 'var(--muted)' }}>
                                {payment.note || '—'}
                              </td>
                            </tr>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="card">
              <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--muted)' }}>
                <div style={{ fontSize: 64, marginBottom: 16, animation: 'slideLeft 1.5s ease-in-out infinite' }}>
                  <svg width="80" height="80" viewBox="0 0 24 24" fill="none" style={{ filter: 'drop-shadow(0 4px 12px rgba(255, 117, 31, 0.3))' }}>
                    <circle cx="12" cy="12" r="11" fill="#ff751f" opacity="0.1" />
                    <path d="M15 18l-6-6 6-6" stroke="#ff751f" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                    <path d="M10 12H20" stroke="#ff751f" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </div>
                <h3 style={{ margin: '0 0 8px 0', fontSize: 18, fontWeight: 600 }}>
                  Sélectionnez un client
                </h3>
                <p style={{ fontSize: 14 }}>
                  Cliquez sur un client à gauche pour voir ses ventes à crédit
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de paiement */}
      {showPaymentModal && (
        <div className="modal-overlay" onClick={() => setShowPaymentModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <h3>💰 Enregistrer un paiement</h3>
              <button className="modal-close" onClick={() => setShowPaymentModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              {(() => {
                const sale = sales.find(s => s.id === selectedSaleId)
                if (!sale) return null
                
                return (
                  <>
                    <div style={{
                      background: '#f8fafc',
                      padding: 16,
                      borderRadius: 8,
                      marginBottom: 20
                    }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, fontSize: 14 }}>
                        <div>
                          <span style={{ color: 'var(--muted)' }}>Date vente :</span>
                          <div style={{ fontWeight: 600 }}>
                            {new Date(sale.date).toLocaleDateString('fr-TN')}
                          </div>
                        </div>
                        <div>
                          <span style={{ color: 'var(--muted)' }}>Total :</span>
                          <div style={{ fontWeight: 600 }}>
                            {currency(sale.total)}
                          </div>
                        </div>
                        <div>
                          <span style={{ color: 'var(--muted)' }}>Déjà payé :</span>
                          <div style={{ fontWeight: 600, color: '#10b981' }}>
                            {currency(sale.paid_amount)}
                          </div>
                        </div>
                        <div>
                          <span style={{ color: 'var(--muted)' }}>Reste :</span>
                          <div style={{ fontWeight: 600, color: '#f59e0b' }}>
                            {currency(sale.credit_amount)}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="form-row">
                      <label>Montant du paiement</label>
                      <input
                        type="number"
                        min={0}
                        max={sale.credit_amount}
                        step={0.001}
                        value={paymentAmount || ''}
                        onChange={e => setPaymentAmount(e.target.valueAsNumber || 0)}
                        placeholder="0.000"
                        autoFocus
                        style={{ fontSize: 18, textAlign: 'right', fontWeight: 600 }}
                      />
                      {paymentAmount > 0 && paymentAmount < sale.credit_amount && (
                        <small style={{ color: '#f59e0b' }}>
                          Reste après paiement : <strong>{currency(sale.credit_amount - paymentAmount)}</strong>
                        </small>
                      )}
                      {paymentAmount >= sale.credit_amount && (
                        <small style={{ color: '#10b981' }}>
                          ✅ Paiement complet - Dette soldée
                        </small>
                      )}
                    </div>

                    <div className="form-row">
                      <label>Note (optionnel)</label>
                      <textarea
                        value={paymentNote}
                        onChange={e => setPaymentNote(e.target.value)}
                        placeholder="Remarques..."
                        rows={2}
                        style={{ resize: 'vertical' }}
                      />
                    </div>
                  </>
                )
              })()}
            </div>
            <div className="modal-footer" style={{ display: 'flex', gap: '12px', marginTop: '24px' }}>
              <button
                className="btn-secondary"
                onClick={() => setShowPaymentModal(false)}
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
                onClick={handlePayment}
                disabled={paymentAmount <= 0}
                style={{
                  flex: 2,
                  background: paymentAmount <= 0 
                    ? '#9ca3af'
                    : 'linear-gradient(135deg, #10b981, #059669)',
                  padding: '14px 32px',
                  fontSize: '16px',
                  fontWeight: 700,
                  boxShadow: paymentAmount <= 0 
                    ? 'none' 
                    : '0 4px 15px rgba(16, 185, 129, 0.4)',
                  transition: 'all 0.3s ease',
                  border: 'none',
                  borderRadius: '10px',
                  color: 'white',
                  cursor: paymentAmount <= 0 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px'
                }}
                onMouseOver={(e) => {
                  if (paymentAmount > 0) {
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.5)'
                    e.currentTarget.style.transform = 'translateY(-2px) scale(1.02)'
                  }
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.boxShadow = paymentAmount <= 0 
                    ? 'none' 
                    : '0 4px 15px rgba(16, 185, 129, 0.4)'
                  e.currentTarget.style.transform = 'translateY(0) scale(1)'
                }}
              >
                <span style={{ fontSize: '18px' }}>✔️</span>
                <span>Confirmer le paiement</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Détails de Vente */}
      {showDetailsModal && selectedSale && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowDetailsModal(false)}
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div 
            className="modal" 
            onClick={e => e.stopPropagation()}
            style={{
              background: 'white',
              borderRadius: '16px',
              padding: '30px',
              maxWidth: '700px',
              width: '90%',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
          >
            {/* Header */}
            <div style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'flex-start',
              marginBottom: '24px',
              paddingBottom: '16px',
              borderBottom: '2px solid var(--border)'
            }}>
              <div>
                <h3 style={{ margin: '0 0 8px 0', fontSize: '24px', fontWeight: 700 }}>
                  🧾 Détails de la Vente à Crédit
                </h3>
                <div style={{ fontSize: '14px', color: 'var(--muted)' }}>
                  {new Date(selectedSale.date).toLocaleString('fr-TN')}
                  {selectedSale.id && (
                    <span style={{ marginLeft: '12px' }}>
                      ID: <code style={{ background: '#f3f4f6', padding: '2px 6px', borderRadius: '4px' }}>
                        {selectedSale.id.substring(0, 8).toUpperCase()}
                      </code>
                    </span>
                  )}
                </div>
              </div>
              <button 
                onClick={() => setShowDetailsModal(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '28px',
                  cursor: 'pointer',
                  color: 'var(--muted)',
                  lineHeight: 1,
                  padding: 0
                }}
              >
                ✕
              </button>
            </div>

            {/* Info Client */}
            {selectedSale.customer_name && (
              <div style={{
                background: '#f8fafc',
                padding: '16px',
                borderRadius: '10px',
                marginBottom: '20px'
              }}>
                <strong style={{ fontSize: '14px', color: 'var(--muted)' }}>Client:</strong>
                <div style={{ fontSize: '18px', fontWeight: 700, marginTop: '4px' }}>
                  {selectedSale.customer_name}
                </div>
                {selectedSale.note && (
                  <div style={{ marginTop: '12px' }}>
                    <strong style={{ fontSize: '14px', color: 'var(--muted)' }}>Note:</strong>
                    <div style={{ fontSize: '15px', marginTop: '4px' }}>
                      {selectedSale.note}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Statut de Paiement */}
            <div style={{
              background: selectedSale.payment_status === 'credit' ? '#fef3c7' : '#dbeafe',
              padding: '16px',
              borderRadius: '10px',
              marginBottom: '20px'
            }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '4px' }}>
                    Total
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 700 }}>
                    {currency(selectedSale.total)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '4px' }}>
                    Déjà payé
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#10b981' }}>
                    {currency(selectedSale.paid_amount)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: 'var(--muted)', marginBottom: '4px' }}>
                    Reste à payer
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#f59e0b' }}>
                    {currency(selectedSale.credit_amount)}
                  </div>
                </div>
              </div>
            </div>

            {/* Articles */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 700 }}>
                📦 Articles achetés ({selectedSale.items.length})
              </h4>
              <div style={{
                border: '1px solid var(--border)',
                borderRadius: '10px',
                overflow: 'hidden'
              }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#f8fafc' }}>
                      <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: 600, width: '60px' }}>Photo</th>
                      <th style={{ padding: '12px', textAlign: 'left', fontSize: '13px', fontWeight: 600 }}>Produit</th>
                      <th style={{ padding: '12px', textAlign: 'center', fontSize: '13px', fontWeight: 600 }}>Qté</th>
                      <th style={{ padding: '12px', textAlign: 'right', fontSize: '13px', fontWeight: 600 }}>P.U</th>
                      <th style={{ padding: '12px', textAlign: 'right', fontSize: '13px', fontWeight: 600 }}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedSale.items.map((item: any, idx: number) => {
                      const itemTotal = item.quantity * item.sale_price_at_time
                      const product = products.find(p => p.id === item.product_id)
                      return (
                        <tr 
                          key={idx}
                          style={{ 
                            borderTop: idx > 0 ? '1px solid var(--border)' : 'none'
                          }}
                        >
                          <td style={{ padding: '12px' }}>
                            {product?.image_url ? (
                              <img 
                                src={product.image_url} 
                                alt={item.product_name_at_time}
                                style={{
                                  width: '50px',
                                  height: '50px',
                                  objectFit: 'cover',
                                  borderRadius: '8px',
                                  border: '2px solid var(--border)'
                                }}
                              />
                            ) : (
                              <div style={{
                                width: '50px',
                                height: '50px',
                                background: 'linear-gradient(135deg, #f0f0f0, #e0e0e0)',
                                borderRadius: '8px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '20px'
                              }}>
                                📦
                              </div>
                            )}
                          </td>
                          <td style={{ padding: '12px', fontSize: '14px' }}>
                            <strong>{item.product_name_at_time}</strong>
                          </td>
                          <td style={{ padding: '12px', textAlign: 'center', fontSize: '14px' }}>
                            {item.quantity}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right', fontSize: '14px' }}>
                            {currency(item.sale_price_at_time)}
                          </td>
                          <td style={{ padding: '12px', textAlign: 'right', fontSize: '15px', fontWeight: 600 }}>
                            {currency(itemTotal)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Totaux */}
            <div style={{
              background: 'linear-gradient(135deg, #fef3c7, #fde68a)',
              padding: '20px',
              borderRadius: '10px',
              marginBottom: '20px'
            }}>
              {selectedSale.discount && (
                <>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '15px' }}>
                    <span style={{ color: '#78350f' }}>Sous-total:</span>
                    <span style={{ fontWeight: 600, color: '#78350f' }}>
                      {currency(selectedSale.total / (1 - (selectedSale.discount.value / 100)))}
                    </span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '15px' }}>
                    <span style={{ color: '#78350f' }}>
                      Remise ({selectedSale.discount.value}%):
                    </span>
                    <span style={{ fontWeight: 600, color: '#ef4444' }}>
                      -{currency(selectedSale.total / (1 - (selectedSale.discount.value / 100)) - selectedSale.total)}
                    </span>
                  </div>
                </>
              )}

              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                paddingTop: selectedSale.discount ? '12px' : 0,
                borderTop: selectedSale.discount ? '2px dashed #d97706' : 'none',
                fontSize: '18px',
                fontWeight: 700,
                marginBottom: '12px'
              }}>
                <span style={{ color: '#78350f' }}>TOTAL:</span>
                <span style={{ color: '#f59e0b' }}>{currency(selectedSale.total)}</span>
              </div>

              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: '12px',
                paddingTop: '12px',
                borderTop: '1px solid #fbbf24'
              }}>
                <div>
                  <div style={{ fontSize: '13px', color: '#78350f', marginBottom: '4px' }}>
                    ✅ Montant payé
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#10b981' }}>
                    {currency(selectedSale.paid_amount)}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '13px', color: '#78350f', marginBottom: '4px' }}>
                    ⚠️ Reste à payer
                  </div>
                  <div style={{ fontSize: '18px', fontWeight: 700, color: '#ef4444' }}>
                    {currency(selectedSale.credit_amount)}
                  </div>
                </div>
              </div>
            </div>

            {/* Boutons d'action */}
            <div style={{ display: 'flex', gap: '12px' }}>
              <button
                onClick={() => setShowDetailsModal(false)}
                style={{
                  flex: 1,
                  padding: '14px',
                  background: 'white',
                  color: 'var(--text)',
                  border: '2px solid var(--border)',
                  borderRadius: '10px',
                  fontSize: '16px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s ease'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = '#f9fafb'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = 'white'
                }}
              >
                ✔️ Fermer
              </button>
              {selectedSale.credit_amount > 0 && (
                <button
                  onClick={() => {
                    setShowDetailsModal(false)
                    openPaymentModal(selectedSale)
                  }}
                  style={{
                    flex: 1,
                    padding: '14px',
                    background: 'linear-gradient(135deg, #10b981, #059669)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontSize: '16px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease'
                  }}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)'
                    e.currentTarget.style.boxShadow = '0 6px 20px rgba(16, 185, 129, 0.4)'
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  💰 Enregistrer un paiement
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
