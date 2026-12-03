import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api, { describeError } from '../api'

/** Loads the dashboard numbers for the last `days` days. */
export const fetchAnalytics = createAsyncThunk('analytics/fetch', async (days, { rejectWithValue, signal }) => {
  try {
    const { data } = await api.get('/analytics/summary', { params: { days }, signal })
    return data.data
  } catch (error) {
    return rejectWithValue(describeError(error).message)
  }
})

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState: {
    days: 30,
    data: null,
    status: 'idle', // idle | loading | succeeded | failed
    error: null,
  },
  reducers: {
    setDays(state, action) {
      state.days = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAnalytics.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchAnalytics.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.data = action.payload
      })
      .addCase(fetchAnalytics.rejected, (state, action) => {
        if (action.meta.aborted) return // a newer request replaced this one
        state.status = 'failed'
        state.error = action.payload || 'Something went wrong. Please try again.'
      })
  },
})

export const { setDays } = analyticsSlice.actions
export default analyticsSlice.reducer
