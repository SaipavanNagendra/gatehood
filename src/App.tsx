import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import { SocietyProvider } from './context/SocietyContext'
import { ToastProvider } from './context/ToastContext'
import Layout, { homeRouteFor } from './components/Layout'
import ErrorBoundary from './components/ErrorBoundary'
import type { UserRole } from './lib/types'

import Login from './pages/Login'
import Register from './pages/Register'
import AuditLog from './pages/AuditLog'
import Profile from './pages/Profile'
import Societies from './pages/platform/Societies'
import AdminDashboard from './pages/admin/AdminDashboard'
import Structure from './pages/admin/Structure'
import Memberships from './pages/admin/Memberships'
import SocietySettings from './pages/admin/SocietySettings'
import AdminStaff from './pages/admin/AdminStaff'
import AdminDevices from './pages/admin/AdminDevices'
import AdminUsers from './pages/admin/AdminUsers'
import AdminVehicles from './pages/admin/AdminVehicles'
import ResidentDashboard from './pages/resident/ResidentDashboard'
import Visitors from './pages/resident/Visitors'
import Guests from './pages/resident/Guests'
import StaffApprovals from './pages/resident/StaffApprovals'
import Attendance from './pages/resident/Attendance'
import Vehicles from './pages/resident/Vehicles'
import Notifications from './pages/resident/Notifications'
import GateConsole from './pages/gate/GateConsole'
import NewVisitor from './pages/gate/NewVisitor'
import VerifyPasscode from './pages/gate/VerifyPasscode'
import StaffCheckin from './pages/gate/StaffCheckin'
import InsideNow from './pages/gate/InsideNow'
import VehicleLookup from './pages/gate/VehicleLookup'

function RequireRole({ roles, children }: { roles: UserRole[]; children: React.ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return null
  if (!user) return <Navigate to="/login" replace />
  if (!roles.includes(user.role)) return <Navigate to={homeRouteFor[user.role]} replace />
  return <>{children}</>
}

function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-brand-600" />
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/login/public" replace />} />
      <Route path="/login/public" element={user ? <Navigate to={homeRouteFor[user.role]} replace /> : <Login allowRegister />} />
      <Route path="/login/admin" element={user ? <Navigate to={homeRouteFor[user.role]} replace /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to={homeRouteFor[user.role]} replace /> : <Register />} />

      <Route element={<Layout />}>
        <Route
          path="/superadmin"
          element={
            <RequireRole roles={['SUPER_ADMIN']}>
              <Societies />
            </RequireRole>
          }
        />
        <Route
          path="/platform/societies"
          element={
            <RequireRole roles={['SUPER_ADMIN']}>
              <Societies />
            </RequireRole>
          }
        />
        <Route
          path="/platform/audit"
          element={
            <RequireRole roles={['SUPER_ADMIN']}>
              <AuditLog crossSociety />
            </RequireRole>
          }
        />

        <Route
          path="/society-admin"
          element={
            <RequireRole roles={['SOCIETY_ADMIN']}>
              <AdminDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <AdminDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/admin/structure"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <Structure />
            </RequireRole>
          }
        />
        <Route
          path="/admin/memberships"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <Memberships />
            </RequireRole>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <SocietySettings />
            </RequireRole>
          }
        />
        <Route
          path="/admin/staff"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <AdminStaff />
            </RequireRole>
          }
        />
        <Route
          path="/admin/devices"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <AdminDevices />
            </RequireRole>
          }
        />
        <Route
          path="/admin/users"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <AdminUsers />
            </RequireRole>
          }
        />
        <Route
          path="/admin/vehicles"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <AdminVehicles />
            </RequireRole>
          }
        />
        <Route
          path="/admin/audit"
          element={
            <RequireRole roles={['SOCIETY_ADMIN', 'SUPER_ADMIN']}>
              <AuditLog />
            </RequireRole>
          }
        />

        <Route
          path="/home"
          element={
            <RequireRole roles={['OWNER', 'TENANT']}>
              <ResidentDashboard />
            </RequireRole>
          }
        />
        <Route
          path="/visitors"
          element={
            <RequireRole roles={['OWNER', 'TENANT']}>
              <Visitors />
            </RequireRole>
          }
        />
        <Route
          path="/guests"
          element={
            <RequireRole roles={['OWNER', 'TENANT']}>
              <Guests />
            </RequireRole>
          }
        />
        <Route
          path="/staff"
          element={
            <RequireRole roles={['OWNER', 'TENANT']}>
              <StaffApprovals />
            </RequireRole>
          }
        />
        <Route
          path="/attendance"
          element={
            <RequireRole roles={['OWNER', 'TENANT']}>
              <Attendance />
            </RequireRole>
          }
        />
        <Route
          path="/vehicles"
          element={
            <RequireRole roles={['OWNER', 'TENANT']}>
              <Vehicles />
            </RequireRole>
          }
        />
        <Route
          path="/notifications"
          element={
            <RequireRole roles={['OWNER', 'TENANT', 'SOCIETY_ADMIN', 'WATCHMAN', 'SUPER_ADMIN']}>
              <Notifications />
            </RequireRole>
          }
        />

        <Route
          path="/gate"
          element={
            <RequireRole roles={['WATCHMAN']}>
              <GateConsole />
            </RequireRole>
          }
        />
        <Route
          path="/gate/visitor"
          element={
            <RequireRole roles={['WATCHMAN']}>
              <NewVisitor />
            </RequireRole>
          }
        />
        <Route
          path="/gate/passcode"
          element={
            <RequireRole roles={['WATCHMAN']}>
              <VerifyPasscode />
            </RequireRole>
          }
        />
        <Route
          path="/gate/staff"
          element={
            <RequireRole roles={['WATCHMAN']}>
              <StaffCheckin />
            </RequireRole>
          }
        />
        <Route
          path="/gate/inside"
          element={
            <RequireRole roles={['WATCHMAN']}>
              <InsideNow />
            </RequireRole>
          }
        />
        <Route
          path="/gate/vehicle"
          element={
            <RequireRole roles={['WATCHMAN']}>
              <VehicleLookup />
            </RequireRole>
          }
        />

        <Route
          path="/profile"
          element={
            <RequireRole roles={['SUPER_ADMIN', 'SOCIETY_ADMIN', 'OWNER', 'TENANT', 'WATCHMAN']}>
              <Profile />
            </RequireRole>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <SocietyProvider>
          <ToastProvider>
            <BrowserRouter basename={import.meta.env.BASE_URL}>
              <AppRoutes />
            </BrowserRouter>
          </ToastProvider>
        </SocietyProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
