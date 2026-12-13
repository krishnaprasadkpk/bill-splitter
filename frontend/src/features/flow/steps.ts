import type { SplitMode } from '@/features/bill/billTypes'

export type StepId = 'bill' | 'people' | 'items' | 'split'

export interface Step {
  id: StepId
  label: string
  path: string
}

export const PATHS = {
  home: '/',
  bill: '/split/bill',
  people: '/split/people',
  items: '/split/items',
  summary: '/split/summary',
  settle: '/split/settle',
} as const

/** Equal splits skip the items step; custom splits use it to enter each person's amount. */
export function stepsFor(mode: SplitMode): Step[] {
  return [
    { id: 'bill', label: 'Bill', path: PATHS.bill },
    { id: 'people', label: 'People', path: PATHS.people },
    ...(mode === 'equal'
      ? []
      : [
          {
            id: 'items' as const,
            label: mode === 'itemized' ? 'Items' : 'Amounts',
            path: PATHS.items,
          },
        ]),
    { id: 'split', label: 'Split & settle', path: PATHS.summary },
  ]
}

export function nextPath(mode: SplitMode, current: StepId): string {
  const steps = stepsFor(mode)
  const index = steps.findIndex((step) => step.id === current)
  return steps[index + 1]?.path ?? PATHS.summary
}

export function previousPath(mode: SplitMode, current: StepId): string {
  const steps = stepsFor(mode)
  const index = steps.findIndex((step) => step.id === current)
  return index > 0 ? (steps[index - 1]?.path ?? PATHS.home) : PATHS.home
}
