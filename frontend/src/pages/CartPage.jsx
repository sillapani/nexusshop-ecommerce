import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { updateCartItem, removeFromCart, clearCart } from '../store/slices/cartSlice'
import { Plus, Minus, Trash2, ShoppingCart, ArrowRight } from 'lucide-react'

export default function CartPage() {
  const dispatch = useDispatch()
  const { items, subtotal, tax, shipping, total, itemCount } = useSelector(s => s.cart)
  const { isAuthenticated } = useSelector(s => s.auth)

  if (items.length === 0) return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <ShoppingCart className="w-16 h-16 text-gray-700" />
      <h2 className="text-xl font-semibold">Your cart is empty</h2>
      <Link to="/products" className="btn-primary">Browse Products</Link>
    </div>
  )

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-bold">Shopping Cart ({itemCount} items)</h1>
        <button onClick={() => dispatch(clearCart())} className="text-sm text-red-400 hover:text-red-300 transition-colors flex items-center gap-1">
          <Trash2 className="w-4 h-4" /> Clear all
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Items */}
        <div className="lg:col-span-2 space-y-3">
          {items.map(item => (
            <div key={item.productId} className="card p-4 flex gap-4">
              <Link to={`/products/${item.productId}`}>
                <img src={item.thumbnail || 'https://via.placeholder.com/80'} alt={item.name}
                  className="w-20 h-20 object-cover rounded-lg flex-shrink-0" />
              </Link>
              <div className="flex-1 min-w-0">
                <Link to={`/products/${item.productId}`} className="font-medium hover:text-brand-500 transition-colors line-clamp-2">{item.name}</Link>
                <p className="text-brand-500 font-semibold mt-1">${item.price}</p>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center gap-2 bg-dark-700 rounded-lg px-2 py-1">
                    <button onClick={() => dispatch(updateCartItem({ productId: item.productId, quantity: item.quantity - 1 }))}
                      className="text-gray-400 hover:text-white transition-colors"><Minus className="w-3.5 h-3.5" /></button>
                    <span className="w-6 text-center text-sm">{item.quantity}</span>
                    <button onClick={() => dispatch(updateCartItem({ productId: item.productId, quantity: item.quantity + 1 }))}
                      className="text-gray-400 hover:text-white transition-colors"><Plus className="w-3.5 h-3.5" /></button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold">${(item.price * item.quantity).toFixed(2)}</span>
                    <button onClick={() => dispatch(removeFromCart(item.productId))} className="text-red-400 hover:text-red-300 transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div>
          <div className="card p-5 sticky top-20">
            <h2 className="font-semibold mb-4">Order Summary</h2>
            <div className="space-y-2 text-sm border-b border-dark-700 pb-4 mb-4">
              <div className="flex justify-between text-gray-400"><span>Subtotal</span><span className="text-white">${subtotal}</span></div>
              <div className="flex justify-between text-gray-400"><span>Shipping</span><span className="text-white">{shipping === 0 ? '🎉 Free' : `$${shipping}`}</span></div>
              <div className="flex justify-between text-gray-400"><span>Tax (10%)</span><span className="text-white">${tax}</span></div>
            </div>
            <div className="flex justify-between font-semibold text-lg mb-5">
              <span>Total</span><span>${total}</span>
            </div>
            {isAuthenticated ? (
              <Link to="/checkout" className="btn-primary w-full flex items-center justify-center gap-2">
                Proceed to Checkout <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <Link to="/login" className="btn-primary w-full flex items-center justify-center gap-2">
                Sign In to Checkout
              </Link>
            )}
            {shipping > 0 && (
              <p className="text-xs text-gray-500 text-center mt-3">Add ${(50 - subtotal).toFixed(2)} more for free shipping</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
