import { Outlet } from 'react-router-dom'
import Navbar from './Navbar'
import CartDrawer from '../cart/CartDrawer'
import Footer from './Footer'

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-dark-900">
      <Navbar />
      <CartDrawer />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
