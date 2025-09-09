import { useMemo, useState } from 'react'
import AsyncSelect from 'react-select/async'
import type { Person } from '../types'
import { searchPersons, getPersons, type Suggestion } from '../wikidata'
import { Results } from './Results'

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
      <details className="help" open>
        <summary>使い方</summary>
        <div className="small">
          <ul>
            <li>年はカンマ区切りで複数入力できます。Enter または「反映」で適用。負の年（例: -43）は紀元前44年を意味します。</li>
            <li>人物は検索して候補から選択します。Wikidata の人物（人間）のみが対象です。</li>
            <li>表は 行=人物 / 列=年 です。生年・没年の列を含み、没年にのみ「（享年N）」が表示されます。</li>
            <li>セルの色で状態を示します（下の凡例）。スマホでは横にスクロールできます。</li>
            <li>「編集モード」をオンにすると、人物の削除・並び替えができます。</li>
          </ul>
          <div className="legend">
            <span className="legend-item"><span className="swatch unborn"/> 未誕生</span>
            <span className="legend-item"><span className="swatch alive"/> 生存</span>
            <span className="legend-item"><span className="swatch dead"/> 没後</span>
          </div>
        </div>
      </details>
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
        <div style={{ width: 'min(400px, 100%)' }}>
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
