import { useEffect, useState } from 'react'
import { apiPut } from '../../lib/api'
import { useSociety } from '../../context/SocietyContext'
import { useToast, errorMessage } from '../../context/ToastContext'
import { Button, Card, Field, Input, PageHeader } from '../../components/ui'
import type { SocietySettings as SettingsType } from '../../lib/types'

export default function SocietySettings() {
  const { society, refresh } = useSociety()
  const { showToast } = useToast()
  const [form, setForm] = useState<SettingsType | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (society) setForm(society.settings)
  }, [society])

  if (!form) return <p className="text-sm text-slate-400">Loading…</p>

  const set = <K extends keyof SettingsType>(key: K, value: SettingsType[K]) =>
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev))

  const save = async () => {
    setBusy(true)
    setError('')
    try {
      await apiPut('/societies/settings', form)
      showToast('Society settings saved')
      await refresh()
    } catch (err) {
      setError(errorMessage(err, 'Could not save settings.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Society settings" subtitle={society?.name} />
      <Card>
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Guest pass validity (hours)">
            <Input
              type="number"
              min={1}
              max={720}
              value={form.guestPassTtlHours}
              onChange={(e) => set('guestPassTtlHours', Number(e.target.value))}
            />
          </Field>
          <Field label="Passcode length">
            <Input
              type="number"
              min={4}
              max={10}
              value={form.passcodeLength}
              onChange={(e) => set('passcodeLength', Number(e.target.value))}
            />
          </Field>
          <Field label="Quiet hours start">
            <Input type="time" value={form.quietHoursStart} onChange={(e) => set('quietHoursStart', e.target.value)} />
          </Field>
          <Field label="Quiet hours end">
            <Input type="time" value={form.quietHoursEnd} onChange={(e) => set('quietHoursEnd', e.target.value)} />
          </Field>
          <Field label="Timezone">
            <Input value={form.timezone} onChange={(e) => set('timezone', e.target.value)} />
          </Field>
        </div>

        <div className="mt-4 space-y-2">
          <ToggleRow
            label="Allow late visitors"
            hint="Let watchmen raise an approval request for a visitor whose guest pass has expired."
            checked={form.allowLateVisitors}
            onChange={(v) => set('allowLateVisitors', v)}
          />
          <ToggleRow
            label="Require photo on entry"
            hint="Watchman must capture a photo before raising a walk-in visitor."
            checked={form.requirePhotoOnEntry}
            onChange={(v) => set('requirePhotoOnEntry', v)}
          />
          <ToggleRow
            label="Auto-approve delivery"
            hint="Delivery-type visitors skip resident approval and are logged directly."
            checked={form.autoApproveDelivery}
            onChange={(v) => set('autoApproveDelivery', v)}
          />
        </div>

        {error && <p className="mt-3 text-xs text-rose-600">{error}</p>}
        <Button className="mt-5" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save settings'}
        </Button>
      </Card>
    </div>
  )
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string
  hint: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
      <input type="checkbox" className="mt-0.5" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="block text-sm font-medium text-slate-800">{label}</span>
        <span className="block text-xs text-slate-400">{hint}</span>
      </span>
    </label>
  )
}
