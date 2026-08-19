import { useCallback, useEffect, useState } from 'react'
import { apiGet, apiGetPage, apiPatch, apiPost } from '../../lib/api'
import { useToast, errorMessage } from '../../context/ToastContext'
import type { AdminUserRow, UserRole } from '../../lib/types'
import { Badge, Button, Card, EmptyState, Field, Input, Modal, PageHeader, Select, Table } from '../../components/ui'

const ROLES: UserRole[] = ['SOCIETY_ADMIN', 'OWNER', 'TENANT', 'WATCHMAN']

export default function AdminUsers() {
  const { showToast } = useToast()
  const [users, setUsers] = useState<AdminUserRow[]>([])
  const [q, setQ] = useState('')
  const [role, setRole] = useState<UserRole | ''>('')
  const [loading, setLoading] = useState(true)

  const [inviteOpen, setInviteOpen] = useState(false)
  const [iName, setIName] = useState('')
  const [iPhone, setIPhone] = useState('')
  const [iEmail, setIEmail] = useState('')
  const [iRole, setIRole] = useState<UserRole>('OWNER')
  const [inviteBusy, setInviteBusy] = useState(false)
  const [inviteError, setInviteError] = useState('')

  const [editUser, setEditUser] = useState<AdminUserRow | null>(null)
  const [eName, setEName] = useState('')
  const [eEmail, setEEmail] = useState('')
  const [eActive, setEActive] = useState(true)
  const [eRole, setERole] = useState<UserRole>('OWNER')
  const [editBusy, setEditBusy] = useState(false)
  const [editError, setEditError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { items } = await apiGetPage<AdminUserRow>('/users', {
        params: { q: q.trim() || undefined, role: role || undefined, limit: 200 },
      })
      setUsers(items)
    } catch (err) {
      showToast(errorMessage(err, 'Could not load users.'))
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, role])

  useEffect(() => {
    const t = setTimeout(load, 300)
    return () => clearTimeout(t)
  }, [load])

  const sendInvite = async () => {
    if (!iName.trim() || !iPhone.trim()) {
      setInviteError('Name and phone are required.')
      return
    }
    setInviteBusy(true)
    setInviteError('')
    try {
      await apiPost('/users/invite', { name: iName.trim(), phone: iPhone.trim(), email: iEmail.trim() || undefined, role: iRole })
      showToast(`${iName} invited — they complete signup themselves using this exact phone number`)
      setInviteOpen(false)
      setIName('')
      setIPhone('')
      setIEmail('')
      await load()
    } catch (err) {
      setInviteError(errorMessage(err, 'Could not invite user.'))
    } finally {
      setInviteBusy(false)
    }
  }

  const openEdit = async (u: AdminUserRow) => {
    try {
      const fresh = await apiGet<AdminUserRow>(`/users/${u._id}`)
      setEditUser(fresh)
      setEName(fresh.name)
      setEEmail(fresh.email || '')
      setEActive(fresh.isActive !== false)
      setERole(fresh.role)
      setEditError('')
    } catch (err) {
      showToast(errorMessage(err, 'Could not load user.'))
    }
  }

  const saveEdit = async () => {
    if (!editUser) return
    setEditBusy(true)
    setEditError('')
    try {
      await apiPatch(`/users/${editUser._id}`, {
        name: eName.trim() || undefined,
        email: eEmail.trim() || undefined,
        isActive: eActive,
        role: eRole !== editUser.role ? eRole : undefined,
      })
      showToast('User updated')
      setEditUser(null)
      await load()
    } catch (err) {
      setEditError(errorMessage(err, 'Could not update user.'))
    } finally {
      setEditBusy(false)
    }
  }

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Everyone with an account in this society."
        action={<Button onClick={() => setInviteOpen(true)}>Invite user</Button>}
      />

      <Card>
        <div className="flex flex-wrap gap-3">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or phone…" className="max-w-xs" />
          <Select value={role} onChange={(e) => setRole(e.target.value as UserRole | '')} className="max-w-[200px]">
            <option value="">All roles</option>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r.replaceAll('_', ' ')}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <Card className="mt-4">
        {loading ? (
          <p className="text-sm text-slate-400">Loading…</p>
        ) : users.length === 0 ? (
          <EmptyState title="No users found" />
        ) : (
          <Table headers={['Name', 'Phone', 'Email', 'Role', 'Status', '']}>
            {users.map((u) => (
              <tr key={u._id}>
                <td className="whitespace-nowrap px-3 py-2 font-medium text-slate-900">{u.name}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{u.phone}</td>
                <td className="whitespace-nowrap px-3 py-2 text-slate-500">{u.email || '—'}</td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone="blue">{u.role.replaceAll('_', ' ')}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Badge tone={u.isActive === false ? 'red' : 'green'}>{u.isActive === false ? 'Inactive' : 'Active'}</Badge>
                </td>
                <td className="whitespace-nowrap px-3 py-2">
                  <Button variant="secondary" onClick={() => openEdit(u)}>
                    Edit
                  </Button>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={inviteOpen} title="Invite a user" onClose={() => setInviteOpen(false)}>
        <div className="space-y-3">
          <p className="text-xs text-slate-500">
            This creates the account without a password. They finish setup themselves from the Register tab on the
            login screen, using this exact phone number.
          </p>
          <Field label="Name">
            <Input value={iName} onChange={(e) => setIName(e.target.value)} />
          </Field>
          <Field label="Phone">
            <Input value={iPhone} onChange={(e) => setIPhone(e.target.value)} placeholder="9876543210" />
          </Field>
          <Field label="Email (optional)">
            <Input type="email" value={iEmail} onChange={(e) => setIEmail(e.target.value)} />
          </Field>
          <Field label="Role">
            <Select value={iRole} onChange={(e) => setIRole(e.target.value as UserRole)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replaceAll('_', ' ')}
                </option>
              ))}
            </Select>
          </Field>
          {inviteError && <p className="text-xs text-rose-600">{inviteError}</p>}
          <Button className="w-full" onClick={sendInvite} disabled={inviteBusy}>
            {inviteBusy ? 'Inviting…' : 'Invite'}
          </Button>
        </div>
      </Modal>

      <Modal open={!!editUser} title={`Edit ${editUser?.name ?? ''}`} onClose={() => setEditUser(null)}>
        <div className="space-y-3">
          <Field label="Name">
            <Input value={eName} onChange={(e) => setEName(e.target.value)} />
          </Field>
          <Field label="Email">
            <Input type="email" value={eEmail} onChange={(e) => setEEmail(e.target.value)} />
          </Field>
          <Field label="Role">
            <Select value={eRole} onChange={(e) => setERole(e.target.value as UserRole)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replaceAll('_', ' ')}
                </option>
              ))}
            </Select>
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={eActive} onChange={(e) => setEActive(e.target.checked)} />
            Active
          </label>
          {editError && <p className="text-xs text-rose-600">{editError}</p>}
          <Button className="w-full" onClick={saveEdit} disabled={editBusy}>
            {editBusy ? 'Saving…' : 'Save changes'}
          </Button>
        </div>
      </Modal>
    </div>
  )
}
