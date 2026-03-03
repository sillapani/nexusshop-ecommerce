import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchProduct } from '../store/slices/productsSlice'
import { addToCart } from '../store/slices/cartSlice'
import { addToWishlist, removeFromWishlist } from '../store/slices/cartSlice'
import LoadingSpinner from '../components/common/LoadingSpinner'
import StarRating from '../components/common/StarRating'
import { ShoppingCart, Heart, ArrowLeft, Package, Shield, Truck, Star } from 'lucide-react'

export default function ProductDetailPage() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { currentProduct: product, loading } = useSelector(s => s.products)
  const { isAuthenticated } = useSelector(s => s.auth)
  const wishlistItems = useSelector(s => s.cart.wishlist?.items || [])
  const inWishlist = wishlistItems.some(i => i.productId === id)
  const [qty, setQty] = useState(1)
  const [activeImg, setActiveImg] = useState(0)

  useEffect(() => { dispatch(fetchProduct(id)) }, [id, dispatch])

  if (loading || !product) return <div className="flex justify-center py-24"><LoadingSpinner size="lg" text="Loading product..." /></div>

  const discount = product.originalPrice ? Math.round((1 - product.price / product.originalPrice) * 100) : 0

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-gray-500 hover:text-white mb-8 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="grid md:grid-cols-2 gap-10">
        {/* Images */}
        <div>
          <div className="aspect-square rounded-2xl overflow-hidden bg-dark-800 mb-3">
            <img src={(product.images || [])[activeImg] || product.thumbnail || 'https://via.placeholder.com/500'}
              alt={product.name} className="w-full h-full object-cover" />
          </div>
          {product.images?.length > 1 && (
            <div className="flex gap-2">
              {product.images.map((img, i) => (
                <button key={i} onClick={() => setActiveImg(i)}
                  className={`w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${activeImg === i ? 'border-brand-500' : 'border-dark-700'}`}>
                  <img src={img} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div>
          <p className="text-brand-500 text-sm font-medium mb-2">{product.category} {product.subcategory && `/ ${product.subcategory}`}</p>
          <h1 className="font-display text-3xl font-bold mb-3 leading-tight">{product.name}</h1>

          <div className="flex items-center gap-3 mb-4">
            <StarRating rating={product.rating} size="md" />
            <span className="font-medium">{product.rating}</span>
            <span className="text-gray-500 text-sm">({product.reviewCount?.toLocaleString()} reviews)</span>
          </div>

          <div className="flex items-baseline gap-3 mb-6">
            <span className="text-3xl font-bold">${product.price}</span>
            {product.originalPrice && <>
              <span className="text-xl text-gray-500 line-through">${product.originalPrice}</span>
              <span className="badge bg-red-500/20 text-red-400 border border-red-500/20">-{discount}%</span>
            </>}
          </div>

          <p className="text-gray-400 mb-6 leading-relaxed">{product.description}</p>

          {/* Specs */}
          {product.specs && Object.keys(product.specs).length > 0 && (
            <div className="bg-dark-800 rounded-xl p-4 mb-6 border border-dark-700">
              <h3 className="text-sm font-semibold mb-3">Specifications</h3>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(product.specs).map(([k, v]) => (
                  <div key={k} className="text-sm">
                    <span className="text-gray-500 capitalize">{k}: </span>
                    <span className="text-white">{String(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Stock */}
          <div className="flex items-center gap-2 mb-6">
            <Package className="w-4 h-4 text-green-400" />
            <span className="text-sm text-green-400">{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</span>
          </div>

          {/* Qty + Actions */}
          <div className="flex items-center gap-3 mb-4">
            <div className="flex items-center gap-2 bg-dark-800 border border-dark-700 rounded-lg px-2">
              <button onClick={() => setQty(q => Math.max(1, q-1))} className="p-2 text-gray-400 hover:text-white">−</button>
              <span className="w-8 text-center">{qty}</span>
              <button onClick={() => setQty(q => Math.min(product.stock, q+1))} className="p-2 text-gray-400 hover:text-white">+</button>
            </div>
            <button onClick={() => dispatch(addToCart({ productId: product._id, quantity: qty }))}
              disabled={product.stock === 0}
              className="btn-primary flex-1 flex items-center justify-center gap-2">
              <ShoppingCart className="w-4 h-4" /> Add to Cart
            </button>
            {isAuthenticated && (
              <button onClick={() => inWishlist ? dispatch(removeFromWishlist(id)) : dispatch(addToWishlist(id))}
                className={`btn-secondary p-2.5 ${inWishlist ? 'text-red-400 border-red-500/30' : ''}`}>
                <Heart className={`w-5 h-5 ${inWishlist ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>

          <div className="grid grid-cols-3 gap-3 mt-6">
            {[{ icon: Truck, label: 'Free shipping over $50' }, { icon: Shield, label: 'Secure checkout' }, { icon: Package, label: '30-day returns' }].map(f => (
              <div key={f.label} className="flex flex-col items-center gap-1 text-center bg-dark-800 rounded-xl p-3 border border-dark-700">
                <f.icon className="w-4 h-4 text-brand-500" />
                <span className="text-xs text-gray-500">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reviews */}
      {product.reviews?.length > 0 && (
        <div className="mt-12">
          <h2 className="font-display text-2xl font-bold mb-6">Customer Reviews</h2>
          <div className="grid md:grid-cols-2 gap-4">
            {product.reviews.map(r => (
              <div key={r._id} className="card p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-brand-500/20 flex items-center justify-center text-brand-500 text-sm font-semibold">
                      {r.userName?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                    <span className="font-medium text-sm">{r.userName || 'Anonymous'}</span>
                  </div>
                  <StarRating rating={r.rating} size="sm" />
                </div>
                <p className="text-sm text-gray-400">{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
