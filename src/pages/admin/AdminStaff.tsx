import { useCallback, useEffect, useState } from 'react'
import { apiGetPage, apiPatch } from '../../lib/api'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { Staff } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Table } from '../../components/ui'

export default function AdminStaff() {
  const { showToast } = useToast()
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [blockTarget, setBlockTarget] = useState<Staff | null>(null)
  const [reason, setReason] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { items } = await apiGetPage<Staff>('/staff', { params: { q: q.trim() || undefined, limit: 200 } })
      setStaffList(items)
    } catch (err) {
      showToast(errorMessage(err, 'Could not load staff.'))
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [load])

  const verify = async (id: string) => {
    setBusyId(id)
    try {
      await apiPatch(`/staff/${id}/verify`)
      showToast('Staff verified')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not verify staff.'))
    } finally {
      setBusyId('')
    }
  }

  const reinstate = async (id: string) => {
    setBusyId(id)
    try {
      await apiPatch(`/staff/${id}/reinstate`)
      showToast('Access reinstated')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not reinstate staff.'))
    } finally {
      setBusyId('')
    }
  }

  const confirmBlock = async () => {
    if (!blockTarget) return
    setBusyId(blockTarget._id)
    try {
      await apiPatch(`/staff/${blockTarget._id}/revoke`, { reason: reason.trim() || undefined })
      showToast(`${blockTarget.name} blocked`)
      setBlockTarget(null)
      setReason('')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not block staff.'))
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <PageHeader title="Staff directory" subtitle="Every daily-help worker registered across the society." />
      <Card>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or phone…" />
      </Card>

      <Card className="mt-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : staffList.length === 0 ? (
          <EmptyState title="No staff registered yet" />
        ) : (
          <Table headers={['Name', 'Phone', 'Service', 'Status', 'Verified', '']}>
            {staffList.map((s) => (
              <tr key={s._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{s.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.phone}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.serviceType}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={s.status === 'ACTIVE' ? 'green' : s.status === 'BLOCKED' ? 'red' : 'slate'}>{s.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {s.verifiedAt ? new Date(s.verifiedAt).toLocaleDateString() : '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <div className="flex gap-2">
                    {!s.verifiedAt && (
                      <Button variant="success" disabled={busyId === s._id} onClick={() => verify(s._id)}>
                        Verify
                      </Button>
                    )}
                    {s.status === 'BLOCKED' ? (
                      <Button variant="secondary" disabled={busyId === s._id} onClick={() => reinstate(s._id)}>
                        Reinstate
                      </Button>
                    ) : (
                      <Button
                        variant="danger"
                        disabled={busyId === s._id}
                        onClick={() => {
                          setBlockTarget(s)
                          setReason('')
                        }}
                      >
                        Block
                      </Button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={!!blockTarget} title={`Block ${blockTarget?.name ?? ''}`} onClose={() => setBlockTarget(null)}>
        <div className="space-y-3">
          <p className="text-sm text-slate-500">
            This staff member won't be able to check in at any gate until reinstated. All active flat assignments stay
            on record.
          </p>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" />
          <Button variant="danger" className="w-full" onClick={confirmBlock} disabled={busyId === blockTarget?._id}>
            {busyId === blockTarget?._id ? 'Blocking…' : 'Block staff'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
