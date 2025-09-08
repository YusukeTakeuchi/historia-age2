import type { Person } from './types'

export type AppState = {
  years: number[]
  persons: Person[]
}

export const state: AppState = {
  years: [],
  persons: [],
}

export function setYearsFromInput(input: string) {
  const ys = input
    .split(/[,\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0)
  state.years = Array.from(new Set(ys)).sort((a, b) => a - b)
}

export function addPersons(newOnes: Person[]) {
  const byId = new Map(state.persons.map((p) => [p.id, p]))
  for (const p of newOnes) byId.set(p.id, p)
  state.persons = Array.from(byId.values())
}

