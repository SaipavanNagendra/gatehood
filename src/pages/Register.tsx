import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { homeRouteFor } from '../components/Layout'
import { Button, Field, Input, Select } from '../components/ui'
import { errorMessage } from '../context/ToastContext'

export default function Register() {
  const { user, register } = useAuth()
  const navigate = useNavigate()

  if (user) return <Navigate to={homeRouteFor[user.role]} replace />

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [role, setRole] = useState<'OWNER' | 'TENANT' | 'WATCHMAN'>('OWNER')
  const [societyCode, setSocietyCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submitRegister = async () => {
    if (!name.trim() || !email.trim() || !phone.trim() || !password) {
      setError('Fill in name, email, phone and password.')
      return
    }
    if (!societyCode.trim()) {
      setError('Society code is required — ask your society admin for it.')
      return
    }

    setBusy(true)
    setError('')

    try {
      const userData = await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
        societyCode: societyCode.trim().toUpperCase(),
      })
      navigate(homeRouteFor[userData.role])
    } catch (err) {
      setError(errorMessage(err, 'Could not register — check your details.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-gradient-to-br from-slate-100 via-white to-brand-50 p-6">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg md:grid-cols-2">
        <div className="hidden flex-col justify-between bg-brand-600 p-8 text-white md:flex">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white/15">
                <ShieldCheck size={20} />
              </div>
              <span className="text-lg font-semibold">GateHood</span>
            </div>
            <h1 className="mt-10 text-2xl font-semibold leading-snug">
              Create your account to access your society.
            </h1>
            <p className="mt-3 text-sm text-brand-100">
              Owners, tenants and watchmen can register here using their society code.
            </p>
          </div>
          <p className="text-xs text-brand-200">Connected to the GateHood API</p>
        </div>

        <div className="p-8">
          <div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1 text-sm font-medium">
            <button
              type="button"
              className="flex-1 rounded-md py-1.5 text-slate-500"
              onClick={() => navigate('/login')}
            >
              Sign in
            </button>
            <button
              type="button"
              className="flex-1 rounded-md bg-white py-1.5 text-slate-900 shadow-sm"
              onClick={() => navigate('/register')}
            >
              Register
            </button>
          </div>

          <h2 className="text-lg font-semibold text-slate-900">Create your account</h2>
          <p className="mt-1 text-sm text-slate-500">
            Use your society code from your admin. Society admins log in directly without self-registration.
          </p>

          <form
            className="mt-5 space-y-3"
            onSubmit={(e) => {
              e.preventDefault()
              submitRegister()
            }}
          >
            <Field label="Full name">
              <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
            </Field>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Email">
                <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </Field>
              <Field label="Phone">
                <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Role">
                <Select value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
                  <option value="OWNER">Owner</option>
                  <option value="TENANT">Tenant</option>
                  <option value="WATCHMAN">Watchman</option>
                </Select>
              </Field>
              <Field label="Society code">
                <Input value={societyCode} onChange={(e) => setSocietyCode(e.target.value.toUpperCase())} placeholder="e.g. PLH01" />
              </Field>
            </div>

            <Field label="Password" hint="At least 8 characters">
              <div className="relative">
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="pr-10"
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-600"
                  onClick={() => setShowPassword((v) => !v)}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            {error && <p className="text-xs text-rose-600">{error}</p>}
            <Button type="submit" className="w-full" disabled={busy}>
              {busy ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <button
            type="button"
            onClick={() => navigate('/login')}
            className="mt-4 w-full text-center text-xs text-slate-400 hover:text-brand-700"
          >
            Already have an account? Sign in
          </button>
        </div>
      </div>
    </div>
  )
}
