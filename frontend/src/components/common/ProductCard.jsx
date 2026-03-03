import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { ShoppingCart, Heart, Star } from 'lucide-react'
import { addToCart } from '../../store/slices/cartSlice'
import { addToWishlist, removeFromWishlist } from '../../store/slices/cartSlice'
import { useSelector as useS } from 'react-redux'

export default function ProductCard({ product }) {
  const dispatch = useDispatch()
  const { isAuthenticated } = useSelector(s => s.auth)
  const wishlistItems = useSelector(s => s.cart.wishlist?.items || [])
  const inWishlist = wishlistItems.some(i => i.productId === product._id)

  const discount = product.originalPrice
    ? Math.round((1 - product.price / product.originalPrice) * 100) : 0

  const handleWishlist = (e) => {
    e.preventDefault()
    if (!isAuthenticated) return
    if (inWishlist) dispatch(removeFromWishlist(product._id))
    else dispatch(addToWishlist(product._id))
  }

  return (
    <Link to={`/products/${product._id}`} className="group card hover:border-brand-500/30 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-brand-500/5">
      <div className="relative overflow-hidden aspect-square">
        <img
          src={product.thumbnail || 'https://via.placeholder.com/300'}
          alt={product.name}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        {discount > 0 && (
          <span className="absolute top-2 left-2 badge bg-red-500/20 text-red-400 border border-red-500/20">
            -{discount}%
          </span>
        )}
        {product.featured && (
          <span className="absolute top-2 right-2 badge bg-brand-500/20 text-brand-500 border border-brand-500/20">
            Featured
          </span>
        )}
        {isAuthenticated && (
          <button onClick={handleWishlist}
            className={`absolute bottom-2 right-2 w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-sm transition-all duration-200 ${inWishlist ? 'bg-red-500 text-white' : 'bg-dark-900/70 text-gray-400 hover:text-red-400'}`}>
            <Heart className={`w-4 h-4 ${inWishlist ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>
      <div className="p-4">
        <p className="text-xs text-brand-500 font-medium mb-1">{product.category}</p>
        <h3 className="text-sm font-medium line-clamp-2 leading-tight mb-2 group-hover:text-brand-500 transition-colors">{product.name}</h3>
        <div className="flex items-center gap-1 mb-3">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span className="text-xs font-medium">{product.rating}</span>
          <span className="text-xs text-gray-500">({product.reviewCount?.toLocaleString()})</span>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <span className="font-semibold text-white">${product.price}</span>
            {product.originalPrice && (
              <span className="text-xs text-gray-500 line-through ml-2">${product.originalPrice}</span>
            )}
          </div>
          <button
            onClick={(e) => { e.preventDefault(); dispatch(addToCart({ productId: product._id })) }}
            className="w-8 h-8 rounded-lg bg-brand-500/10 hover:bg-brand-500 text-brand-500 hover:text-white flex items-center justify-center transition-all duration-200">
            <ShoppingCart className="w-4 h-4" />
          </button>
        </div>
      </div>
    </Link>
  )
}
