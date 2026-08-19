import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiGetPage, apiPost } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useSociety } from '../../context/SocietyContext'
import { errorMessage, useToast } from '../../context/ToastContext'
import type { AttendanceLog, VisitorLog } from '../../lib/types'
import { Button, Card, EmptyState, PageHeader, Table, formatTime } from '../../components/ui'
import DeviceBindBanner from '../../components/DeviceBindBanner'

export default function InsideNow() {
  const { deviceBound } = useAuth()
  const { flatLabel } = useSociety()
  const { showToast } = useToast()
  const [openStaff, setOpenStaff] = useState<AttendanceLog[]>([])
  const [enteredVisitors, setEnteredVisitors] = useState<VisitorLog[]>([])
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [staff, { items: visitors }] = await Promise.all([
        apiGet<AttendanceLog[]>('/attendance/open-staff'),
        apiGetPage<VisitorLog>('/visitors', { params: { status: 'ENTERED', limit: 50 } }),
      ])
      setOpenStaff(staff)
      setEnteredVisitors(visitors)
    } catch (err) {
      showToast(errorMessage(err, 'Could not load who is inside.'))
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [load])

  const checkOutStaff = async (staffId: string) => {
    setBusyId(staffId)
    try {
      await apiPost(`/staff/${staffId}/check-out`)
      showToast('Checked out')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not check out.'))
    } finally {
      setBusyId('')
    }
  }

  const checkOutVisitor = async (id: string) => {
    setBusyId(id)
    try {
      await apiPost(`/visitors/${id}/exit`)
      showToast('Exit recorded')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not record exit.'))
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <PageHeader title="Inside now" subtitle="Everyone currently on the premises." />
      <DeviceBindBanner />

      <Card title={`Staff on-site (${openStaff.length})`}>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : openStaff.length === 0 ? (
          <EmptyState title="No staff currently inside" />
        ) : (
          <Table headers={['Name', 'Checked in', 'Duration', '']}>
            {openStaff.map((a) => (
              <tr key={a._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{a.personName || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(a.checkInTime)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {Math.round((Date.now() - new Date(a.checkInTime).getTime()) / 60000)} min
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button
                    variant="secondary"
                    disabled={busyId === a.personRefId || !deviceBound}
                    onClick={() => checkOutStaff(a.personRefId)}
                  >
                    Check out
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title={`Visitors on-site (${enteredVisitors.length})`} className="mt-4">
        {enteredVisitors.length === 0 ? (
          <EmptyState title="No visitors currently inside" />
        ) : (
          <Table headers={['Name', 'Flat', 'Type', 'Entered', '']}>
            {enteredVisitors.map((v) => (
              <tr key={v._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{v.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{flatLabel(v.flatId)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{v.type}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(v.entryTime)}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="secondary" disabled={busyId === v._id || !deviceBound} onClick={() => checkOutVisitor(v._id)}>
                    Mark exit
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
