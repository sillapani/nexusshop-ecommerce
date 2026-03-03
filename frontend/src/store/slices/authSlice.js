import { createSlice, createAsyncThunk } from '@reduxjs/toolkit'
import api from '../../services/api'

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/login', credentials)
    localStorage.setItem('accessToken', res.data.accessToken)
    localStorage.setItem('refreshToken', res.data.refreshToken)
    return res.data
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Login failed')
  }
})

export const register = createAsyncThunk('auth/register', async (data, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/register', data)
    localStorage.setItem('accessToken', res.data.accessToken)
    localStorage.setItem('refreshToken', res.data.refreshToken)
    return res.data
  } catch (err) {
    return rejectWithValue(err.response?.data?.error || 'Registration failed')
  }
})

export const logout = createAsyncThunk('auth/logout', async (_, { getState }) => {
  try {
    const { refreshToken } = getState().auth
    await api.post('/auth/logout', { refreshToken })
  } catch {}
  localStorage.removeItem('accessToken')
  localStorage.removeItem('refreshToken')
})

export const loadProfile = createAsyncThunk('auth/loadProfile', async (_, { rejectWithValue }) => {
  try {
    const res = await api.get('/auth/profile')
    return res.data
  } catch (err) {
    return rejectWithValue(err.response?.data?.error)
  }
})

const token = localStorage.getItem('accessToken')

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    accessToken: token || null,
    refreshToken: localStorage.getItem('refreshToken') || null,
    isAuthenticated: !!token,
    loading: false,
    error: null,
  },
  reducers: {
    clearError: (state) => { state.error = null },
    setTokens: (state, action) => {
      state.accessToken = action.payload.accessToken
      state.refreshToken = action.payload.refreshToken
      localStorage.setItem('accessToken', action.payload.accessToken)
      localStorage.setItem('refreshToken', action.payload.refreshToken)
    }
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => { state.loading = true; state.error = null })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
        state.refreshToken = action.payload.refreshToken
        state.isAuthenticated = true
      })
      .addCase(login.rejected, (state, action) => { state.loading = false; state.error = action.payload })
      .addCase(register.pending, (state) => { state.loading = true; state.error = null })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload.user
        state.accessToken = action.payload.accessToken
        state.isAuthenticated = true
      })
      .addCase(register.rejected, (state, action) => { state.loading = false; state.error = action.payload })
      .addCase(logout.fulfilled, (state) => {
        state.user = null; state.accessToken = null; state.refreshToken = null; state.isAuthenticated = false
      })
      .addCase(loadProfile.fulfilled, (state, action) => { state.user = action.payload })
  }
})

export const { clearError, setTokens } = authSlice.actions
export default authSlice.reducer
