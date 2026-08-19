import { useEffect, useState } from 'react'
import { apiGet, apiGetPage, apiPost } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useSociety } from '../../context/SocietyContext'
import { errorMessage, useToast } from '../../context/ToastContext'
import type { Staff, StaffFlatAssignment } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Input, PageHeader, Table } from '../../components/ui'
import DeviceBindBanner from '../../components/DeviceBindBanner'

export default function StaffCheckin() {
  const { deviceBound } = useAuth()
  const { flatLabel } = useSociety()
  const { showToast } = useToast()
  const [q, setQ] = useState('')
  const [staffList, setStaffList] = useState<Staff[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')
  const [assignmentsByStaff, setAssignmentsByStaff] = useState<Record<string, StaffFlatAssignment[]>>({})

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true)
      apiGetPage<Staff>('/staff', { params: { q: q.trim() || undefined, limit: 30 } })
        .then(({ items }) => setStaffList(items))
        .catch(() => setStaffList([]))
        .finally(() => setLoading(false))
    }, 300)
    return () => clearTimeout(t)
  }, [q])

  const loadAssignments = async (staffId: string) => {
    try {
      const list = await apiGet<StaffFlatAssignment[]>(`/staff/${staffId}/assignments`)
      setAssignmentsByStaff((prev) => ({ ...prev, [staffId]: list.filter((a) => a.status === 'ACTIVE') }))
    } catch {
      // non-critical
    }
  }

  const checkIn = async (staffId: string) => {
    setBusyId(staffId)
    try {
      await apiPost(`/staff/${staffId}/check-in`)
      showToast('Checked in')
    } catch (err) {
      showToast(errorMessage(err, 'Could not check in — is this staff approved for a flat?'))
    } finally {
      setBusyId('')
    }
  }

  const checkOut = async (staffId: string) => {
    setBusyId(staffId)
    try {
      await apiPost(`/staff/${staffId}/check-out`)
      showToast('Checked out')
    } catch (err) {
      showToast(errorMessage(err, 'Could not check out.'))
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <PageHeader title="Daily help check-in" subtitle="Search a staff member to check them in or out." />
      <DeviceBindBanner />

      <Card>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or phone…" autoFocus />
      </Card>

      <Card className="mt-4">
        {loading ? (
          <p className="text-sm text-slate-400">Searching…</p>
        ) : staffList.length === 0 ? (
          <EmptyState title="No matching staff" hint="Try a different name or phone number." />
        ) : (
          <Table headers={['Name', 'Phone', 'Service', 'Status', 'Approved flats', '']}>
            {staffList.map((s) => (
              <tr key={s._id} onMouseEnter={() => !assignmentsByStaff[s._id] && loadAssignments(s._id)}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{s.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.phone}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.serviceType}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={s.status === 'ACTIVE' ? 'green' : 'red'}>{s.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {(assignmentsByStaff[s._id] || []).map((a) => flatLabel(a.flatId)).join(', ') || '—'}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <div className="flex gap-2">
                    <Button
                      variant="success"
                      disabled={busyId === s._id || s.status !== 'ACTIVE' || !deviceBound}
                      onClick={() => checkIn(s._id)}
                    >
                      Check in
                    </Button>
                    <Button variant="secondary" disabled={busyId === s._id || !deviceBound} onClick={() => checkOut(s._id)}>
                      Check out
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
      {!deviceBound && <p className="mt-3 text-xs text-amber-700">Bind this device above before checking staff in or out.</p>}
    </div>
  )
}
