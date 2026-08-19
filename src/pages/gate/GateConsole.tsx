import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { DoorOpen, KeyRound, UserSquare2, ClipboardList } from 'lucide-react'
import { apiGet } from '../../lib/api'
import type { WatchmanDashboard } from '../../lib/types'
import { errorMessage } from '../../context/ToastContext'
import { Card, PageHeader, Stat } from '../../components/ui'
import DeviceBindBanner from '../../components/DeviceBindBanner'

export default function GateConsole() {
  const [data, setData] = useState<WatchmanDashboard | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    apiGet<WatchmanDashboard>('/dashboard')
      .then(setData)
      .catch((err) => setError(errorMessage(err, 'Could not load gate stats.')))
  }, [])

  return (
    <div>
      <PageHeader title="Gate console" subtitle="Today at the gate." />
      <DeviceBindBanner />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
      {data && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Stat label="Entered today" value={data.enteredToday} tone="green" />
          <Stat label="Exited today" value={data.exitedToday} />
          <Stat label="Pending" value={data.pending} tone="amber" />
          <Stat label="Staff currently inside" value={data.openStaff} tone="blue" />
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <QuickLink to="/gate/visitor" icon={DoorOpen} title="New visitor" subtitle="Raise a walk-in request" />
        <QuickLink to="/gate/passcode" icon={KeyRound} title="Verify passcode" subtitle="Pre-approved guest entry" />
        <QuickLink to="/gate/staff" icon={UserSquare2} title="Daily help" subtitle="Check in / check out staff" />
        <QuickLink to="/gate/inside" icon={ClipboardList} title="Inside now" subtitle="Who's currently on the premises" />
      </div>
    </div>
  )
}

function QuickLink({
  to,
  icon: Icon,
  title,
  subtitle,
}: {
  to: string
  icon: typeof DoorOpen
  title: string
  subtitle: string
}) {
  return (
    <Link to={to}>
      <Card className="h-full transition hover:border-brand-300 hover:shadow-md">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
          <Icon size={18} />
        </div>
        <p className="mt-3 text-sm font-semibold text-slate-900">{title}</p>
        <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
      </Card>
    </Link>
  )
}
