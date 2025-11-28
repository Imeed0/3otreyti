import { useState, useMemo } from 'react'
import { useToast } from '../components/Toast'
import { currency, formatNumber } from '../utils/format'
import { useProducts } from '../hooks/useProducts'
import { useCategories } from '../hooks/useCategories'
import { useInventory } from '../hooks/useInventory'

export default function InventoryPage() {
  const { products } = useProducts()
  const { categories } = useCategories()
  const { inventoryCounts, recordInventoryCount, applyInventoryAdjustment, clearInventoryCounts } = useInventory()
  const { push } = useToast()
  
  const [selectedProductId, setSelectedProductId] = useState('')
  const [physicalQuantity, setPhysicalQuantity] = useState(0)
  const [note, setNote] = useState('')
  
  // Mode comptage rapide
  const [quickCountMode, setQuickCountMode] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  
  // Filtres
  const [filterCategory, setFilterCategory] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [showOnlyDiscrepancies, setShowOnlyDiscrepancies] = useState(false)
  
  const selectedProduct = products.find(p => p.id === selectedProductId)
  const difference = selectedProduct ? physicalQuantity - selectedProduct.quantity : 0
  
  // Produits filtrés pour comptage rapide
  const filteredProducts = useMemo(() => {
    let filtered = products
    
    if (filterCategory) {
      filtered = filtered.filter(p => p.category_id === filterCategory)
    }
    
    if (searchTerm) {
      const term = searchTerm.toLowerCase()
      filtered = filtered.filter(p => p.name.toLowerCase().includes(term))
    }
    
    return filtered
  }, [products, filterCategory, searchTerm])
  
  // Statistiques d'inventaire
  const inventoryStats = useMemo(() => {
    const totalProducts = products.length
    const countedProducts = new Set(inventoryCounts.map(c => c.product_id)).size
    const uncountedProducts = totalProducts - countedProducts
    
    const totalDiscrepancies = inventoryCounts.reduce((sum, c) => sum + Math.abs(c.difference), 0)
    const totalSurplus = inventoryCounts.filter(c => c.difference > 0).reduce((sum, c) => sum + c.difference, 0)
    const totalMissing = inventoryCounts.filter(c => c.difference < 0).reduce((sum, c) => sum + Math.abs(c.difference), 0)
    
    const totalValue = products.reduce((sum, p) => sum + (p.quantity * p.sale_price), 0)
    const discrepancyValue = inventoryCounts.reduce((sum, c) => {
      const product = products.find(p => p.id === c.product_id)
      return sum + (product ? Math.abs(c.difference) * product.sale_price : 0)
    }, 0)
    
    return {
      totalProducts,
      countedProducts,
      uncountedProducts,
      totalDiscrepancies,
      totalSurplus,
      totalMissing,
      totalValue,
      discrepancyValue,
      accuracy: totalProducts > 0 ? ((totalProducts - inventoryCounts.filter(c => c.difference !== 0).length) / totalProducts * 100) : 100
    }
  }, [products, inventoryCounts])
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedProductId) return push('error', 'Sélectionnez un produit')
    
    try {
      await recordInventoryCount(selectedProductId, physicalQuantity, note.trim() || undefined)
      push('success', 'Comptage enregistré')
      
      // En mode rapide, passer au produit suivant
      if (quickCountMode && currentIndex < filteredProducts.length - 1) {
        const nextProduct = filteredProducts[currentIndex + 1]
        setSelectedProductId(nextProduct.id)
        setPhysicalQuantity(nextProduct.quantity)
        setCurrentIndex(currentIndex + 1)
        setNote('')
      } else {
        // Reset form
        setSelectedProductId('')
        setPhysicalQuantity(0)
        setNote('')
        setQuickCountMode(false)
        setCurrentIndex(0)
      }
    } catch (err: any) {
      push('error', err.message || 'Erreur lors du comptage')
    }
  }
  
  const startQuickCount = () => {
    if (filteredProducts.length === 0) {
      push('error', 'Aucun produit disponible')
      return
    }
    setQuickCountMode(true)
    setCurrentIndex(0)
    const firstProduct = filteredProducts[0]
    setSelectedProductId(firstProduct.id)
    setPhysicalQuantity(firstProduct.quantity)
  }
  
  const skipProduct = () => {
    if (currentIndex < filteredProducts.length - 1) {
      const nextProduct = filteredProducts[currentIndex + 1]
      setSelectedProductId(nextProduct.id)
      setPhysicalQuantity(nextProduct.quantity)
      setCurrentIndex(currentIndex + 1)
    } else {
      setQuickCountMode(false)
      setSelectedProductId('')
      setPhysicalQuantity(0)
      setCurrentIndex(0)
      push('info', 'Comptage rapide terminé')
    }
  }
  
  const handleApplyAdjustment = async (product_id: string, new_quantity: number) => {
    if (!confirm('Appliquer cet ajustement de stock ?')) return
    
    try {
      await applyInventoryAdjustment(product_id, new_quantity)
      push('success', 'Stock ajusté')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de l\'ajustement')
    }
  }
  
  const handleClearInventory = async () => {
    if (!confirm('⚠️ Voulez-vous vraiment réinitialiser tous les comptages d\'inventaire ?\n\nCette action est irréversible.')) return
    
    try {
      await clearInventoryCounts()
      push('success', 'Historique d\'inventaire réinitialisé')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de la réinitialisation')
    }
  }
  
  // Filtrer les comptages en attente (non appliqués)
  const pendingCounts = inventoryCounts.filter(count => {
    const product = products.find(p => p.id === count.product_id)
    return product && product.quantity !== count.actual_quantity && count.difference !== 0
  })
  
  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleString('fr-FR', { 
      year: 'numeric', 
      month: '2-digit', 
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>📦 Inventaire</h2>
      </div>

      {/* Statistiques d'inventaire */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)', color: 'white', padding: '16px' }}>
          <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>📊 Produits Totaux</div>
          <div className="kpi-value" style={{ fontSize: '28px', fontWeight: 'bold' }}>{inventoryStats.totalProducts}</div>
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)', color: 'white', padding: '16px' }}>
          <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>✅ Comptés</div>
          <div className="kpi-value" style={{ fontSize: '28px', fontWeight: 'bold' }}>{inventoryStats.countedProducts}</div>
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: 'white', padding: '16px' }}>
          <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>⏳ Non Comptés</div>
          <div className="kpi-value" style={{ fontSize: '28px', fontWeight: 'bold' }}>{inventoryStats.uncountedProducts}</div>
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #ef4444, #dc2626)', color: 'white', padding: '16px' }}>
          <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>⚠️ Écarts Totaux</div>
          <div className="kpi-value" style={{ fontSize: '28px', fontWeight: 'bold' }}>{formatNumber(inventoryStats.totalDiscrepancies)}</div>
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', color: 'white', padding: '16px' }}>
          <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>📈 Précision</div>
          <div className="kpi-value" style={{ fontSize: '28px', fontWeight: 'bold' }}>{inventoryStats.accuracy.toFixed(1)}%</div>
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #ff751f, #e66510)', color: 'white', padding: '16px' }}>
          <div style={{ fontSize: '13px', opacity: 0.9, marginBottom: '4px' }}>💰 Valeur Stock</div>
          <div className="kpi-value" style={{ fontSize: '24px', fontWeight: 'bold' }}>{currency(inventoryStats.totalValue)}</div>
        </div>
      </div>

      {/* Filtres et Mode Rapide */}
      <div className="card" style={{ marginBottom: '24px', padding: '20px' }}>
        <h3 style={{ marginTop: 0, marginBottom: '16px' }}>🔍 Filtres & Options</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px', marginBottom: '12px' }}>
          <div>
            <label>Catégorie</label>
            <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}>
              <option value="">Toutes les catégories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label>Recherche</label>
            <input
              type="text"
              placeholder="Nom du produit..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          {!quickCountMode && (
            <button
              onClick={startQuickCount}
              className="btn primary"
              disabled={filteredProducts.length === 0}
            >
              ⚡ Démarrer Comptage Rapide ({filteredProducts.length} produits)
            </button>
          )}
          
          {quickCountMode && (
            <>
              <div style={{ padding: '8px 16px', background: '#eff6ff', border: '2px solid #3b82f6', borderRadius: '8px', fontWeight: 600, color: '#1e40af' }}>
                🏃 Mode Rapide: {currentIndex + 1} / {filteredProducts.length}
              </div>
              <button
                onClick={() => {
                  setQuickCountMode(false)
                  setSelectedProductId('')
                  setPhysicalQuantity(0)
                  setCurrentIndex(0)
                }}
                className="btn"
                style={{ background: '#ef4444', color: 'white' }}
              >
                ✕ Arrêter
              </button>
            </>
          )}
        </div>
      </div>

      <div className="grid two">
        {/* Count Form */}
        <section className="card">
          <h3>
            {quickCountMode ? `⚡ Comptage Rapide (${currentIndex + 1}/${filteredProducts.length})` : 'Nouveau Comptage'}
          </h3>
          <form onSubmit={handleSubmit}>
            {!quickCountMode && (
              <div className="form-row">
                <label>Produit *</label>
                <select 
                  value={selectedProductId} 
                  onChange={e => {
                    const productId = e.target.value
                    setSelectedProductId(productId)
                    const product = products.find(p => p.id === productId)
                    if (product) setPhysicalQuantity(product.quantity)
                  }}
                  required
                >
                  <option value="">-- Sélectionnez un produit --</option>
                  {products.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Stock système: {formatNumber(p.quantity)})
                    </option>
                  ))}
                </select>
              </div>
            )}
            
            {selectedProduct && (
              <>
                {quickCountMode && (
                  <div className="alert" style={{ background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)', border: '2px solid #3b82f6', marginBottom: '12px' }}>
                    <strong style={{ fontSize: '1.1rem' }}>{selectedProduct.name}</strong>
                  </div>
                )}
                
                <div className="alert" style={{ background: 'linear-gradient(135deg, #f0f9ff, #e0f2fe)', border: '1px solid #7dd3fc' }}>
                  <strong>Stock actuel (système):</strong> {formatNumber(selectedProduct.quantity)} unités
                </div>
              </>
            )}
            
            <div className="form-row">
              <label>Quantité Physique Comptée *</label>
              <input
                type="number"
                min={0}
                step={1}
                value={physicalQuantity || ''}
                onChange={e => setPhysicalQuantity(e.target.valueAsNumber || 0)}
                placeholder="0"
                required
                autoFocus={quickCountMode}
                style={{ fontSize: '1.2rem', padding: '14px' }}
              />
            </div>
            
            {selectedProduct && (
              <div className={`alert ${difference === 0 ? '' : 'warn'}`}>
                <strong>Différence:</strong> {difference > 0 ? '+' : ''}{formatNumber(difference)} unités
                {difference !== 0 && (
                  <div style={{ fontSize: '0.875rem', marginTop: '0.25rem' }}>
                    {difference > 0 ? '⬆️ Surplus' : '⬇️ Manquant'}
                  </div>
                )}
                {difference !== 0 && selectedProduct && (
                  <div style={{ fontSize: '0.875rem', marginTop: '0.25rem', color: '#ef4444', fontWeight: 600 }}>
                    Valeur écart: {currency(Math.abs(difference) * selectedProduct.sale_price)}
                  </div>
                )}
              </div>
            )}
            
            <div className="form-row">
              <label>Note (optionnel)</label>
              <textarea
                value={note}
                onChange={e => setNote(e.target.value)}
                placeholder="Ex: Comptage annuel, vérification après livraison..."
                rows={3}
                style={{
                  width: '100%',
                  padding: '10px',
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontFamily: 'inherit',
                  resize: 'vertical'
                }}
              />
            </div>
            
            <div className="form-actions" style={{ display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn primary" style={{ flex: 1 }}>
                {quickCountMode ? '✓ Valider & Suivant' : '📝 Enregistrer le Comptage'}
              </button>
              {quickCountMode && (
                <button
                  type="button"
                  onClick={skipProduct}
                  className="btn"
                  style={{ background: '#94a3b8', color: 'white' }}
                >
                  ⏭️ Passer
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Pending Counts */}
        <section className="card">
          <h3>Comptages en Attente</h3>
          {pendingCounts.length === 0 ? (
            <p className="muted">Aucun comptage en attente</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {pendingCounts.slice(0, 10).map(count => {
                const product = products.find(p => p.id === count.product_id)
                return (
                  <div 
                    key={count.id} 
                    style={{
                      padding: '1rem',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      background: '#fff'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '0.5rem' }}>
                      <strong style={{ fontSize: '0.95rem' }}>{product?.name || 'Produit inconnu'}</strong>
                      <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {formatDate(count.date)}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.875rem', color: '#475569', marginBottom: '0.5rem' }}>
                      <div>Système: {formatNumber(count.system_quantity)} → Physique: {formatNumber(count.actual_quantity)}</div>
                      <div style={{ 
                        fontWeight: 600, 
                        color: count.difference === 0 ? '#10b981' : count.difference > 0 ? '#3b82f6' : '#ef4444'
                      }}>
                        Différence: {count.difference > 0 ? '+' : ''}{formatNumber(count.difference)}
                      </div>
                    </div>
                    {count.note && (
                      <div style={{ fontSize: '0.8rem', color: '#64748b', fontStyle: 'italic', marginBottom: '0.5rem' }}>
                        {count.note}
                      </div>
                    )}
                    <button
                      onClick={() => handleApplyAdjustment(count.product_id, count.actual_quantity)}
                      className="btn primary"
                      style={{ fontSize: '0.8rem', padding: '6px 12px' }}
                    >
                      ✓ Appliquer l'Ajustement
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      </div>

      {/* History Table */}
      <section className="card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <h3 style={{ margin: 0 }}>Historique des Comptages</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={showOnlyDiscrepancies}
                onChange={e => setShowOnlyDiscrepancies(e.target.checked)}
              />
              <span>Afficher uniquement les écarts</span>
            </label>
            {inventoryCounts.length > 0 && (
              <button
                onClick={handleClearInventory}
                className="btn"
                style={{ background: '#ef4444', color: 'white', padding: '8px 16px' }}
              >
                🗑️ Réinitialiser l'historique
              </button>
            )}
          </div>
        </div>
        <div className="table-container">
          <table className="table animated-table">
            <thead className="sticky-head">
              <tr>
                <th>Date</th>
                <th>Produit</th>
                <th style={{ textAlign: 'right' }}>Stock Système</th>
                <th style={{ textAlign: 'right' }}>Quantité Comptée</th>
                <th style={{ textAlign: 'right' }}>Différence</th>
                <th style={{ textAlign: 'right' }}>Valeur Écart</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {inventoryCounts.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                    Aucun comptage
                  </td>
                </tr>
              ) : (
                inventoryCounts
                  .filter(count => !showOnlyDiscrepancies || count.difference !== 0)
                  .map(count => {
                    const product = products.find(p => p.id === count.product_id)
                    const discrepancyValue = product ? Math.abs(count.difference) * product.sale_price : 0
                    
                    return (
                      <tr key={count.id}>
                        <td>{formatDate(count.date)}</td>
                        <td><strong>{product?.name || 'Produit inconnu'}</strong></td>
                        <td style={{ textAlign: 'right' }}>{formatNumber(count.system_quantity)}</td>
                        <td style={{ textAlign: 'right' }}>{formatNumber(count.actual_quantity)}</td>
                        <td style={{ 
                          textAlign: 'right',
                          fontWeight: 600,
                          color: count.difference === 0 ? '#10b981' : count.difference > 0 ? '#3b82f6' : '#ef4444'
                        }}>
                          {count.difference > 0 ? '+' : ''}{formatNumber(count.difference)}
                        </td>
                        <td style={{ 
                          textAlign: 'right',
                          fontWeight: 600,
                          color: count.difference === 0 ? '#10b981' : '#ef4444'
                        }}>
                          {count.difference === 0 ? '—' : currency(discrepancyValue)}
                        </td>
                        <td style={{ fontSize: '0.85rem', color: '#64748b' }}>
                          {count.note || '—'}
                        </td>
                      </tr>
                    )
                  })
              )}
            </tbody>
          </table>
        </div>
        
        {/* Résumé des écarts */}
        {inventoryCounts.length > 0 && (
          <div style={{ marginTop: '16px', padding: '16px', background: '#f8fafc', borderRadius: '8px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Surplus Total</div>
              <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#3b82f6' }}>
                +{formatNumber(inventoryStats.totalSurplus)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Manquants Total</div>
              <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#ef4444' }}>
                -{formatNumber(inventoryStats.totalMissing)}
              </div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>Valeur des Écarts</div>
              <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#f59e0b' }}>
                {currency(inventoryStats.discrepancyValue)}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
