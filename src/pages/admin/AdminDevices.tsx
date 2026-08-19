import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiGetPage, apiPost } from '../../lib/api'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { Device } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Input, Modal, PageHeader, Table, formatTime } from '../../components/ui'

export default function AdminDevices() {
  const { showToast } = useToast()
  const [devices, setDevices] = useState<Device[]>([])
  const [users, setUsers] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [blockTarget, setBlockTarget] = useState<Device | null>(null)
  const [reason, setReason] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [list, { items: userList }] = await Promise.all([
        apiGet<Device[]>('/devices'),
        apiGetPage<{ _id: string; name: string }>('/users', { params: { role: 'WATCHMAN', limit: 200 } }).catch(
          () => ({ items: [] as { _id: string; name: string }[] }),
        ),
      ])
      setDevices(list)
      setUsers(Object.fromEntries(userList.map((u) => [u._id, u.name])))
    } catch (err) {
      showToast(errorMessage(err, 'Could not load gate devices.'))
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const unbind = async (id: string) => {
    setBusyId(id)
    try {
      await apiPost(`/devices/${id}/unbind`)
      showToast('Device unbound')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not unbind device.'))
    } finally {
      setBusyId('')
    }
  }

  const confirmBlock = async () => {
    if (!blockTarget) return
    setBusyId(blockTarget._id)
    try {
      await apiPost(`/devices/${blockTarget._id}/block`, { reason: reason.trim() || undefined })
      showToast(`${blockTarget.label} blocked`)
      setBlockTarget(null)
      setReason('')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not block device.'))
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <PageHeader title="Gate devices" subtitle="Every browser or app bound as a gate device for this society." />
      <Card>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : devices.length === 0 ? (
          <EmptyState title="No devices bound yet" hint="A watchman's first gate action will bind their device here." />
        ) : (
          <Table headers={['Label', 'Gate', 'Bound to', 'Platform', 'Status', 'Last seen', '']}>
            {devices.map((d) => (
              <tr key={d._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{d.label}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{d.gate || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {d.boundUserId ? users[d.boundUserId] || d.boundUserId.slice(-6) : '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone="slate">{d.platform}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={d.status === 'ACTIVE' ? 'green' : d.status === 'BLOCKED' ? 'red' : 'slate'}>{d.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{d.lastSeenAt ? formatTime(d.lastSeenAt) : '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <div className="flex gap-2">
                    {d.status !== 'UNBOUND' && (
                      <Button variant="secondary" disabled={busyId === d._id} onClick={() => unbind(d._id)}>
                        Unbind
                      </Button>
                    )}
                    {d.status !== 'BLOCKED' && (
                      <Button
                        variant="danger"
                        disabled={busyId === d._id}
                        onClick={() => {
                          setBlockTarget(d)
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

      <Modal open={!!blockTarget} title={`Block "${blockTarget?.label ?? ''}"`} onClose={() => setBlockTarget(null)}>
        <div className="space-y-3">
          <p className="text-sm text-slate-500">
            Gate actions from this device will be rejected immediately, even mid-shift. Use this if a phone is lost or a
            watchman leaves.
          </p>
          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional)" />
          <Button variant="danger" className="w-full" onClick={confirmBlock} disabled={busyId === blockTarget?._id}>
            {busyId === blockTarget?._id ? 'Blocking…' : 'Block device'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
