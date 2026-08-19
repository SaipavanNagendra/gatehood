import { useCallback, useEffect, useState } from 'react'
import { apiGetPage, apiPost } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { useAuth } from '../../context/AuthContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { VisitorLog, VisitorType } from '../../lib/types'
import { Button, Card, EmptyState, Field, Input, PageHeader, Select, StatusBadge, formatTime } from '../../components/ui'
import DeviceBindBanner from '../../components/DeviceBindBanner'

const TYPES: VisitorType[] = ['GUEST', 'DELIVERY', 'CAB', 'SERVICE', 'OTHER']

export default function NewVisitor() {
  const { flats, flatLabel } = useSociety()
  const { deviceBound } = useAuth()
  const { showToast } = useToast()

  const [flatId, setFlatId] = useState('')
  const [type, setType] = useState<VisitorType>('GUEST')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [vehicleNumber, setVehicleNumber] = useState('')
  const [purpose, setPurpose] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const [recent, setRecent] = useState<VisitorLog[]>([])
  const [actionId, setActionId] = useState('')

  const loadRecent = useCallback(async () => {
    try {
      const { items } = await apiGetPage<VisitorLog>('/visitors', { params: { limit: 15 } })
      setRecent(items)
    } catch {
      // silent — recent list is a convenience, not critical
    }
  }, [])

  useEffect(() => {
    loadRecent()
    const t = setInterval(loadRecent, 8000)
    return () => clearInterval(t)
  }, [loadRecent])

  const submit = async () => {
    if (!flatId || !name.trim()) {
      setError('Flat and visitor name are required.')
      return
    }
    setBusy(true)
    setError('')
    try {
      await apiPost('/visitors', {
        flatId,
        type,
        name: name.trim(),
        phone: phone.trim() || undefined,
        vehicleNumber: vehicleNumber.trim() || undefined,
        purpose: purpose.trim() || undefined,
      })
      showToast('Visitor request sent to the flat')
      setName('')
      setPhone('')
      setVehicleNumber('')
      setPurpose('')
      await loadRecent()
    } catch (err) {
      setError(errorMessage(err, 'Could not raise visitor.'))
    } finally {
      setBusy(false)
    }
  }

  const markEntry = async (id: string) => {
    setActionId(id)
    try {
      await apiPost(`/visitors/${id}/entry`)
      showToast('Entry recorded')
      await loadRecent()
    } catch (err) {
      showToast(errorMessage(err, 'Could not record entry.'))
    } finally {
      setActionId('')
    }
  }

  const markExit = async (id: string) => {
    setActionId(id)
    try {
      await apiPost(`/visitors/${id}/exit`)
      showToast('Exit recorded')
      await loadRecent()
    } catch (err) {
      showToast(errorMessage(err, 'Could not record exit.'))
    } finally {
      setActionId('')
    }
  }

  return (
    <div>
      <PageHeader title="New visitor" subtitle="Raise a walk-in request for a resident to approve." />
      <DeviceBindBanner />

      <Card title="Visitor details">
        <div className="grid gap-3 md:grid-cols-2">
          <Field label="Flat">
            <Select value={flatId} onChange={(e) => setFlatId(e.target.value)}>
              <option value="">Select flat…</option>
              {flats.map((f) => (
                <option key={f._id} value={f._id}>
                  {flatLabel(f._id)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Type">
            <Select value={type} onChange={(e) => setType(e.target.value as VisitorType)}>
              {TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Visitor name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" />
          </Field>
          <Field label="Phone (optional)">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />
          </Field>
          <Field label="Vehicle number (optional)">
            <Input value={vehicleNumber} onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())} placeholder="TS09AB1234" />
          </Field>
          <Field label="Purpose (optional)">
            <Input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Delivery / meeting / service" />
          </Field>
        </div>
        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
        <Button className="mt-4" onClick={submit} disabled={busy || !deviceBound}>
          {busy ? 'Sending…' : 'Send request to flat'}
        </Button>
        {!deviceBound && <p className="mt-2 text-xs text-amber-700">Bind this device above before raising visitors.</p>}
      </Card>

      <Card title="Recent activity" className="mt-4">
        {recent.length === 0 ? (
          <EmptyState title="No visitors raised yet" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {recent.map((v) => (
              <li key={v._id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">{v.name}</p>
                  <p className="text-xs text-slate-400">
                    {v.type} · {flatLabel(v.flatId)} · raised {formatTime(v.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={v.status} />
                  {v.status === 'APPROVED' && (
                    <Button variant="success" disabled={actionId === v._id} onClick={() => markEntry(v._id)}>
                      Mark entry
                    </Button>
                  )}
                  {v.status === 'ENTERED' && (
                    <Button variant="secondary" disabled={actionId === v._id} onClick={() => markExit(v._id)}>
                      Mark exit
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
