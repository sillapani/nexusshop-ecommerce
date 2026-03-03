import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'

export const fetchOrders = createAsyncThunk('orders/fetch', async (params = {}) => {
  const res = await api.get('/orders', { params })
  return res.data
})

export const fetchOrder = createAsyncThunk('orders/fetchOne', async (id) => {
  const res = await api.get(`/orders/${id}`)
  return res.data
})

export const placeOrder = createAsyncThunk('orders/place', async (orderData, { rejectWithValue }) => {
  try {
    const res = await api.post('/orders', orderData)
    return res.data
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Failed to place order')
  }
})

const ordersSlice = createSlice({
  name: 'orders',
  initialState: { items: [], pagination: null, currentOrder: null, loading: false, error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => { state.loading = true })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload.orders
        state.pagination = action.payload.pagination
      })
      .addCase(fetchOrder.fulfilled, (state, action) => { state.currentOrder = action.payload })
      .addCase(placeOrder.fulfilled, (state, action) => { state.currentOrder = action.payload })
  }
})

export default ordersSlice.reducer
