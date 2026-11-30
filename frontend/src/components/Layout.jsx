import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-amber-100 text-amber-900' : 'text-stone-600 hover:bg-stone-100'
  }`

export default function Layout() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <span className="text-lg font-semibold text-amber-900">Brew &amp; Bean Support</span>

          <nav className="flex flex-wrap items-center gap-1">
            <NavLink to="/tickets" end className={linkClass}>
              My tickets
            </NavLink>
            <NavLink to="/tickets/new" className={linkClass}>
              New ticket
            </NavLink>
            <button
              type="button"
              onClick={logout}
              className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100"
            >
              Sign out ({user.name.split(' ')[0]})
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  )
}
