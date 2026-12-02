import { useCallback, useState } from 'react'
import { loadOps, saveOps, resetOps, type OpsState } from './demoStore'

export function useOps(): {
  state: OpsState
  update: (fn: (s: OpsState) => void) => void
  refresh: () => void
  reset: () => void
  toast: string
  notice: (message: string) => void
  clearToast: () => void
} {
  const [version, setVersion] = useState(0)
  const [toast, setToast] = useState('')
  const state = loadOps()
  void version

  const update = useCallback((fn: (s: OpsState) => void) => {
    const s = loadOps()
    fn(s)
    saveOps(s)
    setVersion((v) => v + 1)
  }, [])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])
  const reset = useCallback(() => {
    resetOps()
    setToast('原型数据已重置')
    setVersion((v) => v + 1)
  }, [])

  return {
    state,
    update,
    refresh,
    reset,
    toast,
    notice: (message: string) => setToast(message),
    clearToast: () => setToast(''),
  }
}
