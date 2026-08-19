import { useState } from 'react'
import { apiDelete, apiGet, apiPatch, apiPost } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import { Badge, Button, Card, Field, Input, Modal, PageHeader, Select, Table, EmptyState } from '../../components/ui'
import type { Building, Flat } from '../../lib/types'

export default function Structure() {
  const { buildings, flats, refreshFlats } = useSociety()
  const { showToast } = useToast()

  const [bName, setBName] = useState('')
  const [bFloors, setBFloors] = useState('4')
  const [bCode, setBCode] = useState('')
  const [busyB, setBusyB] = useState(false)
  const [errB, setErrB] = useState('')

  const [selectedBuilding, setSelectedBuilding] = useState('')
  const [flatNumbers, setFlatNumbers] = useState('')
  const [floor, setFloor] = useState('0')
  const [bhk, setBhk] = useState('')
  const [busyF, setBusyF] = useState(false)
  const [errF, setErrF] = useState('')

  const [editBuilding, setEditBuilding] = useState<Building | null>(null)
  const [ebName, setEbName] = useState('')
  const [ebCode, setEbCode] = useState('')
  const [ebFloors, setEbFloors] = useState('')
  const [ebWing, setEbWing] = useState('')
  const [ebBusy, setEbBusy] = useState('')
  const [ebError, setEbError] = useState('')

  const [editFlat, setEditFlat] = useState<Flat | null>(null)
  const [efFloor, setEfFloor] = useState('')
  const [efBhk, setEfBhk] = useState('')
  const [efOccupancy, setEfOccupancy] = useState<Flat['occupancyType']>('VACANT')
  const [efBusy, setEfBusy] = useState(false)
  const [efError, setEfError] = useState('')

  const addBuilding = async () => {
    if (!bName.trim()) return setErrB('Name is required.')
    setBusyB(true)
    setErrB('')
    try {
      await apiPost<Building>('/societies/buildings', {
        name: bName.trim(),
        code: bCode.trim() || undefined,
        floors: Number(bFloors) || undefined,
      })
      setBName('')
      setBCode('')
      showToast(`${bName} added`)
      await refreshFlats()
    } catch (err) {
      setErrB(errorMessage(err, 'Could not add building.'))
    } finally {
      setBusyB(false)
    }
  }

  const openEditBuilding = (b: Building) => {
    setEditBuilding(b)
    setEbName(b.name)
    setEbCode(b.code || '')
    setEbFloors(String(b.floors))
    setEbWing(b.wing || '')
    setEbError('')
  }

  const saveBuilding = async () => {
    if (!editBuilding) return
    if (!ebName.trim()) return setEbError('Name is required.')
    setEbBusy(editBuilding._id)
    setEbError('')
    try {
      await apiPatch<Building>(`/societies/buildings/${editBuilding._id}`, {
        name: ebName.trim(),
        code: ebCode.trim() || undefined,
        floors: Number(ebFloors) || undefined,
        wing: ebWing.trim() || undefined,
      })
      showToast('Building updated')
      setEditBuilding(null)
      await refreshFlats()
    } catch (err) {
      setEbError(errorMessage(err, 'Could not update building.'))
    } finally {
      setEbBusy('')
    }
  }

  const deleteBuilding = async (b: Building) => {
    setEbBusy(b._id)
    try {
      await apiDelete(`/societies/buildings/${b._id}`)
      showToast(`${b.name} removed`)
      await refreshFlats()
    } catch (err) {
      showToast(errorMessage(err, 'Could not remove building — archive its flats first.'))
    } finally {
      setEbBusy('')
    }
  }

  const addFlats = async () => {
    if (!selectedBuilding) return setErrF('Choose a building first.')
    const numbers = flatNumbers
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (!numbers.length) return setErrF('Enter at least one flat number (comma-separated).')
    setBusyF(true)
    setErrF('')
    try {
      if (numbers.length === 1) {
        await apiPost<Flat>('/societies/flats', {
          buildingId: selectedBuilding,
          flatNumber: numbers[0],
          floor: Number(floor) || 0,
          bhk: bhk || undefined,
        })
      } else {
        await apiPost<Flat[]>('/societies/flats/bulk', {
          buildingId: selectedBuilding,
          flats: numbers.map((flatNumber) => ({ flatNumber, floor: Number(floor) || 0, bhk: bhk || undefined })),
        })
      }
      setFlatNumbers('')
      showToast(`${numbers.length} flat(s) added`)
      await refreshFlats()
    } catch (err) {
      setErrF(errorMessage(err, 'Could not add flats.'))
    } finally {
      setBusyF(false)
    }
  }

  const openEditFlat = async (f: Flat) => {
    setEfError('')
    try {
      // Fetch fresh in case another admin edited it since the list was cached.
      const fresh = await apiGet<Flat>(`/societies/flats/${f._id}`)
      setEditFlat(fresh)
      setEfFloor(String(fresh.floor))
      setEfBhk(fresh.bhk || '')
      setEfOccupancy(fresh.occupancyType)
    } catch (err) {
      showToast(errorMessage(err, 'Could not load flat.'))
    }
  }

  const saveFlat = async () => {
    if (!editFlat) return
    setEfBusy(true)
    setEfError('')
    try {
      await apiPatch<Flat>(`/societies/flats/${editFlat._id}`, {
        floor: Number(efFloor) || 0,
        bhk: efBhk.trim() || undefined,
        occupancyType: efOccupancy,
      })
      showToast('Flat updated')
      setEditFlat(null)
      await refreshFlats()
    } catch (err) {
      setEfError(errorMessage(err, 'Could not update flat.'))
    } finally {
      setEfBusy(false)
    }
  }

  const buildingName = (id: string) => buildings.find((b) => b._id === id)?.name ?? id

  return (
    <div>
      <PageHeader title="Buildings & Flats" subtitle="Set up your society's physical structure." />

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Add a building">
          <div className="space-y-3">
            <Field label="Name">
              <Input value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Tower A" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Code (optional)">
                <Input value={bCode} onChange={(e) => setBCode(e.target.value)} placeholder="A" />
              </Field>
              <Field label="Floors">
                <Input type="number" min={0} value={bFloors} onChange={(e) => setBFloors(e.target.value)} />
              </Field>
            </div>
            {errB && <p className="text-xs text-rose-600">{errB}</p>}
            <Button onClick={addBuilding} disabled={busyB}>
              {busyB ? 'Adding…' : 'Add building'}
            </Button>
          </div>
        </Card>

        <Card title="Add flats to a building" subtitle="One flat number uses a direct create; several use a bulk create.">
          <div className="space-y-3">
            <Field label="Building">
              <Select value={selectedBuilding} onChange={(e) => setSelectedBuilding(e.target.value)}>
                <option value="">Select building…</option>
                {buildings.map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Flat numbers" hint="Comma-separated, e.g. 101, 102, 103">
              <Input value={flatNumbers} onChange={(e) => setFlatNumbers(e.target.value)} placeholder="101, 102, 103" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Floor">
                <Input type="number" min={0} value={floor} onChange={(e) => setFloor(e.target.value)} />
              </Field>
              <Field label="BHK (optional)">
                <Input value={bhk} onChange={(e) => setBhk(e.target.value)} placeholder="2BHK" />
              </Field>
            </div>
            {errF && <p className="text-xs text-rose-600">{errF}</p>}
            <Button onClick={addFlats} disabled={busyF}>
              {busyF ? 'Adding…' : 'Add flats'}
            </Button>
          </div>
        </Card>
      </div>

      <Card title="Buildings" className="mt-4">
        {buildings.length === 0 ? (
          <EmptyState title="No buildings yet" hint="Add one above to get started." />
        ) : (
          <Table headers={['Name', 'Code', 'Floors', 'Wing', 'Status', '']}>
            {buildings.map((b) => (
              <tr key={b._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{b.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{b.code || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{b.floors}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{b.wing || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={b.status === 'ACTIVE' ? 'green' : 'slate'}>{b.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <div className="flex gap-2">
                    <Button variant="secondary" disabled={ebBusy === b._id} onClick={() => openEditBuilding(b)}>
                      Edit
                    </Button>
                    <Button variant="danger" disabled={ebBusy === b._id} onClick={() => deleteBuilding(b)}>
                      Remove
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title={`Flats (${flats.length})`} className="mt-4">
        {flats.length === 0 ? (
          <EmptyState title="No flats yet" hint="Add flats to a building above." />
        ) : (
          <Table headers={['Flat', 'Building', 'Floor', 'BHK', 'Occupancy', 'Status', '']}>
            {flats.map((f) => (
              <tr key={f._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{f.flatNumber}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{buildingName(f.buildingId)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{f.floor}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{f.bhk || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={f.occupancyType === 'VACANT' ? 'slate' : 'blue'}>{f.occupancyType}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={f.status === 'ACTIVE' ? 'green' : 'slate'}>{f.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="secondary" onClick={() => openEditFlat(f)}>
                    Edit
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={!!editBuilding} title={`Edit ${editBuilding?.name ?? ''}`} onClose={() => setEditBuilding(null)}>
        <div className="space-y-3">
          <Field label="Name">
            <Input value={ebName} onChange={(e) => setEbName(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Code">
              <Input value={ebCode} onChange={(e) => setEbCode(e.target.value)} />
            </Field>
            <Field label="Floors">
              <Input type="number" min={0} value={ebFloors} onChange={(e) => setEbFloors(e.target.value)} />
            </Field>
          </div>
          <Field label="Wing (optional)">
            <Input value={ebWing} onChange={(e) => setEbWing(e.target.value)} />
          </Field>
          {ebError && <p className="text-xs text-rose-600">{ebError}</p>}
          <Button className="w-full" onClick={saveBuilding} disabled={ebBusy === editBuilding?._id}>
            {ebBusy === editBuilding?._id ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </Modal>

      <Modal open={!!editFlat} title={`Edit flat ${editFlat?.flatNumber ?? ''}`} onClose={() => setEditFlat(null)}>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Floor">
              <Input type="number" min={0} value={efFloor} onChange={(e) => setEfFloor(e.target.value)} />
            </Field>
            <Field label="BHK">
              <Input value={efBhk} onChange={(e) => setEfBhk(e.target.value)} placeholder="2BHK" />
            </Field>
          </div>
          <Field label="Occupancy">
            <Select value={efOccupancy} onChange={(e) => setEfOccupancy(e.target.value as Flat['occupancyType'])}>
              <option value="VACANT">Vacant</option>
              <option value="OWNER">Owner-occupied</option>
              <option value="TENANT">Tenant-occupied</option>
            </Select>
          </Field>
          {efError && <p className="text-xs text-rose-600">{efError}</p>}
          <Button className="w-full" onClick={saveFlat} disabled={efBusy}>
            {efBusy ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
