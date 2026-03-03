import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-dark-800 border-t border-dark-700 mt-20">
      <div className="max-w-7xl mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div>
            <span className="font-display text-xl font-bold">
              <span className="bg-gradient-to-r from-brand-500 to-purple-500 bg-clip-text text-transparent">Nexus</span>
              <span className="text-white">Shop</span>
            </span>
            <p className="mt-2 text-sm text-gray-500">Premium e-commerce built with microservices architecture.</p>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-300 mb-3">Shop</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><Link to="/products" className="hover:text-white transition-colors">All Products</Link></li>
              <li><Link to="/products?category=Electronics" className="hover:text-white transition-colors">Electronics</Link></li>
              <li><Link to="/products?featured=true" className="hover:text-white transition-colors">Featured</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-300 mb-3">Account</h4>
            <ul className="space-y-2 text-sm text-gray-500">
              <li><Link to="/dashboard" className="hover:text-white transition-colors">Dashboard</Link></li>
              <li><Link to="/orders" className="hover:text-white transition-colors">Orders</Link></li>
              <li><Link to="/wishlist" className="hover:text-white transition-colors">Wishlist</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="text-sm font-semibold text-gray-300 mb-3">Tech Stack</h4>
            <ul className="space-y-1 text-xs text-gray-600 font-mono">
              <li>React + Redux + Vite</li>
              <li>Node.js Express</li>
              <li>PostgreSQL + MongoDB</li>
              <li>Redis + RabbitMQ</li>
              <li>Docker + Nginx</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-dark-700 mt-8 pt-6 text-center text-sm text-gray-600">
          © 2024 NexusShop. Full-stack microservices demo.
        </div>
      </div>
    </footer>
  )
}
