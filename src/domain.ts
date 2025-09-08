import type { DateParts, Person } from './types'

export type Cell =
  | { kind: 'unborn' }
  | { kind: 'alive'; age: number }
  | { kind: 'dead'; yearsSince: number; ageAtDeath: number }

export function parseWikidataTime(time: string | undefined | null): DateParts | null {
  if (!time) return null
  // Wikidata time format example: "+1951-06-23T00:00:00Z" or "-0043-00-00T00:00:00Z" (BCE)
  const m = time.match(/^([+\-])?(\d{1,16})-(\d{2})-(\d{2})T/)
  if (!m) return null
  const sign = m[1] === '-' ? -1 : 1
  const year = sign * Number(m[2])
  const month = Number(m[3])
  const day = Number(m[4])
  return { year, month, day }
}

export function ageAtEndOfYear(birth: DateParts, year: number): number {
  // 年末（その年の12/31 23:59）時点の満年齢。
  // 月日が不明な場合（null/undefined）は、誕生日がその年内に到来したと仮定（12/31）し age = year - birth.year とする。
  if (!birth.month || !birth.day) return year - birth.year
  return year - birth.year
}

export function ageAtDate(birth: DateParts, date: DateParts): number {
  // 死亡日時点など、日付ベースの満年齢計算。
  if (!birth.month || !birth.day || !date.month || !date.day) {
    // 月日が欠ける場合は年差のみ（上限寄りの推定）。
    return date.year - birth.year
  }
  let age = date.year - birth.year
  const beforeBirthday =
    date.month < birth.month || (date.month === birth.month && (date.day as number) < (birth.day as number))
  if (beforeBirthday) age -= 1
  return age
}

export function cellFor(person: Person, year: number): Cell {
  const b = person.birth
  const d = person.death ?? null
  if (!b) return { kind: 'unborn' }
  if (year < b.year) return { kind: 'unborn' }
  if (d && year >= d.year) {
    const yearsSince = year - d.year
    const ageAtDeath = ageAtDate(b, d)
    return { kind: 'dead', yearsSince, ageAtDeath }
  }
  return { kind: 'alive', age: ageAtEndOfYear(b, year) }
}

export function formatCell(cell: Cell): string {
  switch (cell.kind) {
    case 'unborn':
      return '未誕生'
    case 'alive':
      return `${cell.age}歳`
    case 'dead':
      // 享年は没年の列でのみ表示する仕様。
      return `没後${cell.yearsSince}年`
  }
}

export function yearString(d?: DateParts | null): string {
  return d && Number.isFinite(d.year) ? String(d.year) : '—'
}
