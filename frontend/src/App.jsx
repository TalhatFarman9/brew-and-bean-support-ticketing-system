import { Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import NewTicket from './pages/NewTicket'
import NotFound from './pages/NotFound'
import Register from './pages/Register'
import TicketDetail from './pages/TicketDetail'
import Tickets from './pages/Tickets'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/" element={<Navigate to="/tickets" replace />} />
        <Route path="/tickets" element={<Tickets />} />
        <Route path="/tickets/new" element={<NewTicket />} />
        <Route path="/tickets/:id" element={<TicketDetail />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
