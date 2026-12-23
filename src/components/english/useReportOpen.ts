import { useEffect } from 'react'

export type OnOpen = (id: string) => void

/** Tells the page which exercise is on screen ('' = the built-in one), so it can keep it in the address. `undefined`: say nothing. */
export function useReportOpen(id: string | undefined, onOpen?: OnOpen) {
  useEffect(() => {
    if (id !== undefined) onOpen?.(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when another exercise is opened
  }, [id])
}
