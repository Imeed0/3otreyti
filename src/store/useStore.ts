import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { v4 as uuid } from 'uuid'

export type Category = {
  id: string
  name: string
  color?: string
  createdAt: string
}

export type Supplier = {
  id: string
  name: string
  phone?: string
  email?: string
  address?: string
  createdAt: string
}

export type Client = {
  id: string
  name: string
  phone?: string
  email?: string
  address?: string
  totalCredit: number  // Total des crédits en cours
  createdAt: string
}

export type CreditPayment = {
  id: string
  saleId: string
  clientId: string
  date: string
  amount: number  // Montant payé
  note?: string
}

export type PurchaseItem = {
  productId: string
  productNameAtTime: string
  quantity: number
  purchasePrice: number
}

export type PurchaseHistory = {
  id: string
  date: string
  items: PurchaseItem[]  // Liste des produits achetés
  supplierId?: string
  note?: string
  totalAmount: number  // Montant total de l'achat
  paidAmount: number   // Montant payé
  remainingAmount: number  // Reste à payer
  paymentStatus: 'paid' | 'unpaid' | 'partial'  // Statut du paiement
}

export type Product = {
  id: string
  name: string
  categoryId?: string
  supplierId?: string
  purchasePrice: number  // Prix d'achat moyen ou dernier
  salePrice: number
  quantity: number
  lowStockThreshold?: number
  imageUrl?: string
  createdAt: string
  updatedAt: string
}

export type SaleItem = {
  productId: string
  quantity: number
  salePriceAtTime: number
  purchasePriceAtTime: number
  productNameAtTime: string
}

export type Sale = {
  id: string
  date: string
  items: SaleItem[]
  total: number
  profit: number
  customerName?: string
  customerId?: string  // ID du client si assigné
  note?: string
  discount?: { type: 'percent' | 'amount'; value: number }
  paymentMethod?: 'cash' | 'card' | 'mobile'  // Moyen de paiement
  paymentStatus: 'paid' | 'credit' | 'partial'  // Statut: payé, crédit, partiel
  paidAmount: number  // Montant payé
  creditAmount: number  // Montant en crédit
}

export type InventoryCount = {
  id: string
  date: string
  productId: string
  systemQuantity: number
  physicalQuantity: number
  difference: number
  note?: string
}

type State = {
  products: Product[]
  sales: Sale[]
  categories: Category[]
  suppliers: Supplier[]
  clients: Client[]  // Liste des clients
  creditPayments: CreditPayment[]  // Paiements de crédits
  inventoryCounts: InventoryCount[]
  purchaseHistory: PurchaseHistory[]  // Historique des achats
  lowStockAlerts: boolean  // Activer/désactiver les alertes
  currentYouTubeVideo: string | null  // ID de la vidéo YouTube en cours
  youtubeVideoTitle: string  // Titre de la vidéo en cours
  isAuthenticated: boolean  // État d'authentification
  currentUser: string | null  // Nom de l'utilisateur connecté
}

type Actions = {
  addProduct: (p: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>) => void
  updateProduct: (p: Omit<Product, 'createdAt' | 'updatedAt'>) => void
  deleteProduct: (id: string) => void
  performSale: (
    items: { productId: string; quantity: number; unitPrice?: number }[],
    opts?: { 
      customerName?: string
      customerId?: string
      note?: string
      ticketDiscountPercent?: number
      ticketDiscountAmount?: number
      paymentMethod?: 'cash' | 'card' | 'mobile'
      paidAmount?: number  // Montant payé (pour crédit partiel)
    }
  ) => { ok: boolean; error?: string; sale?: Sale }
  adjustStock: (productId: string, delta: number) => void
  seedSampleProducts: () => void
  resetAll: () => void
  importProducts: (items: Partial<Product>[], mode: 'append' | 'replace') => { ok: boolean; added: number; updated: number }
  
  // Purchase History
  recordPurchase: (items: { productId: string; quantity: number; purchasePrice: number }[], paidAmount: number, supplierId?: string, note?: string) => void
  updatePurchasePayment: (purchaseId: string, additionalPayment: number) => void
  
  // Categories
  addCategory: (name: string, color?: string) => void
  updateCategory: (id: string, name: string, color?: string) => void
  deleteCategory: (id: string) => void
  
  // Suppliers
  addSupplier: (s: Omit<Supplier, 'id' | 'createdAt'>) => void
  updateSupplier: (s: Omit<Supplier, 'createdAt'>) => void
  deleteSupplier: (id: string) => void
  
  // Clients
  addClient: (c: Omit<Client, 'id' | 'totalCredit' | 'createdAt'>) => void
  updateClient: (c: Omit<Client, 'totalCredit' | 'createdAt'>) => void
  deleteClient: (id: string) => void
  
  // Credit Payments
  recordCreditPayment: (saleId: string, clientId: string, amount: number, note?: string) => void
  
  // Inventory
  recordInventoryCount: (productId: string, physicalQuantity: number, note?: string) => void
  applyInventoryAdjustment: (countId: string) => void
  clearInventoryCounts: () => void
  
  // Alerts
  toggleLowStockAlerts: () => void
  
  // YouTube Player
  setYouTubeVideo: (videoId: string | null, title?: string) => void
  
  // Authentication
  login: (username: string) => void
  logout: () => void
}

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => ({
      products: [],
      sales: [],
      categories: [],
      suppliers: [],
      clients: [],
      creditPayments: [],
      inventoryCounts: [],
      purchaseHistory: [],
      lowStockAlerts: true,
      currentYouTubeVideo: null,
      youtubeVideoTitle: '',
      isAuthenticated: false,
      currentUser: null,

      addProduct: (p) => set(state => {
        const now = new Date().toISOString()
        const product: Product = { id: uuid(), createdAt: now, updatedAt: now, ...p }
        return { products: [product, ...state.products] }
      }),

      updateProduct: (p) => set(state => {
        const now = new Date().toISOString()
        const products = state.products.map(prod => prod.id === p.id ? { ...prod, ...p, updatedAt: now } : prod)
        return { products }
      }),

      deleteProduct: (id) => set(state => ({ products: state.products.filter(p => p.id !== id) })),

      adjustStock: (productId, delta) => set(state => ({
        products: state.products.map(p => p.id === productId ? { ...p, quantity: Math.max(0, p.quantity + delta), updatedAt: new Date().toISOString() } : p)
      })),

      recordPurchase: (items, paidAmount, supplierId, note) => set(state => {
        // Calculer le montant total
        const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.purchasePrice), 0)
        const paid = Math.max(0, Math.min(paidAmount, totalAmount))
        const remaining = totalAmount - paid
        
        let paymentStatus: 'paid' | 'unpaid' | 'partial'
        if (paid === 0) {
          paymentStatus = 'unpaid'
        } else if (remaining === 0) {
          paymentStatus = 'paid'
        } else {
          paymentStatus = 'partial'
        }
        
        // Créer les items avec les noms des produits
        const purchaseItems: PurchaseItem[] = items.map(item => {
          const product = state.products.find(p => p.id === item.productId)
          return {
            productId: item.productId,
            productNameAtTime: product?.name || 'Produit inconnu',
            quantity: item.quantity,
            purchasePrice: item.purchasePrice
          }
        })
        
        const purchase: PurchaseHistory = {
          id: uuid(),
          date: new Date().toISOString(),
          items: purchaseItems,
          totalAmount,
          paidAmount: paid,
          remainingAmount: remaining,
          paymentStatus,
          supplierId,
          note
        }
        
        // Mettre à jour le stock de tous les produits
        const updatedProducts = state.products.map(p => {
          const item = items.find(i => i.productId === p.id)
          if (item) {
            return { ...p, quantity: p.quantity + item.quantity, updatedAt: new Date().toISOString() }
          }
          return p
        })
        
        return {
          purchaseHistory: [purchase, ...state.purchaseHistory],
          products: updatedProducts
        }
      }),

      updatePurchasePayment: (purchaseId, additionalPayment) => set(state => {
        return {
          purchaseHistory: state.purchaseHistory.map(p => {
            if (p.id !== purchaseId) return p
            
            const newPaidAmount = Math.min(p.paidAmount + additionalPayment, p.totalAmount)
            const newRemainingAmount = p.totalAmount - newPaidAmount
            
            let newPaymentStatus: 'paid' | 'unpaid' | 'partial'
            if (newPaidAmount === 0) {
              newPaymentStatus = 'unpaid'
            } else if (newRemainingAmount === 0) {
              newPaymentStatus = 'paid'
            } else {
              newPaymentStatus = 'partial'
            }
            
            return {
              ...p,
              paidAmount: newPaidAmount,
              remainingAmount: newRemainingAmount,
              paymentStatus: newPaymentStatus
            }
          })
        }
      }),

      performSale: (items, opts) => {
        // validate stock
        const state = get()
        for (const it of items) {
          const prod = state.products.find(p => p.id === it.productId)
          if (!prod) return { ok: false, error: 'Produit introuvable' }
          if (it.quantity <= 0) return { ok: false, error: 'Quantité invalide' }
          if (it.quantity > prod.quantity) return { ok: false, error: `Stock insuffisant pour ${prod.name}` }
        }
        // compute sale and update stock
        const saleItems: SaleItem[] = items.map(it => {
          const prod = state.products.find(p => p.id === it.productId)!
          return {
            productId: it.productId,
            quantity: it.quantity,
            salePriceAtTime: it.unitPrice !== undefined ? it.unitPrice : prod.salePrice,
            purchasePriceAtTime: prod.purchasePrice,
            productNameAtTime: prod.name,
          }
        })
        const grossTotal = saleItems.reduce((s, it) => s + it.salePriceAtTime * it.quantity, 0)
        const grossProfit = saleItems.reduce((s, it) => s + (it.salePriceAtTime - it.purchasePriceAtTime) * it.quantity, 0)

        let total = grossTotal
        let profit = grossProfit
        let discount: Sale['discount'] | undefined = undefined
        if (opts?.ticketDiscountPercent && opts.ticketDiscountPercent > 0) {
          const pct = Math.min(100, Math.max(0, opts.ticketDiscountPercent))
          const factor = (100 - pct) / 100
          total = Math.max(0, Math.round(grossTotal * factor * 1000) / 1000)
          profit = Math.round(grossProfit * factor * 1000) / 1000
          discount = { type: 'percent', value: pct }
        } else if (opts?.ticketDiscountAmount && opts.ticketDiscountAmount > 0) {
          const amt = Math.min(grossTotal, Math.max(0, opts.ticketDiscountAmount))
          total = Math.max(0, Math.round((grossTotal - amt) * 1000) / 1000)
          const factor = total === 0 || grossTotal === 0 ? 0 : total / grossTotal
          profit = Math.round(grossProfit * factor * 1000) / 1000
          discount = { type: 'amount', value: amt }
        }

        // Gérer le paiement (espèces, crédit, partiel)
        const paidAmount = opts?.paidAmount !== undefined ? opts.paidAmount : total
        const creditAmount = Math.max(0, total - paidAmount)
        
        let paymentStatus: 'paid' | 'credit' | 'partial'
        if (paidAmount >= total) {
          paymentStatus = 'paid'
        } else if (paidAmount === 0) {
          paymentStatus = 'credit'
        } else {
          paymentStatus = 'partial'
        }

        const sale: Sale = { 
          id: uuid(), 
          date: new Date().toISOString(), 
          items: saleItems, 
          total, 
          profit, 
          customerName: opts?.customerName, 
          customerId: opts?.customerId,
          note: opts?.note, 
          discount,
          paymentMethod: opts?.paymentMethod || 'cash',
          paymentStatus,
          paidAmount,
          creditAmount
        }

        // Mettre à jour le crédit du client si applicable
        let updatedClients = state.clients
        if (opts?.customerId && creditAmount > 0) {
          updatedClients = state.clients.map(c => 
            c.id === opts.customerId 
              ? { ...c, totalCredit: c.totalCredit + creditAmount }
              : c
          )
        }

        set({
          products: state.products.map(p => {
            const it = items.find(i => i.productId === p.id)
            if (!it) return p
            return { ...p, quantity: p.quantity - it.quantity, updatedAt: new Date().toISOString() }
          }),
          sales: [sale, ...state.sales],
          clients: updatedClients
        })

        return { ok: true, sale }
      },

      seedSampleProducts: () => set(state => {
        if (state.products.length > 0) return {}
        const now = new Date().toISOString()
        
        // Seed categories
        const categories: Category[] = [
          { id: uuid(), name: 'Alimentaire', color: '#10b981', createdAt: now },
          { id: uuid(), name: 'Boissons', color: '#3b82f6', createdAt: now },
          { id: uuid(), name: 'Hygiène', color: '#8b5cf6', createdAt: now },
        ]
        
        // Seed suppliers
        const suppliers: Supplier[] = [
          { id: uuid(), name: 'SOPAL', phone: '05 37 12 34 56', email: 'contact@sopal.ma', createdAt: now },
          { id: uuid(), name: 'Centrale Laitière', phone: '05 22 98 76 54', createdAt: now },
          { id: uuid(), name: 'Lesieur Cristal', phone: '05 22 45 67 89', createdAt: now },
        ]
        
        const mk = (name:string, pa:number, pv:number, q:number, low=5, catId?: string, supId?: string): Product => ({
          id: uuid(), 
          name, 
          purchasePrice: pa, 
          salePrice: pv, 
          quantity: q, 
          lowStockThreshold: low, 
          categoryId: catId,
          supplierId: supId,
          createdAt: now, 
          updatedAt: now
        })
        
        const samples = [
          mk('Pain', 0.300, 0.500, 50, 5, categories[0].id, suppliers[0].id),
          mk('Lait 1L', 1.500, 2.200, 40, 10, categories[1].id, suppliers[1].id),
          mk('Sucre 1kg', 2.000, 2.600, 30, 5, categories[0].id, suppliers[0].id),
          mk('Café 250g', 3.800, 4.500, 20, 5, categories[1].id, suppliers[0].id),
          mk('Huile 1L', 7.000, 7.800, 25, 5, categories[0].id, suppliers[2].id),
          mk('Pâtes 500g', 1.000, 1.400, 60, 10, categories[0].id, suppliers[0].id),
        ]
        
        return { products: samples, categories, suppliers }
      }),

      resetAll: () => set(() => ({ 
        products: [], 
        sales: [], 
        categories: [], 
        suppliers: [], 
        inventoryCounts: [],
        purchaseHistory: [],
        lowStockAlerts: true,
        currentYouTubeVideo: null,
        youtubeVideoTitle: ''
      })),

      importProducts: (items, mode) => {
        // sanitize
        const now = new Date().toISOString()
        const norm = (it: Partial<Product>): Product | null => {
          const name = (it.name || '').toString().trim()
          if (!name) return null
          const purchasePrice = Number(it.purchasePrice ?? 0)
          const salePrice = Number(it.salePrice ?? 0)
          const quantity = Math.max(0, Math.floor(Number(it.quantity ?? 0)))
          const lowStockThreshold = it.lowStockThreshold !== undefined ? Math.max(0, Math.floor(Number(it.lowStockThreshold))) : 5
          const imageUrl = it.imageUrl ? String(it.imageUrl) : undefined
          return {
            id: it.id && String(it.id).trim() ? String(it.id) : uuid(),
            name,
            purchasePrice: isNaN(purchasePrice) ? 0 : purchasePrice,
            salePrice: isNaN(salePrice) ? 0 : salePrice,
            quantity: isNaN(quantity) ? 0 : quantity,
            lowStockThreshold,
            imageUrl,
            createdAt: it.createdAt && String(it.createdAt).trim() ? String(it.createdAt) : now,
            updatedAt: now,
          }
        }

        const valid: Product[] = []
        for (const it of items) {
          const v = norm(it)
          if (v) valid.push(v)
        }

        let added = 0, updated = 0
        set(state => {
          if (mode === 'replace') {
            added = valid.length
            return { products: valid }
          }
          // append mode: merge by name (update if exists, else add)
          const byName = new Map(state.products.map(p => [p.name.toLowerCase(), p]))
          for (const p of valid) {
            const key = p.name.toLowerCase()
            if (byName.has(key)) {
              const exist = byName.get(key)!
              const merged = { ...exist, ...p, id: exist.id, createdAt: exist.createdAt, updatedAt: now }
              byName.set(key, merged)
              updated++
            } else {
              byName.set(key, p)
              added++
            }
          }
          return { products: Array.from(byName.values()) }
        })

        return { ok: true, added, updated }
      },

      // Categories
      addCategory: (name, color) => {
        const newCat: Category = {
          id: uuid(),
          name,
          color,
          createdAt: new Date().toISOString()
        }
        set(state => ({ categories: [...state.categories, newCat] }))
      },

      updateCategory: (id, name, color) => set(state => ({
        categories: state.categories.map(c => c.id === id ? { ...c, name, color } : c)
      })),

      deleteCategory: (id) => set(state => {
        // Remove category reference from products
        const updatedProducts = state.products.map(p => 
          p.categoryId === id ? { ...p, categoryId: undefined, updatedAt: new Date().toISOString() } : p
        )
        return {
          categories: state.categories.filter(c => c.id !== id),
          products: updatedProducts
        }
      }),

      // Suppliers
      addSupplier: (sup) => {
        const newSup: Supplier = {
          id: uuid(),
          name: sup.name,
          phone: sup.phone,
          email: sup.email,
          address: sup.address,
          createdAt: new Date().toISOString()
        }
        set(state => ({ suppliers: [...state.suppliers, newSup] }))
      },

      updateSupplier: (sup) => set(state => ({
        suppliers: state.suppliers.map(s => s.id === sup.id ? { ...s, ...sup } : s)
      })),

      deleteSupplier: (id) => set(state => {
        // Remove supplier reference from products
        const updatedProducts = state.products.map(p => 
          p.supplierId === id ? { ...p, supplierId: undefined, updatedAt: new Date().toISOString() } : p
        )
        return {
          suppliers: state.suppliers.filter(s => s.id !== id),
          products: updatedProducts
        }
      }),

      // Clients
      addClient: (c) => set(state => {
        const client: Client = {
          id: uuid(),
          ...c,
          totalCredit: 0,
          createdAt: new Date().toISOString()
        }
        return { clients: [client, ...state.clients] }
      }),

      updateClient: (c) => set(state => ({
        clients: state.clients.map(client => client.id === c.id ? { ...client, ...c } : client)
      })),

      deleteClient: (id) => set(state => {
        // Vérifier s'il y a des crédits en cours
        const client = state.clients.find(c => c.id === id)
        if (client && client.totalCredit > 0) {
          console.warn(`Le client ${client.name} a encore ${client.totalCredit} TND de crédit`)
        }
        return {
          clients: state.clients.filter(c => c.id !== id)
        }
      }),

      // Credit Payments
      recordCreditPayment: (saleId, clientId, amount, note) => {
        const state = get()
        const sale = state.sales.find(s => s.id === saleId)
        const client = state.clients.find(c => c.id === clientId)
        
        if (!sale || !client) return
        if (amount <= 0 || amount > sale.creditAmount) return

        const payment: CreditPayment = {
          id: uuid(),
          saleId,
          clientId,
          date: new Date().toISOString(),
          amount,
          note
        }

        // Mettre à jour la vente
        const updatedSales = state.sales.map(s => {
          if (s.id !== saleId) return s
          
          const newPaidAmount = s.paidAmount + amount
          const newCreditAmount = s.creditAmount - amount
          
          let newPaymentStatus: 'paid' | 'credit' | 'partial'
          if (newCreditAmount === 0) {
            newPaymentStatus = 'paid'
          } else if (newPaidAmount === 0) {
            newPaymentStatus = 'credit'
          } else {
            newPaymentStatus = 'partial'
          }
          
          return {
            ...s,
            paidAmount: newPaidAmount,
            creditAmount: newCreditAmount,
            paymentStatus: newPaymentStatus
          }
        })

        // Mettre à jour le crédit du client
        const updatedClients = state.clients.map(c =>
          c.id === clientId
            ? { ...c, totalCredit: Math.max(0, c.totalCredit - amount) }
            : c
        )

        set({
          creditPayments: [payment, ...state.creditPayments],
          sales: updatedSales,
          clients: updatedClients
        })
      },

      // Inventory
      recordInventoryCount: (productId, physicalQuantity, note) => {
        const product = get().products.find(p => p.id === productId)
        if (!product) return

        const count: InventoryCount = {
          id: uuid(),
          date: new Date().toISOString(),
          productId,
          systemQuantity: product.quantity,
          physicalQuantity,
          difference: physicalQuantity - product.quantity,
          note
        }
        set(state => ({ inventoryCounts: [count, ...state.inventoryCounts] }))
      },

      applyInventoryAdjustment: (countId) => set(state => {
        const count = state.inventoryCounts.find(c => c.id === countId)
        if (!count) return {}

        const updatedProducts = state.products.map(p => 
          p.id === count.productId 
            ? { ...p, quantity: count.physicalQuantity, updatedAt: new Date().toISOString() }
            : p
        )
        return { products: updatedProducts }
      }),

      clearInventoryCounts: () => set({ inventoryCounts: [] }),

      // Alerts
      toggleLowStockAlerts: () => set(state => ({ lowStockAlerts: !state.lowStockAlerts })),
      
      // YouTube Player
      setYouTubeVideo: (videoId, title = '') => set({ currentYouTubeVideo: videoId, youtubeVideoTitle: title }),
      
      // Authentication
      login: (username) => set({ isAuthenticated: true, currentUser: username }),
      logout: () => set({ isAuthenticated: false, currentUser: null }),
    }),
    {
      name: 'epicerie-store-v1',
      storage: createJSONStorage(() => localStorage),
      version: 2,
      migrate: (persisted: any, version) => {
        // Migration v1 -> v2: Convertir les anciens achats en nouveau format
        if (version < 2) {
          if (persisted.purchaseHistory && Array.isArray(persisted.purchaseHistory)) {
            persisted.purchaseHistory = persisted.purchaseHistory.map((purchase: any) => {
              // Si l'achat a déjà le nouveau format (items), le garder tel quel
              if (purchase.items && Array.isArray(purchase.items)) {
                return purchase
              }
              
              // Sinon, convertir l'ancien format (productId, quantity, purchasePrice) en nouveau format
              if (purchase.productId) {
                return {
                  ...purchase,
                  items: [{
                    productId: purchase.productId,
                    productNameAtTime: purchase.productName || 'Produit',
                    quantity: purchase.quantity || 0,
                    purchasePrice: purchase.purchasePrice || 0
                  }],
                  // Supprimer les anciennes propriétés
                  productId: undefined,
                  quantity: undefined,
                  purchasePrice: undefined,
                  productName: undefined
                }
              }
              
              return purchase
            })
          }
        }
        return persisted
      }
    }
  )
)

export const selectors = {
  lowStock: (state: { products: Product[] }) => state.products.filter(p => p.quantity > 0 && p.quantity <= (p.lowStockThreshold ?? 5)),
  outOfStock: (state: { products: Product[] }) => state.products.filter(p => p.quantity === 0),
}
