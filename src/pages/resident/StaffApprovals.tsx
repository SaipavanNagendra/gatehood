import { useCallback, useEffect, useState } from 'react'
import { apiDelete, apiGet, apiGetPage, apiPatch, apiPost } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { FlatMembership, Staff, StaffFlatAssignment, StaffServiceType, User } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table } from '../../components/ui'

const SERVICE_TYPES: StaffServiceType[] = ['MAID', 'COOK', 'DRIVER', 'NANNY', 'PLUMBER', 'ELECTRICIAN', 'GARDENER', 'OTHER']

export default function StaffApprovals() {
  const { user } = useAuth()
  const { myFlatIds, flatLabel } = useSociety()
  const { showToast } = useToast()
  const flatId = myFlatIds[0]

  const [tenantMembership, setTenantMembership] = useState<FlatMembership | null>(null)
  const [permissionBusy, setPermissionBusy] = useState(false)

  const [staffList, setStaffList] = useState<Staff[]>([])
  const [assignments, setAssignments] = useState<StaffFlatAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')

  const [registerOpen, setRegisterOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [serviceType, setServiceType] = useState<StaffServiceType>('MAID')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState('')

  const load = useCallback(async () => {
    if (!flatId) return
    setLoading(true)
    try {
      const [{ items: staff }, flatAssignments] = await Promise.all([
        apiGetPage<Staff>('/staff', { params: { limit: 200 } }),
        apiGet<StaffFlatAssignment[]>(`/staff/flats/${flatId}/assignments`),
      ])
      setStaffList(staff)
      setAssignments(flatAssignments)
      setError('')
    } catch (err) {
      setError(errorMessage(err, 'Could not load staff.'))
    } finally {
      setLoading(false)
    }
  }, [flatId])

  const loadTenantPermission = useCallback(async () => {
    if (!flatId || user?.role !== 'OWNER') return
    try {
      const memberships = await apiGet<FlatMembership[]>('/flat-memberships', { params: { flatId, status: 'ACTIVE' } })
      setTenantMembership(memberships.find((m) => m.role === 'TENANT') || null)
    } catch {
      // non-critical — the permission card just won't show
    }
  }, [flatId, user?.role])

  useEffect(() => {
    load()
    loadTenantPermission()
  }, [load, loadTenantPermission])

  const toggleTenantPermission = async (allow: boolean) => {
    if (!tenantMembership) return
    setPermissionBusy(true)
    try {
      await apiPatch(`/flat-memberships/${tenantMembership._id}/staff-approval-permission`, { allow })
      setTenantMembership({ ...tenantMembership, permissions: { canApproveStaff: allow } })
      showToast(allow ? "Tenant can now approve staff for this flat" : 'Tenant permission removed')
    } catch (err) {
      showToast(errorMessage(err, 'Could not update permission.'))
    } finally {
      setPermissionBusy(false)
    }
  }

  const registerAndAssign = async () => {
    if (!name.trim() || !phone.trim() || !flatId) {
      setFormError('Name and phone are required.')
      return
    }
    setBusy(true)
    setFormError('')
    try {
      const staff = await apiPost<Staff>('/staff', { name: name.trim(), phone: phone.trim(), serviceType })
      await apiPost(`/staff/${staff._id}/assign`, { flatId, serviceType })
      setRegisterOpen(false)
      setName('')
      setPhone('')
      showToast(`${name} added — waiting for approval`)
      await load()
    } catch (err) {
      setFormError(errorMessage(err, 'Could not register staff.'))
    } finally {
      setBusy(false)
    }
  }

  const requestExisting = async (staffId: string, sName: string) => {
    if (!flatId) return
    setBusyId(staffId)
    try {
      await apiPost(`/staff/${staffId}/assign`, { flatId })
      showToast(`Requested ${sName} for your flat`)
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not send request.'))
    } finally {
      setBusyId('')
    }
  }

  const decide = async (assignmentId: string, decision: 'APPROVE' | 'REJECT') => {
    setBusyId(assignmentId)
    try {
      await apiPatch(`/staff/assignments/${assignmentId}/decision`, { decision })
      showToast(decision === 'APPROVE' ? 'Staff approved for daily entry' : 'Request rejected')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not update request.'))
    } finally {
      setBusyId('')
    }
  }

  const endAssignment = async (assignmentId: string) => {
    setBusyId(assignmentId)
    try {
      await apiDelete(`/staff/assignments/${assignmentId}`)
      showToast('Access revoked for this staff member')
      await load()
    } catch (err) {
      showToast(errorMessage(err, 'Could not revoke access.'))
    } finally {
      setBusyId('')
    }
  }

  const staffName = (a: StaffFlatAssignment) => (typeof a.staffId === 'object' ? (a.staffId as Staff).name : a.staffId)
  const staffPhone = (a: StaffFlatAssignment) => (typeof a.staffId === 'object' ? (a.staffId as Staff).phone : '')
  const assignedStaffIds = new Set(assignments.filter((a) => a.status !== 'REJECTED' && a.status !== 'ENDED').map((a) => (typeof a.staffId === 'object' ? a.staffId._id : a.staffId)))

  const pending = assignments.filter((a) => a.status === 'PENDING')
  const active = assignments.filter((a) => a.status === 'ACTIVE')

  if (!flatId) return <EmptyState title="Link a flat first" hint="Head to the Dashboard to request ownership of your flat." />

  return (
    <div>
      <PageHeader
        title="Daily help"
        subtitle={`Maids, cooks, drivers and other regulars for ${flatLabel(flatId)}.`}
        action={<Button onClick={() => setRegisterOpen(true)}>Add new staff</Button>}
      />
      {error && <p className="mb-4 text-sm text-rose-600">{error}</p>}

      {user?.role === 'OWNER' && tenantMembership && (
        <Card title="Tenant permissions" className="mb-4">
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={!!tenantMembership.permissions?.canApproveStaff}
              disabled={permissionBusy}
              onChange={(e) => toggleTenantPermission(e.target.checked)}
            />
            <span>
              <span className="block text-sm font-medium text-slate-800">
                Let {typeof tenantMembership.userId === 'object' ? (tenantMembership.userId as User).name : 'your tenant'} approve
                staff for this flat
              </span>
              <span className="block text-xs text-slate-400">
                When on, your tenant can approve/reject/end staff requests without you.
              </span>
            </span>
          </label>
        </Card>
      )}

      <Card title={`Awaiting your approval (${pending.length})`}>
        {pending.length === 0 ? (
          <EmptyState title="Nothing pending" />
        ) : (
          <ul className="divide-y divide-slate-100">
            {pending.map((a) => (
              <li key={a._id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-900">{staffName(a)}</p>
                  <p className="text-xs text-slate-400">
                    {staffPhone(a)} · <Badge tone="slate">{a.serviceType}</Badge>
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button variant="success" disabled={busyId === a._id} onClick={() => decide(a._id, 'APPROVE')}>
                    Approve
                  </Button>
                  <Button variant="danger" disabled={busyId === a._id} onClick={() => decide(a._id, 'REJECT')}>
                    Reject
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={`Approved for daily entry (${active.length})`} className="mt-4">
        {active.length === 0 ? (
          <EmptyState title="No approved staff yet" />
        ) : (
          <Table headers={['Name', 'Phone', 'Service', 'Schedule', '']}>
            {active.map((a) => (
              <tr key={a._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{staffName(a)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{staffPhone(a)}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{a.serviceType || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">
                  {a.startTime && a.endTime ? `${a.startTime}–${a.endTime}` : 'Any time'}
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="danger" disabled={busyId === a._id} onClick={() => endAssignment(a._id)}>
                    Revoke
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card title="Society staff directory" subtitle="Request an existing staff member for your flat." className="mt-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : staffList.length === 0 ? (
          <EmptyState title="No staff registered in this society yet" />
        ) : (
          <Table headers={['Name', 'Phone', 'Service', 'Status', '']}>
            {staffList.map((s) => (
              <tr key={s._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{s.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.phone}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{s.serviceType}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={s.status === 'ACTIVE' ? 'green' : s.status === 'BLOCKED' ? 'red' : 'slate'}>{s.status}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  {assignedStaffIds.has(s._id) ? (
                    <span className="text-xs text-slate-400">Already requested</span>
                  ) : (
                    <Button
                      variant="secondary"
                      disabled={busyId === s._id || s.status === 'BLOCKED'}
                      onClick={() => requestExisting(s._id, s.name)}
                    >
                      Request for my flat
                    </Button>
                  )}
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={registerOpen} title="Add new staff" onClose={() => setRegisterOpen(false)}>
        <div className="space-y-3">
          <Field label="Name">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Staff member's name" />
          </Field>
          <Field label="Phone">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="9876543210" />
          </Field>
          <Field label="Service type">
            <Select value={serviceType} onChange={(e) => setServiceType(e.target.value as StaffServiceType)}>
              {SERVICE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </Select>
          </Field>
          {formError && <p className="text-xs text-rose-600">{formError}</p>}
          <Button className="w-full" onClick={registerAndAssign} disabled={busy}>
            {busy ? 'Adding…' : 'Add & request approval'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
