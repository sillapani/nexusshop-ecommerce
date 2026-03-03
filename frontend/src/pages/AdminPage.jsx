import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { fetchProducts } from '../store/slices/productsSlice'
import api from '../services/api'
import toast from 'react-hot-toast'
import { Package, Edit, Trash2, Plus, X, ShieldCheck } from 'lucide-react'

const EMPTY_PRODUCT = { name: '', description: '', price: '', originalPrice: '', category: '', stock: '', sku: '', thumbnail: '', featured: false }

export default function AdminPage() {
  const dispatch = useDispatch()
  const { items: products, loading } = useSelector(s => s.products)
  const [showForm, setShowForm] = useState(false)
  const [editProduct, setEditProduct] = useState(null)
  const [form, setForm] = useState(EMPTY_PRODUCT)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('products')

  useEffect(() => { dispatch(fetchProducts({ limit: 50 })) }, [dispatch])

  const openCreate = () => { setForm(EMPTY_PRODUCT); setEditProduct(null); setShowForm(true) }
  const openEdit = (p) => { setForm({ ...p, price: p.price, originalPrice: p.originalPrice || '' }); setEditProduct(p); setShowForm(true) }

  const handleSave = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      if (editProduct) {
        await api.put(`/admin/products/${editProduct._id}`, form)
        toast.success('Product updated')
      } else {
        await api.post('/admin/products', form)
        toast.success('Product created')
      }
      setShowForm(false)
      dispatch(fetchProducts({ limit: 50 }))
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save product')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Deactivate this product?')) return
    try {
      await api.delete(`/admin/products/${id}`)
      toast.success('Product deactivated')
      dispatch(fetchProducts({ limit: 50 }))
    } catch { toast.error('Failed to delete') }
  }

  const sf = (k, v) => setForm(f => ({ ...f, [k]: v }))

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-500/20 flex items-center justify-center">
            <ShieldCheck className="w-5 h-5 text-brand-500" />
          </div>
          <div>
            <h1 className="font-display text-2xl font-bold">Admin Dashboard</h1>
            <p className="text-xs text-gray-500">Manage products and orders</p>
          </div>
        </div>
        <button onClick={openCreate} className="btn-primary flex items-center gap-2 py-2 text-sm">
          <Plus className="w-4 h-4" /> Add Product
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Products', value: products.length },
          { label: 'In Stock', value: products.filter(p => p.stock > 0).length },
          { label: 'Featured', value: products.filter(p => p.featured).length },
          { label: 'Categories', value: [...new Set(products.map(p => p.category))].length },
        ].map(s => (
          <div key={s.label} className="card p-4">
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Products Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-dark-700/50 border-b border-dark-700">
              <tr>
                {['Product', 'Category', 'Price', 'Stock', 'Rating', 'Status', 'Actions'].map(h => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-medium text-gray-500 uppercase tracking-wide">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-dark-700">
              {products.map(p => (
                <tr key={p._id} className="hover:bg-dark-700/30 transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <img src={p.thumbnail} alt="" className="w-10 h-10 object-cover rounded-lg flex-shrink-0" />
                      <div>
                        <p className="font-medium line-clamp-1">{p.name}</p>
                        <p className="text-xs text-gray-500 font-mono">{p.sku}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-400">{p.category}</td>
                  <td className="px-4 py-3 font-medium">${p.price}</td>
                  <td className="px-4 py-3">
                    <span className={`badge ${p.stock > 10 ? 'bg-green-500/20 text-green-400' : p.stock > 0 ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'}`}>
                      {p.stock}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-amber-400">★ {p.rating}</td>
                  <td className="px-4 py-3">
                    {p.featured && <span className="badge bg-brand-500/20 text-brand-500 border border-brand-500/20">Featured</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <button onClick={() => openEdit(p)} className="p-1.5 text-gray-400 hover:text-brand-500 hover:bg-brand-500/10 rounded-md transition-colors">
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                      <button onClick={() => handleDelete(p._id)} className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded-md transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-dark-800 border border-dark-700 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto animate-slide-up">
            <div className="flex items-center justify-between p-5 border-b border-dark-700">
              <h2 className="font-semibold">{editProduct ? 'Edit Product' : 'Add Product'}</h2>
              <button onClick={() => setShowForm(false)} className="btn-ghost p-2"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-4">
              {[['name', 'Product Name'], ['description', 'Description'], ['category', 'Category'], ['sku', 'SKU'], ['thumbnail', 'Thumbnail URL']].map(([k, l]) => (
                <div key={k}>
                  <label className="text-xs text-gray-500 mb-1 block">{l}</label>
                  {k === 'description'
                    ? <textarea value={form[k] || ''} onChange={e => sf(k, e.target.value)} className="input min-h-20 resize-none" />
                    : <input value={form[k] || ''} onChange={e => sf(k, e.target.value)} className="input" />}
                </div>
              ))}
              <div className="grid grid-cols-3 gap-3">
                {[['price', 'Price'], ['originalPrice', 'Orig. Price'], ['stock', 'Stock']].map(([k, l]) => (
                  <div key={k}>
                    <label className="text-xs text-gray-500 mb-1 block">{l}</label>
                    <input type="number" value={form[k] || ''} onChange={e => sf(k, e.target.value)} className="input" min="0" />
                  </div>
                ))}
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={form.featured} onChange={e => sf('featured', e.target.checked)} className="w-4 h-4 accent-brand-500" />
                <span className="text-sm">Featured product</span>
              </label>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary flex-1">{saving ? 'Saving...' : 'Save Product'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
