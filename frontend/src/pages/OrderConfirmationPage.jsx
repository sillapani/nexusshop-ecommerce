import { useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { fetchOrder } from '../store/slices/ordersSlice'
import { CheckCircle, Package, ArrowRight } from 'lucide-react'
import LoadingSpinner from '../components/common/LoadingSpinner'

const STATUS_STEPS = ['pending', 'processing', 'shipped', 'delivered']

export default function OrderConfirmationPage() {
  const { id } = useParams()
  const dispatch = useDispatch()
  const { currentOrder: order } = useSelector(s => s.orders)

  useEffect(() => { dispatch(fetchOrder(id)) }, [id, dispatch])

  if (!order) return <div className="flex justify-center py-20"><LoadingSpinner size="lg" /></div>

  const statusIdx = STATUS_STEPS.indexOf(order.status)

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 text-center">
      <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
        <CheckCircle className="w-8 h-8 text-green-400" />
      </div>
      <h1 className="font-display text-3xl font-bold mb-2">Order Confirmed!</h1>
      <p className="text-gray-500 mb-2">Thank you for your order.</p>
      <p className="font-mono text-brand-500 font-medium mb-8">{order.order_number}</p>

      {/* Status tracker */}
      <div className="card p-6 mb-6">
        <h2 className="font-semibold mb-4 text-left">Order Status</h2>
        <div className="flex items-center justify-between">
          {STATUS_STEPS.map((s, i) => (
            <div key={s} className="flex flex-col items-center gap-1 flex-1">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-medium
                ${i <= statusIdx ? 'bg-brand-500 text-white' : 'bg-dark-700 text-gray-500'}`}>
                {i < statusIdx ? '✓' : i + 1}
              </div>
              <span className={`text-xs capitalize ${i <= statusIdx ? 'text-white' : 'text-gray-600'}`}>{s}</span>
              {i < STATUS_STEPS.length - 1 && (
                <div className={`absolute h-0.5 w-16 ${i < statusIdx ? 'bg-brand-500' : 'bg-dark-700'}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Items */}
      <div className="card p-4 mb-6 text-left">
        <h3 className="font-medium mb-3">Items Ordered</h3>
        <div className="space-y-2">
          {(order.items || []).filter(Boolean).map((item, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              <img src={item.thumbnail} alt="" className="w-10 h-10 object-cover rounded-md" />
              <span className="flex-1 text-gray-300">{item.name}</span>
              <span className="text-gray-500">x{item.quantity}</span>
              <span className="font-medium">${(item.price * item.quantity).toFixed(2)}</span>
            </div>
          ))}
        </div>
        <div className="border-t border-dark-700 mt-3 pt-3 flex justify-between font-semibold">
          <span>Total</span><span>${order.total}</span>
        </div>
      </div>

      <div className="flex gap-3 justify-center">
        <Link to="/orders" className="btn-secondary flex items-center gap-2"><Package className="w-4 h-4" /> View Orders</Link>
        <Link to="/products" className="btn-primary flex items-center gap-2">Continue Shopping <ArrowRight className="w-4 h-4" /></Link>
      </div>
    </div>
  )
}
