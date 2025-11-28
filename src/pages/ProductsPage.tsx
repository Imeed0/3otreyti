import { useState, useMemo } from 'react'
import { useStore, selectors } from '../store/useStore'
import { useProducts } from '../hooks/useProducts'
import { useCategories } from '../hooks/useCategories'
import { useSuppliers } from '../hooks/useSuppliers'
import { usePurchases } from '../hooks/usePurchases'
import { useToast } from '../components/Toast'
import { currency, formatNumber } from '../utils/format'

export default function ProductsPage() {
  // Supabase hooks
  const { products, loading, addProduct: addProductSupabase, updateProduct: updateProductSupabase, deleteProduct: deleteProductSupabase } = useProducts()
  const { categories } = useCategories()
  const { suppliers } = useSuppliers()
  
  const lowStock = useMemo(() => products.filter(p => p.quantity <= (p.low_stock_threshold || 0)), [products])
  const { push } = useToast()
  const [q, setQ] = useState('')
  const [sortKey, setSortKey] = useState<'name' | 'purchasePrice' | 'salePrice' | 'quantity' | 'profit'>('name')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc')
  const [pageSize, setPageSize] = useState<25 | 50 | 100 | 'all'>(25)
  const [page, setPage] = useState(1)
  const [drafts, setDrafts] = useState<Record<string, { salePrice: number; quantity: number }>>({})
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)
  const [form, setForm] = useState({
    id: undefined as string | undefined,
    name: '',
    purchasePrice: 0,
    salePrice: 0,
    quantity: 0,
    lowStockThreshold: 5,
    imageUrl: '' as string,
    categoryId: '' as string,
    supplierId: '' as string,
  })

  const editing = Boolean(form.id)

  const filtered = useMemo(() => {
    const kw = q.trim().toLowerCase()
    if (!kw) return products
    return products.filter(p => p.name.toLowerCase().includes(kw))
  }, [q, products])

  const sorted = useMemo(() => {
    const arr = [...filtered]
    arr.sort((a: any, b: any) => {
      let va: string | number, vb: string | number
      if (sortKey === 'profit') {
        va = Number(a.sale_price) - Number(a.purchase_price)
        vb = Number(b.sale_price) - Number(b.purchase_price)
      } else if (sortKey === 'name') {
        va = String(a.name).toLowerCase()
        vb = String(b.name).toLowerCase()
      } else if (sortKey === 'purchasePrice') {
        va = Number(a.purchase_price)
        vb = Number(b.purchase_price)
      } else if (sortKey === 'salePrice') {
        va = Number(a.sale_price)
        vb = Number(b.sale_price)
      } else {
        va = Number(a[sortKey])
        vb = Number(b[sortKey])
      }
      
      let cmp = 0
      if (typeof va === 'string' && typeof vb === 'string') cmp = va.localeCompare(vb)
      else cmp = (va as number) - (vb as number)
      return sortDir === 'asc' ? cmp : -cmp
    })
    return arr
  }, [filtered, sortKey, sortDir])

  const totalItems = sorted.length
  const totalPages = useMemo(() => pageSize === 'all' ? 1 : Math.max(1, Math.ceil(totalItems / pageSize)), [totalItems, pageSize])
  const pageSafe = useMemo(() => Math.min(page, totalPages), [page, totalPages])
  const pageItems = useMemo(() => {
    if (pageSize === 'all') return sorted
    const start = (pageSafe - 1) * pageSize
    return sorted.slice(start, start + pageSize)
  }, [sorted, pageSafe, pageSize])

  function toggleSort(key: typeof sortKey){
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc')
    else { setSortKey(key); setSortDir('asc') }
  }

  function saveInline(p: any){
    const buf = drafts[p.id]
    const newSale = buf?.salePrice ?? p.sale_price
    const newQty = Math.max(0, Math.trunc(buf?.quantity ?? p.quantity))
    if (newSale === p.sale_price && newQty === p.quantity) return
    
    updateProductSupabase({
      id: p.id,
      sale_price: Number(newSale) || 0,
      quantity: Number(newQty) || 0,
    }).then(() => {
      push('success', 'Produit mis à jour')
      setDrafts(prev => { const { [p.id]: _, ...rest } = prev; return rest })
    }).catch(err => {
      push('error', err.message || 'Erreur de mise à jour')
    })
  }

  function setBuf(p: any, patch: Partial<{ salePrice: number; quantity: number }>) {
    setDrafts(prev => ({
      ...prev,
      [p.id]: {
        salePrice: prev[p.id]?.salePrice ?? p.sale_price,
        quantity: prev[p.id]?.quantity ?? p.quantity,
        ...patch,
      }
    }))
  }

  function resetForm() {
    setForm({ id: undefined, name: '', purchasePrice: 0, salePrice: 0, quantity: 0, lowStockThreshold: 5, imageUrl: '', categoryId: '', supplierId: '' })
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) return
    
    if (editing) {
      updateProductSupabase({
        id: form.id!,
        name: form.name.trim(),
        purchase_price: Number(form.purchasePrice),
        sale_price: Number(form.salePrice),
        quantity: Number(form.quantity),
        low_stock_threshold: Number(form.lowStockThreshold),
        image_url: form.imageUrl?.trim() || undefined,
        category_id: form.categoryId || undefined,
        supplier_id: form.supplierId || undefined,
      }).then(() => {
        push('success', 'Produit mis à jour')
        resetForm()
      }).catch(err => {
        push('error', err.message || 'Erreur de mise à jour')
      })
    } else {
      addProductSupabase({
        name: form.name.trim(),
        purchase_price: Number(form.purchasePrice),
        sale_price: Number(form.salePrice),
        quantity: Number(form.quantity),
        low_stock_threshold: Number(form.lowStockThreshold),
        image_url: form.imageUrl?.trim() || undefined,
        category_id: form.categoryId || undefined,
        supplier_id: form.supplierId || undefined,
      } as any).then(() => {
        push('success', 'Produit ajouté')
        resetForm()
      }).catch(err => {
        push('error', err.message || 'Erreur d\'ajout')
      })
    }
  }

  function edit(p: any) {
    setForm({
      id: p.id,
      name: p.name,
      purchasePrice: p.purchase_price || p.purchasePrice,
      salePrice: p.sale_price || p.salePrice,
      quantity: p.quantity,
      lowStockThreshold: p.low_stock_threshold || p.lowStockThreshold || 5,
      imageUrl: p.image_url || p.imageUrl || '',
      categoryId: p.category_id || p.categoryId || '',
      supplierId: p.supplier_id || p.supplierId || '',
    })
  }

  // Afficher un loader pendant le chargement initial
  if (loading) {
    return (
      <div className="page">
        <div className="page-header">
          <h2>Gestion des Produits</h2>
        </div>
        <div className="card" style={{ textAlign: 'center', padding: '40px' }}>
          <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
          <p>Chargement des produits...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Gestion des Produits</h2>
        {lowStock.length > 0 && (
          <div className="alert warn">⚠️ Stock faible: {lowStock.map(p => p.name).join(', ')}</div>
        )}
      </div>

      <div className="grid two">
        <section>
          <form className="card" onSubmit={onSubmit}>
            <h3>{editing ? 'Modifier un produit' : 'Ajouter un nouveau produit'}</h3>
            <div className="form-row">
              <label>Nom</label>
              <input value={form.name} onChange={e => setForm(f => ({...f, name: e.target.value}))} required />
            </div>
            <div className="form-row">
              <label>Photo (URL) — ou importer un fichier</label>
              <div style={{display:'grid', gap:8}}>
                <input placeholder="https://...jpg" value={form.imageUrl} onChange={e => setForm(f => ({...f, imageUrl: e.target.value}))} />
                <input type="file" accept="image/*" onChange={async e => {
                  const file = e.target.files?.[0]
                  if (!file) return
                  const dataUrl = await fileToDataURL(file)
                  setForm(f => ({...f, imageUrl: dataUrl}))
                }} />
                {form.imageUrl && (
                  <div style={{display:'flex', alignItems:'center', gap:12}}>
                    <img src={form.imageUrl} alt="aperçu" style={{width:64, height:64, objectFit:'cover', borderRadius:8, border:'1px solid var(--border)'}} />
                    <button type="button" className="btn" onClick={() => setForm(f => ({...f, imageUrl: ''}))}>Retirer la photo</button>
                  </div>
                )}
              </div>
            </div>
            <div className="form-row two">
              <div>
                <label>Catégorie</label>
                <select value={form.categoryId} onChange={e => setForm(f => ({...f, categoryId: e.target.value}))}>
                  <option value="">-- Aucune --</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label>Fournisseur</label>
                <select value={form.supplierId} onChange={e => setForm(f => ({...f, supplierId: e.target.value}))}>
                  <option value="">-- Aucun --</option>
                  {suppliers.map(sup => (
                    <option key={sup.id} value={sup.id}>{sup.name}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="form-row two">
              <div>
                <label>Prix d'achat</label>
                <input 
                  type="number" 
                  min={0} 
                  step={0.001} 
                  value={form.purchasePrice || ''} 
                  onChange={e => setForm(f => ({...f, purchasePrice: e.target.valueAsNumber || 0}))} 
                  placeholder="0.000"
                  required 
                />
              </div>
              <div>
                <label>Prix de vente</label>
                <input 
                  type="number" 
                  min={0} 
                  step={0.001} 
                  value={form.salePrice || ''} 
                  onChange={e => setForm(f => ({...f, salePrice: e.target.valueAsNumber || 0}))} 
                  placeholder="0.000"
                  required 
                />
              </div>
            </div>
            <div className="form-row two">
              <div>
                <label>Quantité</label>
                <input 
                  type="number" 
                  min={0} 
                  step={1} 
                  value={form.quantity || ''} 
                  onChange={e => setForm(f => ({...f, quantity: e.target.valueAsNumber || 0}))} 
                  placeholder="0"
                  required 
                />
              </div>
              <div>
                <label>Seuil stock faible</label>
                <input 
                  type="number" 
                  min={0} 
                  step={1} 
                  value={form.lowStockThreshold || ''} 
                  onChange={e => setForm(f => ({...f, lowStockThreshold: e.target.valueAsNumber || 0}))} 
                  placeholder="5"
                />
              </div>
            </div>
            <div className="form-actions">
              <button type="submit" className="btn primary">{editing ? 'Enregistrer' : 'Ajouter'}</button>
              {editing && <button type="button" className="btn" onClick={resetForm}>Annuler</button>}
            </div>
          </form>
        </section>

        <section>
          <div className="card">
            <div className="form-row">
              <div style={{display:'flex', gap:8, alignItems:'center'}}>
                <input style={{flex:1}} placeholder="Rechercher par nom..." value={q} onChange={e => setQ(e.target.value)} />
                <button type="button" className="btn" onClick={() => exportCsv(products)}>Exporter produits (CSV)</button>
              </div>
            </div>
            <table className="table sticky-head">
              <thead>
                <tr>
                  <th className="sortable" onClick={() => toggleSort('name')}>Nom {sortKey==='name' && <SortArrow dir={sortDir} />}</th>
                  <th className="sortable" onClick={() => toggleSort('purchasePrice')}>Prix achat {sortKey==='purchasePrice' && <SortArrow dir={sortDir} />}</th>
                  <th className="sortable" onClick={() => toggleSort('salePrice')}>Prix vente {sortKey==='salePrice' && <SortArrow dir={sortDir} />}</th>
                  <th className="sortable" onClick={() => toggleSort('quantity')}>Qté {sortKey==='quantity' && <SortArrow dir={sortDir} />}</th>
                  <th className="sortable" onClick={() => toggleSort('profit')}>Bénéfice/u {sortKey==='profit' && <SortArrow dir={sortDir} />}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {pageItems.map(p => {
                  const buf = drafts[p.id]
                  const sale = buf?.salePrice ?? p.sale_price
                  const qty = buf?.quantity ?? p.quantity
                  const dirty = sale !== p.sale_price || qty !== p.quantity
                  const low = p.quantity > 0 && p.quantity <= (p.low_stock_threshold ?? 5)
                  return (
                  <>
                  <tr key={p.id} className={`${p.quantity === 0 ? 'row-out' : low ? 'row-low' : ''}`}>
                    <td>
                      <div style={{display:'flex', alignItems:'flex-start', gap:10, flexWrap:'wrap'}}>
                        {p.image_url && <img src={p.image_url} alt="" style={{width:32, height:32, objectFit:'cover', borderRadius:6, border:'1px solid var(--border)'}} />}
                        <span className="prod-name">{p.name}</span>
                        {p.quantity === 0 && <span className="badge danger">Rupture</span>}
                        {low && <span className="badge warn">Faible</span>}
                      </div>
                    </td>
                    <td>{currency(p.purchase_price)}</td>
                    <td>
                      <input
                        type="number" step={0.001} min={0}
                        style={{width:120}}
                        value={sale}
                        onChange={e => setBuf(p, { salePrice: isNaN(e.target.valueAsNumber) ? 0 : e.target.valueAsNumber })}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); saveInline(p) } }}
                      />
                    </td>
                    <td>
                      <div style={{display:'flex', alignItems:'center', gap:6}}>
                        <button className="btn" type="button" onClick={() => setBuf(p, { quantity: Math.max(0, (qty as number) - 1) })}>-</button>
                        <input
                          type="number" step={1} min={0}
                          style={{width:90}}
                          value={qty}
                          onChange={e => setBuf(p, { quantity: isNaN(e.target.valueAsNumber) ? 0 : Math.max(0, Math.trunc(e.target.valueAsNumber)) })}
                          onKeyDown={e => {
                            if (e.key === 'Enter') { e.preventDefault(); saveInline(p) }
                            if (e.key === '+') setBuf(p, { quantity: (qty as number) + 1 })
                            if (e.key === '-') setBuf(p, { quantity: Math.max(0, (qty as number) - 1) })
                          }}
                        />
                        <button className="btn" type="button" onClick={() => setBuf(p, { quantity: (qty as number) + 1 })}>+</button>
                      </div>
                    </td>
                    <td>{currency((sale as number) - p.purchase_price)}</td>
                    <td className="actions">
                      {dirty && <button className="btn primary" onClick={() => saveInline(p)}>Enregistrer</button>}
                      <button className="btn" onClick={() => edit(p)}>Modifier</button>
                      <button 
                        className="btn" 
                        onClick={() => setSelectedProductId(selectedProductId === p.id ? null : p.id)}
                        style={{background: selectedProductId === p.id ? '#10b981' : undefined, color: selectedProductId === p.id ? 'white' : undefined}}
                      >
                        Historique
                      </button>
                      <button className="btn danger" onClick={() => { if (confirm('Supprimer ce produit ?')) { deleteProductSupabase(p.id).then(() => push('success', 'Produit supprimé')).catch(err => push('error', err.message)) } }}>Supprimer</button>
                    </td>
                  </tr>
                  {selectedProductId === p.id && (
                    <tr>
                      <td colSpan={11} style={{background: '#f9fafb', padding: 16}}>
                        <ProductPurchaseHistory productId={p.id} productName={p.name} />
                      </td>
                    </tr>
                  )}
                  </>
                )})}
              </tbody>
            </table>
            <div className="table-footer">
              <div className="muted">{totalItems} produits</div>
              <div style={{display:'flex', alignItems:'center', gap:8}}>
                <label className="muted">Par page</label>
                <select value={pageSize} onChange={e => { const v = e.target.value === 'all' ? 'all' : Number(e.target.value) as any; setPageSize(v); setPage(1) }}>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={'all'}>Tous</option>
                </select>
                {pageSize !== 'all' && (
                  <>
                    <button className="btn" disabled={pageSafe <= 1} onClick={() => setPage(p => Math.max(1, p-1))}>Préc.</button>
                    <span className="muted">Page {pageSafe} / {totalPages}</span>
                    <button className="btn" disabled={pageSafe >= totalPages} onClick={() => setPage(p => Math.min(totalPages, p+1))}>Suiv.</button>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </div>
      {products.length === 0 && (
        <div className="card" style={{marginTop:16}}>
          <div className="form-actions" style={{justifyContent:'space-between'}}>
            <span className="muted">Aucun produit pour le moment.</span>
            {/* Bouton exemples désactivé - Données Supabase */}
          </div>
        </div>
      )}
    </div>
  )
}

function ProductPurchaseHistory({ productId, productName }: { productId: string; productName: string }) {
  const { purchases, recordPayment } = usePurchases()
  const { suppliers } = useSuppliers()
  const { push } = useToast()
  
  const [paymentModal, setPaymentModal] = useState<{
    purchase_id: string
    remaining_amount: number
    amount: number
  } | null>(null)
  
  const productPurchases = useMemo(() => 
    purchases
      .filter(h => h.purchase_items?.some((item: any) => item.product_id === productId))
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [purchases, productId]
  )

  const totalQuantity = useMemo(() => 
    productPurchases.reduce((sum, h) => {
      const productItem = h.purchase_items?.find((item: any) => item.product_id === productId)
      return sum + (productItem?.quantity || 0)
    }, 0),
    [productPurchases, productId]
  )

  const totalCost = useMemo(() => 
    productPurchases.reduce((sum, h) => sum + h.total_amount, 0),
    [productPurchases]
  )

  const totalPaid = useMemo(() =>
    productPurchases.reduce((sum, h) => sum + h.paid_amount, 0),
    [productPurchases]
  )

  const totalRemaining = useMemo(() =>
    productPurchases.reduce((sum, h) => sum + h.remaining_amount, 0),
    [productPurchases]
  )

  const averagePrice = totalQuantity > 0 ? totalCost / totalQuantity : 0

  function openPaymentModal(purchase: any) {
    setPaymentModal({
      purchase_id: purchase.id,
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
        push('success', '✔ Paiement complété')
      } else {
        push('success', `✔ Paiement de ${currency(paymentModal.amount)} enregistré`)
      }
      
      setPaymentModal(null)
    } catch (err: any) {
      push('error', err.message || 'Erreur lors du paiement')
    }
  }

  if (productPurchases.length === 0) {
    return (
      <div>
        <h4 style={{marginTop: 0}}>Historique des achats - {productName}</h4>
        <p className="muted">Aucun achat enregistré pour ce produit.</p>
      </div>
    )
  }

  return (
    <div>
      <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 12}}>
        <h4 style={{margin: 0}}>Historique des achats - {productName}</h4>
        <div style={{display: 'flex', gap: 16, fontSize: 13, flexWrap: 'wrap'}}>
          <div>
            <span className="muted">Total achats: </span>
            <strong>{productPurchases.length}</strong>
          </div>
          <div>
            <span className="muted">Quantité totale: </span>
            <strong>{totalQuantity}</strong>
          </div>
          <div>
            <span className="muted">Prix moyen: </span>
            <strong>{currency(averagePrice)}</strong>
          </div>
          <div>
            <span className="muted">Coût total: </span>
            <strong>{currency(totalCost)}</strong>
          </div>
          <div>
            <span className="muted">Payé: </span>
            <strong style={{color: '#10b981'}}>{currency(totalPaid)}</strong>
          </div>
          <div>
            <span className="muted">Reste: </span>
            <strong style={{color: totalRemaining > 0 ? '#dc2626' : '#10b981'}}>{currency(totalRemaining)}</strong>
          </div>
        </div>
      </div>

      <table className="table" style={{fontSize: 13}}>
        <thead>
          <tr>
            <th>Date</th>
            <th>Fournisseur</th>
            <th style={{textAlign: 'right'}}>Quantité</th>
            <th style={{textAlign: 'right'}}>Prix unitaire</th>
            <th style={{textAlign: 'right'}}>Total</th>
            <th style={{textAlign: 'right'}}>Payé</th>
            <th style={{textAlign: 'right'}}>Reste</th>
            <th>Statut</th>
            <th>Note</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {productPurchases.map(h => {
            const supplier = h.supplier_id ? suppliers.find(s => s.id === h.supplier_id) : null
            const productItem = h.purchase_items?.find((item: any) => item.product_id === productId)
            if (!productItem) return null
            
            return (
              <tr key={h.id}>
                <td>
                  <div>{new Date(h.date).toLocaleDateString('fr-FR')}</div>
                  <div className="muted" style={{fontSize: 11}}>
                    {new Date(h.date).toLocaleTimeString('fr-FR', {hour: '2-digit', minute: '2-digit'})}
                  </div>
                </td>
                <td>{supplier?.name || <span className="muted">—</span>}</td>
                <td style={{textAlign: 'right'}}>
                  <strong>{productItem.quantity}</strong>
                  {h.purchase_items && h.purchase_items.length > 1 && (
                    <div className="muted" style={{fontSize: 11}}>
                      ({h.purchase_items.length} produits)
                    </div>
                  )}
                </td>
                <td style={{textAlign: 'right'}}>{currency(productItem.purchase_price)}</td>
                <td style={{textAlign: 'right'}}><strong>{currency(productItem.quantity * productItem.purchase_price)}</strong></td>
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
                    <span className="badge" style={{background: '#10b981', color: 'white', fontSize: 11}}>Payé</span>
                  )}
                  {h.payment_status === 'unpaid' && (
                    <span className="badge danger" style={{fontSize: 11}}>Non payé</span>
                  )}
                  {h.payment_status === 'partial' && (
                    <span className="badge warn" style={{fontSize: 11}}>Partiel</span>
                  )}
                </td>
                <td>{h.note || <span className="muted">—</span>}</td>
                <td className="actions">
                  {h.remaining_amount > 0 && (
                    <button 
                      className="btn primary" 
                      style={{fontSize: 11, padding: '3px 10px'}}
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
            zIndex: 1001
          }}
          onClick={() => setPaymentModal(null)}
        >
          <div 
            className="card" 
            style={{
              width: '90%',
              maxWidth: 450,
              margin: 0
            }}
            onClick={e => e.stopPropagation()}
          >
            <h4 style={{marginTop: 0}}>Paiement - {productName}</h4>
            
            <div style={{marginBottom: 16, padding: 12, background: '#f9fafb', borderRadius: 8}}>
              <div style={{display: 'flex', justifyContent: 'space-between'}}>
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
                    amount: paymentModal.remaining_amount
                  })}
                >
                  Tout payer
                </button>
              </div>
            </div>

            {paymentModal.amount > 0 && paymentModal.amount <= paymentModal.remaining_amount && (
              <div className="alert" style={{background: '#f0fdf4', border: '1px solid #10b981', color: '#065f46', marginTop: 12, fontSize: 13}}>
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
                Valider
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

async function fileToDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

function exportCsv(products: any[]){
  const headers = ['id','name','purchasePrice','salePrice','quantity','lowStockThreshold','imageUrl','createdAt','updatedAt']
  const rows = products.map(p => headers.map(h => (p[h] ?? '')).join(','))
  const csv = [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'produits.csv'
  a.click()
  URL.revokeObjectURL(url)
}

function SortArrow({ dir }: { dir: 'asc' | 'desc' }){
  return <span className="sort-arrow" aria-hidden>{dir === 'asc' ? '↑' : '↓'}</span>
}
