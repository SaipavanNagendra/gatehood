import { useCallback, useEffect, useState } from 'react'
import { apiDelete, apiGet, apiGetPage, apiPost } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { Guest, GuestDetail } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table, formatTime } from '../../components/ui'

export default function Guests() {
  const { myFlatIds, flatLabel } = useSociety()
  const { showToast } = useToast()
  const [guests, setGuests] = useState<Guest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [modalOpen, setModalOpen] = useState(false)
  const [lastCode, setLastCode] = useState<{ name: string; code: string; expiresAt: string } | null>(null)

  const [flatId, setFlatId] = useState('')
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [purpose, setPurpose] = useState('')
  const [ttlHours, setTtlHours] = useState('24')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const [detail, setDetail] = useState<GuestDetail | null>(null)
  const [detailBusy, setDetailBusy] = useState(false)
  const [detailError, setDetailError] = useState('')
  const [issueTtl, setIssueTtl] = useState('24')

  useEffect(() => {
    if (!flatId && myFlatIds.length) setFlatId(myFlatIds[0])
  }, [myFlatIds, flatId])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { items } = await apiGetPage<Guest>('/guests/mine', { params: { limit: 50 } })
      setGuests(items)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load guests.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const createGuest = async () => {
    if (!flatId || !name.trim()) {
      setFormError('Flat and guest name are required.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const out = await apiPost<{ guest: Guest; code: string; pass: { expiresAt: string } | null }>('/guests', {
        flatId,
        name: name.trim(),
        phone: phone.trim() || undefined,
        purpose: purpose.trim() || undefined,
        ttlHours: Number(ttlHours) || undefined,
        generatePass: true,
      })
      setModalOpen(false)
      setName('')
      setPhone('')
      setPurpose('')
      if (out.code && out.pass) setLastCode({ name: out.guest.name, code: out.code, expiresAt: out.pass.expiresAt })
      showToast('Guest pass created')
      await load()
    } catch (err) {
      setFormError(errorMessage(err, 'Could not create guest pass.'))
    } finally {
      setBusy(false)
    }
  }

  const openDetail = async (guestId: string) => {
    setDetailBusy(true)
    setDetailError('')
    try {
      const g = await apiGet<GuestDetail>(`/guests/${guestId}`)
      setDetail(g)
    } catch (err) {
      showToast(errorMessage(err, 'Could not load guest.'))
    } finally {
      setDetailBusy(false)
    }
  }

  const issueAnotherPass = async () => {
    if (!detail) return
    setDetailBusy(true)
    setDetailError('')
    try {
      const out = await apiPost<{ code: string; pass: { expiresAt: string } }>('/guests/pass', {
        guestId: detail._id,
        flatId: detail.flatId,
        ttlHours: Number(issueTtl) || undefined,
      })
      setLastCode({ name: detail.name, code: out.code, expiresAt: out.pass.expiresAt })
      showToast('New passcode issued')
      await openDetail(detail._id)
    } catch (err) {
      setDetailError(errorMessage(err, 'Could not issue a new pass.'))
    } finally {
      setDetailBusy(false)
    }
  }

  const revokePass = async (passId: string) => {
    if (!detail) return
    setDetailBusy(true)
    setDetailError('')
    try {
      await apiDelete(`/guests/pass/${passId}`)
      showToast('Pass revoked')
      await openDetail(detail._id)
    } catch (err) {
      setDetailError(errorMessage(err, 'Could not revoke pass.'))
    } finally {
      setDetailBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Guests & passcodes"
        subtitle="Pre-approve a guest with a one-time passcode for the gate."
        action={<Button onClick={() => setModalOpen(true)}>New guest pass</Button>}
      />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}

      {lastCode && (
        <Card className="mb-4 border-emerald-200 bg-emerald-50">
          <p className="text-sm font-medium text-emerald-800">
            Passcode for {lastCode.name}: <span className="font-mono text-lg tracking-widest">{lastCode.code}</span>
          </p>
          <p className="mt-1 text-xs text-emerald-700">
            Share this with your guest — it's shown only once and expires {formatTime(lastCode.expiresAt)}.
          </p>
        </Card>
      )}

      <Card title="Your invited guests" subtitle="Click a guest to see their pass history.">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : guests.length === 0 ? (
          <EmptyState title="No guests invited yet" hint="Create a guest pass above." />
        ) : (
          <Table headers={['Name', 'Flat', 'Purpose', 'Phone', 'Invited', '']}>
            {guests.map((g) => (
              <tr key={g._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{g.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{flatLabel(g.flatId)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{g.purpose || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{g.phone || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(g.createdAt)}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="secondary" onClick={() => openDetail(g._id)}>
                    View passes
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={modalOpen} title="New guest pass" onClose={() => setModalOpen(false)}>
        <div className="space-y-3">
          <Field label="Flat">
            <Select value={flatId} onChange={(e) => setFlatId(e.target.value)}>
              {myFlatIds.map((id) => (
                <option key={id} value={id}>
                  {flatLabel(id)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Guest name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Guest's name" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Phone (optional)">
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />
            </Field>
            <Field label="Valid for (hours)">
              <Input type="number" min={1} max={720} value={ttlHours} onChange={(e) => setTtlHours(e.target.value)} />
            </Field>
          </div>
          <Field label="Purpose (optional)">
            <Input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Birthday party" />
          </Field>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <Button className="w-full" onClick={createGuest} disabled={busy}>
            {busy ? 'Creating…' : 'Create guest pass'}
          </Button>
        </div>
      </Modal>

      <Modal open={!!detail} title={detail ? `Passes for ${detail.name}` : ''} onClose={() => setDetail(null)}>
        {detail && (
          <div className="space-y-4">
            {detail.passes.length === 0 ? (
              <EmptyState title="No passes issued yet" />
            ) : (
              <ul className="space-y-2">
                {detail.passes.map((p) => (
                  <li key={p._id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                    <div>
                      <Badge
                        tone={p.status === 'ACTIVE' ? 'green' : p.status === 'USED' ? 'blue' : p.status === 'EXPIRED' ? 'slate' : 'red'}
                      >
                        {p.status}
                      </Badge>
                      <p className="mt-1 text-xs text-slate-400">Expires {formatTime(p.expiresAt)}</p>
                    </div>
                    {p.status === 'ACTIVE' && (
                      <Button variant="danger" disabled={detailBusy} onClick={() => revokePass(p._id)}>
                        Revoke
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}

            <div className="border-t border-slate-100 pt-3">
              <Field label="Issue another pass, valid for (hours)">
                <div className="flex gap-2">
                  <Input type="number" min={1} max={720} value={issueTtl} onChange={(e) => setIssueTtl(e.target.value)} />
                  <Button onClick={issueAnotherPass} disabled={detailBusy}>
                    {detailBusy ? 'Issuing…' : 'Issue'}
                  </Button>
                </div>
              </Field>
              {detailError && <p className="mt-2 text-xs text-rose-600">{detailError}</p>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
