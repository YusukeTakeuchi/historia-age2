import { useMemo, useState } from 'react'
import AsyncSelect from 'react-select/async'
import type { Person } from '../types'
import { searchPersons, getPersons, type Suggestion } from '../wikidata'
import { cellFor, formatCell, yearString, ageAtDate, type Cell } from '../domain'

function parseYears(input: string): number[] {
  const ys = input
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => Number(s))
    .filter((n) => Number.isFinite(n))
  return Array.from(new Set(ys)).sort((a, b) => a - b)
}

export function App() {
  const defaultYears = '1980, 2000, 2024'
  const [yearsInput, setYearsInput] = useState(defaultYears)
  const [years, setYears] = useState<number[]>(() => parseYears(defaultYears))
  const [people, setPeople] = useState<Person[]>([])
  const [opMode, setOpMode] = useState(false)

  // react-select does async loading; no manual suggestion state needed

  const pills = useMemo(() => years.map((y) => (
    <span key={y} className="pill">{y}</span>
  )), [years])

  async function addBySuggestion(s: Suggestion) {
    const [p] = await getPersons([s.id])
    if (p) {
      setPeople((prev) => {
        const map = new Map(prev.map((x) => [x.id, x]))
        map.set(p.id, p)
        return Array.from(map.values())
      })
    }
  }

  type Option = { value: string; label: string; description?: string }
  const loadOptionsRaw = async (inputValue: string): Promise<Option[]> => {
    if (!inputValue) return []
    const items = await searchPersons(inputValue)
    return items.map((s) => ({ value: s.id, label: s.label, description: s.description }))
  }

  const loadOptions = useMemo(() => {
    let t: ReturnType<typeof setTimeout> | undefined
    let pendingReject: ((reason?: any) => void) | null = null
    return (inputValue: string) => {
      if (t) clearTimeout(t)
      if (pendingReject) {
        pendingReject(new Error('debounced'))
        pendingReject = null
      }
      return new Promise<Option[]>((resolve, reject) => {
        pendingReject = reject
        t = setTimeout(() => {
          pendingReject = null
          loadOptionsRaw(inputValue).then(resolve, reject)
        }, 500)
      })
    }
  }, [])

  function removePerson(id: string) {
    setPeople((prev) => prev.filter((p) => p.id !== id))
  }

  function moveUp(id: string) {
    setPeople((prev) => {
      const idx = prev.findIndex((p) => p.id === id)
      if (idx <= 0) return prev
      const next = prev.slice()
      const [item] = next.splice(idx, 1)
      next.splice(idx - 1, 0, item)
      return next
    })
  }

  function moveDown(id: string) {
    setPeople((prev) => {
      const idx = prev.findIndex((p) => p.id === id)
      if (idx === -1 || idx >= prev.length - 1) return prev
      const next = prev.slice()
      const [item] = next.splice(idx, 1)
      next.splice(idx + 1, 0, item)
      return next
    })
  }

  return (
    <div>
      <div className="row">
        <label>年（カンマ区切り）</label>
        <input
          value={yearsInput}
          onChange={(e) => setYearsInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              setYears(parseYears(yearsInput))
              e.preventDefault()
            }
          }}
          size={40}
          placeholder="例: 1980, 2000, 2024, -43 (BCE 44)"
        />
        <button onClick={() => setYears(parseYears(yearsInput))}>反映</button>
        <span id="years-pills">{pills}</span>
      </div>

      <div className="row" style={{ alignItems: 'flex-start' }}>
        <label style={{ marginTop: 6 }}>人物検索</label>
        <div style={{ width: 400 }}>
          <AsyncSelect
            cacheOptions
            defaultOptions={false}
            loadOptions={loadOptions}
            placeholder="名前を入力"
            noOptionsMessage={() => '候補なし'}
            loadingMessage={() => '検索中…'}
            onChange={(opt) => {
              const o = opt as Option | null
              if (o) addBySuggestion({ id: o.value, label: o.label, description: o.description })
            }}
            formatOptionLabel={(opt: Option) => (
              <div>
                {opt.label} <span className="muted small">{opt.description || ''}</span>
              </div>
            )}
            styles={{
              menu: (base) => ({ ...base, zIndex: 10 }),
            }}
          />
        </div>
      </div>

      <div className="row">
        <label>編集モード</label>
        <input
          id="opmode"
          type="checkbox"
          checked={opMode}
          onChange={(e) => setOpMode(e.target.checked)}
        />
      </div>

      <div className="small muted">{people.length ? `${people.length} 人物が選択されています` : ''}</div>

      <Results years={years} people={people} opMode={opMode} onRemove={removePerson} onMoveUp={moveUp} onMoveDown={moveDown} />
    </div>
  )
}

function Results({ years, people, opMode, onRemove, onMoveUp, onMoveDown }: { years: number[]; people: Person[]; opMode: boolean; onRemove: (id: string) => void; onMoveUp: (id: string) => void; onMoveDown: (id: string) => void }) {
  if (!years.length || !people.length) return <div className="muted">年と人物を入力してください</div>
  return (
    <table>
      <thead>
        <tr>
          <th>人物\年</th>
          <th className="th-birth">生年</th>
          <th className="th-death">没年</th>
          {years.map((y) => (
            <th key={y}>{y}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {people.map((p, i) => (
          <tr key={p.id}>
            <th>
              <div>{p.label}</div>
              {opMode && (
                <div className="controls small">
                  <button className="btn-icon" title="上へ" onClick={() => onMoveUp(p.id)} disabled={i === 0}>↑</button>
                  <button className="btn-icon" title="下へ" onClick={() => onMoveDown(p.id)} disabled={i === people.length - 1}>↓</button>
                  <button className="btn-icon" title="削除" onClick={() => onRemove(p.id)}>削除</button>
                </div>
              )}
            </th>
            <td>{yearString(p.birth)}</td>
            <td>{formatDeath(p)}</td>
            {years.map((y) => {
              const c = cellFor(p, y)
              return (
                <td key={y} className={cellClass(c)}>
                  {formatCell(c)}
                </td>
              )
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

function cellClass(cell: Cell): string {
  switch (cell.kind) {
    case 'unborn':
      return 'cell-unborn'
    case 'alive':
      return 'cell-alive'
    case 'dead':
      return 'cell-dead'
  }
}
