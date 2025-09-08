import { useEffect, useMemo, useState } from 'react'
import type { Person } from '../types'
import { searchPersons, getPersons, type Suggestion } from '../wikidata'
import { cellFor, formatCell, yearString, ageAtDate } from '../domain'

function parseYears(input: string): number[] {
  const ys = input
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n) && n > 0)
  return Array.from(new Set(ys)).sort((a, b) => a - b)
}

export function App() {
  const [yearsInput, setYearsInput] = useState('1980, 2000, 2024')
  const [years, setYears] = useState<number[]>([])
  const [people, setPeople] = useState<Person[]>([])

  // suggestions
  const [q, setQ] = useState('')
  const [suggests, setSuggests] = useState<Suggestion[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pills = useMemo(() => years.map((y) => (
    <span key={y} className="pill">{y}</span>
  )), [years])

  useEffect(() => {
    const h = setTimeout(async () => {
      if (!q) { setSuggests([]); setError(null); return }
      try {
        setLoading(true)
        const items = await searchPersons(q)
        setSuggests(items)
        setError(null)
      } catch (e) {
        setError((e as Error).message)
      } finally {
        setLoading(false)
      }
    }, 200)
    return () => clearTimeout(h)
  }, [q])

  async function addBySuggestion(s: Suggestion) {
    try {
      setLoading(true)
      const [p] = await getPersons([s.id])
      if (p) {
        setPeople((prev) => {
          const map = new Map(prev.map((x) => [x.id, x]))
          map.set(p.id, p)
          return Array.from(map.values())
        })
      }
      setQ('')
      setSuggests([])
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1>年齢タイムライン</h1>
      <div className="row">
        <label>年（カンマ区切り）</label>
        <input value={yearsInput} onChange={(e) => setYearsInput(e.target.value)} size={40} placeholder="1980, 2000, 2024" />
        <button onClick={() => setYears(parseYears(yearsInput))}>反映</button>
        <span id="years-pills">{pills}</span>
      </div>

      <div className="row">
        <label>人物検索</label>
        <input value={q} onChange={(e) => setQ(e.target.value)} size={40} placeholder="名前を入力" />
        <div className="small" style={{ minWidth: 240 }}>
          {loading && <span className="muted">検索中…</span>}
          {!loading && error && <span className="muted">検索失敗: {error}</span>}
          {!loading && !error && suggests.map((s) => (
            <div key={s.id} onClick={() => addBySuggestion(s)} style={{ cursor: 'pointer', padding: '4px 0' }}>
              {s.label} <span className="muted small">{s.description || ''}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="small muted">{people.length ? `${people.length} 人物が選択されています` : ''}</div>

      <Results years={years} people={people} />
    </div>
  )
}

function Results({ years, people }: { years: number[]; people: Person[] }) {
  if (!years.length || !people.length) return <div className="muted">年と人物を入力してください</div>
  return (
    <table>
      <thead>
        <tr>
          <th>人物\年</th>
          <th>生年</th>
          <th>没年</th>
          {years.map((y) => (
            <th key={y}>{y}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {people.map((p) => (
          <tr key={p.id}>
            <th>{p.label}</th>
            <td>{yearString(p.birth)}</td>
            <td>{formatDeath(p)}</td>
            {years.map((y) => {
              const c = cellFor(p, y)
              return <td key={y}>{formatCell(c)}</td>
            })}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function formatDeath(p: Person): string {
  if (!p.death) return '—'
  const y = yearString(p.death)
  if (p.birth) {
    const a = ageAtDate(p.birth, p.death)
    return `${y}（享年${a}）`
  }
  return y
}
