import { useDispatch, useSelector } from 'react-redux'
import { X, Plus, Minus, ShoppingCart, Trash2, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { setCartOpen, updateCartItem, removeFromCart } from '../../store/slices/cartSlice'

export default function CartDrawer() {
  const dispatch = useDispatch()
  const { isOpen, items, subtotal, tax, shipping, total, itemCount } = useSelector(s => s.cart)

  return (
    <>
      {/* Overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" onClick={() => dispatch(setCartOpen(false))} />
      )}
      {/* Drawer */}
      <div className={`fixed top-0 right-0 h-full w-full sm:w-96 bg-dark-800 border-l border-dark-700 z-50 transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : 'translate-x-full'} flex flex-col`}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-dark-700">
          <div className="flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-brand-500" />
            <h2 className="font-semibold">Cart ({itemCount})</h2>
          </div>
          <button onClick={() => dispatch(setCartOpen(false))} className="btn-ghost p-2">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Items */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full gap-4 text-gray-500">
              <ShoppingCart className="w-12 h-12 opacity-30" />
              <p className="text-sm">Your cart is empty</p>
              <Link to="/products" onClick={() => dispatch(setCartOpen(false))} className="btn-primary text-sm py-2">
                Browse Products
              </Link>
            </div>
          ) : items.map(item => (
            <div key={item.productId} className="flex gap-3 bg-dark-700/50 rounded-xl p-3">
              <img src={item.thumbnail || 'https://via.placeholder.com/60'} alt={item.name}
                className="w-16 h-16 object-cover rounded-lg flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium line-clamp-2 leading-tight">{item.name}</p>
                <p className="text-brand-500 font-semibold text-sm mt-1">${item.price}</p>
                <div className="flex items-center gap-2 mt-2">
                  <button onClick={() => dispatch(updateCartItem({ productId: item.productId, quantity: item.quantity - 1 }))}
                    className="w-6 h-6 rounded-md bg-dark-600 hover:bg-dark-500 flex items-center justify-center transition-colors">
                    <Minus className="w-3 h-3" />
                  </button>
                  <span className="text-sm w-6 text-center">{item.quantity}</span>
                  <button onClick={() => dispatch(updateCartItem({ productId: item.productId, quantity: item.quantity + 1 }))}
                    className="w-6 h-6 rounded-md bg-dark-600 hover:bg-dark-500 flex items-center justify-center transition-colors">
                    <Plus className="w-3 h-3" />
                  </button>
                  <button onClick={() => dispatch(removeFromCart(item.productId))}
                    className="ml-auto text-red-400 hover:text-red-300 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="p-4 border-t border-dark-700 space-y-3">
            <div className="space-y-1.5 text-sm text-gray-400">
              <div className="flex justify-between"><span>Subtotal</span><span className="text-white">${subtotal}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span className="text-white">{shipping === 0 ? 'Free' : `$${shipping}`}</span></div>
              <div className="flex justify-between"><span>Tax</span><span className="text-white">${tax}</span></div>
              <div className="flex justify-between font-semibold text-white text-base pt-2 border-t border-dark-700">
                <span>Total</span><span>${total}</span>
              </div>
            </div>
            <Link to="/checkout" onClick={() => dispatch(setCartOpen(false))}
              className="btn-primary w-full flex items-center justify-center gap-2">
              Checkout <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}
      </div>
    </>
  )
}
