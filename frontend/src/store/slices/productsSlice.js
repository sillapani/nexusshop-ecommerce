import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'

export const fetchProducts = createAsyncThunk('products/fetch', async (params = {}) => {
  const res = await api.get('/products', { params })
  return res.data
})

export const fetchProduct = createAsyncThunk('products/fetchOne', async (id) => {
  const res = await api.get(`/products/${id}`)
  return res.data
})

export const fetchCategories = createAsyncThunk('products/categories', async () => {
  const res = await api.get('/products/categories')
  return res.data
})

const productsSlice = createSlice({
  name: 'products',
  initialState: {
    items: [], pagination: null, currentProduct: null,
    categories: [], loading: false, error: null, filters: {}
  },
  reducers: {
    setFilters: (state, action) => { state.filters = { ...state.filters, ...action.payload } },
    clearFilters: (state) => { state.filters = {} }
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => { state.loading = true })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload.products
        state.pagination = action.payload.pagination
      })
      .addCase(fetchProducts.rejected, (state, action) => { state.loading = false; state.error = action.error.message })
      .addCase(fetchProduct.fulfilled, (state, action) => { state.currentProduct = action.payload })
      .addCase(fetchCategories.fulfilled, (state, action) => { state.categories = action.payload })
  }
})

export const { setFilters, clearFilters } = productsSlice.actions
export default productsSlice.reducer
