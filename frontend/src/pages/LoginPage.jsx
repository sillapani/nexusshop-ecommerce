import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { login, clearError } from '../store/slices/authSlice'
import { Eye, EyeOff, Mail, Lock, Zap } from 'lucide-react'

export default function LoginPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { loading, error } = useSelector(s => s.auth)
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPwd, setShowPwd] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    dispatch(clearError())
    const result = await dispatch(login(form))
    if (!result.error) navigate('/')
  }

  const fillDemo = (role) => {
    const creds = role === 'admin'
      ? { email: 'admin@nexusshop.com', password: 'Admin1234!' }
      : { email: 'jane@nexusshop.com', password: 'Customer123!' }
    setForm(creds)
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <span className="font-display text-3xl font-bold">
            <span className="bg-gradient-to-r from-brand-500 to-purple-500 bg-clip-text text-transparent">Nexus</span>
            <span className="text-white">Shop</span>
          </span>
          <h1 className="text-2xl font-semibold mt-4 mb-2">Welcome back</h1>
          <p className="text-gray-500 text-sm">Sign in to your account</p>
        </div>

        {/* Demo credentials */}
        <div className="card p-3 mb-6 bg-brand-500/5 border-brand-500/20">
          <p className="text-xs text-gray-500 mb-2 flex items-center gap-1"><Zap className="w-3 h-3 text-brand-500" /> Quick demo login:</p>
          <div className="flex gap-2">
            <button onClick={() => fillDemo('customer')} className="flex-1 py-1.5 rounded-lg text-xs bg-dark-700 hover:bg-dark-600 transition-colors border border-dark-600">Customer</button>
            <button onClick={() => fillDemo('admin')} className="flex-1 py-1.5 rounded-lg text-xs bg-brand-500/20 hover:bg-brand-500/30 text-brand-500 transition-colors border border-brand-500/20">Admin</button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="card p-6 space-y-4">
          {error && (
            <div className="bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-sm text-red-400">{error}</div>
          )}
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="input pl-10" placeholder="you@example.com" required />
            </div>
          </div>
          <div>
            <label className="text-sm text-gray-400 mb-1.5 block">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input type={showPwd ? 'text' : 'password'} value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                className="input pl-10 pr-10" placeholder="••••••••" required />
              <button type="button" onClick={() => setShowPwd(!showPwd)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white transition-colors">
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          Don't have an account? <Link to="/register" className="text-brand-500 hover:text-brand-400">Create one</Link>
        </p>
      </div>
    </div>
  )
}
