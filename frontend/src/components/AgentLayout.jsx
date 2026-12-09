import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

const linkClass = ({ isActive }) =>
  `rounded-lg px-3 py-2 text-sm font-medium ${
    isActive ? 'bg-amber-700 text-white' : 'text-stone-300 hover:bg-stone-800 hover:text-white'
  }`

/** Dashboard shell for agents and admins: dark sidebar on desktop, compact top bar on phones. */
export default function AgentLayout() {
  const { user, logout } = useAuth()

  return (
    <div className="min-h-screen md:flex">
      <aside className="bg-stone-900 text-stone-100 md:min-h-screen md:w-60 md:shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3 md:block md:py-6">
          <div>
            <p className="text-lg font-semibold">Brew &amp; Bean</p>
            <p className="text-xs text-stone-400">Agent dashboard</p>
          </div>
          <p className="text-sm text-stone-300 md:mt-6">
            {user.name}
            <span className="ml-2 rounded bg-stone-700 px-1.5 py-0.5 text-xs capitalize">{user.role}</span>
          </p>
        </div>

        <nav aria-label="Dashboard" className="flex gap-1 px-3 pb-3 md:flex-col md:pb-0">
          <NavLink to="/agent/inbox" className={linkClass}>
            Inbox
          </NavLink>
          <NavLink to="/agent/analytics" className={linkClass}>
            Analytics
          </NavLink>
          <button
            type="button"
            onClick={logout}
            className="ml-auto rounded-lg px-3 py-2 text-left text-sm font-medium text-stone-300 hover:bg-stone-800 hover:text-white md:ml-0 md:mt-6"
          >
            Sign out
          </button>
        </nav>
      </aside>

      <main className="min-w-0 flex-1 px-4 py-6 md:px-8">
        <Outlet />
      </main>
    </div>
  )
}
