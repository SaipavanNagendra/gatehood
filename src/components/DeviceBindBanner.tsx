import { useState } from 'react'
import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { errorMessage, useToast } from '../context/ToastContext'
import { Button } from './ui'

export default function DeviceBindBanner() {
  const { deviceBound, bindDevice } = useAuth()
  const { showToast } = useToast()
  const [busy, setBusy] = useState(false)
  const [gate, setGate] = useState('Main gate')

  if (deviceBound) return null

  const bind = async () => {
    setBusy(true)
    try {
      await bindDevice({ gate })
      showToast('Device bound — gate actions are unlocked')
    } catch (err) {
      showToast(errorMessage(err, 'Could not bind this device.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
      <div className="flex items-center gap-2 text-amber-800">
        <ShieldAlert size={18} />
        <div>
          <p className="text-sm font-medium">This device isn't bound yet</p>
          <p className="text-xs text-amber-700">
            Gate actions (visitors, passcodes, staff check-in) need this browser to be registered as a gate device first.
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input
          value={gate}
          onChange={(e) => setGate(e.target.value)}
          placeholder="Gate label"
          className="rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-amber-500"
        />
        <Button onClick={bind} disabled={busy}>
          {busy ? 'Binding…' : 'Bind this device'}
        </Button>
      </div>
    </div>
  )
}
