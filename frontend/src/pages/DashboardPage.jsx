import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchOrders } from '../store/slices/ordersSlice'
import { Package, Heart, ShoppingCart, User, ArrowRight, TrendingUp } from 'lucide-react'

export default function DashboardPage() {
  const dispatch = useDispatch()
  const { user } = useSelector(s => s.auth)
  const { items: orders } = useSelector(s => s.orders)
  const { itemCount } = useSelector(s => s.cart)
  const wishlistCount = useSelector(s => s.cart.wishlist?.items?.length || 0)

  useEffect(() => { dispatch(fetchOrders()) }, [dispatch])

  const stats = [
    { label: 'Total Orders', value: orders.length, icon: Package, link: '/orders', color: 'text-brand-500' },
    { label: 'Cart Items', value: itemCount, icon: ShoppingCart, link: '/cart', color: 'text-purple-400' },
    { label: 'Wishlist', value: wishlistCount, icon: Heart, link: '/wishlist', color: 'text-red-400' },
    { label: 'Completed Orders', value: orders.filter(o => o.status === 'delivered').length, icon: TrendingUp, link: '/orders', color: 'text-green-400' },
  ]

  const recentOrders = orders.slice(0, 3)

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="font-display text-2xl font-bold">Welcome back, {user?.name?.split(' ')[0]}!</h1>
        <p className="text-gray-500 text-sm mt-1">{user?.email}</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        {stats.map(s => (
          <Link key={s.label} to={s.link} className="card p-4 hover:border-brand-500/30 transition-all hover:-translate-y-0.5 group">
            <div className={`w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center mb-3 ${s.color}`}>
              <s.icon className="w-4 h-4" />
            </div>
            <p className="text-2xl font-bold">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </Link>
        ))}
      </div>

      {/* Recent Orders */}
      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Recent Orders</h2>
          <Link to="/orders" className="text-sm text-brand-500 hover:text-brand-400 flex items-center gap-1">
            View all <ArrowRight className="w-3 h-3" />
          </Link>
        </div>
        {recentOrders.length === 0 ? (
          <p className="text-gray-500 text-sm py-4 text-center">No orders yet. <Link to="/products" className="text-brand-500">Start shopping!</Link></p>
        ) : (
          <div className="space-y-2">
            {recentOrders.map(order => (
              <Link key={order.id} to={`/order-confirmation/${order.id}`} className="flex items-center gap-3 py-2 hover:bg-dark-700/50 rounded-lg px-2 transition-colors">
                <Package className="w-4 h-4 text-gray-500 flex-shrink-0" />
                <span className="font-mono text-sm flex-1">{order.order_number}</span>
                <span className="text-sm text-gray-400">${order.total}</span>
                <span className={`badge text-xs ${order.status === 'delivered' ? 'bg-green-500/20 text-green-400' : 'bg-blue-500/20 text-blue-400'}`}>{order.status}</span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Profile section */}
      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold">Profile Information</h2>
          <Link to="/dashboard/edit" className="text-sm text-brand-500 hover:text-brand-400">Edit</Link>
        </div>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-brand-500/20 border border-brand-500/30 flex items-center justify-center">
            <span className="text-brand-500 text-xl font-bold">{user?.name?.charAt(0)?.toUpperCase()}</span>
          </div>
          <div>
            <p className="font-medium">{user?.name}</p>
            <p className="text-sm text-gray-500">{user?.email}</p>
            <span className={`badge mt-1 ${user?.role === 'admin' ? 'bg-brand-500/20 text-brand-500' : 'bg-green-500/20 text-green-400'}`}>{user?.role}</span>
          </div>
        </div>
      </div>
    </div>
  )
}
