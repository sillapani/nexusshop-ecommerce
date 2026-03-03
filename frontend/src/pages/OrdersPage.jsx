import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchOrders } from '../store/slices/ordersSlice'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { Package, ChevronRight } from 'lucide-react'

const STATUS_COLORS = {
  pending: 'bg-yellow-500/20 text-yellow-400',
  processing: 'bg-blue-500/20 text-blue-400',
  shipped: 'bg-purple-500/20 text-purple-400',
  delivered: 'bg-green-500/20 text-green-400',
  cancelled: 'bg-red-500/20 text-red-400',
  payment_failed: 'bg-red-500/20 text-red-400',
}

export default function OrdersPage() {
  const dispatch = useDispatch()
  const { items: orders, loading } = useSelector(s => s.orders)

  useEffect(() => { dispatch(fetchOrders()) }, [dispatch])

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="font-display text-2xl font-bold mb-6">My Orders</h1>
      {loading ? <div className="flex justify-center py-12"><LoadingSpinner size="lg" /></div>
        : orders.length === 0 ? (
          <div className="text-center py-16">
            <Package className="w-12 h-12 text-gray-700 mx-auto mb-3" />
            <p className="text-gray-500">No orders yet</p>
            <Link to="/products" className="btn-primary mt-4 inline-flex">Start Shopping</Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.map(order => (
              <Link key={order.id} to={`/order-confirmation/${order.id}`} className="card p-4 flex items-center gap-4 hover:border-brand-500/30 transition-colors group">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-1">
                    <span className="font-mono text-sm font-medium">{order.order_number}</span>
                    <span className={`badge capitalize ${STATUS_COLORS[order.status] || 'bg-gray-500/20 text-gray-400'}`}>{order.status?.replace('_', ' ')}</span>
                  </div>
                  <p className="text-xs text-gray-500">{new Date(order.created_at).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                  <p className="text-sm text-gray-400 mt-1">{(order.items || []).filter(Boolean).length} items</p>
                </div>
                <div className="text-right">
                  <p className="font-semibold">${order.total}</p>
                  <ChevronRight className="w-4 h-4 text-gray-600 group-hover:text-brand-500 ml-auto mt-1 transition-colors" />
                </div>
              </Link>
            ))}
          </div>
        )}
    </div>
  )
}
