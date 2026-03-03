import { useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { placeOrder } from '../store/slices/ordersSlice'
import { clearCart } from '../store/slices/cartSlice'
import api from '../services/api'
import toast from 'react-hot-toast'
import { CreditCard, MapPin, CheckCircle, Loader } from 'lucide-react'

const STEPS = ['Shipping', 'Payment', 'Review']

export default function CheckoutPage() {
  const dispatch = useDispatch()
  const navigate = useNavigate()
  const { items, subtotal, tax, shipping, total } = useSelector(s => s.cart)
  const { user } = useSelector(s => s.auth)
  const [step, setStep] = useState(0)
  const [processing, setProcessing] = useState(false)

  const [shippingForm, setShippingForm] = useState({
    firstName: user?.name?.split(' ')[0] || '', lastName: user?.name?.split(' ')[1] || '',
    address: '', city: '', state: '', zip: '', country: 'US'
  })

  const [paymentForm, setPaymentForm] = useState({
    cardNumber: '4242 4242 4242 4242', expiry: '12/26', cvv: '123', cardHolder: user?.name || ''
  })

  const handlePlaceOrder = async () => {
    setProcessing(true)
    try {
      // 1. Create order
      const orderResult = await dispatch(placeOrder({
        items: items.map(i => ({ productId: i.productId, name: i.name, price: i.price, quantity: i.quantity, thumbnail: i.thumbnail })),
        shippingAddress: shippingForm,
        paymentMethod: 'credit_card',
        subtotal, tax, shipping, total
      }))

      if (orderResult.error) throw new Error(orderResult.payload)
      const order = orderResult.payload

      // 2. Process payment
      const payRes = await api.post('/payments/process', {
        orderId: order.id,
        amount: total,
        currency: 'USD',
        paymentMethod: 'credit_card',
        cardDetails: { cardNumber: paymentForm.cardNumber }
      })

      if (payRes.data.success) {
        await dispatch(clearCart())
        toast.success('Order placed successfully!')
        navigate(`/order-confirmation/${order.id}`)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || err.message || 'Checkout failed')
    } finally {
      setProcessing(false)
    }
  }

  const sf = (k, v) => setShippingForm(f => ({ ...f, [k]: v }))
  const pf = (k, v) => setPaymentForm(f => ({ ...f, [k]: v }))

  // Format card number input
  const formatCard = (val) => val.replace(/\D/g, '').replace(/(\d{4})/g, '$1 ').trim().slice(0, 19)

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="font-display text-2xl font-bold mb-8">Checkout</h1>

      {/* Steps */}
      <div className="flex items-center mb-8">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center">
            <div className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${i === step ? 'bg-brand-500 text-white' : i < step ? 'bg-green-500/20 text-green-400' : 'bg-dark-800 text-gray-500'}`}>
              {i < step ? <CheckCircle className="w-4 h-4" /> : <span className="w-4 h-4 flex items-center justify-center">{i+1}</span>}
              {s}
            </div>
            {i < STEPS.length - 1 && <div className={`h-0.5 w-8 mx-2 ${i < step ? 'bg-green-500' : 'bg-dark-700'}`} />}
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          {/* Step 0: Shipping */}
          {step === 0 && (
            <div className="card p-6 animate-slide-up">
              <h2 className="font-semibold mb-5 flex items-center gap-2"><MapPin className="w-5 h-5 text-brand-500" /> Shipping Address</h2>
              <div className="grid grid-cols-2 gap-4">
                {[['firstName', 'First Name'], ['lastName', 'Last Name']].map(([k, l]) => (
                  <div key={k}>
                    <label className="text-sm text-gray-400 mb-1.5 block">{l}</label>
                    <input value={shippingForm[k]} onChange={e => sf(k, e.target.value)} className="input" required />
                  </div>
                ))}
                <div className="col-span-2">
                  <label className="text-sm text-gray-400 mb-1.5 block">Street Address</label>
                  <input value={shippingForm.address} onChange={e => sf('address', e.target.value)} className="input" placeholder="123 Main St" required />
                </div>
                {[['city', 'City'], ['state', 'State'], ['zip', 'ZIP Code'], ['country', 'Country']].map(([k, l]) => (
                  <div key={k}>
                    <label className="text-sm text-gray-400 mb-1.5 block">{l}</label>
                    <input value={shippingForm[k]} onChange={e => sf(k, e.target.value)} className="input" required />
                  </div>
                ))}
              </div>
              <button onClick={() => setStep(1)} className="btn-primary mt-6">Continue to Payment</button>
            </div>
          )}

          {/* Step 1: Payment */}
          {step === 1 && (
            <div className="card p-6 animate-slide-up">
              <h2 className="font-semibold mb-5 flex items-center gap-2"><CreditCard className="w-5 h-5 text-brand-500" /> Payment Details</h2>
              <div className="bg-brand-500/5 border border-brand-500/10 rounded-lg p-3 mb-5">
                <p className="text-xs text-gray-500">Test cards: <span className="font-mono text-green-400">4242 4242 4242 4242</span> (success) | <span className="font-mono text-red-400">4000 0000 0000 0002</span> (fail)</p>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="text-sm text-gray-400 mb-1.5 block">Card Number</label>
                  <input value={paymentForm.cardNumber} onChange={e => pf('cardNumber', formatCard(e.target.value))} className="input font-mono" placeholder="1234 5678 9012 3456" />
                </div>
                <div>
                  <label className="text-sm text-gray-400 mb-1.5 block">Cardholder Name</label>
                  <input value={paymentForm.cardHolder} onChange={e => pf('cardHolder', e.target.value)} className="input" placeholder="Jane Smith" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm text-gray-400 mb-1.5 block">Expiry</label>
                    <input value={paymentForm.expiry} onChange={e => pf('expiry', e.target.value)} className="input" placeholder="MM/YY" />
                  </div>
                  <div>
                    <label className="text-sm text-gray-400 mb-1.5 block">CVV</label>
                    <input value={paymentForm.cvv} onChange={e => pf('cvv', e.target.value)} className="input" placeholder="123" maxLength={4} />
                  </div>
                </div>
              </div>
              <div className="flex gap-3 mt-6">
                <button onClick={() => setStep(0)} className="btn-secondary">Back</button>
                <button onClick={() => setStep(2)} className="btn-primary">Review Order</button>
              </div>
            </div>
          )}

          {/* Step 2: Review */}
          {step === 2 && (
            <div className="card p-6 animate-slide-up">
              <h2 className="font-semibold mb-5">Review Your Order</h2>
              <div className="space-y-3 mb-6">
                {items.map(item => (
                  <div key={item.productId} className="flex gap-3 items-center">
                    <img src={item.thumbnail} alt={item.name} className="w-12 h-12 object-cover rounded-lg" />
                    <div className="flex-1">
                      <p className="text-sm font-medium line-clamp-1">{item.name}</p>
                      <p className="text-xs text-gray-500">Qty: {item.quantity}</p>
                    </div>
                    <span className="text-sm font-semibold">${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>
              <div className="border-t border-dark-700 pt-4 mb-6">
                <div className="text-sm text-gray-400 space-y-1">
                  <p><span className="font-medium text-white">Ship to:</span> {shippingForm.address}, {shippingForm.city}</p>
                  <p><span className="font-medium text-white">Card:</span> •••• {paymentForm.cardNumber.slice(-4)}</p>
                </div>
              </div>
              <div className="flex gap-3">
                <button onClick={() => setStep(1)} className="btn-secondary">Back</button>
                <button onClick={handlePlaceOrder} disabled={processing} className="btn-primary flex-1 flex items-center justify-center gap-2">
                  {processing ? <><Loader className="w-4 h-4 animate-spin" /> Processing...</> : `Place Order · $${total}`}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Order summary */}
        <div className="card p-5 h-fit sticky top-20">
          <h3 className="font-semibold mb-4">Order Summary</h3>
          <div className="space-y-1.5 text-sm text-gray-400">
            <div className="flex justify-between"><span>Subtotal ({items.length} items)</span><span className="text-white">${subtotal}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span className="text-white">{shipping === 0 ? 'Free' : `$${shipping}`}</span></div>
            <div className="flex justify-between"><span>Tax</span><span className="text-white">${tax}</span></div>
            <div className="flex justify-between font-semibold text-white text-base pt-2 border-t border-dark-700">
              <span>Total</span><span>${total}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
