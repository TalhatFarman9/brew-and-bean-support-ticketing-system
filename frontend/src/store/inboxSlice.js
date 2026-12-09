import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import api, { describeError } from '../api'

// "active" = open + in progress + waiting for the customer (everything that still needs work)
export const defaultFilters = {
  status: 'active',
  priority: '',
  created_from: '',
  created_to: '',
  overdue: false,
  search: '',
}

const PER_PAGE = 15

/** Loads one page of tickets using the filters currently stored in Redux. */
export const fetchInbox = createAsyncThunk('inbox/fetch', async (_, { getState, rejectWithValue, signal }) => {
  const { filters, page } = getState().inbox

  const params = { per_page: PER_PAGE, page }
  for (const key of ['status', 'priority', 'created_from', 'created_to', 'search']) {
    if (filters[key]) params[key] = filters[key]
  }
  if (filters.overdue) params.overdue = 1

  try {
    const { data } = await api.get('/tickets', { params, signal })
    return { items: data.data, meta: data.meta }
  } catch (error) {
    return rejectWithValue(describeError(error).message)
  }
})

const inboxSlice = createSlice({
  name: 'inbox',
  initialState: {
    filters: { ...defaultFilters },
    page: 1,
    items: [],
    meta: null,
    status: 'idle', // idle | loading | succeeded | failed
    error: null,
  },
  reducers: {
    setFilter(state, action) {
      Object.assign(state.filters, action.payload)
      state.page = 1
    },
    resetFilters(state) {
      state.filters = { ...defaultFilters }
      state.page = 1
    },
    setPage(state, action) {
      state.page = action.payload
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchInbox.pending, (state) => {
        state.status = 'loading'
        state.error = null
      })
      .addCase(fetchInbox.fulfilled, (state, action) => {
        state.status = 'succeeded'
        state.items = action.payload.items
        state.meta = action.payload.meta
      })
      .addCase(fetchInbox.rejected, (state, action) => {
        if (action.meta.aborted) return // a newer request replaced this one
        state.status = 'failed'
        state.error = action.payload || 'Something went wrong. Please try again.'
      })
  },
})

export const { setFilter, resetFilters, setPage } = inboxSlice.actions
export default inboxSlice.reducer
