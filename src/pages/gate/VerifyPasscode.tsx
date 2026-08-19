import { useState } from 'react'
import { KeyRound } from 'lucide-react'
import { apiPost } from '../../lib/api'
import { useAuth } from '../../context/AuthContext'
import { errorMessage, useToast } from '../../context/ToastContext'
import { Button, Card, Input, PageHeader } from '../../components/ui'
import DeviceBindBanner from '../../components/DeviceBindBanner'

interface VerifyResult {
  guest: { name?: string; phone?: string }
  pass: { status: string }
}

export default function VerifyPasscode() {
  const { deviceBound } = useAuth()
  const { showToast } = useToast()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<VerifyResult | null>(null)

  const verify = async () => {
    if (code.trim().length < 4) return setError('Enter the full passcode.')
    setBusy(true)
    setError('')
    setResult(null)
    try {
      const out = await apiPost<VerifyResult>('/guests/verify-passcode', { code: code.trim() })
      setResult(out)
      showToast(`${out.guest?.name || 'Guest'} checked in`)
      setCode('')
    } catch (err) {
      setError(errorMessage(err, 'Passcode not recognized or expired.'))
    } finally {
      setBusy(false)
    }
  }

  const raiseLate = async () => {
    if (code.trim().length < 4) return setError('Enter the full passcode.')
    setBusy(true)
    setError('')
    setResult(null)
    try {
      await apiPost('/guests/late-visitor', { code: code.trim() })
      showToast('Late visitor request sent to the flat for approval')
      setCode('')
    } catch (err) {
      setError(errorMessage(err, 'Could not raise late visitor.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Verify passcode" subtitle="Enter the code a pre-approved guest shares at the gate." />
      <DeviceBindBanner />

      <Card>
        <div className="mx-auto max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <KeyRound size={22} />
          </div>
          <Input
            className="mt-4 text-center font-mono text-xl tracking-[0.3em]"
            value={code}
            onChange={(e) => {
              setCode(e.target.value.toUpperCase())
              setError('')
            }}
            placeholder="••••••"
            maxLength={10}
            autoFocus
          />
          {error && <p className="mt-2 text-xs text-rose-600">{error}</p>}
          <div className="mt-4 flex flex-col gap-2">
            <Button onClick={verify} disabled={busy || !deviceBound}>
              {busy ? 'Verifying…' : 'Verify & let in'}
            </Button>
            <Button variant="secondary" onClick={raiseLate} disabled={busy || !deviceBound}>
              Code expired — ask flat to approve anyway
            </Button>
          </div>
          {!deviceBound && <p className="mt-3 text-xs text-amber-700">Bind this device above to verify passcodes.</p>}
        </div>
      </Card>

      {result && (
        <Card title="Checked in" className="mt-4 border-emerald-200 bg-emerald-50">
          <p className="text-sm font-medium text-emerald-800">{result.guest?.name || 'Guest'}</p>
          {result.guest?.phone && <p className="text-xs text-emerald-700">{result.guest.phone}</p>}
        </Card>
      )}
    </div>
  )
}
