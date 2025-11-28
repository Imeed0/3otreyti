import { useMemo, useState } from 'react'
import { useProducts } from '../hooks/useProducts'
import { useSales } from '../hooks/useSales'
import { usePurchases } from '../hooks/usePurchases'
import { useCategories } from '../hooks/useCategories'
import { useSuppliers } from '../hooks/useSuppliers'
import { currency, formatDate } from '../utils/format'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend, Area, AreaChart } from 'recharts'

const COLORS = ['#ff751f', '#e66510', '#ffa559', '#ff8c42', '#ffb380', '#ffc299', '#ffd1b3', '#ffe0cc']

// Mini Sparkline Component
function MiniSparkline({ data, color = '#ffffff' }: { data: number[], color?: string }) {
  const sparklineData = data.map((value, index) => ({ index, value }))
  
  return (
    <div style={{ width: '100%', height: '50px', marginTop: '8px' }}>
      <ResponsiveContainer>
        <AreaChart data={sparklineData} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3}/>
              <stop offset="95%" stopColor={color} stopOpacity={0}/>
            </linearGradient>
          </defs>
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke={color} 
            strokeWidth={2}
            fill={`url(#gradient-${color})`} 
            dot={false}
            isAnimationActive={true}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export default function HistoryStatsPage(){
  const { sales } = useSales()
  const { products } = useProducts()
  const { purchases } = usePurchases()
  const { categories } = useCategories()
  const { suppliers } = useSuppliers()
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year' | 'custom'>('month')
  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0,7)) // YYYY-MM
  const [selectedSale, setSelectedSale] = useState<any>(null)
  const [showDetailsModal, setShowDetailsModal] = useState(false)
  
  // Filtres avancés
  const [customStartDate, setCustomStartDate] = useState('')
  const [customEndDate, setCustomEndDate] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedSupplier, setSelectedSupplier] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  
  // Tri pour l'historique
  const [sortBy, setSortBy] = useState<'date' | 'total' | 'profit' | 'margin' | 'items'>('date')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  // Calculer les dates de période
  const { startDate, endDate } = useMemo(() => {
    const now = new Date()
    let start = new Date()
    let end = new Date()
    
    if (period === 'custom') {
      if (customStartDate && customEndDate) {
        start = new Date(customStartDate + 'T00:00:00')
        end = new Date(customEndDate + 'T23:59:59')
      } else {
        // Par défaut, dernier mois si custom non configuré
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        end = new Date(now.getFullYear(), now.getMonth(), 0)
      }
    } else if (period === 'day') {
      start = new Date(selectedDate + 'T00:00:00')
      end = new Date(selectedDate + 'T23:59:59')
    } else if (period === 'week') {
      start = new Date(now)
      start.setDate(now.getDate() - 7)
    } else if (period === 'month') {
      start = new Date(selectedDate + '-01T00:00:00')
      end = new Date(start)
      end.setMonth(end.getMonth() + 1)
      end.setDate(0) // dernier jour du mois
    } else if (period === 'year') {
      start = new Date(now.getFullYear(), 0, 1)
      end = new Date(now.getFullYear(), 11, 31)
    }
    
    return { startDate: start, endDate: end }
  }, [period, selectedDate, customStartDate, customEndDate])

  // Filtrer les ventes par période
  const filteredSales = useMemo(() => {
    let filtered = sales.filter(s => {
      const saleDate = new Date(s.date)
      return saleDate >= startDate && saleDate <= endDate
    })
    
    // Filtre par catégorie
    if (selectedCategory) {
      filtered = filtered.filter(s => 
        s.items.some(it => {
          const prod = products.find(p => p.id === it.product_id)
          return prod?.category_id === selectedCategory
        })
      )
    }
    
    // Filtre par recherche (nom client ou note)
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(s => 
        s.customerName?.toLowerCase().includes(query) ||
        s.note?.toLowerCase().includes(query) ||
        s.items.some(it => {
          const prod = products.find(p => p.id === it.product_id)
          return prod?.name.toLowerCase().includes(query)
        })
      )
    }
    
    return filtered
  }, [sales, startDate, endDate, selectedCategory, searchQuery, products])

  // Filtrer les achats par période
  const filteredPurchases = useMemo(() => {
    let filtered = purchases.filter(p => {
      const purchaseDate = new Date(p.date)
      return purchaseDate >= startDate && purchaseDate <= endDate
    })
    
    // Filtre par fournisseur
    if (selectedSupplier) {
      filtered = filtered.filter(p => p.supplier_id === selectedSupplier)
    }
    
    return filtered
  }, [purchases, startDate, endDate, selectedSupplier])

  // KPIs principaux
  const kpis = useMemo(() => {
    const totalRevenue = filteredSales.reduce((s, v) => s + v.total, 0)
    const totalProfit = filteredSales.reduce((s, v) => s + v.profit, 0)
    const totalPurchases = filteredPurchases.reduce((s, p) => s + p.total_amount, 0)
    const totalPaid = filteredPurchases.reduce((s, p) => s + p.paid_amount, 0)
    const totalDebt = filteredPurchases.reduce((s, p) => s + p.remaining_amount, 0)
    const totalSalesCount = filteredSales.length
    const totalItemsSold = filteredSales.reduce((s, v) => s + v.items.reduce((n, it) => n + it.quantity, 0), 0)
    const avgSaleValue = totalSalesCount > 0 ? totalRevenue / totalSalesCount : 0
    const profitMargin = totalRevenue > 0 ? (totalProfit / totalRevenue) * 100 : 0

    // Comparaison avec période précédente
    const prevStart = new Date(startDate)
    const prevEnd = new Date(endDate)
    const daysDiff = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24))
    prevStart.setDate(prevStart.getDate() - daysDiff)
    prevEnd.setDate(prevEnd.getDate() - daysDiff)
    
    const prevSales = sales.filter(s => {
      const saleDate = new Date(s.date)
      return saleDate >= prevStart && saleDate <= prevEnd
    })
    const prevRevenue = prevSales.reduce((s, v) => s + v.total, 0)
    const revenueGrowth = prevRevenue > 0 ? ((totalRevenue - prevRevenue) / prevRevenue) * 100 : 0

    return {
      totalRevenue,
      totalProfit,
      totalPurchases,
      totalPaid,
      totalDebt,
      totalSalesCount,
      totalItemsSold,
      avgSaleValue,
      profitMargin,
      revenueGrowth,
      netProfit: totalProfit - totalDebt
    }
  }, [filteredSales, filteredPurchases, sales, startDate, endDate])

  // Produits les plus vendus
  const topProducts = useMemo(() => {
    const productMap = new Map<string, { name: string, qty: number, revenue: number, profit: number }>()
    
    for (const s of filteredSales) {
      for (const it of s.items) {
        const prod = products.find(p => p.id === it.product_id)
        if (!prod) continue
        
        const itemRevenue = it.quantity * it.sale_price_at_time
        const itemProfit = it.quantity * (it.sale_price_at_time - it.purchase_price_at_time)
        
        const existing = productMap.get(it.product_id) || { name: prod.name, qty: 0, revenue: 0, profit: 0 }
        existing.qty += it.quantity
        existing.revenue += itemRevenue
        existing.profit += itemProfit
        productMap.set(it.product_id, existing)
      }
    }
    
    return Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10)
  }, [filteredSales, products])

  // Catégories les plus vendues
  const categoryStats = useMemo(() => {
    const catMap = new Map<string, { revenue: number, qty: number }>()
    
    for (const s of filteredSales) {
      for (const it of s.items) {
        const prod = products.find(p => p.id === it.product_id)
        if (!prod?.category_id) continue
        
        const cat = categories.find(c => c.id === prod.category_id)
        const catName = cat?.name || 'Sans catégorie'
        
        const itemRevenue = it.quantity * it.sale_price_at_time
        
        const existing = catMap.get(catName) || { revenue: 0, qty: 0 }
        existing.revenue += itemRevenue
        existing.qty += it.quantity
        catMap.set(catName, existing)
      }
    }
    
    return Array.from(catMap.entries())
      .map(([name, data]) => ({ name, value: data.revenue }))
      .sort((a, b) => b.value - a.value)
  }, [filteredSales, products, categories])

  // Ventes par jour
  const salesByDay = useMemo(() => {
    const dayMap = new Map<string, { revenue: number, profit: number, count: number }>()
    
    for (const s of filteredSales) {
      const day = s.date.slice(0, 10)
      const existing = dayMap.get(day) || { revenue: 0, profit: 0, count: 0 }
      existing.revenue += s.total
      existing.profit += s.profit
      existing.count += 1
      dayMap.set(day, existing)
    }
    
    return Array.from(dayMap.entries())
      .map(([date, data]) => ({ date, revenue: data.revenue, profit: data.profit, count: data.count }))
      .sort((a, b) => a.date.localeCompare(b.date))
  }, [filteredSales])

  // Données sparkline pour les 30 derniers jours (pour chaque KPI)
  const sparklineData = useMemo(() => {
    const last30Days = Array.from({ length: 30 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (29 - i))
      return d.toISOString().slice(0, 10)
    })
    
    const revenueData: number[] = []
    const profitData: number[] = []
    const salesCountData: number[] = []
    const itemsData: number[] = []
    const purchasesData: number[] = []
    const debtsData: number[] = []
    
    for (const day of last30Days) {
      const daySales = sales.filter(s => s.date.slice(0, 10) === day)
      const dayPurchases = purchases.filter(p => p.date.slice(0, 10) === day)
      
      revenueData.push(daySales.reduce((s, v) => s + v.total, 0))
      profitData.push(daySales.reduce((s, v) => s + v.profit, 0))
      salesCountData.push(daySales.length)
      itemsData.push(daySales.reduce((s, v) => s + v.items.reduce((n, it) => n + it.quantity, 0), 0))
      purchasesData.push(dayPurchases.reduce((s, p) => s + p.totalAmount, 0))
      debtsData.push(dayPurchases.reduce((s, p) => s + p.remainingAmount, 0))
    }
    
    return {
      revenue: revenueData,
      profit: profitData,
      salesCount: salesCountData,
      items: itemsData,
      purchases: purchasesData,
      debts: debtsData
    }
  }, [sales, purchases])

  // Fournisseurs - Dettes
  const supplierDebts = useMemo(() => {
    const debtsMap = new Map<string, { name: string, totalDebt: number, totalPurchases: number }>()
    
    for (const p of purchases) {
      if (!p.supplier_id || p.remaining_amount === 0) continue
      
      const supplier = suppliers.find(s => s.id === p.supplier_id)
      const supplierName = supplier?.name || 'Inconnu'
      
      const existing = debtsMap.get(p.supplier_id) || { name: supplierName, totalDebt: 0, totalPurchases: 0 }
      existing.totalDebt += p.remaining_amount
      existing.totalPurchases += p.total_amount
      debtsMap.set(p.supplier_id, existing)
    }
    
    return Array.from(debtsMap.values())
      .sort((a, b) => b.totalDebt - a.totalDebt)
  }, [purchases, suppliers])

  // Produits à faible rotation
  const lowRotationProducts = useMemo(() => {
    const allProductIds = new Set(products.map(p => p.id))
    const soldProductIds = new Set<string>()
    
    for (const s of filteredSales) {
      for (const it of s.items) {
        soldProductIds.add(it.productId)
      }
    }
    
    const unsold = products.filter(p => !soldProductIds.has(p.id) && p.quantity > 0)
    return unsold.slice(0, 10)
  }, [products, filteredSales])

  // Ventes triées
  const sortedSales = useMemo(() => {
    const salesWithCalc = filteredSales.map(s => {
      const itemCount = s.items.reduce((n, it) => n + it.quantity, 0)
      const margin = s.total > 0 ? (s.profit / s.total) * 100 : 0
      return { ...s, itemCount, margin }
    })

    return salesWithCalc.sort((a, b) => {
      let comparison = 0
      
      switch (sortBy) {
        case 'date':
          comparison = new Date(a.date).getTime() - new Date(b.date).getTime()
          break
        case 'total':
          comparison = a.total - b.total
          break
        case 'profit':
          comparison = a.profit - b.profit
          break
        case 'margin':
          comparison = a.margin - b.margin
          break
        case 'items':
          comparison = a.itemCount - b.itemCount
          break
      }
      
      return sortOrder === 'asc' ? comparison : -comparison
    })
  }, [filteredSales, sortBy, sortOrder])

  // Fonction pour gérer le clic sur un en-tête de colonne
  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')
    } else {
      setSortBy(column)
      setSortOrder('desc')
    }
  }

  // Icône de tri
  const SortIcon = ({ column }: { column: typeof sortBy }) => {
    if (sortBy !== column) {
      return <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>
    }
    return <span style={{ marginLeft: 4 }}>{sortOrder === 'asc' ? '↑' : '↓'}</span>
  }

  // Ouvrir modal de détails
  const openDetailsModal = (sale: any) => {
    setSelectedSale(sale)
    setShowDetailsModal(true)
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>📊 Dashboard & Statistiques</h2>
      </div>

      {/* Filtres Avancés */}
      <div className="card" style={{ marginBottom: '24px', padding: '20px' }}>
        <h3 style={{ marginTop: 0, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          🔍 Filtres Avancés
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          {/* Période */}
          <div>
            <label>Période</label>
            <select value={period} onChange={e => setPeriod(e.target.value as any)}>
              <option value="day">Jour</option>
              <option value="week">7 derniers jours</option>
              <option value="month">Mois</option>
              <option value="year">Année</option>
              <option value="custom">Personnalisée</option>
            </select>
          </div>

          {/* Date pour jour/mois */}
          {(period === 'day' || period === 'month') && (
            <div>
              <label>{period === 'day' ? 'Date' : 'Mois'}</label>
              <input
                type={period === 'day' ? 'date' : 'month'}
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
              />
            </div>
          )}

          {/* Dates personnalisées */}
          {period === 'custom' && (
            <>
              <div>
                <label>Date début</label>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={e => setCustomStartDate(e.target.value)}
                />
              </div>
              <div>
                <label>Date fin</label>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={e => setCustomEndDate(e.target.value)}
                />
              </div>
            </>
          )}

          {/* Catégorie */}
          <div>
            <label>Catégorie</label>
            <select value={selectedCategory} onChange={e => setSelectedCategory(e.target.value)}>
              <option value="">Toutes</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>

          {/* Fournisseur */}
          <div>
            <label>Fournisseur</label>
            <select value={selectedSupplier} onChange={e => setSelectedSupplier(e.target.value)}>
              <option value="">Tous</option>
              {suppliers.map(sup => (
                <option key={sup.id} value={sup.id}>{sup.name}</option>
              ))}
            </select>
          </div>

          {/* Recherche */}
          <div>
            <label>Recherche</label>
            <input
              type="text"
              placeholder="Client, produit, note..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* Bouton Reset */}
        {(selectedCategory || selectedSupplier || searchQuery || period === 'custom') && (
          <button 
            className="btn" 
            onClick={() => {
              setSelectedCategory('')
              setSelectedSupplier('')
              setSearchQuery('')
              setCustomStartDate('')
              setCustomEndDate('')
              setPeriod('month')
            }}
            style={{ marginTop: '12px', background: '#6b7280', color: 'white' }}
          >
            🔄 Réinitialiser les filtres
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: '16px', marginBottom: '24px' }}>
        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #ff751f, #e66510)', color: 'white', padding: '20px' }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>💰 Chiffre d'Affaires</div>
          <div className="kpi-value" style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '4px' }}>{currency(kpis.totalRevenue)}</div>
          <div style={{ fontSize: '13px', opacity: 0.85, display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span style={{ fontSize: '18px' }}>{kpis.revenueGrowth >= 0 ? '📈' : '📉'}</span>
            <span style={{ fontWeight: 600 }}>{kpis.revenueGrowth >= 0 ? '+' : ''}{kpis.revenueGrowth.toFixed(1)}%</span>
            <span>vs période précédente</span>
          </div>
          <MiniSparkline data={sparklineData.revenue} color="#ffffff" />
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #22c55e, #16a34a)', color: 'white', padding: '20px' }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>💵 Bénéfice Brut</div>
          <div className="kpi-value" style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '4px' }}>{currency(kpis.totalProfit)}</div>
          <div style={{ fontSize: '13px', opacity: 0.85 }}>
            Marge: <span style={{ fontWeight: 600 }}>{kpis.profitMargin.toFixed(1)}%</span>
          </div>
          <MiniSparkline data={sparklineData.profit} color="#ffffff" />
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #3b82f6, #2563eb)', color: 'white', padding: '20px' }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>🛒 Ventes</div>
          <div className="kpi-value" style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '4px' }}>{kpis.totalSalesCount}</div>
          <div style={{ fontSize: '13px', opacity: 0.85 }}>
            Panier moyen: <span style={{ fontWeight: 600 }}>{currency(kpis.avgSaleValue)}</span>
          </div>
          <MiniSparkline data={sparklineData.salesCount} color="#ffffff" />
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', color: 'white', padding: '20px' }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>📦 Articles Vendus</div>
          <div className="kpi-value" style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '4px' }}>{kpis.totalItemsSold}</div>
          <div style={{ fontSize: '13px', opacity: 0.85 }}>
            <span style={{ fontWeight: 600 }}>{filteredSales.length > 0 ? (kpis.totalItemsSold / filteredSales.length).toFixed(1) : 0}</span> articles/vente
          </div>
          <MiniSparkline data={sparklineData.items} color="#ffffff" />
        </div>

        <div className="card kpi-card" style={{ background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: 'white', padding: '20px' }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>💳 Achats Fournisseurs</div>
          <div className="kpi-value" style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '4px' }}>{currency(kpis.totalPurchases)}</div>
          <div style={{ fontSize: '13px', opacity: 0.85 }}>
            Payé: <span style={{ fontWeight: 600 }}>{currency(kpis.totalPaid)}</span>
          </div>
          <MiniSparkline data={sparklineData.purchases} color="#ffffff" />
        </div>

        <div className="card kpi-card" style={{ background: kpis.totalDebt > 0 ? 'linear-gradient(135deg, #ef4444, #dc2626)' : 'linear-gradient(135deg, #6b7280, #4b5563)', color: 'white', padding: '20px' }}>
          <div style={{ fontSize: '14px', opacity: 0.9, marginBottom: '8px' }}>⚠️ Dettes Fournisseurs</div>
          <div className="kpi-value" style={{ fontSize: '32px', fontWeight: 'bold', marginBottom: '4px' }}>{currency(kpis.totalDebt)}</div>
          <div style={{ fontSize: '13px', opacity: 0.85 }}>
            <span style={{ fontWeight: 600 }}>{kpis.totalPurchases > 0 ? ((kpis.totalDebt / kpis.totalPurchases) * 100).toFixed(1) : 0}%</span> non payé
          </div>
          <MiniSparkline data={sparklineData.debts} color="#ffffff" />
        </div>
      </div>

      <div className="grid two">
        {/* Graphique Ventes & Bénéfices par Jour */}
        <section className="card dashboard-section">
          <h3>📈 Évolution Ventes & Bénéfices</h3>
          <div className="chart-container" style={{ width: '100%', height: 300 }}>
            {salesByDay.length > 0 ? (
              <ResponsiveContainer>
                <LineChart data={salesByDay}>
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => currency(v)} />
                  <Legend />
                  <Line type="monotone" dataKey="revenue" stroke="#ff751f" strokeWidth={3} name="Ventes" dot={{ fill: '#ff751f', r: 4 }} />
                  <Line type="monotone" dataKey="profit" stroke="#22c55e" strokeWidth={3} name="Bénéfice" dot={{ fill: '#22c55e', r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--muted)' }}>
                Pas de données pour cette période
              </div>
            )}
          </div>
        </section>

        {/* Répartition par Catégorie */}
        <section className="card dashboard-section">
          <h3>🏷️ Ventes par Catégorie</h3>
          <div className="chart-container" style={{ width: '100%', height: 300 }}>
            {categoryStats.length > 0 ? (
              <ResponsiveContainer>
                <PieChart>
                  <Pie
                    data={categoryStats}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {categoryStats.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => currency(v)} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--muted)' }}>
                Pas de données pour cette période
              </div>
            )}
          </div>
        </section>

        {/* Top Produits */}
        <section className="card dashboard-section">
          <h3>🏆 Top 10 Produits (Revenus)</h3>
          {topProducts.length === 0 ? (
            <p className="muted">Aucune vente pour cette période</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table animated-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Produit</th>
                    <th>Qté</th>
                    <th>CA</th>
                    <th>Bénéfice</th>
                    <th>Marge</th>
                  </tr>
                </thead>
                <tbody>
                  {topProducts.map((p, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.qty}</td>
                      <td>{currency(p.revenue)}</td>
                      <td style={{ color: '#22c55e', fontWeight: 600 }}>{currency(p.profit)}</td>
                      <td>{p.revenue > 0 ? ((p.profit / p.revenue) * 100).toFixed(1) : 0}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Dettes Fournisseurs */}
        <section className="card dashboard-section">
          <h3>⚠️ Dettes par Fournisseur</h3>
          {supplierDebts.length === 0 ? (
            <div style={{ padding: '20px', textAlign: 'center', color: '#22c55e' }}>
              ✅ <strong>Aucune dette!</strong> Tous les fournisseurs sont payés.
            </div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table animated-table">
                <thead>
                  <tr>
                    <th>Fournisseur</th>
                    <th>Dette</th>
                    <th>Total Achats</th>
                    <th>% Non payé</th>
                  </tr>
                </thead>
                <tbody>
                  {supplierDebts.map((s, i) => (
                    <tr key={i}>
                      <td><strong>{s.name}</strong></td>
                      <td style={{ color: '#ef4444', fontWeight: 600 }}>{currency(s.totalDebt)}</td>
                      <td>{currency(s.totalPurchases)}</td>
                      <td>
                        <span className="badge danger">
                          {((s.totalDebt / s.totalPurchases) * 100).toFixed(1)}%
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Historique Détaillé */}
        <section className="card dashboard-section" style={{ gridColumn: '1 / -1' }}>
          <h3>📋 Historique des Ventes ({filteredSales.length})</h3>
          {filteredSales.length === 0 ? (
            <p className="muted">Aucune vente pour cette période</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="table animated-table">
                <thead>
                  <tr>
                    <th 
                      onClick={() => handleSort('date')}
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                      Date & Heure <SortIcon column="date" />
                    </th>
                    <th 
                      onClick={() => handleSort('items')}
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                      Articles <SortIcon column="items" />
                    </th>
                    <th 
                      onClick={() => handleSort('total')}
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                      Total <SortIcon column="total" />
                    </th>
                    <th 
                      onClick={() => handleSort('profit')}
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                      Bénéfice <SortIcon column="profit" />
                    </th>
                    <th 
                      onClick={() => handleSort('margin')}
                      style={{ cursor: 'pointer', userSelect: 'none' }}
                    >
                      Marge <SortIcon column="margin" />
                    </th>
                    <th>Client/Note</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedSales.map((s) => {
                    return (
                      <tr 
                        key={s.id}
                        onClick={() => openDetailsModal(s)}
                        style={{ cursor: 'pointer' }}
                        onMouseOver={(e) => {
                          e.currentTarget.style.background = '#f8fafc'
                        }}
                        onMouseOut={(e) => {
                          e.currentTarget.style.background = 'transparent'
                        }}
                      >
                        <td>{formatDate(s.date)}</td>
                        <td>{s.itemCount} article{s.itemCount > 1 ? 's' : ''}</td>
                        <td><strong>{currency(s.total)}</strong></td>
                        <td style={{ color: '#22c55e', fontWeight: 600 }}>{currency(s.profit)}</td>
                        <td>
                          <span className={`badge ${s.margin >= 30 ? '' : 'warn'}`}>
                            {s.margin.toFixed(1)}%
                          </span>
                        </td>
                        <td>
                          <span className="muted">
                            {s.customerName || ''}
                            {s.note ? (s.customerName ? ' — ' : '') + s.note : ''}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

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
                  🧾 Détails de la Vente
                </h3>
                <div style={{ fontSize: '14px', color: 'var(--muted)' }}>
                  {formatDate(selectedSale.date)}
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
            {(selectedSale.customerName || selectedSale.note) && (
              <div style={{
                background: '#f8fafc',
                padding: '16px',
                borderRadius: '10px',
                marginBottom: '20px'
              }}>
                {selectedSale.customerName && (
                  <div style={{ marginBottom: selectedSale.note ? '8px' : 0 }}>
                    <strong style={{ fontSize: '14px', color: 'var(--muted)' }}>Client:</strong>
                    <div style={{ fontSize: '16px', fontWeight: 600, marginTop: '4px' }}>
                      {selectedSale.customerName}
                    </div>
                  </div>
                )}
                {selectedSale.note && (
                  <div>
                    <strong style={{ fontSize: '14px', color: 'var(--muted)' }}>Note:</strong>
                    <div style={{ fontSize: '15px', marginTop: '4px' }}>
                      {selectedSale.note}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Statut de Paiement */}
            {selectedSale.paymentStatus && (
              <div style={{
                background: selectedSale.paymentStatus === 'paid' ? '#d1fae5' : 
                           selectedSale.paymentStatus === 'credit' ? '#fef3c7' : '#dbeafe',
                padding: '12px 16px',
                borderRadius: '10px',
                marginBottom: '20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <strong style={{ fontSize: '14px' }}>Statut:</strong>
                  <span style={{ 
                    marginLeft: '8px',
                    fontSize: '15px',
                    fontWeight: 600,
                    color: selectedSale.paymentStatus === 'paid' ? '#065f46' :
                           selectedSale.paymentStatus === 'credit' ? '#92400e' : '#1e40af'
                  }}>
                    {selectedSale.paymentStatus === 'paid' ? '✅ Payé' :
                     selectedSale.paymentStatus === 'credit' ? '📝 Crédit' : '⚠️ Partiel'}
                  </span>
                </div>
                {selectedSale.paymentStatus !== 'paid' && (
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '13px', color: 'var(--muted)' }}>Crédit</div>
                    <div style={{ fontSize: '18px', fontWeight: 700, color: '#f59e0b' }}>
                      {currency(selectedSale.creditAmount || 0)}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Articles */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ margin: '0 0 12px 0', fontSize: '16px', fontWeight: 700 }}>
                📦 Articles ({selectedSale.items.length})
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
              background: 'linear-gradient(135deg, #f8fafc, #f1f5f9)',
              padding: '20px',
              borderRadius: '10px',
              marginBottom: '20px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '15px' }}>
                <span style={{ color: 'var(--muted)' }}>Sous-total:</span>
                <span style={{ fontWeight: 600 }}>
                  {currency(selectedSale.discount 
                    ? selectedSale.total / (1 - (selectedSale.discount.value / 100))
                    : selectedSale.total
                  )}
                </span>
              </div>
              
              {selectedSale.discount && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', fontSize: '15px' }}>
                  <span style={{ color: 'var(--muted)' }}>
                    Remise ({selectedSale.discount.value}%):
                  </span>
                  <span style={{ fontWeight: 600, color: '#ef4444' }}>
                    -{currency(selectedSale.total / (1 - (selectedSale.discount.value / 100)) - selectedSale.total)}
                  </span>
                </div>
              )}

              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between', 
                paddingTop: '12px',
                borderTop: '2px dashed var(--border)',
                fontSize: '18px',
                fontWeight: 700
              }}>
                <span>TOTAL:</span>
                <span style={{ color: 'var(--primary)' }}>{currency(selectedSale.total)}</span>
              </div>

              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                marginTop: '12px',
                paddingTop: '12px',
                borderTop: '1px solid var(--border)',
                fontSize: '15px'
              }}>
                <span style={{ color: '#22c55e' }}>💰 Bénéfice:</span>
                <span style={{ fontWeight: 700, color: '#22c55e' }}>{currency(selectedSale.profit)}</span>
              </div>

              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                marginTop: '8px',
                fontSize: '14px'
              }}>
                <span style={{ color: 'var(--muted)' }}>Marge:</span>
                <span style={{ 
                  fontWeight: 600,
                  color: selectedSale.margin >= 30 ? '#22c55e' : '#f59e0b'
                }}>
                  {selectedSale.margin.toFixed(1)}%
                </span>
              </div>
            </div>

            {/* Bouton Fermer */}
            <button
              onClick={() => setShowDetailsModal(false)}
              style={{
                width: '100%',
                padding: '14px',
                background: 'linear-gradient(135deg, #ff751f, #e66510)',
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
                e.currentTarget.style.boxShadow = '0 6px 20px rgba(255, 117, 31, 0.4)'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = 'none'
              }}
            >
              ✔️ Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
