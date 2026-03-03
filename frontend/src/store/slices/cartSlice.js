import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'
import toast from 'react-hot-toast'

export const fetchCart = createAsyncThunk('cart/fetch', async () => {
  const res = await api.get('/cart')
  return res.data
})

export const addToCart = createAsyncThunk('cart/add', async ({ productId, quantity = 1 }, { rejectWithValue }) => {
  try {
    const res = await api.post('/cart/items', { productId, quantity })
    toast.success('Added to cart')
    return res.data
  } catch (err) {
    toast.error(err.response?.data?.error || 'Failed to add to cart')
    return rejectWithValue(err.response?.data)
  }
})

export const updateCartItem = createAsyncThunk('cart/update', async ({ productId, quantity }) => {
  const res = await api.put(`/cart/items/${productId}`, { quantity })
  return res.data
})

export const removeFromCart = createAsyncThunk('cart/remove', async (productId) => {
  const res = await api.delete(`/cart/items/${productId}`)
  toast.success('Removed from cart')
  return res.data
})

export const clearCart = createAsyncThunk('cart/clear', async () => {
  await api.delete('/cart')
  return { items: [], subtotal: 0, tax: 0, shipping: 0, total: 0, itemCount: 0 }
})

export const fetchWishlist = createAsyncThunk('cart/wishlist', async () => {
  const res = await api.get('/cart/wishlist')
  return res.data
})

export const addToWishlist = createAsyncThunk('cart/addWishlist', async (productId) => {
  const res = await api.post('/cart/wishlist', { productId })
  toast.success('Added to wishlist')
  return res.data
})

export const removeFromWishlist = createAsyncThunk('cart/removeWishlist', async (productId) => {
  const res = await api.delete(`/cart/wishlist/${productId}`)
  return res.data
})

const cartSlice = createSlice({
  name: 'cart',
  initialState: {
    items: [], subtotal: 0, tax: 0, shipping: 0, total: 0, itemCount: 0,
    wishlist: { items: [] },
    loading: false, isOpen: false
  },
  reducers: {
    toggleCart: (state) => { state.isOpen = !state.isOpen },
    setCartOpen: (state, action) => { state.isOpen = action.payload }
  },
  extraReducers: (builder) => {
    const setCart = (state, action) => { Object.assign(state, action.payload); state.loading = false }
    builder
      .addCase(fetchCart.fulfilled, setCart)
      .addCase(addToCart.fulfilled, setCart)
      .addCase(updateCartItem.fulfilled, setCart)
      .addCase(removeFromCart.fulfilled, setCart)
      .addCase(clearCart.fulfilled, setCart)
      .addCase(fetchWishlist.fulfilled, (state, action) => { state.wishlist = action.payload })
      .addCase(addToWishlist.fulfilled, (state, action) => { state.wishlist = action.payload })
      .addCase(removeFromWishlist.fulfilled, (state, action) => { state.wishlist = action.payload })
  }
})

export const { toggleCart, setCartOpen } = cartSlice.actions
export default cartSlice.reducer
