import { useCallback, useEffect, useState } from 'react'
import { apiDelete, apiGetPage } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { Vehicle } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Input, PageHeader, Table } from '../../components/ui'

export default function AdminVehicles() {
  const { flatLabel } = useSociety()
  const { showToast } = useToast()
  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { items } = await apiGetPage<Vehicle>('/vehicles', { params: { q: q.trim() || undefined, limit: 200 } })
      setVehicles(items)
    } catch (err) {
      showToast(errorMessage(err, 'Could not load vehicles.'))
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [load])

  const remove = async (id: string, reg: string) => {
    if (!window.confirm(`Permanently delete ${reg}? This can't be undone.`)) return
    setBusyId(id)
    try {
      await apiDelete(`/vehicles/${id}`)
      showToast(`${reg} deleted`)
      setVehicles((prev) => prev.filter((v) => v._id !== id))
    } catch (err) {
      showToast(errorMessage(err, 'Could not delete vehicle.'))
    } finally {
      setBusyId('')
    }
  }

  return (
    <div>
      <PageHeader title="Vehicles" subtitle="Every registered vehicle across the society." />
      <Card>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by plate…" />
      </Card>

      <Card className="mt-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : vehicles.length === 0 ? (
          <EmptyState title="No vehicles registered yet" />
        ) : (
          <Table headers={['Registration', 'Flat', 'Type', 'Color', 'Status', '']}>
            {vehicles.map((v) => (
              <tr key={v._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{v.registrationNumber}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{v.flatId ? flatLabel(v.flatId) : '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone="slate">{v.type}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{v.color || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={v.status === 'ACTIVE' ? 'green' : 'slate'}>{v.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="danger" disabled={busyId === v._id} onClick={() => remove(v._id, v.registrationNumber)}>
                    Delete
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
