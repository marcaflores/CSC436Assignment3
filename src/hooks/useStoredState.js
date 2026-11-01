import { useEffect, useState } from 'react'

// useState that is saved to localStorage, so it survives a reload. `isValid` checks what was
// saved before it's used: data from an older version of the app, or edited by hand, falls back
// to `initialValue` instead of crashing the page.
export function useStoredState(key, initialValue, isValid = () => true) {
  const [value, setValue] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key))
      if (saved !== null && isValid(saved)) return saved
    } catch {
      // Missing, corrupt or blocked storage — start fresh.
    }
    return initialValue
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage full or blocked — the app still works, it just won't remember.
    }
  }, [key, value])

  return [value, setValue]
}
