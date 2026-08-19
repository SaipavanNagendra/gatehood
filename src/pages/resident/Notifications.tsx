import { useCallback, useEffect, useState } from 'react'
import { apiGetPage, apiPatch, apiPost } from '../../lib/api'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { AppNotification } from '../../lib/types'
import { Badge, Button, Card, EmptyState, PageHeader, formatTime } from '../../components/ui'

export default function Notifications() {
  const { showToast } = useToast()
  const [items, setItems] = useState<AppNotification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { items } = await apiGetPage<AppNotification>('/notifications', { params: { limit: 50 } })
      setItems(items)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load notifications.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const markRead = async (id: string) => {
    setItems((prev) => prev.map((n) => (n._id === id ? { ...n, readAt: new Date().toISOString() } : n)))
    try {
      await apiPatch(`/notifications/${id}/read`)
    } catch (err) {
      showToast(errorMessage(err, 'Could not mark as read.'))
    }
  }

  const markAllRead = async () => {
    try {
      await apiPost('/notifications/read-all')
      setItems((prev) => prev.map((n) => ({ ...n, readAt: n.readAt || new Date().toISOString() })))
      showToast('All caught up')
    } catch (err) {
      showToast(errorMessage(err, 'Could not mark all as read.'))
    }
  }

  const unreadCount = items.filter((n) => !n.readAt).length

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle={unreadCount ? `${unreadCount} unread` : 'You are all caught up'}
        action={
          unreadCount > 0 ? (
            <Button variant="secondary" onClick={markAllRead}>
              Mark all read
            </Button>
          ) : undefined
        }
      />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
      <Card>
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : items.length === 0 ? (
          <EmptyState title="No notifications yet" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {items.map((n) => (
              <li
                key={n._id}
                className={`flex items-start justify-between gap-3 py-3 ${!n.readAt ? 'bg-brand-50/40' : ''}`}
                onClick={() => !n.readAt && markRead(n._id)}
              >
                <div className="cursor-pointer">
                  <p className="text-sm font-medium text-slate-900">
                    {!n.readAt && <span className="mr-1.5 inline-block h-2 w-2 rounded-full bg-brand-500 align-middle" />}
                    {n.title || n.type}
                  </p>
                  {n.body && <p className="mt-0.5 text-xs text-slate-500">{n.body}</p>}
                  <p className="mt-1 text-[11px] text-slate-400">{formatTime(n.createdAt)}</p>
                </div>
                <Badge tone="slate">{n.channel}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
