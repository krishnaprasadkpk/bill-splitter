import { useSyncExternalStore } from 'react'

/** Matches the single layout breakpoint in docs/DESIGN_HANDOFF.md. */
export const DESKTOP_QUERY = '(min-width: 900px)'

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query)
      media.addEventListener('change', onChange)
      return () => {
        media.removeEventListener('change', onChange)
      }
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}
