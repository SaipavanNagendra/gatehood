import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Eye, EyeOff, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { homeRouteFor } from '../components/Layout'
import { Button, Field, Input, Select } from '../components/ui'
import { errorMessage } from '../context/ToastContext'
import { apiPost } from '../lib/api'

export default function Login({ allowRegister = false }: { allowRegister?: boolean }) {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(allowRegister ? 'login' : 'login')

  // login state
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  // register state
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regRole, setRegRole] = useState<'OWNER' | 'TENANT' | 'WATCHMAN'>('OWNER')
  const [regSocietyCode, setRegSocietyCode] = useState('')

  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // forgot/reset password state
  const [forgotEmail, setForgotEmail] = useState('')
  const [devToken, setDevToken] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [forgotMessage, setForgotMessage] = useState('')
  const [forgotBusy, setForgotBusy] = useState(false)

  const submitLogin = async () => {
    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const user = await login({ email: email.trim(), password })
      navigate(homeRouteFor[user.role])
    } catch (err) {
      setError(errorMessage(err, 'Invalid email or password.'))
    } finally {
      setBusy(false)
    }
  }

  const submitRegister = async () => {
    if (!regName.trim() || !regEmail.trim() || !regPhone.trim() || !regPassword) {
      setError('Fill in name, email, phone and password.')
      return
    }
    if (!regSocietyCode.trim()) {
      setError('Society code is required — ask your society admin for it.')
      return
    }
    setBusy(true)
    setError('')
    try {
      const user = await register({
        name: regName.trim(),
        email: regEmail.trim(),
        phone: regPhone.trim(),
        password: regPassword,
        role: regRole,
        societyCode: regSocietyCode.trim().toUpperCase(),
      })
      navigate(homeRouteFor[user.role])
    } catch (err) {
      setError(errorMessage(err, 'Could not register — check your details.'))
    } finally {
      setBusy(false)
    }
  }

  const submitForgot = async () => {
    if (!forgotEmail.trim()) return setError('Enter your account email.')
    setForgotBusy(true)
    setError('')
    setForgotMessage('')
    try {
      const out = await apiPost<{ message: string; devResetToken?: string }>('/auth/password/forgot', {
        email: forgotEmail.trim(),
      })
      setForgotMessage(out.message)
      if (out.devResetToken) {
        setDevToken(out.devResetToken)
        setResetToken(out.devResetToken)
      }
    } catch (err) {
      setError(errorMessage(err, 'Could not process that request.'))
    } finally {
      setForgotBusy(false)
    }
  }

  const submitReset = async () => {
    if (!resetToken.trim() || newPassword.length < 8) {
      setError('Paste the reset token and choose a password of at least 8 characters.')
      return
    }
    setForgotBusy(true)
    setError('')
    try {
      await apiPost('/auth/password/reset', { token: resetToken.trim(), newPassword })
      setForgotMessage('Password reset — sign in with your new password.')
      setMode('login')
      setPassword('')
      setEmail(forgotEmail)
      setDevToken('')
      setResetToken('')
      setNewPassword('')
    } catch (err) {
      setError(errorMessage(err, 'That reset token is invalid or has expired.'))
    } finally {
      setForgotBusy(false)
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
              Every entry approved by the people who live there.
            </h1>
            <p className="mt-3 text-sm text-brand-100">
              Walk-in visitors, pre-approved guest passcodes and daily-help attendance — one gate, one ledger.
            </p>
          </div>
          <p className="text-xs text-brand-200">Connected to the GateHood API</p>
        </div>

        <div className="p-8">
          {(allowRegister || mode === 'register') && (
            <div className="mb-5 flex gap-1 rounded-lg bg-slate-100 p-1 text-sm font-medium">
              <button
                className={`flex-1 rounded-md py-1.5 transition ${mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
                onClick={() => {
                  setMode('login')
                  setError('')
                }}
              >
                Sign in
              </button>
              <button
                className={`flex-1 rounded-md py-1.5 transition ${mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'}`}
                onClick={() => {
                  setMode('register')
                  setError('')
                }}
              >
                Register
              </button>
            </div>
          )}

          {mode === 'forgot' ? (
            <>
              <h2 className="text-lg font-semibold text-slate-900">Reset your password</h2>
              <p className="mt-1 text-sm text-slate-500">
                Enter your account email to receive a password reset link.
              </p>

              <form
                className="mt-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  if (resetToken) {
                    submitReset()
                  } else {
                    submitForgot()
                  }
                }}
              >
                <Field label="Account email">
                  <Input
                    type="email"
                    autoFocus
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value)
                      setError('')
                    }}
                    placeholder="you@society.gatehood.app"
                  />
                </Field>
                {!devToken && (
                  <Button type="button" className="w-full" onClick={submitForgot} disabled={forgotBusy}>
                    {forgotBusy ? 'Sending…' : 'Send reset link'}
                  </Button>
                )}
                {forgotMessage && <p className="text-xs text-emerald-700">{forgotMessage}</p>}

                {devToken && (
                  <>
                    <div className="rounded-lg bg-blue-50 border border-blue-200 p-3">
                      <p className="text-xs text-blue-700 font-medium">💡 Development mode</p>
                      <p className="text-xs text-blue-600 mt-1">Paste the token below. In production, this would be sent via email.</p>
                    </div>
                    <Field label="Reset token">
                      <Input value={resetToken} onChange={(e) => setResetToken(e.target.value)} className="font-mono text-xs" />
                    </Field>
                    <Field label="New password" hint="At least 8 characters">
                      <Input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                      />
                    </Field>
                    {error && <p className="text-xs text-rose-600">{error}</p>}
                    <Button type="submit" className="w-full" disabled={forgotBusy}>
                      {forgotBusy ? 'Resetting…' : 'Reset password'}
                    </Button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setMode('login')
                    setError('')
                  }}
                  className="w-full text-center text-xs text-slate-400 hover:text-brand-700"
                >
                  Back to sign in
                </button>
              </form>
            </>
          ) : mode === 'register' ? (
            <>
              <h2 className="text-lg font-semibold text-slate-900">Create your account</h2>
              <p className="mt-1 text-sm text-slate-500">
                Owners, tenants and watchmen can self-register with a society code from their admin. Society admins
                are added by the platform team.
              </p>

              <form
                className="mt-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  submitRegister()
                }}
              >
                <Field label="Full name">
                  <Input value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="Your name" />
                </Field>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Email">
                    <Input type="email" value={regEmail} onChange={(e) => setRegEmail(e.target.value)} placeholder="you@example.com" />
                  </Field>
                  <Field label="Phone">
                    <Input value={regPhone} onChange={(e) => setRegPhone(e.target.value)} placeholder="9876543210" />
                  </Field>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Role">
                    <Select value={regRole} onChange={(e) => setRegRole(e.target.value as typeof regRole)}>
                      <option value="OWNER">Owner</option>
                      <option value="TENANT">Tenant</option>
                      <option value="WATCHMAN">Watchman</option>
                    </Select>
                  </Field>
                  <Field label="Society code">
                    <Input
                      value={regSocietyCode}
                      onChange={(e) => setRegSocietyCode(e.target.value.toUpperCase())}
                      placeholder="e.g. PLH01"
                    />
                  </Field>
                </div>
                <Field label="Password" hint="At least 8 characters">
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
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
              {regRole === 'OWNER' && (
                <p className="mt-3 text-xs text-slate-400">
                  After registering, request ownership of your flat from the Dashboard.
                </p>
              )}
            </>
          ) : (
            <>
              <h2 className="text-lg font-semibold text-slate-900">Sign in</h2>
              <p className="mt-1 text-sm text-slate-500">Use your GateHood email and password.</p>

              <form
                className="mt-5 space-y-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  submitLogin()
                }}
              >
                <Field label="Email">
                  <Input
                    type="email"
                    autoFocus
                    autoComplete="username"
                    placeholder="you@society.gatehood.app"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setError('')
                    }}
                  />
                </Field>
                <Field label="Password">
                  <div className="relative">
                    <Input
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="••••••••"
                      className="pr-10"
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value)
                        setError('')
                      }}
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
                  {busy ? 'Signing in…' : 'Sign in'}
                </Button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot')
                    setForgotEmail(email)
                    setError('')
                    setForgotMessage('')
                  }}
                  className="w-full text-center text-xs text-slate-400 hover:text-brand-700"
                >
                  Forgot your password?
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
