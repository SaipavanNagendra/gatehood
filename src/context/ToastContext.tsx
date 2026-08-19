import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

interface ToastState {
  toast: string | null
}
interface ToastActions {
  showToast: (message: string) => void
  dismissToast: () => void
}

const ToastContext = createContext<(ToastState & ToastActions) | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<string | null>(null)
  const showToast = useCallback((message: string) => setToast(message), [])
  const dismissToast = useCallback(() => setToast(null), [])
  const value = useMemo(() => ({ toast, showToast, dismissToast }), [toast, showToast, dismissToast])
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}

// Convenience: turns a caught ApiRequestError (or any error) into a readable message.
export function errorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (err && typeof err === 'object' && 'message' in err && typeof (err as { message?: unknown }).message === 'string') {
    return (err as { message: string }).message
  }
  return fallback
}
