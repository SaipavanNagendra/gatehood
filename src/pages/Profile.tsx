import { useEffect, useState } from 'react'
import { apiDelete, apiGet, apiPatch, apiPost } from '../lib/api'
import { useAuth } from '../context/AuthContext'
import { useToast, errorMessage } from '../context/ToastContext'
import type { AuthSession, User } from '../lib/types'
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Table, formatTime } from '../components/ui'

const NOTIFY_TOKEN_KEY = 'gh_notify_token'

export default function Profile() {
  const { user, refreshMe } = useAuth()
  const { showToast } = useToast()

  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const [notifyToken, setNotifyToken] = useState<string | null>(() => localStorage.getItem(NOTIFY_TOKEN_KEY))
  const [notifyBusy, setNotifyBusy] = useState(false)

  const [sessions, setSessions] = useState<AuthSession[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [revokingJti, setRevokingJti] = useState('')

  useEffect(() => {
    if (user) {
      setName(user.name)
      setEmail(user.email)
    }
  }, [user])

  const loadSessions = () => {
    setSessionsLoading(true)
    apiGet<AuthSession[]>('/auth/sessions')
      .then(setSessions)
      .catch(() => setSessions([]))
      .finally(() => setSessionsLoading(false))
  }

  useEffect(loadSessions, [])

  const saveProfile = async () => {
    if (!name.trim() || !email.trim()) return setError('Name and email are required.')
    setBusy(true)
    setError('')
    try {
      await apiPatch<User>('/users/me', { name: name.trim(), email: email.trim() })
      showToast('Profile updated')
      await refreshMe()
    } catch (err) {
      setError(errorMessage(err, 'Could not update profile.'))
    } finally {
      setBusy(false)
    }
  }

  const enableNotifications = async () => {
    setNotifyBusy(true)
    try {
      // No push SDK is wired into this build — this registers a locally
      // generated token purely so the backend has a record to send to (and
      // gracefully no-ops on, since FCM_ENABLED is off). It won't make
      // real push notifications arrive on this device.
      const token = `web-${crypto.randomUUID()}`
      await apiPost('/users/me/fcm', { token, platform: 'web' })
      localStorage.setItem(NOTIFY_TOKEN_KEY, token)
      setNotifyToken(token)
      showToast('Notification token registered')
    } catch (err) {
      showToast(errorMessage(err, 'Could not register for notifications.'))
    } finally {
      setNotifyBusy(false)
    }
  }

  const disableNotifications = async () => {
    if (!notifyToken) return
    setNotifyBusy(true)
    try {
      await apiDelete(`/users/me/fcm/${notifyToken}`)
      localStorage.removeItem(NOTIFY_TOKEN_KEY)
      setNotifyToken(null)
      showToast('Notification token removed')
    } catch (err) {
      showToast(errorMessage(err, 'Could not remove notification token.'))
    } finally {
      setNotifyBusy(false)
    }
  }

  const revokeSession = async (jti: string) => {
    setRevokingJti(jti)
    try {
      await apiDelete(`/auth/sessions/${jti}`)
      showToast('Session signed out')
      setSessions((prev) => prev.filter((s) => s.jti !== jti))
    } catch (err) {
      showToast(errorMessage(err, 'Could not revoke session.'))
    } finally {
      setRevokingJti('')
    }
  }

  if (!user) return null

  return (
    <div>
      <PageHeader title="Profile" subtitle="Your account details and active sessions." />

      <Card title="Your details">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Email">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Field label="Phone" hint="Contact your admin to change this">
            <Input value={user.phone} disabled />
          </Field>
          <Field label="Role">
            <Input value={user.role.replaceAll('_', ' ')} disabled />
          </Field>
        </div>
        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
        <Button className="mt-4" onClick={saveProfile} disabled={busy}>
          {busy ? 'Saving…' : 'Save changes'}
        </Button>
      </Card>

      <Card title="Notifications" subtitle="Experimental — this device isn't connected to a push provider yet." className="mt-4">
        <p className="mb-3 text-sm text-slate-500">
          {notifyToken
            ? 'This device is registered to receive notifications. Push delivery is disabled on this deployment (FCM is off), so this only affects what the backend has on file for you.'
            : 'Register this device so the backend has somewhere to send notifications once push delivery is turned on.'}
        </p>
        {notifyToken ? (
          <Button variant="secondary" onClick={disableNotifications} disabled={notifyBusy}>
            {notifyBusy ? 'Removing…' : 'Remove this device'}
          </Button>
        ) : (
          <Button onClick={enableNotifications} disabled={notifyBusy}>
            {notifyBusy ? 'Registering…' : 'Enable on this device'}
          </Button>
        )}
      </Card>

      <Card title="Active sessions" subtitle="Every refresh token currently valid for your account." className="mt-4">
        {sessionsLoading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : sessions.length === 0 ? (
          <EmptyState title="No other active sessions" />
        ) : (
          <Table headers={['Device', 'IP', 'Signed in', 'Expires', '']}>
            {sessions.map((s) => (
              <tr key={s.jti}>
                <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                  {s.deviceId ? <Badge tone="blue">Gate device</Badge> : <span className="text-slate-400">Browser/app</span>}
                  <p className="mt-0.5 max-w-[220px] truncate text-xs text-slate-400">{s.userAgent || '—'}</p>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.ip || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(s.createdAt)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(s.expiresAt)}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="danger" disabled={revokingJti === s.jti} onClick={() => revokeSession(s.jti)}>
                    Sign out
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  )
}
