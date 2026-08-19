import { useCallback, useEffect, useState } from 'react'
import { apiGetPage } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { errorMessage } from '../../context/ToastContext'
import type { AttendanceLog } from '../../lib/types'
import { Badge, Card, EmptyState, PageHeader, Table, formatTime } from '../../components/ui'

export default function Attendance() {
  const { myFlatIds, flatLabel } = useSociety()
  const flatId = myFlatIds[0]
  const [logs, setLogs] = useState<AttendanceLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!flatId) return
    setLoading(true)
    try {
      const { items } = await apiGetPage<AttendanceLog>('/attendance', { params: { flatId, limit: 100 } })
      setLogs(items)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load attendance history.'))
    } finally {
      setLoading(false)
    }
  }, [flatId])

  useEffect(() => {
    load()
  }, [load])

  if (!flatId) return <EmptyState title="Link a flat first" hint="Head to the Dashboard to request ownership of your flat." />

  return (
    <div>
      <PageHeader title="Entry / exit history" subtitle={`Guests, visitors and staff logged at ${flatLabel(flatId)}.`} />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
      <Card>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : logs.length === 0 ? (
          <EmptyState title="No entries yet" />
        ) : (
          <Table headers={['Person', 'Type', 'Check-in', 'Check-out', 'Duration']}>
            {logs.map((l) => (
              <tr key={l._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{l.personName || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone="slate">{l.personType}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(l.checkInTime)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {l.checkOutTime ? formatTime(l.checkOutTime) : <span className="text-amber-600">Still inside</span>}
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {l.durationMinutes != null ? `${l.durationMinutes} min` : '—'}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>
    </div>
  )
}
