import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiGet, apiPatch, apiPost } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { ResidentDashboard as DashboardData, VisitorLog } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Field, Input, PageHeader, Select, Stat, StatusBadge, formatTime } from '../../components/ui'

export default function ResidentDashboard() {
  const { user } = useAuth()
  const { flats, myFlatIds, myMemberships, refreshMemberships, flatLabel } = useSociety()
  const { showToast } = useToast()
  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [flatId, setFlatId] = useState('')
  const [requesting, setRequesting] = useState(false)
  const [reqError, setReqError] = useState('')

  const [tenantName, setTenantName] = useState('')
  const [tenantPhone, setTenantPhone] = useState('')
  const [inviting, setInviting] = useState(false)
  const [inviteError, setInviteError] = useState('')
  const [inviteBusyId, setInviteBusyId] = useState('')

  const load = () => {
    setLoading(true)
    apiGet<DashboardData>('/dashboard')
      .then(setData)
      .catch((err) => setError(errorMessage(err, 'Could not load dashboard.')))
      .finally(() => setLoading(false))
  }

  useEffect(load, [])

  const requestOwnership = async () => {
    if (!flatId) return setReqError('Choose a flat first.')
    setRequesting(true)
    setReqError('')
    try {
      await apiPost('/flat-memberships/owner-request', { flatId })
      showToast('Ownership request sent — your society admin will review it.')
      await refreshMemberships()
    } catch (err) {
      setReqError(errorMessage(err, 'Could not send request.'))
    } finally {
      setRequesting(false)
    }
  }

  const inviteTenant = async () => {
    const ownerFlatId = myFlatIds[0]
    if (!ownerFlatId || !tenantName.trim() || !tenantPhone.trim()) {
      setInviteError('Name and phone are required.')
      return
    }
    setInviting(true)
    setInviteError('')
    try {
      await apiPost('/flat-memberships/tenant-invite', {
        flatId: ownerFlatId,
        name: tenantName.trim(),
        phone: tenantPhone.trim(),
      })
      showToast(`Invited ${tenantName} — they can now register with that phone number to accept.`)
      setTenantName('')
      setTenantPhone('')
    } catch (err) {
      setInviteError(errorMessage(err, 'Could not send invite.'))
    } finally {
      setInviting(false)
    }
  }

  const respondInvite = async (membershipId: string, decision: 'ACCEPT' | 'REJECT') => {
    setInviteBusyId(membershipId)
    try {
      await apiPatch(`/flat-memberships/${membershipId}/respond`, { decision })
      showToast(decision === 'ACCEPT' ? 'Invite accepted' : 'Invite declined')
      await refreshMemberships()
      load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not respond to invite.'))
    } finally {
      setInviteBusyId('')
    }
  }

  const pendingTenantInvites = myMemberships.filter((m) => m.role === 'TENANT' && m.status === 'PENDING')
  const pendingOwnerRequest = myMemberships.find((m) => m.role === 'OWNER' && m.status === 'PENDING')

  const InvitesBanner = pendingTenantInvites.length > 0 && (
    <Card title="You've been invited" className="mb-4 border-brand-200 bg-brand-50">
      <ul className="space-y-3">
        {pendingTenantInvites.map((m) => (
          <li key={m._id} className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-700">
              You've been invited as <Badge tone="blue">TENANT</Badge> for <strong>{flatLabel(m.flatId)}</strong>.
            </p>
            <div className="flex gap-2">
              <Button variant="success" disabled={inviteBusyId === m._id} onClick={() => respondInvite(m._id, 'ACCEPT')}>
                Accept
              </Button>
              <Button variant="danger" disabled={inviteBusyId === m._id} onClick={() => respondInvite(m._id, 'REJECT')}>
                Decline
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )

  if (myFlatIds.length === 0) {
    return (
      <div>
        <PageHeader title="Welcome to GateHood" subtitle="Link your flat to get started." />
        {InvitesBanner}
        {pendingOwnerRequest ? (
          <Card title="Ownership request pending">
            <p className="text-sm text-slate-500">
              Your request to own <strong>{flatLabel(pendingOwnerRequest.flatId)}</strong> is waiting on your society
              admin's approval. You'll be able to use GateHood fully once it's approved.
            </p>
          </Card>
        ) : (
          <Card title="Claim your flat">
            <p className="mb-4 text-sm text-slate-500">
              You don't have an active flat membership yet. Choose your flat below to send an ownership request to
              your society admin.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <Field label="Flat">
                <Select value={flatId} onChange={(e) => setFlatId(e.target.value)} className="min-w-[220px]">
                  <option value="">Select your flat…</option>
                  {flats.map((f) => (
                    <option key={f._id} value={f._id}>
                      {flatLabel(f._id)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Button onClick={requestOwnership} disabled={requesting}>
                {requesting ? 'Sending…' : 'Request ownership'}
              </Button>
            </div>
            {reqError && <p className="mt-3 text-xs text-rose-600">{reqError}</p>}
          </Card>
        )}
      </div>
    )
  }

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="What's happening at your flat." />
      {InvitesBanner}
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}
      {loading && !data ? (
        <p className="text-sm text-slate-400">Loading…</p>
      ) : data ? (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Stat label="Linked flats" value={data.flats} />
            <Stat label="Pending visitor requests" value={data.pendingVisitors} tone="amber" />
            <Stat label="Active guest passes" value={data.activePasses} tone="green" />
          </div>

          <Card
            title="Today's visits"
            action={
              <Link to="/visitors" className="text-xs font-medium text-brand-700">
                View all →
              </Link>
            }
            className="mt-4"
          >
            {data.recentVisits.length === 0 ? (
              <EmptyState title="No visits yet today" />
            ) : (
              <ul className="divide-y divide-slate-100">
                {data.recentVisits.map((v: VisitorLog) => (
                  <li key={v._id} className="flex items-center justify-between gap-3 py-2.5">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{v.name}</p>
                      <p className="text-xs text-slate-400">
                        <Badge tone="slate">{v.type}</Badge> · {v.purpose || 'No purpose given'} · {formatTime(v.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={v.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {user?.role === 'OWNER' && (
            <Card title="Invite a tenant" subtitle="They'll register with this phone number to accept." className="mt-4">
              <div className="flex flex-wrap items-end gap-3">
                <Field label="Tenant name">
                  <Input value={tenantName} onChange={(e) => setTenantName(e.target.value)} placeholder="Full name" />
                </Field>
                <Field label="Phone">
                  <Input value={tenantPhone} onChange={(e) => setTenantPhone(e.target.value)} placeholder="9876543210" />
                </Field>
                <Button onClick={inviteTenant} disabled={inviting}>
                  {inviting ? 'Inviting…' : 'Send invite'}
                </Button>
              </div>
              {inviteError && <p className="mt-3 text-xs text-rose-600">{inviteError}</p>}
            </Card>
          )}
        </>
      ) : null}
    </div>
  )
}
