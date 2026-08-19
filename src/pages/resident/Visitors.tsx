import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiGetPage, apiPatch } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { VisitorLog } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Modal, PageHeader, StatusBadge, Table, formatTime } from '../../components/ui'

export default function Visitors() {
  const { flatLabel } = useSociety()
  const { showToast } = useToast()
  const [visitors, setVisitors] = useState<VisitorLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [detail, setDetail] = useState<VisitorLog | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { items } = await apiGetPage<VisitorLog>('/visitors/mine', { params: { limit: 50 } })
      setVisitors(items)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load visitors.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const t = setInterval(load, 15000)
    return () => clearInterval(t)
  }, [load])

  const decide = async (id: string, decision: 'APPROVE' | 'DENY') => {
    setBusyId(id)
    try {
      const updated = await apiPatch<VisitorLog>(`/visitors/${id}/decision`, { decision })
      showToast(decision === 'APPROVE' ? 'Visitor allowed in' : 'Visitor denied')
      setVisitors((prev) => prev.map((v) => (v._id === id ? updated : v)))
    } catch (err) {
      showToast(errorMessage(err, 'Could not record decision.'))
    } finally {
      setBusyId('')
    }
  }

  const pending = visitors.filter((v) => v.status === 'PENDING')
  const others = visitors.filter((v) => v.status !== 'PENDING')

  const openDetail = async (id: string) => {
    setDetailLoading(true)
    try {
      const v = await apiGet<VisitorLog>(`/visitors/${id}`)
      setDetail(v)
    } catch (err) {
      showToast(errorMessage(err, 'Could not load visitor detail.'))
    } finally {
      setDetailLoading(false)
    }
  }

  return (
    <div>
      <PageHeader title="Visitors" subtitle="Approve or deny people waiting at the gate." />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}

      <Card title={`Waiting for your response (${pending.length})`}>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : pending.length === 0 ? (
          <EmptyState title="No one is waiting" hint="New walk-in requests will show up here in real time." />
        ) : (
          <ul className="divide-y divide-slate-100">
            {pending.map((v) => (
              <li key={v._id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="text-sm font-medium text-slate-900">
                    {v.name} <Badge tone="slate">{v.type}</Badge>
                  </p>
                  <p className="text-xs text-slate-400">
                    {v.purpose || 'No purpose given'} {v.vehicleNumber ? `· ${v.vehicleNumber}` : ''} · raised{' '}
                    {formatTime(v.createdAt)} · {flatLabel(v.flatId)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="success" disabled={busyId === v._id} onClick={() => decide(v._id, 'APPROVE')}>
                    Allow in
                  </Button>
                  <Button variant="danger" disabled={busyId === v._id} onClick={() => decide(v._id, 'DENY')}>
                    Deny
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="History" className="mt-4">
        {others.length === 0 ? (
          <EmptyState title="No past visits yet" />
        ) : (
          <Table headers={['Name', 'Type', 'Purpose', 'Status', 'Raised', 'Entry', 'Exit', '']}>
            {others.map((v) => (
              <tr key={v._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{v.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{v.type}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{v.purpose || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <StatusBadge status={v.status} />
                </td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(v.createdAt)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(v.entryTime)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatTime(v.exitTime)}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="secondary" disabled={detailLoading} onClick={() => openDetail(v._id)}>
                    Details
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={!!detail} title={detail ? `Visit — ${detail.name}` : ''} onClose={() => setDetail(null)}>
        {detail && (
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <StatusBadge status={detail.status} />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Type</span>
              <Badge tone="slate">{detail.type}</Badge>
            </div>
            {detail.vehicleNumber && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Vehicle</span>
                <span className="font-medium text-slate-800">{detail.vehicleNumber}</span>
              </div>
            )}
            {detail.companyName && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Company</span>
                <span className="font-medium text-slate-800">{detail.companyName}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Raised</span>
              <span>{formatTime(detail.createdAt)}</span>
            </div>
            {detail.decidedAt && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Decided</span>
                <span>{formatTime(detail.decidedAt)}</span>
              </div>
            )}
            {detail.decisionReason && (
              <div>
                <span className="text-slate-500">Reason</span>
                <p className="mt-1 rounded-lg bg-slate-50 p-2 text-slate-700">{detail.decisionReason}</p>
              </div>
            )}
            {detail.entryTime && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Entry</span>
                <span>{formatTime(detail.entryTime)}</span>
              </div>
            )}
            {detail.exitTime && (
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Exit</span>
                <span>{formatTime(detail.exitTime)}</span>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  )
}
