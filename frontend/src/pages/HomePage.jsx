import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { fetchProducts, fetchCategories } from '../store/slices/productsSlice'
import ProductCard from '../components/common/ProductCard'
import LoadingSpinner from '../components/common/LoadingSpinner'
import { ArrowRight, Zap, Shield, Truck, RefreshCw } from 'lucide-react'

const features = [
  { icon: Truck, title: 'Free Shipping', desc: 'On orders over $50' },
  { icon: Shield, title: 'Secure Payments', desc: 'SSL encrypted checkout' },
  { icon: RefreshCw, title: '30-Day Returns', desc: 'Hassle-free returns' },
  { icon: Zap, title: 'Fast Delivery', desc: '2-3 business days' },
]

export default function HomePage() {
  const dispatch = useDispatch()
  const { items: products, loading, categories } = useSelector(s => s.products)

  useEffect(() => {
    dispatch(fetchProducts({ featured: true, limit: 8 }))
    dispatch(fetchCategories())
  }, [dispatch])

  return (
    <div className="animate-fade-in">
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-dark-900 via-dark-800 to-dark-900 py-24 px-4">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-brand-500/10 via-transparent to-transparent" />
        <div className="absolute top-20 right-20 w-72 h-72 bg-purple-500/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-brand-500/5 rounded-full blur-3xl" />
        <div className="relative max-w-7xl mx-auto text-center">
          <span className="badge bg-brand-500/10 text-brand-500 border border-brand-500/20 mb-6 inline-flex">
            <Zap className="w-3 h-3" /> Microservices Architecture
          </span>
          <h1 className="font-display text-5xl sm:text-7xl font-bold mb-6 leading-tight">
            Shop the Future<br />
            <span className="bg-gradient-to-r from-brand-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Built with Excellence
            </span>
          </h1>
          <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-8">
            A full-stack e-commerce platform powered by Docker microservices, 
            React, Node.js, and cloud-native infrastructure.
          </p>
          <div className="flex flex-wrap gap-4 justify-center">
            <Link to="/products" className="btn-primary px-8 py-3 text-base flex items-center gap-2">
              Shop Now <ArrowRight className="w-4 h-4" />
            </Link>
            <Link to="/register" className="btn-secondary px-8 py-3 text-base">
              Create Account
            </Link>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-dark-700 bg-dark-800/50">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {features.map(f => (
              <div key={f.title} className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-500/10 flex items-center justify-center flex-shrink-0">
                  <f.icon className="w-5 h-5 text-brand-500" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{f.title}</p>
                  <p className="text-xs text-gray-500">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Categories */}
      {categories.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 py-12">
          <h2 className="font-display text-2xl font-bold mb-6">Shop by Category</h2>
          <div className="flex flex-wrap gap-3">
            {categories.map(cat => (
              <Link key={cat} to={`/products?category=${encodeURIComponent(cat)}`}
                className="px-4 py-2 bg-dark-800 border border-dark-700 rounded-full text-sm hover:border-brand-500/50 hover:text-brand-500 transition-all duration-200">
                {cat}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Featured Products */}
      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-bold">Featured Products</h2>
          <Link to="/products" className="text-sm text-brand-500 hover:text-brand-400 flex items-center gap-1">
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
        {loading ? (
          <div className="flex justify-center py-12"><LoadingSpinner size="lg" text="Loading products..." /></div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map(p => <ProductCard key={p._id} product={p} />)}
          </div>
        )}
      </section>

      {/* CTA Banner */}
      <section className="bg-gradient-to-r from-brand-900 to-dark-800 border-t border-brand-500/20">
        <div className="max-w-7xl mx-auto px-4 py-16 text-center">
          <h2 className="font-display text-3xl font-bold mb-3">
            Ready to explore the tech stack?
          </h2>
          <p className="text-gray-400 mb-6 max-w-lg mx-auto">
            This demo includes 7 microservices, JWT auth, Redis caching, RabbitMQ events, and more.
          </p>
          <Link to="/products" className="btn-primary px-8 py-3">
            Browse All Products
          </Link>
        </div>
      </section>
    </div>
  )
}
