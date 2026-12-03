import { configureStore } from '@reduxjs/toolkit'
import analyticsReducer from './analyticsSlice'
import inboxReducer from './inboxSlice'

export const store = configureStore({
  reducer: {
    inbox: inboxReducer,
    analytics: analyticsReducer,
  },
})
