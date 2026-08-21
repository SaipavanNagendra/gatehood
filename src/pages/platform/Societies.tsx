import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiGetPage, apiPatch, apiPost, apiPut } from '../../lib/api'
import { useToast, errorMessage } from '../../context/ToastContext'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Stat, Table, EmptyState } from '../../components/ui'
import type { Society, Subscription } from '../../lib/types'

interface PlatformStats {
  societies: number
  users: number
  flats: number
}

function statusTone(status: Society['status'] | Subscription['status']) {
  if (status === 'ACTIVE' || status === 'TRIAL') return 'green' as const
  if (status === 'SUSPENDED' || status === 'PAST_DUE') return 'amber' as const
  return 'red' as const
}

export default function Societies() {
  const { showToast } = useToast()
  const [societies, setSocieties] = useState<Society[]>([])
  const [stats, setStats] = useState<PlatformStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [city, setCity] = useState('')
  const [adminPhone, setAdminPhone] = useState('')
  const [adminName, setAdminName] = useState('')
  const [plan, setPlan] = useState<'FREE' | 'STARTER' | 'PRO' | 'ENTERPRISE'>('STARTER')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const [subSociety, setSubSociety] = useState<Society | null>(null)
  const [sub, setSub] = useState<Subscription | null>(null)
  const [subLoading, setSubLoading] = useState(false)
  const [subBusy, setSubBusy] = useState(false)
  const [subError, setSubError] = useState('')
  const [subscriptionStatuses, setSubscriptionStatuses] = useState<Record<string, Subscription['status']>>({})

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [{ items }, statsRes] = await Promise.all([
        apiGetPage<Society>('/platform/societies', { params: { limit: 100 } }),
        apiGet<PlatformStats>('/platform/stats').catch(() => null),
      ])
      setSocieties(items)
      if (statsRes) setStats(statsRes)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load societies.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const createSociety = async () => {
    if (!name.trim() || !code.trim() || !adminPhone.trim()) {
      setFormError('Name, code and admin phone are required.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      await apiPost('/platform/societies', {
        name: name.trim(),
        code: code.trim().toUpperCase(),
        address: city.trim() ? { city: city.trim() } : undefined,
        adminPhone: adminPhone.trim(),
        adminName: adminName.trim() || undefined,
        plan,
      })
      showToast(`${name} onboarded`)
      setModalOpen(false)
      setName('')
      setCode('')
      setCity('')
      setAdminPhone('')
      setAdminName('')
      await load()
    } catch (err) {
      setFormError(errorMessage(err, 'Could not create society.'))
    } finally {
      setBusy(false)
    }
  }

  const setStatus = async (id: string, status: Society['status']) => {
    try {
      await apiPatch(`/platform/societies/${id}/status`, { status })
      showToast(`Society status set to ${status}`)
      setSocieties((prev) => prev.map((s) => (s._id === id ? { ...s, status } : s)))
    } catch (err) {
      showToast(errorMessage(err, 'Could not update status.'))
    }
  }

  const openSubscription = async (s: Society) => {
    setSubSociety(s)
    setSubLoading(true)
    setSubError('')
    try {
      const data = await apiGet<Subscription>(`/platform/societies/${s._id}/subscription`)
      setSub(data)
      setSubscriptionStatuses((prev) => ({ ...prev, [s._id]: data.status }))
    } catch (err) {
      setSub({ plan: s.plan, status: 'ACTIVE', seatsIncluded: 50 })
      setSubscriptionStatuses((prev) => ({ ...prev, [s._id]: 'ACTIVE' }))
      setSubError(errorMessage(err, 'No subscription record yet — showing defaults.'))
    } finally {
      setSubLoading(false)
    }
  }

  const saveSubscription = async () => {
    if (!subSociety || !sub) return
    setSubBusy(true)
    setSubError('')
    try {
      const updatedSubscription = await apiPut<Subscription>(`/platform/societies/${subSociety._id}/subscription`, {
        plan: sub.plan,
        status: sub.status,
        seatsIncluded: sub.seatsIncluded,
        paymentRef: sub.paymentRef || undefined,
      })
      setSubscriptionStatuses((prev) => ({ ...prev, [subSociety._id]: updatedSubscription.status ?? sub.status }))
      showToast('Subscription updated')
      setSubSociety(null)
      await load()
    } catch (err) {
      setSubError(errorMessage(err, 'Could not update subscription.'))
    } finally {
      setSubBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Societies"
        subtitle="Every society on the GateHood platform."
        action={<Button onClick={() => setModalOpen(true)}>Onboard society</Button>}
      />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}

      {stats && (
        <div className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="Total societies" value={stats.societies} />
          <Stat label="Active societies" value={societies.filter((s) => s.status === 'ACTIVE').length} tone="green" />
          <Stat label="Total users" value={stats.users} />
          <Stat label="Total flats" value={stats.flats} />
        </div>
      )}

      <Card>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : societies.length === 0 ? (
          <EmptyState title="No societies yet" hint="Onboard the first one above." />
        ) : (
          <Table headers={['Name', 'Code', 'City', 'Plan', 'Status', 'Actions']}>
            {societies.map((s) => {
              const displayedStatus = subSociety?._id === s._id ? sub?.status : subscriptionStatuses[s._id]
              const status = displayedStatus ?? s.status

              return (
              <tr key={s._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{s.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.code}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.address?.city || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone="blue">{s.plan}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={statusTone(status)}>{status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => openSubscription(s)}>
                      Subscription
                    </Button>
                    {s.status !== 'ACTIVE' && (
                      <Button variant="success" onClick={() => setStatus(s._id, 'ACTIVE')}>
                        Activate
                      </Button>
                    )}
                    {s.status !== 'SUSPENDED' && (
                      <Button variant="danger" onClick={() => setStatus(s._id, 'SUSPENDED')}>
                        Suspend
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
              )
            })}
          </Table>
        )}
      </Card>

      <Modal open={modalOpen} title="Onboard a new society" onClose={() => setModalOpen(false)}>
        <div className="space-y-3">
          <Field label="Society name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Prestige Lakeside Habitat" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Code">
              <Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="PLH01" />
            </Field>
            <Field label="City">
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Hyderabad" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="First admin's name">
              <Input value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Optional" />
            </Field>
            <Field label="First admin's phone">
              <Input value={adminPhone} onChange={(e) => setAdminPhone(e.target.value)} placeholder="9876543210" />
            </Field>
          </div>
          <Field label="Plan">
            <Select value={plan} onChange={(e) => setPlan(e.target.value as typeof plan)}>
              <option value="FREE">Free</option>
              <option value="STARTER">Starter</option>
              <option value="PRO">Pro</option>
              <option value="ENTERPRISE">Enterprise</option>
            </Select>
          </Field>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <Button className="w-full" onClick={createSociety} disabled={busy}>
            {busy ? 'Onboarding…' : 'Onboard society'}
          </Button>
        </div>
      </Modal>

      <Modal open={!!subSociety} title={`Subscription — ${subSociety?.name ?? ''}`} onClose={() => setSubSociety(null)}>
        {subLoading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : sub ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Plan">
                <Select value={sub.plan} onChange={(e) => setSub({ ...sub, plan: e.target.value as Subscription['plan'] })}>
                  <option value="FREE">Free</option>
                  <option value="STARTER">Starter</option>
                  <option value="PRO">Pro</option>
                  <option value="ENTERPRISE">Enterprise</option>
                </Select>
              </Field>
              <Field label="Status">
                <Select value={sub.status} onChange={(e) => setSub({ ...sub, status: e.target.value as Subscription['status'] })}>
                  <option value="TRIAL">Trial</option>
                  <option value="ACTIVE">Active</option>
                  <option value="PAST_DUE">Past due</option>
                  <option value="CANCELLED">Cancelled</option>
                </Select>
              </Field>
            </div>
            <Field label="Seats included">
              <Input
                type="number"
                min={1}
                value={sub.seatsIncluded ?? ''}
                onChange={(e) => setSub({ ...sub, seatsIncluded: Number(e.target.value) || undefined })}
              />
            </Field>
            <Field label="Payment reference (optional)">
              <Input value={sub.paymentRef || ''} onChange={(e) => setSub({ ...sub, paymentRef: e.target.value })} />
            </Field>
            {subError && <p className="text-xs text-amber-700">{subError}</p>}
            <Button className="w-full" onClick={saveSubscription} disabled={subBusy}>
              {subBusy ? 'Saving…' : 'Save subscription'}
            </Button>
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
