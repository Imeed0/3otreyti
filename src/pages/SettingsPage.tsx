import { useState } from 'react'
import { useStore } from '../store/useStore'
import { useCategories } from '../hooks/useCategories'
import { useSuppliers } from '../hooks/useSuppliers'
import { useClients } from '../hooks/useClients'
import { useToast } from '../components/Toast'

export default function SettingsPage(){
  const { 
    lowStockAlerts,
    toggleLowStockAlerts
  } = useStore()
  
  const { categories, addCategory, updateCategory: updateCategorySupabase, deleteCategory: deleteCategorySupabase } = useCategories()
  const { suppliers, addSupplier, updateSupplier: updateSupplierSupabase, deleteSupplier: deleteSupplierSupabase } = useSuppliers()
  const { clients, addClient, updateClient: updateClientSupabase, deleteClient: deleteClientSupabase } = useClients()
  
  const { push } = useToast()
  
  // Category form state
  const [catName, setCatName] = useState('')
  const [catColor, setCatColor] = useState('#10b981')
  const [editingCat, setEditingCat] = useState<string | null>(null)
  const [editCatName, setEditCatName] = useState('')
  const [editCatColor, setEditCatColor] = useState('')
  
  // Supplier form state
  const [supName, setSupName] = useState('')
  const [supPhone, setSupPhone] = useState('')
  const [supEmail, setSupEmail] = useState('')
  const [supAddress, setSupAddress] = useState('')
  const [editingSup, setEditingSup] = useState<string | null>(null)
  const [editSupName, setEditSupName] = useState('')
  const [editSupPhone, setEditSupPhone] = useState('')
  const [editSupEmail, setEditSupEmail] = useState('')
  const [editSupAddress, setEditSupAddress] = useState('')

  // Client form state
  const [clientName, setClientName] = useState('')
  const [clientPhone, setClientPhone] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientAddress, setClientAddress] = useState('')
  const [editingClient, setEditingClient] = useState<string | null>(null)
  const [editClientName, setEditClientName] = useState('')
  const [editClientPhone, setEditClientPhone] = useState('')
  const [editClientEmail, setEditClientEmail] = useState('')
  const [editClientAddress, setEditClientAddress] = useState('')

  // Category handlers
  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!catName.trim()) return push('error', 'Nom de catégorie requis')
    
    try {
      await addCategory({ name: catName.trim(), color: catColor })
      setCatName('')
      setCatColor('#10b981')
      push('success', 'Catégorie ajoutée')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de l\'ajout')
    }
  }

  const handleUpdateCategory = async (id: string) => {
    if (!editCatName.trim()) return push('error', 'Nom requis')
    
    try {
      await updateCategorySupabase(id, { name: editCatName.trim(), color: editCatColor })
      setEditingCat(null)
      push('success', 'Catégorie mise à jour')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de la mise à jour')
    }
  }

  const handleDeleteCategory = async (id: string) => {
    if (!confirm('Supprimer cette catégorie ?')) return
    
    try {
      await deleteCategorySupabase(id)
      push('success', 'Catégorie supprimée')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de la suppression')
    }
  }

  // Supplier handlers
  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supName.trim()) return push('error', 'Nom de fournisseur requis')
    
    try {
      await addSupplier({
        name: supName.trim(),
        phone: supPhone.trim() || null,
        email: supEmail.trim() || null,
        address: supAddress.trim() || null,
      })
      setSupName('')
      setSupPhone('')
      setSupEmail('')
      setSupAddress('')
      push('success', 'Fournisseur ajouté')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de l\'ajout')
    }
  }

  const handleUpdateSupplier = async (id: string) => {
    if (!editSupName.trim()) return push('error', 'Nom requis')
    
    try {
      await updateSupplierSupabase(id, {
        name: editSupName.trim(),
        phone: editSupPhone.trim() || null,
        email: editSupEmail.trim() || null,
        address: editSupAddress.trim() || null,
      })
      setEditingSup(null)
      push('success', 'Fournisseur mis à jour')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de la mise à jour')
    }
  }

  const handleDeleteSupplier = async (id: string) => {
    if (!confirm('Supprimer ce fournisseur ?')) return
    
    try {
      await deleteSupplierSupabase(id)
      push('success', 'Fournisseur supprimé')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de la suppression')
    }
  }

  // Client handlers
  const handleAddClient = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!clientName.trim()) return push('error', 'Nom du client requis')
    
    try {
      await addClient({
        name: clientName.trim(),
        phone: clientPhone.trim() || null,
        email: clientEmail.trim() || null,
        address: clientAddress.trim() || null
      })
      setClientName('')
      setClientPhone('')
      setClientEmail('')
      setClientAddress('')
      push('success', 'Client ajouté')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de l\'ajout')
    }
  }

  const startEditClient = (client: any) => {
    setEditingClient(client.id)
    setEditClientName(client.name)
    setEditClientPhone(client.phone || '')
    setEditClientEmail(client.email || '')
    setEditClientAddress(client.address || '')
  }

  const handleUpdateClient = async (id: string) => {
    if (!editClientName.trim()) return push('error', 'Nom requis')
    
    try {
      await updateClientSupabase(id, {
        name: editClientName.trim(),
        phone: editClientPhone.trim() || null,
        email: editClientEmail.trim() || null,
        address: editClientAddress.trim() || null
      })
      setEditingClient(null)
      push('success', 'Client modifié')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de la mise à jour')
    }
  }

  const handleDeleteClient = async (id: string) => {
    const client = clients.find(c => c.id === id)
    if (client && client.total_credit > 0) {
      if (!confirm(`Ce client a ${client.total_credit.toFixed(3)} TND de crédit. Supprimer quand même ?`)) return
    } else {
      if (!confirm('Supprimer ce client ?')) return
    }
    
    try {
      await deleteClientSupabase(id)
      push('success', 'Client supprimé')
    } catch (err: any) {
      push('error', err.message || 'Erreur lors de la suppression')
    }
  }

  return (
    <div className="page">
      <div className="page-header">
        <h2>⚙️ Paramètres</h2>
      </div>

      {/* Stock Alerts Toggle */}
      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>🔔 Alertes de Stock</h3>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={lowStockAlerts}
            onChange={() => {
              toggleLowStockAlerts()
              push('success', lowStockAlerts ? 'Alertes désactivées' : 'Alertes activées')
            }}
            style={{ width: '20px', height: '20px', cursor: 'pointer' }}
          />
          <span>Activer les notifications de stock critique</span>
        </label>
      </section>

      {/* Categories Section */}
      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>📂 Catégories</h3>
        
        <form onSubmit={handleAddCategory} style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr auto auto', gap: '0.5rem', alignItems: 'end' }}>
            <div>
              <label>Nom</label>
              <input
                type="text"
                className="input"
                value={catName}
                onChange={e => setCatName(e.target.value)}
                placeholder="Ex: Alimentaire"
              />
            </div>
            <div>
              <label>Couleur</label>
              <input
                type="color"
                value={catColor}
                onChange={e => setCatColor(e.target.value)}
                style={{ 
                  width: '60px', 
                  height: '42px', 
                  border: '1px solid #e2e8f0', 
                  borderRadius: '8px', 
                  cursor: 'pointer' 
                }}
              />
            </div>
            <button type="submit" className="btn primary">➕ Ajouter</button>
          </div>
        </form>

        <div className="table-container">
          <table className="table">
            <thead className="sticky-head">
              <tr>
                <th>Catégorie</th>
                <th>Couleur</th>
                <th style={{ width: '180px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.length === 0 && (
                <tr>
                  <td colSpan={3} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                    Aucune catégorie
                  </td>
                </tr>
              )}
              {categories.map(cat => (
                <tr key={cat.id}>
                  <td>
                    {editingCat === cat.id ? (
                      <input
                        type="text"
                        className="input"
                        value={editCatName}
                        onChange={e => setEditCatName(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      cat.name
                    )}
                  </td>
                  <td>
                    {editingCat === cat.id ? (
                      <input
                        type="color"
                        value={editCatColor}
                        onChange={e => setEditCatColor(e.target.value)}
                        style={{ 
                          width: '40px', 
                          height: '30px', 
                          border: '1px solid #e2e8f0', 
                          borderRadius: '6px', 
                          cursor: 'pointer' 
                        }}
                      />
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div style={{ 
                          width: '24px', 
                          height: '24px', 
                          borderRadius: '6px', 
                          backgroundColor: (cat.color || "#10b981"),
                          border: '1px solid rgba(0,0,0,0.1)'
                        }} />
                        <span style={{ fontSize: '12px', color: '#64748b' }}>{(cat.color || "#10b981")}</span>
                      </div>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {editingCat === cat.id ? (
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleUpdateCategory(cat.id)}
                          className="btn"
                          title="Sauvegarder"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => setEditingCat(null)}
                          className="btn"
                          title="Annuler"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => {
                            setEditingCat(cat.id)
                            setEditCatName(cat.name)
                            setEditCatColor((cat.color || "#10b981") || '#10b981')
                          }}
                          className="btn"
                          title="Modifier"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteCategory(cat.id)}
                          className="btn danger"
                          title="Supprimer"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Suppliers Section */}
      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>🏢 Fournisseurs</h3>
        
        <form onSubmit={handleAddSupplier} style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label>Nom *</label>
              <input
                type="text"
                className="input"
                value={supName}
                onChange={e => setSupName(e.target.value)}
                placeholder="Ex: Chez Anis"
                required
              />
            </div>
            <div>
              <label>Téléphone</label>
              <input
                type="tel"
                className="input"
                value={supPhone}
                onChange={e => setSupPhone(e.target.value)}
                placeholder="99 99 99 99"
              />
            </div>
            <div>
              <label>Email</label>
              <input
                type="email"
                className="input"
                value={supEmail}
                onChange={e => setSupEmail(e.target.value)}
                placeholder="contact@exemple.com"
              />
            </div>
            <div>
              <label>Adresse</label>
              <input
                type="text"
                className="input"
                value={supAddress}
                onChange={e => setSupAddress(e.target.value)}
                placeholder="Bardo,Tunis"
              />
            </div>
          </div>
          <button type="submit" className="btn primary" style={{ marginTop: '0.75rem' }}>
            ➕ Ajouter Fournisseur
          </button>
        </form>

        <div className="table-container">
          <table className="table">
            <thead className="sticky-head">
              <tr>
                <th>Nom</th>
                <th>Téléphone</th>
                <th>Email</th>
                <th>Adresse</th>
                <th style={{ width: '180px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                    Aucun fournisseur
                  </td>
                </tr>
              )}
              {suppliers.map(sup => (
                <tr key={sup.id}>
                  <td>
                    {editingSup === sup.id ? (
                      <input
                        type="text"
                        className="input"
                        value={editSupName}
                        onChange={e => setEditSupName(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      <strong>{sup.name}</strong>
                    )}
                  </td>
                  <td>
                    {editingSup === sup.id ? (
                      <input
                        type="tel"
                        className="input"
                        value={editSupPhone}
                        onChange={e => setEditSupPhone(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      sup.phone || '—'
                    )}
                  </td>
                  <td>
                    {editingSup === sup.id ? (
                      <input
                        type="email"
                        className="input"
                        value={editSupEmail}
                        onChange={e => setEditSupEmail(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      sup.email || '—'
                    )}
                  </td>
                  <td>
                    {editingSup === sup.id ? (
                      <input
                        type="text"
                        className="input"
                        value={editSupAddress}
                        onChange={e => setEditSupAddress(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      sup.address || '—'
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {editingSup === sup.id ? (
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleUpdateSupplier(sup.id)}
                          className="btn"
                          title="Sauvegarder"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => setEditingSup(null)}
                          className="btn"
                          title="Annuler"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => {
                            setEditingSup(sup.id)
                            setEditSupName(sup.name)
                            setEditSupPhone(sup.phone || '')
                            setEditSupEmail(sup.email || '')
                            setEditSupAddress(sup.address || '')
                          }}
                          className="btn"
                          title="Modifier"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteSupplier(sup.id)}
                          className="btn danger"
                          title="Supprimer"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Clients Section */}
      <section className="card" style={{ marginBottom: '1.5rem' }}>
        <h3>👥 Clients (pour les crédits)</h3>
        
        <form onSubmit={handleAddClient} style={{ marginBottom: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div>
              <label>Nom *</label>
              <input
                type="text"
                className="input"
                value={clientName}
                onChange={e => setClientName(e.target.value)}
                placeholder="Ex: Ahmed Ben Ali"
                required
              />
            </div>
            <div>
              <label>Téléphone</label>
              <input
                type="tel"
                className="input"
                value={clientPhone}
                onChange={e => setClientPhone(e.target.value)}
                placeholder="99 99 99 99"
              />
            </div>
            <div>
              <label>Email</label>
              <input
                type="email"
                className="input"
                value={clientEmail}
                onChange={e => setClientEmail(e.target.value)}
                placeholder="client@exemple.com"
              />
            </div>
            <div>
              <label>Adresse</label>
              <input
                type="text"
                className="input"
                value={clientAddress}
                onChange={e => setClientAddress(e.target.value)}
                placeholder="Bardo, Tunis"
              />
            </div>
          </div>
          <button type="submit" className="btn primary" style={{ marginTop: '0.75rem' }}>
            ➕ Ajouter Client
          </button>
        </form>

        <div className="table-container">
          <table className="table">
            <thead className="sticky-head">
              <tr>
                <th>Nom</th>
                <th>Téléphone</th>
                <th>Email</th>
                <th>Adresse</th>
                <th>Crédit Total</th>
                <th style={{ width: '180px', textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: '2rem' }}>
                    Aucun client
                  </td>
                </tr>
              )}
              {clients.map(client => (
                <tr key={client.id}>
                  <td>
                    {editingClient === client.id ? (
                      <input
                        type="text"
                        className="input"
                        value={editClientName}
                        onChange={e => setEditClientName(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      <strong>{client.name}</strong>
                    )}
                  </td>
                  <td>
                    {editingClient === client.id ? (
                      <input
                        type="tel"
                        className="input"
                        value={editClientPhone}
                        onChange={e => setEditClientPhone(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      client.phone || '—'
                    )}
                  </td>
                  <td>
                    {editingClient === client.id ? (
                      <input
                        type="email"
                        className="input"
                        value={editClientEmail}
                        onChange={e => setEditClientEmail(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      client.email || '—'
                    )}
                  </td>
                  <td>
                    {editingClient === client.id ? (
                      <input
                        type="text"
                        className="input"
                        value={editClientAddress}
                        onChange={e => setEditClientAddress(e.target.value)}
                        style={{ fontSize: '13px', padding: '6px 10px' }}
                      />
                    ) : (
                      client.address || '—'
                    )}
                  </td>
                  <td>
                    <span style={{
                      fontWeight: 600,
                      color: client.total_credit > 0 ? '#f59e0b' : '#10b981'
                    }}>
                      {client.total_credit.toFixed(3)} TND
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    {editingClient === client.id ? (
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleUpdateClient(client.id)}
                          className="btn"
                          title="Sauvegarder"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => setEditingClient(null)}
                          className="btn"
                          title="Annuler"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => startEditClient(client)}
                          className="btn"
                          title="Modifier"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          ✏️
                        </button>
                        <button
                          onClick={() => handleDeleteClient(client.id)}
                          className="btn danger"
                          title="Supprimer"
                          style={{ fontSize: '13px', padding: '6px 12px' }}
                        >
                          🗑️
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
