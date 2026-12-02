import { useEffect, useRef, useState } from 'react'
import { loadWorkspace, saveSessionState } from '../services/workspaceStore.js'

export function useWorkspaceSession({ state, enabled, onRestore }) {
  const [restoring, setRestoring] = useState(true)
  const restoreRef = useRef(onRestore)

  useEffect(() => {
    restoreRef.current = onRestore
  }, [onRestore])

  useEffect(() => {
    let cancelled = false
    loadWorkspace()
      .then((workspace) => {
        if (cancelled) return
        try {
          if (workspace.data) restoreRef.current(workspace.data, workspace.state, workspace.file)
        } finally {
          if (!cancelled) setRestoring(false)
        }
      })
      .catch(() => {
        if (!cancelled) setRestoring(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (restoring || !enabled) return undefined
    const timer = setTimeout(() => {
      saveSessionState(state).catch(() => {})
    }, 300)
    return () => clearTimeout(timer)
  }, [state, enabled, restoring])

  return { restoring }
}
