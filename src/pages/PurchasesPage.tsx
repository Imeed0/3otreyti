import { useState, useMemo } from 'react'
import { currency } from '../utils/format'
import { useToast } from '../components/Toast'
import { useProducts } from '../hooks/useProducts'
import { useSuppliers } from '../hooks/useSuppliers'
import { usePurchases } from '../hooks/usePurchases'

type PurchaseItem = {
  product_id: string
  quantity: number
  purchase_price: number
}

export default function PurchasesPage() {
  const { products } = useProducts()
  const { suppliers } = useSuppliers()
  const { purchases, createPurchase, recordPayment, deletePurchase } = usePurchases()
  const { push } = useToast()
  
  const [supplier_id, setSupplier_id] = useState('')
  const [note, setNote] = useState('')
  const [items, setItems] = useState<PurchaseItem[]>([])
  const [paid_amount, setPaid_amount] = useState<number>(0)
  const [payment_mode, setPayment_mode] = useState<'paid' | 'unpaid' | 'partial'>('paid')
  
  const [paymentModal, setPaymentModal] = useState<{
    purchase_id: string
    purchase_summary: string
    remaining_amount: number
    amount: number
  } | null>(null)

  const [detailsModal, setDetailsModal] = useState<string | null>(null)  // ID de l'achat à afficher

  const [filter, setFilter] = useState({
    supplier_id: '',
    date_from: '',
    date_to: '',
    payment_status: '' as '' | 'paid' | 'unpaid' | 'partial'
  })

  function addItem(product_id: string) {
    const product = products.find(p => p.id === product_id)
    if (!product) return
    
    // Vérifier si le produit n'est pas déjà ajouté
    if (items.find(item => item.product_id === product_id)) {
      push('info', 'Ce produit est déjà dans la liste')
      return
    }
    
    setItems([...items, {
      product_id,
      quantity: 1,
      purchase_price: product.purchase_price
    }])
  }

  function updateItem(product_id: string, field: 'quantity' | 'purchase_price', value: number) {
    setItems(items.map(item => 
      item.product_id === product_id 
        ? { ...item, [field]: value }
        : item
    ))
  }

  function removeItem(product_id: string) {
    setItems(items.filter(item => item.product_id !== product_id))
  }

  const totalAmount = useMemo(() => 
    items.reduce((sum, item) => sum + (item.quantity * item.purchase_price), 0),
    [items]
  )

  const totalQuantity = useMemo(() =>
    items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  )

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (items.length === 0) {
      push('error', 'Veuillez ajouter au moins un produit')
      return
    }
    
    let hasError = false
    items.forEach(item => {
      if (item.quantity <= 0) {
        push('error', 'Toutes les quantités doivent être supérieures à 0')
        hasError = true
        return
      }
      
      if (item.purchase_price <= 0) {
        push('error', 'Tous les prix d\'achat doivent être supérieurs à 0')
        hasError = true
        return
      }
    })

    if (hasError) return

    // Calculer le montant payé
    const totalToPay = totalAmount
    let actualPaidAmount = 0
    
    if (payment_mode === 'paid') {
      actualPaidAmount = totalToPay
    } else if (payment_mode === 'partial') {
      actualPaidAmount = Math.max(0, Math.min(paid_amount, totalToPay))
    } else {
      actualPaidAmount = 0
    }

    // Déterminer le statut de paiement
    let payment_status: 'paid' | 'unpaid' | 'partial' = 'unpaid'
    if (actualPaidAmount >= totalToPay) {
      payment_status = 'paid'
    } else if (actualPaidAmount > 0) {
      payment_status = 'partial'
    }

    // Enregistrer l'achat
    try {
      await createPurchase({
        items: items.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          purchase_price: item.purchase_price
        })),
        total_amount: totalToPay,
        paid_amount: actualPaidAmount,
        payment_status,
        supplier_id: supplier_id || undefined,
        note: note.trim() || undefined
      })

      const remaining_amount = totalToPay - actualPaidAmount
      let message = `✔ Achat enregistré : ${items.length} produit(s)`
      if (payment_mode === 'paid') {
        message += ' - Payé intégralement'
      } else if (payment_mode === 'unpaid') {
        message += ' - Non payé'
      } else {
        message += ` - Payé ${currency(actualPaidAmount)} / Reste ${currency(remaining_amount)}`
      }
      
      push('success', message)
      
      setItems([])
      setSupplier_id('')
      setNote('')
      setPaid_amount(0)
      setPayment_mode('paid')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de l\'enregistrement de l\'achat')
    }
  }

  function openPaymentModal(purchase: any) {
    const summary = `${purchase.purchase_items?.length || 0} produit(s) - ${suppliers.find(s => s.id === purchase.supplier_id)?.name || 'Sans fournisseur'}`
    setPaymentModal({
      purchase_id: purchase.id,
      purchase_summary: summary,
      remaining_amount: purchase.remaining_amount,
      amount: purchase.remaining_amount
    })
  }

  async function handlePayment() {
    if (!paymentModal) return
    
    if (paymentModal.amount <= 0) {
      push('error', 'Le montant doit être supérieur à 0')
      return
    }

    if (paymentModal.amount > paymentModal.remaining_amount) {
      push('error', 'Le montant ne peut pas dépasser le reste à payer')
      return
    }

    try {
      await recordPayment(paymentModal.purchase_id, paymentModal.amount)
      
      const newRemaining = paymentModal.remaining_amount - paymentModal.amount
      
      if (newRemaining === 0) {
        push('success', '✔ Paiement complété - Facture payée intégralement')
      } else {
        push('success', `✔ Paiement de ${currency(paymentModal.amount)} enregistré - Reste ${currency(newRemaining)}`)
      }
      
      setPaymentModal(null)
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de l\'enregistrement du paiement')
    }
  }

  const filteredHistory = useMemo(() => {
    let result = [...purchases]
    
    if (filter.supplier_id) {
      result = result.filter(h => h.supplier_id === filter.supplier_id)
    }
    
    if (filter.date_from) {
      result = result.filter(h => h.date >= filter.date_from)
    }
    
    if (filter.date_to) {
      result = result.filter(h => h.date <= filter.date_to + 'T23:59:59')
    }
    
    if (filter.payment_status) {
      result = result.filter(h => h.payment_status === filter.payment_status)
    }
    
    return result.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  }, [purchases, filter])

  const totalPurchases = useMemo(() => 
    filteredHistory.reduce((sum, h) => sum + h.total_amount, 0),
    [filteredHistory]
  )

  const totalPaid = useMemo(() =>
    filteredHistory.reduce((sum, h) => sum + h.paid_amount, 0),
    [filteredHistory]
  )

  const totalRemaining = useMemo(() =>
    filteredHistory.reduce((sum, h) => sum + h.remaining_amount, 0),
    [filteredHistory]
  )

  const historyTotalQuantity = useMemo(() =>
    filteredHistory.reduce((sum, h) => sum + h.purchase_items.reduce((s, item) => s + item.quantity, 0), 0),
    [filteredHistory]
  )

  const availableProducts = useMemo(() => 
    products.filter(p => !items.find(item => item.product_id === p.id)),
    [products, items]
  )

  return (
    <div className="page">
      <div className="page-header">
        <h2>Achats de Stock</h2>
      </div>

      {/* Formulaire d'achat */}
      <form className="card" onSubmit={onSubmit}>
        <h3>Enregistrer un achat</h3>
        
        <div className="form-row two">
          <div>
            <label>Fournisseur</label>
            <select 
              value={supplier_id} 
              onChange={e => setSupplier_id(e.target.value)}
            >
              <option value="">-- Optionnel --</option>
              {suppliers.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Ajouter un produit</label>
            <select 
              value="" 
              onChange={e => {
                if (e.target.value) {
                  addItem(e.target.value)
                }
              }}
            >
              <option value="">-- Sélectionner un produit --</option>
              {availableProducts.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} (Stock actuel: {p.quantity})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Liste des produits ajoutés */}
        {items.length > 0 && (
          <div style={{marginTop: 16, overflowX: 'auto'}}>
            <table className="table">
              <thead>
                <tr>
                  <th>Produit</th>
                  <th>Stock actuel</th>
                  <th style={{width: 150}}>Quantité</th>
                  <th style={{width: 150}}>Prix unitaire</th>
                  <th style={{textAlign: 'right'}}>Total</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {items.map(item => {
                  const product = products.find(p => p.id === item.product_id)
                  if (!product) return null
                  return (
                    <tr key={item.product_id}>
                      <td>
                        <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                          {product.image_url && (
                            <img 
                              src={product.image_url} 
                              alt="" 
                              style={{width: 32, height: 32, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)'}} 
                            />
                          )}
                          <strong>{product.name}</strong>
                        </div>
                      </td>
                      <td>{product.quantity}</td>
                      <td>
                        <input 
                          type="number" 
                          min={1} 
                          step={1}
                          style={{width: '100%'}}
                          value={item.quantity || ''} 
                          onChange={e => updateItem(item.product_id, 'quantity', e.target.valueAsNumber || 0)}
                        />
                      </td>
                      <td>
                        <input 
                          type="number" 
                          min={0.001} 
                          step={0.001}
                          style={{width: '100%'}}
                          value={item.purchase_price || ''} 
                          onChange={e => updateItem(item.product_id, 'purchase_price', e.target.valueAsNumber || 0)}
                        />
                      </td>
                      <td style={{textAlign: 'right'}}>
                        <strong>{currency(item.quantity * item.purchase_price)}</strong>
                      </td>
                      <td>
                        <button 
                          type="button" 
                          className="btn danger" 
                          onClick={() => removeItem(item.product_id)}
                        >
                          Retirer
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="form-row">
          <label>Note (optionnel)</label>
          <input 
            type="text"
            placeholder="Ex: Promotion, nouveau fournisseur..."
            value={note} 
            onChange={e => setNote(e.target.value)}
          />
        </div>

        {/* Section paiement */}
        {items.length > 0 && (
          <>
            <div className="form-row">
              <label>Statut de paiement</label>
              <div style={{display: 'flex', gap: 12, flexWrap: 'wrap'}}>
                <label style={{display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer'}}>
                  <input 
                    type="radio" 
                    name="payment_mode" 
                    value="paid"
                    checked={payment_mode === 'paid'}
                    onChange={() => setPayment_mode('paid')}
                  />
                  <span>Payé intégralement</span>
                </label>
                <label style={{display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer'}}>
                  <input 
                    type="radio" 
                    name="payment_mode" 
                    value="unpaid"
                    checked={payment_mode === 'unpaid'}
                    onChange={() => setPayment_mode('unpaid')}
                  />
                  <span>Non payé</span>
                </label>
                <label style={{display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer'}}>
                  <input 
                    type="radio" 
                    name="payment_mode" 
                    value="partial"
                    checked={payment_mode === 'partial'}
                    onChange={() => setPayment_mode('partial')}
                  />
                  <span>Paiement partiel</span>
                </label>
              </div>
            </div>

            {payment_mode === 'partial' && (
              <div className="form-row">
                <label>Montant payé</label>
                <input 
                  type="number" 
                  min={0} 
                  max={totalAmount}
                  step={0.001}
                  value={paid_amount || ''}
                  onChange={e => setPaid_amount(e.target.valueAsNumber || 0)}
                  placeholder="Entrez le montant payé..."
                />
                <small className="muted">
                  Reste à payer : <strong>{currency(Math.max(0, totalAmount - (paid_amount || 0)))}</strong>
                </small>
              </div>
            )}
          </>
        )}

        {items.length > 0 && (
          <div className="alert" style={{background: '#f0fdf4', border: '1px solid #10b981', color: '#065f46'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12}}>
              <div>
                <strong>Résumé :</strong> {items.length} produit(s) • {totalQuantity} unité(s)
              </div>
              <div style={{textAlign: 'right'}}>
                <div><strong>Total : {currency(totalAmount)}</strong></div>
                {payment_mode === 'paid' && <small className="muted">✓ Payé intégralement</small>}
                {payment_mode === 'unpaid' && <small style={{color: '#dc2626'}}>✗ Non payé</small>}
                {payment_mode === 'partial' && (
                  <small className="muted">
                    Payé: {currency(paid_amount || 0)} • Reste: {currency(Math.max(0, totalAmount - (paid_amount || 0)))}
                  </small>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="form-actions">
          <button 
            type="button" 
            className="btn" 
            onClick={() => {
              setItems([])
              setSupplier_id('')
              setNote('')
              setPaid_amount(0)
              setPayment_mode('paid')
            }}
            disabled={items.length === 0}
          >
            Annuler
          </button>
          <button type="submit" className="btn primary" disabled={items.length === 0}>
            Enregistrer {items.length > 0 && `(${items.length})`}
          </button>
        </div>
      </form>

      {/* Historique des achats */}
      <div className="card" style={{marginTop: 24}}>
        <h3>Historique des achats</h3>

        {/* Filtres */}
        <div className="form-row" style={{marginBottom: 16}}>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12}}>
            <div>
              <label style={{fontSize: 12}}>Filtrer par fournisseur</label>
              <select value={filter.supplier_id} onChange={e => setFilter(f => ({...f, supplier_id: e.target.value}))}>
                <option value="">Tous les fournisseurs</option>
                {suppliers.map(s => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label style={{fontSize: 12}}>Date début</label>
              <input 
                type="date" 
                value={filter.date_from} 
                onChange={e => setFilter(f => ({...f, date_from: e.target.value}))}
              />
            </div>

            <div>
              <label style={{fontSize: 12}}>Date fin</label>
              <input 
                type="date" 
                value={filter.date_to} 
                onChange={e => setFilter(f => ({...f, date_to: e.target.value}))}
              />
            </div>

            <div>
              <label style={{fontSize: 12}}>Statut de paiement</label>
              <select value={filter.payment_status} onChange={e => setFilter(f => ({...f, payment_status: e.target.value as any}))}>
                <option value="">Tous les statuts</option>
                <option value="paid">Payé</option>
                <option value="unpaid">Non payé</option>
                <option value="partial">Paiement partiel</option>
              </select>
            </div>
          </div>
        </div>

        {filteredHistory.length > 0 && (
          <div style={{display: 'flex', gap: 16, marginBottom: 16, padding: 12, background: '#f9fafb', borderRadius: 8, flexWrap: 'wrap'}}>
            <div>
              <span className="muted" style={{fontSize: 12}}>Total achats</span>
              <div><strong>{filteredHistory.length}</strong></div>
            </div>
            <div>
              <span className="muted" style={{fontSize: 12}}>Quantité totale</span>
              <div><strong>{historyTotalQuantity}</strong></div>
            </div>
            <div>
              <span className="muted" style={{fontSize: 12}}>Montant total</span>
              <div><strong>{currency(totalPurchases)}</strong></div>
            </div>
            <div>
              <span className="muted" style={{fontSize: 12}}>Total payé</span>
              <div style={{color: '#10b981'}}><strong>{currency(totalPaid)}</strong></div>
            </div>
            <div>
              <span className="muted" style={{fontSize: 12}}>Reste à payer</span>
              <div style={{color: totalRemaining > 0 ? '#dc2626' : '#10b981'}}><strong>{currency(totalRemaining)}</strong></div>
            </div>
          </div>
        )}

        {filteredHistory.length === 0 && (
          <p className="muted">Aucun achat enregistré.</p>
        )}

        {filteredHistory.length > 0 && (
          <div style={{overflowX: 'auto'}}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Fournisseur</th>
                  <th>Produits</th>
                  <th style={{textAlign: 'right'}}>Total</th>
                  <th style={{textAlign: 'right'}}>Payé</th>
                  <th style={{textAlign: 'right'}}>Reste</th>
                  <th>Statut</th>
                  <th>Note</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filteredHistory.map(h => {
                  const supplier = h.supplier_id ? suppliers.find(s => s.id === h.supplier_id) : null
                  const totalItems = h.purchase_items.reduce((sum, item) => sum + item.quantity, 0)

                  return (
                    <tr 
                      key={h.id}
                      style={{cursor: 'pointer'}}
                      onClick={() => setDetailsModal(h.id)}
                    >
                      <td>
                        <div style={{fontSize: 13}}>
                          {new Date(h.date).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="muted" style={{fontSize: 11}}>
                          {new Date(h.date).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'})}
                        </div>
                      </td>
                      <td>
                        {supplier ? supplier.name : <span className="muted">—</span>}
                      </td>
                      <td>
                        <strong>{h.purchase_items.length}</strong> produit(s) • <strong>{totalItems}</strong> unité(s)
                        <div className="muted" style={{fontSize: 12}}>
                          {h.purchase_items.slice(0, 2).map(item => item.product_name_at_time).join(', ')}
                          {h.purchase_items.length > 2 && '...'}
                        </div>
                      </td>
                      <td style={{textAlign: 'right'}}>
                        <strong>{currency(h.total_amount)}</strong>
                      </td>
                      <td style={{textAlign: 'right'}}>
                        <span style={{color: h.paid_amount > 0 ? '#10b981' : undefined}}>
                          {currency(h.paid_amount)}
                        </span>
                      </td>
                      <td style={{textAlign: 'right'}}>
                        <span style={{color: h.remaining_amount > 0 ? '#dc2626' : undefined}}>
                          {currency(h.remaining_amount)}
                        </span>
                      </td>
                      <td>
                        {h.payment_status === 'paid' && (
                          <span className="badge" style={{background: '#10b981', color: 'white'}}>Payé</span>
                        )}
                        {h.payment_status === 'unpaid' && (
                          <span className="badge danger">Non payé</span>
                        )}
                        {h.payment_status === 'partial' && (
                          <span className="badge warn">Partiel</span>
                        )}
                      </td>
                      <td>
                        {h.note ? (
                          <span style={{fontSize: 13}}>{h.note}</span>
                        ) : (
                          <span className="muted">—</span>
                        )}
                      </td>
                      <td className="actions" onClick={e => e.stopPropagation()}>
                        {h.remaining_amount > 0 && (
                          <button 
                            className="btn primary" 
                            style={{fontSize: 12, padding: '4px 12px'}}
                            onClick={() => openPaymentModal(h)}
                          >
                            Payer
                          </button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de paiement */}
      {paymentModal && (
        <div 
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
          onClick={() => setPaymentModal(null)}
        >
          <div 
            className="card" 
            style={{
              width: '90%',
              maxWidth: 500,
              margin: 0
            }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{marginTop: 0}}>Effectuer un paiement</h3>
            
            <div style={{marginBottom: 16}}>
              <strong>{paymentModal.purchase_summary}</strong>
            </div>

            <div style={{marginBottom: 16, padding: 12, background: '#f9fafb', borderRadius: 8}}>
              <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 8}}>
                <span className="muted">Reste à payer :</span>
                <strong style={{color: '#dc2626'}}>{currency(paymentModal.remaining_amount)}</strong>
              </div>
            </div>

            <div className="form-row">
              <label>Montant à payer</label>
              <input 
                type="number"
                min={0.001}
                max={paymentModal.remaining_amount}
                step={0.001}
                value={paymentModal.amount || ''}
                onChange={e => setPaymentModal({
                  ...paymentModal,
                  amount: e.target.valueAsNumber || 0
                })}
                autoFocus
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handlePayment()
                  }
                }}
              />
              <div style={{display: 'flex', gap: 8, marginTop: 8}}>
                <button 
                  className="btn" 
                  style={{fontSize: 12}}
                  onClick={() => setPaymentModal({
                    ...paymentModal,
                    amount: paymentModal.remaining_amount / 2
                  })}
                >
                  Moitié
                </button>
                <button 
                  className="btn" 
                  style={{fontSize: 12}}
                  onClick={() => setPaymentModal({
                    ...paymentModal,
                    amount: paymentModal.remaining_amount
                  })}
                >
                  Tout payer
                </button>
              </div>
            </div>

            {paymentModal.amount > 0 && paymentModal.amount <= paymentModal.remaining_amount && (
              <div className="alert" style={{background: '#f0fdf4', border: '1px solid #10b981', color: '#065f46', marginTop: 16}}>
                <div style={{display: 'flex', justifyContent: 'space-between'}}>
                  <span>Nouveau reste :</span>
                  <strong>{currency(paymentModal.remaining_amount - paymentModal.amount)}</strong>
                </div>
              </div>
            )}

            <div className="form-actions" style={{marginTop: 16}}>
              <button 
                className="btn" 
                onClick={() => setPaymentModal(null)}
              >
                Annuler
              </button>
              <button 
                className="btn primary"
                onClick={handlePayment}
                disabled={paymentModal.amount <= 0 || paymentModal.amount > paymentModal.remaining_amount}
              >
                Valider le paiement
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de détails d'achat */}
      {detailsModal && (() => {
        const purchase = purchases.find(h => h.id === detailsModal)
        if (!purchase) return null
        const supplier = purchase.supplier_id ? suppliers.find(s => s.id === purchase.supplier_id) : null

        return (
          <div 
            style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000,
              padding: 20
            }}
            onClick={() => setDetailsModal(null)}
          >
            <div 
              className="card" 
              style={{
                width: '90%',
                maxWidth: 800,
                margin: 0,
                maxHeight: '90vh',
                overflowY: 'auto'
              }}
              onClick={e => e.stopPropagation()}
            >
              <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: 16}}>
                <div>
                  <h3 style={{marginTop: 0, marginBottom: 8}}>Détails de l'achat</h3>
                  <div className="muted" style={{fontSize: 13}}>
                    {new Date(purchase.date).toLocaleDateString('fr-FR')} à {new Date(purchase.date).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'})}
                  </div>
                </div>
                <button 
                  className="btn" 
                  onClick={() => setDetailsModal(null)}
                  style={{padding: '4px 12px'}}
                >
                  ✕
                </button>
              </div>

              {/* Informations générales */}
              <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 20, padding: 16, background: '#f9fafb', borderRadius: 8}}>
                <div>
                  <div className="muted" style={{fontSize: 12, marginBottom: 4}}>Fournisseur</div>
                  <div><strong>{supplier?.name || '—'}</strong></div>
                </div>
                <div>
                  <div className="muted" style={{fontSize: 12, marginBottom: 4}}>Montant total</div>
                  <div><strong>{currency(purchase.total_amount)}</strong></div>
                </div>
                <div>
                  <div className="muted" style={{fontSize: 12, marginBottom: 4}}>Montant payé</div>
                  <div style={{color: '#10b981'}}><strong>{currency(purchase.paid_amount)}</strong></div>
                </div>
                <div>
                  <div className="muted" style={{fontSize: 12, marginBottom: 4}}>Reste à payer</div>
                  <div style={{color: purchase.remaining_amount > 0 ? '#dc2626' : '#10b981'}}>
                    <strong>{currency(purchase.remaining_amount)}</strong>
                  </div>
                </div>
                <div>
                  <div className="muted" style={{fontSize: 12, marginBottom: 4}}>Statut</div>
                  <div>
                    {purchase.payment_status === 'paid' && (
                      <span className="badge" style={{background: '#10b981', color: 'white'}}>Payé</span>
                    )}
                    {purchase.payment_status === 'unpaid' && (
                      <span className="badge danger">Non payé</span>
                    )}
                    {purchase.payment_status === 'partial' && (
                      <span className="badge warn">Partiel</span>
                    )}
                  </div>
                </div>
                {purchase.note && (
                  <div style={{gridColumn: '1 / -1'}}>
                    <div className="muted" style={{fontSize: 12, marginBottom: 4}}>Note</div>
                    <div>{purchase.note}</div>
                  </div>
                )}
              </div>

              {/* Liste des produits */}
              <h4 style={{marginBottom: 12}}>Produits achetés ({purchase.purchase_items.length})</h4>
              <div style={{overflowX: 'auto'}}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Produit</th>
                      <th style={{textAlign: 'right'}}>Quantité</th>
                      <th style={{textAlign: 'right'}}>Prix unitaire</th>
                      <th style={{textAlign: 'right'}}>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchase.purchase_items.map((item, idx) => {
                      const product = products.find(p => p.id === item.product_id)
                      return (
                        <tr key={idx}>
                          <td>
                            <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                              {product?.image_url && (
                                <img 
                                  src={product.image_url} 
                                  alt="" 
                                  style={{width: 32, height: 32, objectFit: 'cover', borderRadius: 6, border: '1px solid var(--border)'}} 
                                />
                              )}
                              <div>
                                <strong>{item.product_name_at_time}</strong>
                                {product && product.name !== item.product_name_at_time && (
                                  <div className="muted" style={{fontSize: 11}}>
                                    (maintenant: {product.name})
                                  </div>
                                )}
                                {!product && (
                                  <div className="muted" style={{fontSize: 11}}>
                                    (produit supprimé)
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td style={{textAlign: 'right'}}>
                            <strong>{item.quantity}</strong>
                          </td>
                          <td style={{textAlign: 'right'}}>
                            {currency(item.purchase_price)}
                          </td>
                          <td style={{textAlign: 'right'}}>
                            <strong>{currency(item.quantity * item.purchase_price)}</strong>
                          </td>
                        </tr>
                      )
                    })}
                    <tr style={{borderTop: '2px solid var(--border)', fontWeight: 'bold'}}>
                      <td colSpan={3} style={{textAlign: 'right', paddingTop: 12}}>Total général</td>
                      <td style={{textAlign: 'right', paddingTop: 12}}>
                        <strong style={{fontSize: 16}}>{currency(purchase.total_amount)}</strong>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Actions */}
              {purchase.remaining_amount > 0 && (
                <div style={{marginTop: 20, padding: 16, background: '#fff7ed', border: '1px solid #fb923c', borderRadius: 8}}>
                  <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
                    <div>
                      <strong>Reste à payer : {currency(purchase.remaining_amount)}</strong>
                    </div>
                    <button 
                      className="btn primary"
                      onClick={() => {
                        setDetailsModal(null)
                        openPaymentModal(purchase)
                      }}
                    >
                      Effectuer un paiement
                    </button>
                  </div>
                </div>
              )}

              <div className="form-actions" style={{marginTop: 20}}>
                <button 
                  className="btn" 
                  onClick={() => setDetailsModal(null)}
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )
      })()}
    </div>
  )
}
