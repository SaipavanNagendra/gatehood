import { useState } from 'react'
import { Car } from 'lucide-react'
import { apiGet } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { errorMessage } from '../../context/ToastContext'
import type { Vehicle } from '../../lib/types'
import { Badge, Button, Card, Input, PageHeader } from '../../components/ui'
import DeviceBindBanner from '../../components/DeviceBindBanner'

export default function VehicleLookup() {
  const { flatLabel } = useSociety()
  const [reg, setReg] = useState('')
  const [result, setResult] = useState<Vehicle | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  const search = async () => {
    if (!reg.trim()) return setError('Enter a registration number.')
    setBusy(true)
    setError('')
    setResult(null)
    setSearched(true)
    try {
      const v = await apiGet<Vehicle>(`/vehicles/lookup/${encodeURIComponent(reg.trim().toUpperCase())}`)
      setResult(v)
    } catch (err) {
      setError(errorMessage(err, 'No vehicle found with that plate.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Vehicle lookup" subtitle="Find which flat a car or bike belongs to by plate number." />
      <DeviceBindBanner />

      <Card>
        <div className="mx-auto max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <Car size={22} />
          </div>
          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault()
              search()
            }}
          >
            <Input
              className="text-center font-mono uppercase tracking-widest"
              value={reg}
              onChange={(e) => {
                setReg(e.target.value.toUpperCase())
                setError('')
              }}
              placeholder="TS09AB1234"
              autoFocus
            />
            {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
            <Button type="submit" className="mt-4 w-full" disabled={busy}>
              {busy ? 'Searching…' : 'Look up'}
            </Button>
          </form>
        </div>
      </Card>

      {result && (
        <Card title={result.registrationNumber} className="mt-4 border-emerald-200 bg-emerald-50">
          <div className="space-y-1 text-sm">
            <p>
              <span className="text-emerald-700">Flat:</span>{' '}
              <span className="font-medium text-emerald-900">{result.flatId ? flatLabel(result.flatId) : 'Not linked to a flat'}</span>
            </p>
            <p>
              <span className="text-emerald-700">Type:</span> <Badge tone="slate">{result.type}</Badge>
            </p>
            {result.color && (
              <p>
                <span className="text-emerald-700">Color:</span> {result.color}
              </p>
            )}
            {result.parkingSlot && (
              <p>
                <span className="text-emerald-700">Parking slot:</span> {result.parkingSlot}
              </p>
            )}
            {result.driverName && (
              <p>
                <span className="text-emerald-700">Driver:</span> {result.driverName} {result.driverPhone && `· ${result.driverPhone}`}
              </p>
            )}
          </div>
        </Card>
      )}
      {searched && !result && !busy && !error && (
        <p className="mt-4 text-center text-sm text-slate-400">No result yet — try a search above.</p>
      )}
    </div>
  )
}
