import { useEffect } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  Bell,
  Building2,
  CalendarCheck,
  ClipboardList,
  DoorOpen,
  Gauge,
  KeyRound,
  LogOut,
  ScrollText,
  Settings,
  ShieldCheck,
  Smartphone,
  Ticket,
  Users,
  UserSquare2,
  UserCircle,
  Car,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useSociety } from '../context/SocietyContext'
import { useToast } from '../context/ToastContext'
import { apiPost } from '../lib/api'
import type { UserRole } from '../lib/types'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
}

const navByRole: Record<UserRole, NavItem[]> = {
  SUPER_ADMIN: [
    { to: '/platform/societies', label: 'Societies', icon: Building2 },
    { to: '/platform/audit', label: 'Cross-society audit', icon: ScrollText },
  ],
  SOCIETY_ADMIN: [
    { to: '/admin', label: 'Dashboard', icon: Gauge },
    { to: '/admin/structure', label: 'Buildings & Flats', icon: Building2 },
    { to: '/admin/memberships', label: 'Membership requests', icon: Users },
    { to: '/admin/staff', label: 'Staff directory', icon: UserSquare2 },
    { to: '/admin/vehicles', label: 'Vehicles', icon: Car },
    { to: '/admin/users', label: 'Users', icon: UserCircle },
    { to: '/admin/devices', label: 'Gate devices', icon: Smartphone },
    { to: '/admin/settings', label: 'Society settings', icon: Settings },
    { to: '/admin/audit', label: 'Audit log', icon: ScrollText },
  ],
  OWNER: [
    { to: '/home', label: 'Dashboard', icon: Gauge },
    { to: '/visitors', label: 'Visitors', icon: DoorOpen },
    { to: '/guests', label: 'Guests & passcodes', icon: Ticket },
    { to: '/staff', label: 'Daily help', icon: UserSquare2 },
    { to: '/attendance', label: 'Entry / exit history', icon: CalendarCheck },
    { to: '/vehicles', label: 'Vehicles', icon: Car },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  TENANT: [
    { to: '/home', label: 'Dashboard', icon: Gauge },
    { to: '/visitors', label: 'Visitors', icon: DoorOpen },
    { to: '/guests', label: 'Guests & passcodes', icon: Ticket },
    { to: '/staff', label: 'Daily help', icon: UserSquare2 },
    { to: '/attendance', label: 'Entry / exit history', icon: CalendarCheck },
    { to: '/vehicles', label: 'Vehicles', icon: Car },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ],
  WATCHMAN: [
    { to: '/gate', label: 'Gate console', icon: ShieldCheck },
    { to: '/gate/visitor', label: 'New visitor', icon: DoorOpen },
    { to: '/gate/passcode', label: 'Verify passcode', icon: KeyRound },
    { to: '/gate/staff', label: 'Daily help check-in', icon: UserSquare2 },
    { to: '/gate/vehicle', label: 'Vehicle lookup', icon: Car },
    { to: '/gate/inside', label: 'Inside now', icon: ClipboardList },
  ],
}

export const homeRouteFor: Record<UserRole, string> = {
  SUPER_ADMIN: '/superadmin',
  SOCIETY_ADMIN: '/society-admin',
  OWNER: '/home',
  TENANT: '/home',
  WATCHMAN: '/gate',
}

function Toast() {
  const { toast, dismissToast } = useToast()
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(dismissToast, 3500)
    return () => clearTimeout(t)
  }, [toast, dismissToast])
  if (!toast) return null
  return (
    <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm text-white shadow-lg">
      {toast}
    </div>
  )
}

export default function Layout() {
  const { user, logout, deviceBound } = useAuth()
  const { society, myFlatIds, flatLabel } = useSociety()
  const navigate = useNavigate()

  useEffect(() => {
    if (!user) navigate('/login', { replace: true })
  }, [user, navigate])

  useEffect(() => {
    if (user?.role !== 'WATCHMAN' || !deviceBound) return
    const ping = () => apiPost('/devices/heartbeat').catch(() => {})
    ping()
    const t = setInterval(ping, 2 * 60 * 1000)
    return () => clearInterval(t)
  }, [user?.role, deviceBound])

  if (!user) return null

  const items = navByRole[user.role]
  const context =
    user.role === 'SUPER_ADMIN'
      ? 'Platform'
      : user.role === 'WATCHMAN'
        ? deviceBound
          ? 'Device bound'
          : 'Device not bound'
        : myFlatIds.length
          ? `Flat ${flatLabel(myFlatIds[0])}`
          : society?.name || 'No flat linked yet'

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      <aside className="hidden h-full w-64 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-white">
            <ShieldCheck size={18} />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">GateHood</p>
            <p className="text-[11px] text-slate-500">Society gate management</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 px-3">
          {items.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/admin' || to === '/gate' || to === '/home'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  isActive ? 'bg-brand-50 font-medium text-brand-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Icon size={17} />
              <span className="flex-1">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-slate-100 p-3">
          <NavLink
            to="/profile"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                isActive ? 'bg-brand-50 font-medium text-brand-700' : 'text-slate-600 hover:bg-slate-100'
              }`
            }
          >
            <UserCircle size={17} /> Profile
          </NavLink>
          <button
            onClick={() => {
              logout()
              navigate('/login')
            }}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
          >
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 py-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-900">{user.name}</p>
            <p className="truncate text-xs text-slate-500">
              {user.role.replaceAll('_', ' ')} · {context}
            </p>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto lg:hidden">
            {items.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/admin' || to === '/gate' || to === '/home'}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${
                    isActive ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
            <NavLink
              to="/profile"
              className={({ isActive }) =>
                `whitespace-nowrap rounded-full px-3 py-1.5 text-xs ${
                  isActive ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600'
                }`
              }
            >
              Profile
            </NavLink>
            <button
              onClick={() => {
                logout()
                navigate('/login')
              }}
              className="whitespace-nowrap rounded-full bg-slate-100 px-3 py-1.5 text-xs text-slate-600"
            >
              Sign out
            </button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto p-5 lg:p-8">
          <Outlet />
        </main>
      </div>
      <Toast />
    </div>
  )
}
