import { useState } from 'react'
import { useProducts } from '../hooks/useProducts'
import { formatNumber } from '../utils/format'
import { useToast } from '../components/Toast'

export default function StockPage(){
  const { products, updateProduct } = useProducts()
  const [qty, setQty] = useState<Record<string, number>>({})
  const { push } = useToast()

  async function add(productId: string) {
    const delta = qty[productId] ?? 0
    if (delta > 0) {
      const product = products.find(p => p.id === productId)
      if (!product) return
      
      try {
        await updateProduct({ id: productId, quantity: product.quantity + delta })
        setQty(q => ({...q, [productId]: 0}))
        push('success', 'Stock ajouté')
      } catch (err: any) {
        push('error', err.message || 'Erreur lors de l\'ajout du stock')
      }
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>Stock</h2>
      </div>
      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Produit</th>
              <th>Quantité</th>
              <th>Ajouter (réception)</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {products.map(p => (
              <tr key={p.id}>
                <td>
                  <div style={{display:'flex', alignItems:'center', gap:10}}>
                    {p.image_url && <img src={p.image_url} alt="" style={{width:28, height:28, objectFit:'cover', borderRadius:6, border:'1px solid var(--border)'}} />}
                    <span>{p.name}</span>
                    {p.quantity === 0 && <span className="badge danger">Rupture</span>}
                  </div>
                </td>
                <td><strong>{formatNumber(p.quantity)}</strong></td>
                <td>
                  <input 
                    type="number" 
                    min={0} 
                    step={1} 
                    value={qty[p.id] || ''} 
                    onChange={e => setQty(q => ({...q, [p.id]: Math.max(0, e.target.valueAsNumber || 0)}))} 
                    placeholder="0"
                  />
                </td>
                <td className="actions">
                  <button className="btn" onClick={() => add(p.id)}>Ajouter au stock</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
