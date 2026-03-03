import { useEffect, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useSearchParams } from 'react-router-dom'
import { fetchProducts, fetchCategories } from '../store/slices/productsSlice'
import ProductCard from '../components/common/ProductCard'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { SlidersHorizontal, X, ChevronDown } from 'lucide-react'

const SORT_OPTIONS = [
  { label: 'Newest', value: 'createdAt', order: 'desc' },
  { label: 'Price: Low to High', value: 'price', order: 'asc' },
  { label: 'Price: High to Low', value: 'price', order: 'desc' },
  { label: 'Top Rated', value: 'rating', order: 'desc' },
]

export default function ProductsPage() {
  const dispatch = useDispatch()
  const [searchParams, setSearchParams] = useSearchParams()
  const { items, loading, categories, pagination } = useSelector(s => s.products)

  const [filters, setFilters] = useState({
    category: searchParams.get('category') || '',
    minPrice: '', maxPrice: '', minRating: '',
    sort: 'createdAt', order: 'desc',
    search: searchParams.get('search') || '',
    page: 1
  })
  const [showFilters, setShowFilters] = useState(false)

  useEffect(() => {
    dispatch(fetchCategories())
  }, [dispatch])

  useEffect(() => {
    const params = Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== ''))
    dispatch(fetchProducts(params))
  }, [filters, dispatch])

  const updateFilter = (key, value) => setFilters(f => ({ ...f, [key]: value, page: 1 }))

  const clearFilters = () => setFilters({ category: '', minPrice: '', maxPrice: '', minRating: '', sort: 'createdAt', order: 'desc', search: '', page: 1 })

  const activeFilterCount = [filters.category, filters.minPrice, filters.maxPrice, filters.minRating].filter(Boolean).length

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold">
            {filters.category || filters.search ? (filters.category || `"${filters.search}"`) : 'All Products'}
          </h1>
          {pagination && <p className="text-sm text-gray-500 mt-1">{pagination.total} products found</p>}
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setShowFilters(!showFilters)}
            className="btn-secondary flex items-center gap-2 py-2 text-sm relative">
            <SlidersHorizontal className="w-4 h-4" /> Filters
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-brand-500 rounded-full text-xs flex items-center justify-center">{activeFilterCount}</span>
            )}
          </button>
          <select value={`${filters.sort}:${filters.order}`}
            onChange={e => { const [sort, order] = e.target.value.split(':'); updateFilter('sort', sort); setFilters(f => ({ ...f, order, page: 1 })) }}
            className="input py-2 text-sm w-auto">
            {SORT_OPTIONS.map(o => <option key={o.label} value={`${o.value}:${o.order}`}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* Filter Panel */}
      {showFilters && (
        <div className="card p-4 mb-6 animate-slide-up">
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 items-end">
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Category</label>
              <select value={filters.category} onChange={e => updateFilter('category', e.target.value)} className="input py-2 text-sm">
                <option value="">All Categories</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Min Price</label>
              <input type="number" placeholder="$0" value={filters.minPrice} onChange={e => updateFilter('minPrice', e.target.value)} className="input py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Max Price</label>
              <input type="number" placeholder="Any" value={filters.maxPrice} onChange={e => updateFilter('maxPrice', e.target.value)} className="input py-2 text-sm" />
            </div>
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Min Rating</label>
              <select value={filters.minRating} onChange={e => updateFilter('minRating', e.target.value)} className="input py-2 text-sm">
                <option value="">Any</option>
                {[4.5, 4, 3.5, 3].map(r => <option key={r} value={r}>{r}+ stars</option>)}
              </select>
            </div>
            {activeFilterCount > 0 && (
              <button onClick={clearFilters} className="flex items-center gap-1 text-sm text-red-400 hover:text-red-300 transition-colors py-2">
                <X className="w-4 h-4" /> Clear filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active filters */}
      {(filters.category || filters.search) && (
        <div className="flex flex-wrap gap-2 mb-4">
          {filters.category && (
            <span className="badge bg-brand-500/10 text-brand-500 border border-brand-500/20 cursor-pointer" onClick={() => updateFilter('category', '')}>
              {filters.category} <X className="w-3 h-3" />
            </span>
          )}
          {filters.search && (
            <span className="badge bg-brand-500/10 text-brand-500 border border-brand-500/20 cursor-pointer" onClick={() => updateFilter('search', '')}>
              "{filters.search}" <X className="w-3 h-3" />
            </span>
          )}
        </div>
      )}

      {/* Products Grid */}
      {loading ? (
        <div className="flex justify-center py-20"><LoadingSpinner size="lg" text="Loading products..." /></div>
      ) : items.length === 0 ? (
        <div className="text-center py-20">
          <p className="text-gray-500 text-lg mb-4">No products found</p>
          <button onClick={clearFilters} className="btn-secondary">Clear Filters</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map(p => <ProductCard key={p._id} product={p} />)}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.pages > 1 && (
        <div className="flex justify-center gap-2 mt-8">
          {Array.from({ length: pagination.pages }).map((_, i) => (
            <button key={i} onClick={() => setFilters(f => ({ ...f, page: i + 1 }))}
              className={`w-9 h-9 rounded-lg text-sm font-medium transition-colors ${filters.page === i + 1 ? 'bg-brand-500 text-white' : 'bg-dark-800 border border-dark-700 hover:border-brand-500/50'}`}>
              {i + 1}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
