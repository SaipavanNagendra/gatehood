import { useCallback, useEffect, useState } from 'react'
import { apiDelete, apiGet, apiPatch } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import { Badge, Button, Card, EmptyState, PageHeader, Table } from '../../components/ui'
import type { FlatMembership, User } from '../../lib/types'

export default function Memberships() {
  const { flatLabel } = useSociety()
  const { showToast } = useToast()
  const [pending, setPending] = useState<FlatMembership[]>([])
  const [active, setActive] = useState<FlatMembership[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [pendingList, activeList] = await Promise.all([
        apiGet<FlatMembership[]>('/flat-memberships/pending'),
        apiGet<FlatMembership[]>('/flat-memberships', { params: { status: 'ACTIVE' } }),
      ])
      setPending(pendingList)
      setActive(activeList)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load membership requests.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const decide = async (id: string, decision: 'APPROVE' | 'REJECT') => {
    setBusyId(id)
    try {
      await apiPatch(`/flat-memberships/${id}/decision`, { decision })
      showToast(decision === 'APPROVE' ? 'Membership approved' : 'Membership rejected')
      setPending((prev) => prev.filter((m) => m._id !== id))
    } catch (err) {
      showToast(errorMessage(err, 'Could not update membership.'))
    } finally {
      setBusyId('')
    }
  }

  const revoke = async (id: string) => {
    setBusyId(id)
    try {
      await apiDelete(`/flat-memberships/${id}`)
      showToast('Membership revoked')
      setActive((prev) => prev.filter((m) => m._id !== id))
    } catch (err) {
      showToast(errorMessage(err, 'Could not revoke membership.'))
    } finally {
      setBusyId('')
    }
  }

  const userName = (m: FlatMembership) => (typeof m.userId === 'object' ? (m.userId as User).name : m.userId)
  const userPhone = (m: FlatMembership) => (typeof m.userId === 'object' ? (m.userId as User).phone : '')

  return (
    <div>
      <PageHeader title="Membership requests" subtitle="Approve owner and tenant claims on flats." />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
      <Card title={`Pending (${pending.length})`}>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : pending.length === 0 ? (
          <EmptyState title="No pending requests" hint="New owner claims will appear here — tenant invites go straight from owner to tenant." />
        ) : (
          <Table headers={['Person', 'Flat', 'Role', 'Requested', 'Actions']}>
            {pending.map((m) => (
              <tr key={m._id}>
                <td className="whitespace-nowrap px-3 py-2">
                  <p className="font-medium text-slate-900">{userName(m)}</p>
                  <p className="text-xs text-slate-400">{userPhone(m)}</p>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{flatLabel(m.flatId)}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone="blue">{m.role}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {new Date(m.requestedAt).toLocaleDateString()}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <div className="flex gap-2">
                    <Button variant="success" disabled={busyId === m._id} onClick={() => decide(m._id, 'APPROVE')}>
                      Approve
                    </Button>
                    <Button variant="danger" disabled={busyId === m._id} onClick={() => decide(m._id, 'REJECT')}>
                      Reject
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title={`Active memberships (${active.length})`} subtitle="Force-remove someone's access to a flat." className="mt-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : active.length === 0 ? (
          <EmptyState title="No active memberships yet" />
        ) : (
          <Table headers={['Person', 'Flat', 'Role', 'Since', '']}>
            {active.map((m) => (
              <tr key={m._id}>
                <td className="whitespace-nowrap px-3 py-2">
                  <p className="font-medium text-slate-900">{userName(m)}</p>
                  <p className="text-xs text-slate-400">{userPhone(m)}</p>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{flatLabel(m.flatId)}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={m.role === 'OWNER' ? 'green' : 'blue'}>{m.role}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {m.decidedAt ? new Date(m.decidedAt).toLocaleDateString() : '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="danger" disabled={busyId === m._id} onClick={() => revoke(m._id)}>
                    Revoke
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
