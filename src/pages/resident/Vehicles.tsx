import { useCallback, useEffect, useState } from 'react'
import { apiGetPage, apiPatch, apiPost } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { Vehicle, VehicleType } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table } from '../../components/ui'

const VEHICLE_TYPES: VehicleType[] = ['CAR', 'BIKE', 'SCOOTER', 'CYCLE', 'OTHER']

export default function Vehicles() {
  const { myFlatIds, flatLabel } = useSociety()
  const { showToast } = useToast()
  const flatId = myFlatIds[0]

  const [vehicles, setVehicles] = useState<Vehicle[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [modalOpen, setModalOpen] = useState(false)

  const [reg, setReg] = useState('')
  const [type, setType] = useState<VehicleType>('CAR')
  const [color, setColor] = useState('')
  const [parkingSlot, setParkingSlot] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(async () => {
    if (!flatId) return
    setLoading(true)
    try {
      const { items } = await apiGetPage<Vehicle>('/vehicles', { params: { flatId, limit: 100 } })
      setVehicles(items)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load vehicles.'))
    } finally {
      setLoading(false)
    }
  }, [flatId])

  useEffect(() => {
    load()
  }, [load])

  const addVehicle = async () => {
    if (!reg.trim()) return setFormError('Registration number is required.')
    setBusy(true)
    setFormError('')
    try {
      await apiPost('/vehicles', {
        flatId,
        registrationNumber: reg.trim().toUpperCase(),
        type,
        color: color.trim() || undefined,
        parkingSlot: parkingSlot.trim() || undefined,
      })
      setModalOpen(false)
      setReg('')
      setColor('')
      setParkingSlot('')
      showToast('Vehicle added')
      await load()
    } catch (err) {
      setFormError(errorMessage(err, 'Could not add vehicle.'))
    } finally {
      setBusy(false)
    }
  }

  const archive = async (id: string) => {
    setBusyId(id)
    try {
      await apiPatch(`/vehicles/${id}`, { status: 'ARCHIVED' })
      showToast('Vehicle removed')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not remove vehicle.'))
    } finally {
      setBusyId('')
    }
  }

  if (!flatId) return <EmptyState title="Link a flat first" hint="Head to the Dashboard to request ownership of your flat." />

  return (
    <div>
      <PageHeader
        title="Vehicles"
        subtitle={`Registered vehicles for ${flatLabel(flatId)}.`}
        action={<Button onClick={() => setModalOpen(true)}>Add vehicle</Button>}
      />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
      <Card>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : vehicles.length === 0 ? (
          <EmptyState title="No vehicles registered yet" />
        ) : (
          <Table headers={['Registration', 'Type', 'Color', 'Parking slot', 'Status', '']}>
            {vehicles.map((v) => (
              <tr key={v._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{v.registrationNumber}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  <Badge tone="slate">{v.type}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{v.color || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{v.parkingSlot || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={v.status === 'ACTIVE' ? 'green' : 'slate'}>{v.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  {v.status === 'ACTIVE' && (
                    <Button variant="danger" disabled={busyId === v._id} onClick={() => archive(v._id)}>
                      Remove
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={modalOpen} title="Add vehicle" onClose={() => setModalOpen(false)}>
        <div className="space-y-3">
          <Field label="Registration number">
            <Input value={reg} onChange={(e) => setReg(e.target.value.toUpperCase())} placeholder="TS09AB1234" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type">
              <Select value={type} onChange={(e) => setType(e.target.value as VehicleType)}>
                {VEHICLE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Color (optional)">
              <Input value={color} onChange={(e) => setColor(e.target.value)} placeholder="White" />
            </Field>
          </div>
          <Field label="Parking slot (optional)">
            <Input value={parkingSlot} onChange={(e) => setParkingSlot(e.target.value)} placeholder="B-12" />
          </Field>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <Button className="w-full" onClick={addVehicle} disabled={busy}>
            {busy ? 'Adding…' : 'Add vehicle'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
