import { useCallback, useEffect, useRef, useState } from 'react'
import { Download } from 'lucide-react'
import { apiGetPage } from '../lib/api'
import { errorMessage, useToast } from '../context/ToastContext'
import { Badge, Button, EmptyState, PageHeader } from '../components/ui'
import type { AuditEntry } from '../lib/types'

const PAGE_SIZE = 30
const EXPORT_MAX_PAGES = 50 // caps a CSV export at 5,000 rows so a runaway log can't hang the browser

export default function AuditLog({ crossSociety = false }: { crossSociety?: boolean }) {
  const { showToast } = useToast()
  const [entries, setEntries] = useState<AuditEntry[]>([])
  const [page, setPage] = useState(1)
  const [pages, setPages] = useState(1)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  const scrollRef = useRef<HTMLDivElement>(null)

  const loadPage = useCallback(async (p: number, append: boolean) => {
    if (append) setLoadingMore(true)
    else setLoading(true)
    try {
      const { items, meta } = await apiGetPage<AuditEntry>('/audit', { params: { page: p, limit: PAGE_SIZE } })
      setEntries((prev) => (append ? [...prev, ...items] : items))
      setPages(meta?.pages ?? 1)
      setPage(p)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load the audit log.'))
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [])

  useEffect(() => {
    loadPage(1, false)
  }, [loadPage])

  const onScroll = () => {
    const el = scrollRef.current
    if (!el || loading || loadingMore || page >= pages) return
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 120) {
      loadPage(page + 1, true)
    }
  }

  const exportCsv = async () => {
    setExporting(true)
    try {
      const rows: AuditEntry[] = []
      let p = 1
      let totalPages = 1
      do {
        const { items, meta } = await apiGetPage<AuditEntry>('/audit', { params: { page: p, limit: 100 } })
        rows.push(...items)
        totalPages = meta?.pages ?? 1
        p += 1
      } while (p <= totalPages && p <= EXPORT_MAX_PAGES)

      const header = ['Timestamp', 'Actor role', 'Action', 'Entity type', 'Entity ID', 'IP']
      const csvRows = rows.map((e) => [
        new Date(e.createdAt).toISOString(),
        e.actorRole || 'system',
        e.action,
        e.entityType || '',
        e.entityId || '',
        e.ip || '',
      ])
      const csv = [header, ...csvRows]
        .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(','))
        .join('\n')

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `gatehood-audit-log-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      showToast(totalPages > EXPORT_MAX_PAGES ? `Exported first ${rows.length} entries` : `Exported ${rows.length} entries`)
    } catch (err) {
      showToast(errorMessage(err, 'Could not export the audit log.'))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div>
      <PageHeader
        title={crossSociety ? 'Cross-society audit log' : 'Audit log'}
        subtitle="Every sensitive action, who did it, and when."
        action={
          <Button variant="secondary" onClick={exportCsv} disabled={exporting || loading}>
            <Download size={14} className="mr-1.5 inline-block" />
            {exporting ? 'Exporting…' : 'Export CSV'}
          </Button>
        }
      />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <p className="p-5 text-sm text-slate-400">Loading…</p>
        ) : entries.length === 0 ? (
          <div className="p-5">
            <EmptyState title="No audit entries yet" />
          </div>
        ) : (
          <div ref={scrollRef} onScroll={onScroll} className="max-h-[70vh] overflow-y-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="sticky top-0 z-10 bg-white shadow-sm">
                <tr className="border-b border-slate-200">
                  <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    When
                  </th>
                  <th className="whitespace-nowrap px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Actor
                  </th>
                  <th className="px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {entries.map((e) => (
                  <tr key={e._id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-4 py-2.5 align-top text-slate-500">
                      {new Date(e.createdAt).toLocaleString()}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 align-top">
                      <Badge tone="slate">{e.actorRole || 'system'}</Badge>
                    </td>
                    <td className="px-4 py-2.5 align-top">
                      <p className="font-medium text-slate-800">{e.action}</p>
                      {e.entityType && (
                        <p className="mt-0.5 text-xs text-slate-400">
                          {e.entityType} · {String(e.entityId ?? '').slice(-8)}
                        </p>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-center py-3 text-xs text-slate-400">
              {loadingMore ? 'Loading more…' : page >= pages ? `${entries.length} entries — that's everything` : 'Scroll for more'}
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
