import { describe, it, expect } from 'vitest'
import { parseWikidataTime, ageAtDate, cellFor, type Cell } from '../src/domain'
import type { Person, DateParts } from '../src/types'

function dp(year: number, month?: number | null, day?: number | null): DateParts {
  return { year, month: month ?? null, day: day ?? null }
}

describe('parseWikidataTime', () => {
  it('parses CE date with sign', () => {
    expect(parseWikidataTime('+1951-06-23T00:00:00Z')).toEqual({ year: 1951, month: 6, day: 23 })
  })
  it('parses BCE date (negative sign)', () => {
    expect(parseWikidataTime('-0043-03-15T00:00:00Z')).toEqual({ year: -43, month: 3, day: 15 })
  })
  it('returns null on invalid', () => {
    expect(parseWikidataTime('foo')).toBeNull()
  })
})

describe('ageAtDate', () => {
  it('computes age with month/day comparison', () => {
    const b = dp(1950, 6, 10)
    expect(ageAtDate(b, dp(2000, 6, 9))).toBe(49)
    expect(ageAtDate(b, dp(2000, 6, 10))).toBe(50)
  })
  it('handles missing month/day conservatively (year diff)', () => {
    const b = dp(1950)
    expect(ageAtDate(b, dp(2000))).toBe(50)
  })
  it('handles BCE to CE spans', () => {
    const b = dp(-43, 3, 15)
    const d = dp(-40, 3, 14)
    expect(ageAtDate(b, d)).toBe(2)
  })
})

describe('cellFor', () => {
  const base: Person = { id: 'QX', label: 'Test' }
  it('unborn if before birth year', () => {
    const p: Person = { ...base, birth: dp(2000, 1, 1) }
    expect(cellFor(p, 1999)).toEqual({ kind: 'unborn' })
  })
  it('alive before death year', () => {
    const p: Person = { ...base, birth: dp(2000, 1, 1) }
    const c = cellFor(p, 2024)
    expect(c.kind).toBe('alive')
    if (c.kind === 'alive') expect(c.age).toBe(24)
  })
  it('dead at/after death year with yearsSince and ageAtDeath', () => {
    const p: Person = { ...base, birth: dp(1950, 6, 10), death: dp(2000, 5, 1) }
    let c: Cell = cellFor(p, 2000)
    expect(c.kind).toBe('dead')
    if (c.kind === 'dead') {
      expect(c.yearsSince).toBe(0)
      expect(c.ageAtDeath).toBe(49)
    }
    c = cellFor(p, 2005)
    if (c.kind === 'dead') expect(c.yearsSince).toBe(5)
  })
})

