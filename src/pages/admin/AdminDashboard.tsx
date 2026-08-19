import { useEffect, useState } from 'react'
import { apiGet } from '../../lib/api'
import type { AdminDashboard as AdminDashboardData, AttendanceDailySummary } from '../../lib/types'
import { Badge, PageHeader, Stat, Card, EmptyState } from '../../components/ui'
import { errorMessage } from '../../context/ToastContext'

export default function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null)
  const [summary, setSummary] = useState<AttendanceDailySummary | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    apiGet<AdminDashboardData>('/dashboard')
      .then((d) => !cancelled && setData(d))
      .catch((err) => !cancelled && setError(errorMessage(err, 'Could not load dashboard.')))
      .finally(() => !cancelled && setLoading(false))
    apiGet<AttendanceDailySummary>('/attendance/summary/daily')
      .then((s) => !cancelled && setSummary(s))
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="Live snapshot of your society." />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
      {loading && !data && <p className="text-sm text-slate-400">Loading…</p>}
      {data && (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Flats" value={data.flats} />
            <Stat label="Residents" value={data.residents} />
            <Stat label="Active staff" value={data.staff} />
            <Stat label="Visitors today" value={data.visitorsToday} tone="blue" />
            <Stat label="Pending memberships" value={data.pendingMemberships} tone="amber" />
            <Stat label="Open staff shifts" value={data.openStaff} tone="amber" />
            <Stat label="Active devices" value={data.activeDevices} />
            <Stat label="Pending visitors" value={data.pendingVisitors} tone="amber" />
            <Stat label="Active guest passes" value={data.activeGuestPasses} tone="green" />
            <Stat label="Blocked staff" value={data.blockedStaff} tone="red" />
            <Stat label="Pending staff assignments" value={data.pendingStaffAssignments} tone="amber" />
          </div>

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <Card title="Visitor activity (7 days)" subtitle="Requests raised at the gate each day">
              <Trend rows={data.insights.visitorTrend7d} />
            </Card>
            <Card title="Staff check-ins (7 days)" subtitle="Daily-help attendance each day">
              <Trend rows={data.insights.staffAttendanceTrend7d} />
            </Card>
          </div>

          {summary && (
            <Card title="Today's attendance by type" subtitle={new Date(summary.date).toLocaleDateString()} className="mt-4">
              {summary.byType.length === 0 ? (
                <EmptyState title="No check-ins yet today" />
              ) : (
                <div className="flex flex-wrap gap-3">
                  {summary.byType.map((row) => (
                    <div key={row._id} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2">
                      <Badge tone="slate">{row._id}</Badge>
                      <span className="text-sm font-medium text-slate-800">{row.count}</span>
                      {row.avgDuration != null && (
                        <span className="text-xs text-slate-400">avg {Math.round(row.avgDuration)} min</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}
        </>
      )}
      {!loading && !data && !error && <EmptyState title="No dashboard data yet" />}
    </div>
  )
}

function Trend({ rows }: { rows: { date: string; count: number }[] }) {
  if (!rows.length) return <EmptyState title="No activity yet" />
  const max = Math.max(1, ...rows.map((r) => r.count))
  return (
    <div className="flex items-end gap-2" style={{ height: 140 }}>
      {rows.map((r) => (
        <div key={r.date} className="flex flex-1 flex-col items-center gap-1">
          <div
            className="w-full rounded-t bg-brand-500/80"
            style={{ height: `${Math.max(4, (r.count / max) * 110)}px` }}
            title={`${r.count} on ${r.date}`}
          />
          <span className="text-[10px] text-slate-400">{r.date.slice(5)}</span>
          <span className="text-[10px] font-medium text-slate-600">{r.count}</span>
        </div>
      ))}
    </div>
  )
}
