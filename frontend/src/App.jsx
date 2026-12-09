import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import AgentLayout from './components/AgentLayout'
import Layout from './components/Layout'
import ProtectedRoute from './components/ProtectedRoute'
import Inbox from './pages/agent/Inbox'
import TicketWorkspace from './pages/agent/TicketWorkspace'
import Login from './pages/Login'
import NewTicket from './pages/NewTicket'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import TicketDetail from './pages/TicketDetail'
import Tickets from './pages/Tickets'
import { homePathFor } from './utils/roles'

// Chart.js is large, so the analytics page is only downloaded when an agent opens it.
const Analytics = lazy(() => import('./pages/agent/Analytics'))

function HomeRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? homePathFor(user) : '/login'} replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomeRedirect />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* customer portal */}
      <Route element={<ProtectedRoute roles={['customer']} layout={Layout} />}>
        <Route path="/tickets" element={<Tickets />} />
        <Route path="/tickets/new" element={<NewTicket />} />
        <Route path="/tickets/:id" element={<TicketDetail />} />
      </Route>

      {/* agent dashboard (agents and admins) */}
      <Route path="/agent" element={<ProtectedRoute roles={['agent', 'admin']} layout={AgentLayout} />}>
        <Route index element={<Navigate to="inbox" replace />} />
        <Route path="inbox" element={<Inbox />} />
        <Route path="tickets/:id" element={<TicketWorkspace />} />
        <Route
          path="analytics"
          element={
            <Suspense fallback={<p className="text-stone-600">Loading analytics…</p>}>
              <Analytics />
            </Suspense>
          }
        />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
