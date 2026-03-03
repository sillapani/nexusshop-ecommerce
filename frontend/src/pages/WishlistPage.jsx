import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchWishlist, removeFromWishlist, addToCart } from '../store/slices/cartSlice'
import { Heart, ShoppingCart, Trash2 } from 'lucide-react'

export default function WishlistPage() {
  const dispatch = useDispatch()
  const { wishlist } = useSelector(s => s.cart)
  const items = wishlist?.items || []

  useEffect(() => { dispatch(fetchWishlist()) }, [dispatch])

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="font-display text-2xl font-bold mb-6 flex items-center gap-2">
        <Heart className="w-6 h-6 text-red-400" /> Wishlist ({items.length})
      </h1>
      {items.length === 0 ? (
        <div className="text-center py-16">
          <Heart className="w-12 h-12 text-gray-700 mx-auto mb-3" />
          <p className="text-gray-500 mb-4">Your wishlist is empty</p>
          <Link to="/products" className="btn-primary">Browse Products</Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map(item => (
            <div key={item.productId} className="card group hover:border-brand-500/30 transition-all duration-300">
              <Link to={`/products/${item.productId}`}>
                <div className="aspect-square overflow-hidden">
                  <img src={item.thumbnail || 'https://via.placeholder.com/200'} alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                </div>
              </Link>
              <div className="p-3">
                <Link to={`/products/${item.productId}`} className="text-sm font-medium line-clamp-2 hover:text-brand-500 transition-colors">{item.name}</Link>
                <p className="text-brand-500 font-semibold mt-1">${item.price}</p>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => dispatch(addToCart({ productId: item.productId }))}
                    className="flex-1 flex items-center justify-center gap-1 bg-brand-500/10 hover:bg-brand-500 text-brand-500 hover:text-white text-xs py-1.5 rounded-lg transition-all">
                    <ShoppingCart className="w-3 h-3" /> Add
                  </button>
                  <button onClick={() => dispatch(removeFromWishlist(item.productId))}
                    className="p-1.5 text-red-400 hover:bg-red-500/10 rounded-lg transition-colors">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
