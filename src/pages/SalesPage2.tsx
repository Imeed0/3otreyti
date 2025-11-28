import { useState, useMemo, useEffect } from 'react'
import { useStore } from '../store/useStore'
import { useProducts } from '../hooks/useProducts'
import { useSales } from '../hooks/useSales'
import { useCategories } from '../hooks/useCategories'
import { useClients } from '../hooks/useClients'
import { currency } from '../utils/format'
import { useToast } from '../components/Toast'
import QRCode from 'qrcode'
import { soundManager } from '../utils/sounds'

type CartLine = { productId: string; quantity: number }
type PaymentMethod = 'cash' | 'card' | 'mobile'
type PaymentType = 'cash' | 'credit'  // Espèces ou Crédit

export default function SalesPage2(){
  // Utiliser les hooks Supabase
  const { products } = useProducts()
  const { createSale, loading: saleLoading } = useSales()
  const { categories } = useCategories()
  const { clients } = useClients()
  const [lines, setLines] = useState<CartLine[]>([])
  const { push } = useToast()
  const [customerName, setCustomerName] = useState('')
  const [selectedClientId, setSelectedClientId] = useState('')
  const [note, setNote] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [discountPercent, setDiscountPercent] = useState<number>(0)
  const [received, setReceived] = useState<number>(0)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [paymentType, setPaymentType] = useState<PaymentType>('cash')  // Espèces ou Crédit
  const [fullscreen, setFullscreen] = useState(false)
  const [showCalculator, setShowCalculator] = useState(false)
  const [calculatorDisplay, setCalculatorDisplay] = useState('0')
  const [showPaymentModal, setShowPaymentModal] = useState(false)

  // Produits filtrés
  const filteredProducts = useMemo(() => {
    let filtered = products.filter(p => p.quantity > 0)
    
    if (selectedCategory) {
      filtered = filtered.filter(p => p.category_id === selectedCategory)
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(p => p.name.toLowerCase().includes(query))
    }
    
    return filtered
  }, [products, selectedCategory, searchQuery])

  // Ajouter au panier (un clic)
  function addToCart(productId: string) {
    const prod = products.find(p => p.id === productId)
    if (!prod || prod.quantity <= 0) return
    
    setLines(prev => {
      const idx = prev.findIndex(l => l.productId === productId)
      if (idx === -1) {
        soundManager.addToCart() // Son d'ajout
        return [...prev, { productId, quantity: 1 }]
      }
      const next = [...prev]
      const newQty = Math.min(next[idx].quantity + 1, prod.quantity)
      if (newQty === next[idx].quantity) {
        push('error', `Stock maximum atteint pour ${prod.name}`)
        soundManager.error() // Son d'erreur
      } else {
        soundManager.addToCart() // Son d'ajout
      }
      next[idx] = { ...next[idx], quantity: newQty }
      return next
    })
  }

  // Retirer du panier
  function removeOne(productId: string) {
    setLines(prev => {
      const idx = prev.findIndex(l => l.productId === productId)
      if (idx === -1) return prev
      const next = [...prev]
      if (next[idx].quantity <= 1) {
        soundManager.remove() // Son de suppression
        return prev.filter(l => l.productId !== productId)
      }
      soundManager.remove() // Son de suppression
      next[idx] = { ...next[idx], quantity: next[idx].quantity - 1 }
      return next
    })
  }

  // Supprimer complètement
  function removeAll(productId: string) {
    soundManager.remove() // Son de suppression
    setLines(prev => prev.filter(l => l.productId !== productId))
  }

  // Vider le panier
  function clearCart() {
    setLines([])
  }

  // Calculer totaux
  const total = useMemo(() => lines.reduce((s, l) => {
    const prod = products.find(p => p.id === l.productId)
    if (!prod) return s
    return s + l.quantity * prod.sale_price
  }, 0), [lines, products])
  
  const discountAmount = useMemo(() => Math.max(0, Math.min(100, discountPercent)) / 100 * total, [discountPercent, total])
  const totalToPay = useMemo(() => Math.max(0, total - discountAmount), [total, discountAmount])
  const changeToReturn = useMemo(() => Math.max(0, (received || 0) - totalToPay), [received, totalToPay])
  const insufficient = useMemo(() => (received || 0) < totalToPay, [received, totalToPay])

  const totalProfit = useMemo(() => lines.reduce((s, l) => {
    const prod = products.find(p => p.id === l.productId)
    if (!prod) return s
    return s + l.quantity * (prod.sale_price - prod.purchase_price)
  }, 0), [lines, products])

  // Obtenir quantité dans le panier
  function getCartQty(productId: string) {
    const item = lines.find(l => l.productId === productId)
    return item ? item.quantity : 0
  }

  // Calculatrice
  const handleCalculator = (value: string) => {
    if (value === 'C') {
      setCalculatorDisplay('0')
    } else if (value === '=') {
      try {
        const result = eval(calculatorDisplay)
        setCalculatorDisplay(result.toString())
        setReceived(result)
      } catch {
        setCalculatorDisplay('Erreur')
      }
    } else if (value === '←') {
      setCalculatorDisplay(prev => prev.length > 1 ? prev.slice(0, -1) : '0')
    } else {
      setCalculatorDisplay(prev => prev === '0' ? value : prev + value)
    }
  }

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen()
      setFullscreen(true)
    } else {
      document.exitFullscreen()
      setFullscreen(false)
    }
  }

  // Raccourcis clavier
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (e.key === 'F11') {
        e.preventDefault()
        toggleFullscreen()
      }
      if (e.key === 'Escape' && showPaymentModal) {
        setShowPaymentModal(false)
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [showPaymentModal])

  // Valider la vente
  async function handleCheckout() {
    if (lines.length === 0) {
      soundManager.error() // Son d'erreur
      push('error', 'Le panier est vide')
      return
    }
    
    // Validation selon le type de paiement
    if (paymentType === 'cash') {
      if (received < totalToPay) {
        soundManager.error() // Son d'erreur
        push('error', 'Montant reçu insuffisant')
        return
      }
    } else if (paymentType === 'credit') {
      if (!selectedClientId) {
        soundManager.error() // Son d'erreur
        push('error', 'Veuillez sélectionner un client pour le crédit')
        return
      }
    }
    
    // Calculer le montant payé
    let paidAmount = totalToPay
    let paymentStatus: 'paid' | 'credit' | 'partial' = 'paid'
    
    if (paymentType === 'credit') {
      paidAmount = received || 0 // Montant payé (peut être 0 ou partiel)
      if (paidAmount === 0) {
        paymentStatus = 'credit'
      } else if (paidAmount < totalToPay) {
        paymentStatus = 'partial'
      } else {
        paymentStatus = 'paid'
      }
    }
    
    try {
      // Préparer les items pour Supabase
      const saleItems = lines.map(l => {
        const prod = products.find(p => p.id === l.productId)
        if (!prod) {
          console.error('Produit introuvable:', l.productId, 'Dans:', products)
          throw new Error(`Produit ${l.productId} introuvable`)
        }
        
        console.log('Product found:', { id: prod.id, name: prod.name, sale_price: prod.sale_price })
        
        return {
          product_id: prod.id,
          quantity: l.quantity,
          unit_price: prod.sale_price,
          total_price: l.quantity * prod.sale_price
        }
      })
      
      console.log('Sale items prepared:', saleItems)
      
      // Créer la vente dans Supabase
      const sale = await createSale({
        items: saleItems,
        total: totalToPay,
        profit: totalProfit - discountAmount,
        discount_amount: discountAmount > 0 ? discountAmount : undefined,
        customer_name: selectedClientId 
          ? clients.find(c => c.id === selectedClientId)?.name
          : customerName.trim() || 'Client passager',
        customer_id: selectedClientId || undefined,
        payment_method: paymentMethod,
        payment_status: paymentStatus,
        paid_amount: paidAmount,
        credit_amount: paymentStatus !== 'paid' ? totalToPay - paidAmount : undefined,
        note: note.trim() || undefined
      })
      
      soundManager.saleSuccess() // Son de succès
      push('success', 'Vente enregistrée ✔')
      
      // Ajouter les items au sale pour le reçu
      const saleWithItems = {
        ...sale,
        items: saleItems.map(item => ({
          product_name_at_time: products.find(p => p.id === item.product_id)?.name || 'Produit',
          quantity: item.quantity,
          sale_price_at_time: item.unit_price,
          purchase_price_at_time: products.find(p => p.id === item.product_id)?.purchase_price || 0
        }))
      }
      
      await printReceipt(saleWithItems, received || 0, changeToReturn)
      
      setLines([])
      setSelectedClientId('')
      setCustomerName('')
      setNote('')
      setDiscountPercent(0)
      setReceived(0)
      setPaymentType('cash')
      setShowPaymentModal(false)
      
    } catch (err: any) {
      soundManager.error() // Son d'erreur
      push('error', err.message || 'Erreur de vente')
      console.error('Erreur vente:', err)
    }
  }

  // Imprimer le reçu avec QR code
  const printReceipt = async (sale: any, receivedAmount: number, change: number) => {
    console.log('printReceipt called with sale:', sale)
    
    // Générer QR code
    const qrData = JSON.stringify({
      id: sale.id,
      date: sale.date || sale.created_at || new Date().toISOString(),
      total: sale.total,
      shop: '3otreya'
    })
    
    let qrCodeDataUrl = ''
    try {
      qrCodeDataUrl = await QRCode.toDataURL(qrData, { width: 200 })
    } catch (err) {
      console.error('QR Code generation failed', err)
    }

    const w = window.open('', 'Ticket de Caisse', 'width=400,height=700')
    if (!w) return

    const items = (sale.items || []).map((it: any) => {
      const unitPrice = it.sale_price_at_time || 0
      const qty = it.quantity || 0
      const total = (unitPrice * qty).toFixed(3)
      return `
        <tr>
          <td>${it.product_name_at_time || 'Produit'}</td>
          <td style="text-align:center">${qty}</td>
          <td style="text-align:right">${unitPrice.toFixed(3)}</td>
          <td style="text-align:right">${total}</td>
        </tr>
      `
    }).join('')

    const paymentMethodLabel = '💵 Espèces'

    const discountAmount = sale.discount_amount || 0
    const discountLine = discountAmount > 0
      ? `<div class="total-line">
          <span>Remise:</span>
          <span style="color: #ef4444">-${discountAmount.toFixed(3)} TND</span>
        </div>`
      : ''

    w.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>Ticket de Caisse</title>
        <style>
          @media print {
            body { margin: 0; }
          }
          body {
            font-family: 'Courier New', monospace;
            padding: 20px;
            max-width: 380px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            border-bottom: 2px dashed #000;
            padding-bottom: 10px;
            margin-bottom: 15px;
          }
          .header h1 {
            margin: 0;
            font-size: 24px;
            font-weight: bold;
          }
          .header p {
            margin: 5px 0;
            font-size: 12px;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
          }
          th, td {
            padding: 5px 0;
            font-size: 13px;
          }
          th {
            border-bottom: 1px solid #000;
            text-align: left;
          }
          .total-section {
            border-top: 2px dashed #000;
            padding-top: 10px;
            margin-top: 10px;
          }
          .total-line {
            display: flex;
            justify-content: space-between;
            font-size: 14px;
            margin: 5px 0;
          }
          .total-line.grand-total {
            font-size: 18px;
            font-weight: bold;
            margin-top: 10px;
          }
          .qr-code {
            text-align: center;
            margin: 20px 0;
          }
          .qr-code img {
            width: 150px;
            height: 150px;
          }
          .footer {
            text-align: center;
            border-top: 2px dashed #000;
            padding-top: 10px;
            margin-top: 15px;
            font-size: 12px;
          }
          @media print {
            button { display: none; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="/src/assets/3otreyti_logo.png" alt="3otreya" style="width: 120px; height: auto; margin-bottom: 10px;" />
          <h1 style="margin: 5px 0;">3otreya</h1>
          <p>Gestion d'Épicerie</p>
          <p>Date: ${new Date(sale.date || sale.created_at || new Date()).toLocaleString('fr-TN')}</p>
          <p>N° ${sale.id.substring(0, 8).toUpperCase()}</p>
          ${sale.customer_name ? `<p>Client: ${sale.customer_name}</p>` : ''}
        </div>

        <table>
          <thead>
            <tr>
              <th>Article</th>
              <th style="text-align:center">Qté</th>
              <th style="text-align:right">P.U</th>
              <th style="text-align:right">Total</th>
            </tr>
          </thead>
          <tbody>
            ${items}
          </tbody>
        </table>

        <div class="total-section">
          ${discountLine}
          <div class="total-line grand-total">
            <span>TOTAL:</span>
            <span>${(sale.total || 0).toFixed(3)} TND</span>
          </div>
          <div class="total-line" style="margin-top: 15px;">
            <span>Mode de paiement:</span>
            <span>${paymentMethodLabel}</span>
          </div>
          <div class="total-line">
            <span>Statut:</span>
            <span style="color: ${sale.payment_status === 'paid' ? '#10b981' : sale.payment_status === 'credit' ? '#f59e0b' : '#3b82f6'}; font-weight: bold;">
              ${sale.payment_status === 'paid' ? '✅ Payé' : sale.payment_status === 'credit' ? '📝 Crédit' : '⚠️ Partiel'}
            </span>
          </div>
          ${sale.payment_status !== 'paid' ? `
            <div class="total-line">
              <span>Montant payé:</span>
              <span>${(sale.paid_amount || 0).toFixed(3)} TND</span>
            </div>
            <div class="total-line">
              <span style="color: #f59e0b; font-weight: bold;">Crédit:</span>
              <span style="color: #f59e0b; font-weight: bold;">${(sale.credit_amount || 0).toFixed(3)} TND</span>
            </div>
          ` : ''}
          ${paymentMethod === 'cash' && sale.payment_status === 'paid' ? `
            <div class="total-line">
              <span>Reçu:</span>
              <span>${(receivedAmount || 0).toFixed(3)} TND</span>
            </div>
            <div class="total-line">
              <span>Rendu:</span>
              <span>${(change || 0).toFixed(3)} TND</span>
            </div>
          ` : ''}
        </div>

        ${qrCodeDataUrl ? `
          <div class="qr-code">
            <img src="${qrCodeDataUrl}" alt="QR Code" />
            <p style="font-size: 11px; margin-top: 5px;">Scannez pour vérifier</p>
          </div>
        ` : ''}

        <div class="footer">
          <p>Merci de votre visite !</p>
          <p>À bientôt chez 3otreya 🏪</p>
          ${note ? `<p style="margin-top: 10px; font-size: 10px;">Note: ${note}</p>` : ''}
          <p style="margin-top: 10px; font-size: 10px;">
            © ${new Date().getFullYear()} 3otreya - Développé par Zayet Imed
          </p>
        </div>

        <div style="text-align: center; margin-top: 20px;">
          <button onclick="window.print()" style="padding: 10px 20px; font-size: 14px; cursor: pointer;">
            🖨️ Imprimer
          </button>
          <button onclick="window.close()" style="padding: 10px 20px; font-size: 14px; cursor: pointer; margin-left: 10px;">
            ✖️ Fermer
          </button>
        </div>
      </body>
      </html>
    `)
  }

  return (
    <div className="page" style={{ height: fullscreen ? '100vh' : 'auto' }}>
      <div className="page-header">
        <h2>🛒 Vente Rapide</h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => setShowCalculator(!showCalculator)}
            className="btn"
            style={{ fontSize: 14, fontWeight: 600 }}
          >
            🧮 Calculatrice
          </button>
          <button
            onClick={toggleFullscreen}
            className="btn"
            style={{ fontSize: 14, fontWeight: 600 }}
          >
            {fullscreen ? '↙️ Quitter' : '⛶ Plein écran'}
          </button>
        </div>
      </div>

      {/* Filtres */}
      <div className="card" style={{marginBottom: 20}}>
        <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 12}}>
          <div>
            <label>Catégorie</label>
            <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}>
              <option value="">Toutes les catégories</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label>Rechercher</label>
            <input
              type="text"
              placeholder="Nom du produit..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div style={{display: 'grid', gridTemplateColumns: '1fr 400px', gap: 24, alignItems: 'start'}}>
        {/* Grille de produits */}
        <div>
          <div style={{display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 16}}>
            {filteredProducts.length === 0 ? (
              <div className="card" style={{gridColumn: '1 / -1', textAlign: 'center', padding: 40}}>
                <p className="muted">Aucun produit disponible</p>
              </div>
            ) : (
              filteredProducts.map(product => {
                const inCart = getCartQty(product.id)
                return (
                  <div
                    key={product.id}
                    className="card"
                    onClick={() => addToCart(product.id)}
                    style={{
                      cursor: 'pointer',
                      transition: 'all 0.2s',
                      border: inCart ? '2px solid var(--primary)' : '1px solid var(--border)',
                      background: inCart ? '#fff7ed' : 'white',
                      position: 'relative',
                      padding: 12
                    }}
                  >
                    {/* Badge quantité */}
                    {inCart > 0 && (
                      <div style={{
                        position: 'absolute',
                        top: 8,
                        right: 8,
                        background: 'var(--primary)',
                        color: 'white',
                        borderRadius: '50%',
                        width: 28,
                        height: 28,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 13,
                        fontWeight: 'bold',
                        boxShadow: '0 2px 8px rgba(255, 117, 31, 0.4)'
                      }}>
                        {inCart}
                      </div>
                    )}
                    
                    {/* Image */}
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.name}
                        style={{
                          width: '100%',
                          height: 140,
                          objectFit: 'cover',
                          borderRadius: 8,
                          marginBottom: 10,
                          background: '#f3f4f6'
                        }}
                      />
                    ) : (
                      <div style={{
                        width: '100%',
                        height: 140,
                        background: 'linear-gradient(135deg, #f3f4f6, #e5e7eb)',
                        borderRadius: 8,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 48,
                        marginBottom: 10
                      }}>
                        📦
                      </div>
                    )}
                    
                    {/* Info */}
                    <h4 style={{margin: '0 0 6px 0', fontSize: 14, fontWeight: 600}}>{product.name}</h4>
                    <p className="muted" style={{fontSize: 12, margin: '0 0 8px 0'}}>
                      Stock: {product.quantity}
                    </p>
                    <p style={{fontSize: 18, fontWeight: 'bold', color: 'var(--primary)', margin: 0}}>
                      {currency(product.sale_price)}
                    </p>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Panier (sticky) */}
        <div style={{position: 'sticky', top: 20}}>
          <div className="card">
            <h3 style={{marginTop: 0, marginBottom: 16}}>🛒 Panier ({lines.length})</h3>

            {lines.length === 0 ? (
              <div style={{textAlign: 'center', padding: '60px 20px', color: 'var(--muted)'}}>
                <div style={{fontSize: 64, marginBottom: 12}}>🛒</div>
                <p>Cliquez sur les produits<br/>pour les ajouter</p>
              </div>
            ) : (
              <>
                {/* Items */}
                <div style={{maxHeight: 280, overflowY: 'auto', marginBottom: 16}}>
                  {lines.map(line => {
                    const p = products.find(pp => pp.id === line.productId)
                    if (!p) return null
                    return (
                      <div key={line.productId} style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        padding: '10px 0',
                        borderBottom: '1px solid var(--border)'
                      }}>
                        {p.image_url ? (
                          <img src={p.image_url} alt="" style={{width: 50, height: 50, objectFit: 'cover', borderRadius: 6}} />
                        ) : (
                          <div style={{width: 50, height: 50, background: '#f3f4f6', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24}}>📦</div>
                        )}
                        <div style={{flex: 1, minWidth: 0}}>
                          <div style={{fontWeight: 600, fontSize: 13, marginBottom: 3, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'}}>{p.name}</div>
                          <div className="muted" style={{fontSize: 11}}>{currency(p.sale_price)} × {line.quantity}</div>
                        </div>
                        <div style={{fontWeight: 'bold', color: 'var(--primary)', fontSize: 14}}>
                          {currency(p.sale_price * line.quantity)}
                        </div>
                        <div style={{display: 'flex', gap: 4}}>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => removeOne(line.productId)}
                            style={{width: 28, height: 28, padding: 0, fontSize: 16}}
                          >−</button>
                          <button
                            type="button"
                            className="btn"
                            onClick={() => addToCart(line.productId)}
                            style={{width: 28, height: 28, padding: 0, fontSize: 16}}
                            disabled={line.quantity >= p.quantity}
                          >+</button>
                          <button
                            type="button"
                            className="btn danger"
                            onClick={() => removeAll(line.productId)}
                            style={{width: 28, height: 28, padding: 0, fontSize: 16}}
                          >×</button>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Infos client */}
                <div style={{marginBottom: 12}}>
                  <div className="form-row" style={{marginBottom: 8}}>
                    <label style={{fontSize: 12}}>Client (optionnel)</label>
                    <select
                      value={selectedClientId}
                      onChange={e => setSelectedClientId(e.target.value)}
                      style={{fontSize: 13, padding: '6px 10px'}}
                    >
                      <option value="">👤 Client passager</option>
                      {clients.map(client => (
                        <option key={client.id} value={client.id}>
                          {client.name} {client.total_credit > 0 ? `(Dette: ${currency(client.total_credit)})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-row" style={{marginBottom: 8}}>
                    <label style={{fontSize: 12}}>Note (optionnel)</label>
                    <input
                      type="text"
                      placeholder="Observation..."
                      value={note}
                      onChange={e => setNote(e.target.value)}
                      style={{fontSize: 13, padding: '6px 10px'}}
                    />
                  </div>
                  <div className="form-row">
                    <label style={{fontSize: 12}}>Remise (%)</label>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      step={1}
                      value={discountPercent || ''}
                      onChange={e => setDiscountPercent(isNaN(e.target.valueAsNumber) ? 0 : e.target.valueAsNumber)}
                      placeholder="0"
                      style={{fontSize: 13, padding: '6px 10px'}}
                    />
                  </div>
                </div>

                {/* Résumé */}
                <div style={{
                  padding: 12,
                  background: '#f8fafc',
                  borderRadius: 8,
                  marginBottom: 12,
                  fontSize: 13
                }}>
                  <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 4}}>
                    <span className="muted">Sous-total:</span>
                    <span>{currency(total)}</span>
                  </div>
                  {discountPercent > 0 && (
                    <div style={{display: 'flex', justifyContent: 'space-between', marginBottom: 4}}>
                      <span className="muted">Remise ({discountPercent}%):</span>
                      <span style={{color: '#ef4444'}}>-{currency(discountAmount)}</span>
                    </div>
                  )}
                  <div style={{display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#059669'}}>
                    <span>Bénéfice:</span>
                    <strong>{currency(totalProfit)}</strong>
                  </div>
                </div>

                {/* Montant reçu - Retiré car on utilise le modal */}

                {/* Total */}
                <div style={{
                  padding: 16,
                  background: 'linear-gradient(135deg, var(--primary), var(--primary-700))',
                  borderRadius: 10,
                  color: 'white',
                  marginBottom: 12
                }}>
                  <div style={{fontSize: 12, opacity: 0.9, marginBottom: 4}}>Total à payer</div>
                  <div style={{fontSize: 32, fontWeight: 'bold'}}>{currency(totalToPay)}</div>
                </div>

                {/* Actions */}
                <div style={{display: 'flex', gap: 8}}>
                  <button
                    type="button"
                    onClick={clearCart}
                    className="btn"
                    style={{flex: 1}}
                  >
                    🗑️ Vider
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowPaymentModal(true)}
                    className="btn primary"
                    style={{flex: 2}}
                    disabled={lines.length === 0}
                  >
                    💳 Payer
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Modal de paiement */}
      {showPaymentModal && (
        <div style={{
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
        }}>
          <div style={{
            background: 'white',
            borderRadius: '16px',
            padding: '30px',
            maxWidth: '550px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <h3 style={{ margin: '0 0 20px 0', fontSize: '22px', fontWeight: 700 }}>
              💳 Finaliser le paiement
            </h3>

            {/* Type de paiement: Espèces ou Crédit */}
            <div className="form-row" style={{ marginBottom: 20 }}>
              <label>Type de paiement</label>
              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => setPaymentType('cash')}
                  style={{
                    flex: 1,
                    padding: '14px',
                    background: paymentType === 'cash' 
                      ? 'linear-gradient(135deg, #10b981, #059669)'
                      : 'white',
                    color: paymentType === 'cash' ? 'white' : 'var(--text)',
                    border: `2px solid ${paymentType === 'cash' ? '#10b981' : 'var(--border)'}`,
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    fontWeight: 600,
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ fontSize: '28px', marginBottom: 4 }}>💵</div>
                  Espèces
                </button>
                <button
                  onClick={() => setPaymentType('credit')}
                  style={{
                    flex: 1,
                    padding: '14px',
                    background: paymentType === 'credit' 
                      ? 'linear-gradient(135deg, #f59e0b, #d97706)'
                      : 'white',
                    color: paymentType === 'credit' ? 'white' : 'var(--text)',
                    border: `2px solid ${paymentType === 'credit' ? '#f59e0b' : 'var(--border)'}`,
                    borderRadius: '10px',
                    cursor: 'pointer',
                    fontSize: '16px',
                    fontWeight: 600,
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ fontSize: '28px', marginBottom: 4 }}>📝</div>
                  Crédit
                </button>
              </div>
            </div>

            {/* Si Crédit: sélection du client */}
            {paymentType === 'credit' && (
              <>
                <div className="form-row" style={{ marginBottom: 20 }}>
                  <label>Client <span style={{ color: '#ef4444' }}>*</span></label>
                  <select
                    value={selectedClientId}
                    onChange={e => setSelectedClientId(e.target.value)}
                    style={{ fontSize: '15px' }}
                  >
                    <option value="">-- Sélectionner un client --</option>
                    {clients.map(client => (
                      <option key={client.id} value={client.id}>
                        {client.name} {client.total_credit > 0 ? `(Dette: ${currency(client.total_credit)})` : ''}
                      </option>
                    ))}
                  </select>
                  {clients.length === 0 && (
                    <small style={{ color: '#f59e0b', marginTop: 6 }}>
                      ⚠️ Aucun client enregistré. Ajoutez-en dans Paramètres.
                    </small>
                  )}
                </div>

                {/* Montant payé (optionnel pour crédit partiel) */}
                <div className="form-row" style={{ marginBottom: 20 }}>
                  <label>Montant payé maintenant (optionnel)</label>
                  <input
                    type="number"
                    min={0}
                    max={totalToPay}
                    step={0.001}
                    value={received || ''}
                    onChange={e => setReceived(e.target.valueAsNumber || 0)}
                    placeholder="0.000"
                    style={{ fontSize: '16px', textAlign: 'right', fontWeight: 600 }}
                  />
                  <small>Laisser vide pour un crédit complet</small>
                  {received > 0 && received < totalToPay && (
                    <div style={{
                      marginTop: 10,
                      padding: '10px',
                      background: '#fef3c7',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#92400e'
                    }}>
                      Crédit restant : <strong>{currency(totalToPay - received)}</strong>
                    </div>
                  )}
                  {received >= totalToPay && (
                    <div style={{
                      marginTop: 10,
                      padding: '10px',
                      background: '#f0fdf4',
                      borderRadius: '8px',
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#166534'
                    }}>
                      ✅ Paiement complet
                    </div>
                  )}
                </div>
              </>
            )}

            {/* Si Espèces: montant reçu */}
            {paymentType === 'cash' && (
              <>
                {/* Montant reçu */}
                <div className="form-row" style={{ marginBottom: 20 }}>
                    <label>Montant reçu</label>
                    <input
                      type="number"
                      min={0}
                      step={0.001}
                      value={received || ''}
                      onChange={e => setReceived(e.target.valueAsNumber || 0)}
                      placeholder="0.000"
                      style={{ fontSize: '18px', textAlign: 'right', fontWeight: 600 }}
                    />
                    {received > 0 && (
                      <div style={{
                        marginTop: 10,
                        padding: '10px',
                        background: received >= totalToPay ? '#f0fdf4' : '#fef2f2',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: 600,
                        color: received >= totalToPay ? '#166534' : '#991b1b'
                      }}>
                        {received >= totalToPay ? (
                          <>À rendre : <strong>{currency(received - totalToPay)}</strong></>
                        ) : (
                          <>Manquant : <strong>{currency(totalToPay - received)}</strong></>
                        )}
                      </div>
                    )}
                  </div>
              </>
            )}

            {/* Résumé */}
            <div style={{
              background: '#f8fafc',
              padding: '16px',
              borderRadius: '10px',
              marginBottom: 20
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '16px' }}>
                <span>Total à payer :</span>
                <strong style={{ fontSize: '20px', color: 'var(--primary)' }}>
                  {currency(totalToPay)}
                </strong>
              </div>
              {selectedClientId && (
                <div style={{ fontSize: '13px', color: 'var(--muted)' }}>
                  Client: {clients.find(c => c.id === selectedClientId)?.name}
                </div>
              )}
              {!selectedClientId && (
                <div style={{ fontSize: '13px', color: 'var(--muted)' }}>
                  Client: 👤 Client passager
                </div>
              )}
            </div>

            {/* Boutons d'action */}
            <div style={{ display: 'flex', gap: 10, marginTop: 30 }}>
              <button
                onClick={() => setShowPaymentModal(false)}
                className="btn"
                style={{ flex: 1, padding: '14px', fontSize: '16px', fontWeight: 600 }}
              >
                Annuler
              </button>
              <button
                onClick={handleCheckout}
                disabled={
                  (paymentType === 'cash' && received < totalToPay) ||
                  (paymentType === 'credit' && !selectedClientId)
                }
                className="btn primary"
                style={{
                  flex: 1,
                  padding: '14px',
                  fontSize: '16px',
                  fontWeight: 700,
                  opacity: (
                    (paymentType === 'cash' && received < totalToPay) ||
                    (paymentType === 'credit' && !selectedClientId)
                  ) ? 0.5 : 1,
                  cursor: (
                    (paymentType === 'cash' && received < totalToPay) ||
                    (paymentType === 'credit' && !selectedClientId)
                  ) ? 'not-allowed' : 'pointer'
                }}
              >
                ✅ Confirmer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calculatrice flottante */}
      {showCalculator && (
        <div style={{
          position: 'fixed',
          bottom: 20,
          right: 20,
          background: 'white',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.2)',
          zIndex: 999
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 15
          }}>
            <h4 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>🧮 Calculatrice</h4>
            <button
              onClick={() => setShowCalculator(false)}
              style={{
                background: 'none',
                border: 'none',
                fontSize: '20px',
                cursor: 'pointer',
                color: 'var(--muted)'
              }}
            >
              ✕
            </button>
          </div>
          
          <div style={{
            background: '#1a1a2e',
            color: '#0ff',
            padding: '15px',
            borderRadius: '8px',
            fontSize: '24px',
            fontFamily: 'monospace',
            textAlign: 'right',
            marginBottom: 15,
            minHeight: 40
          }}>
            {calculatorDisplay}
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: 8
          }}>
            {['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '-', '0', '.', '=', '+'].map(btn => (
              <button
                key={btn}
                onClick={() => handleCalculator(btn === '×' ? '*' : btn === '÷' ? '/' : btn)}
                style={{
                  padding: '15px',
                  background: ['=', '+', '-', '×', '÷'].includes(btn) 
                    ? 'linear-gradient(135deg, #ff751f, #e66510)' 
                    : '#f1f1f1',
                  color: ['=', '+', '-', '×', '÷'].includes(btn) ? 'white' : 'var(--text)',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '18px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.2s'
                }}
              >
                {btn}
              </button>
            ))}
            <button
              onClick={() => handleCalculator('C')}
              style={{
                padding: '15px',
                background: '#ef4444',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                gridColumn: 'span 2'
              }}
            >
              Clear
            </button>
            <button
              onClick={() => handleCalculator('←')}
              style={{
                padding: '15px',
                background: '#6b7280',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
                gridColumn: 'span 2'
              }}
            >
              ← Effacer
            </button>
          </div>

          {calculatorDisplay !== '0' && !isNaN(Number(calculatorDisplay)) && (
            <button
              onClick={() => setReceived(Number(calculatorDisplay))}
              style={{
                width: '100%',
                marginTop: 10,
                padding: '12px',
                background: 'linear-gradient(135deg, #10b981, #059669)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer'
              }}
            >
              ↑ Utiliser ce montant
            </button>
          )}
        </div>
      )}
    </div>
  )
}
