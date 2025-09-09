import type { Person } from '../types'
import { cellFor, formatCell, yearString, type Cell } from '../domain'

export function Results({ years, people, opMode, onRemove, onMoveUp, onMoveDown }: { years: number[]; people: Person[]; opMode?: boolean; onRemove?: (id: string) => void; onMoveUp?: (id: string) => void; onMoveDown?: (id: string) => void }) {
  if (!years.length || !people.length) return <div className="muted">年と人物を入力してください</div>
  const canCtrl = Boolean(opMode && onRemove && onMoveUp && onMoveDown)
  return (
    <div className="table-wrap">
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
              {canCtrl && (
                <div className="controls small">
                  <button className="btn-icon" title="上へ" onClick={() => onMoveUp!(p.id)} disabled={i === 0}>↑</button>
                  <button className="btn-icon" title="下へ" onClick={() => onMoveDown!(p.id)} disabled={i === people.length - 1}>↓</button>
                  <button className="btn-icon" title="削除" onClick={() => onRemove!(p.id)}>削除</button>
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
    </div>
  )
}

function formatDeath(p: Person): string {
  if (!p.death) return '—'
  const y = yearString(p.death)
  if (p.birth) {
    // 享年は没年列のみのポリシーなのでここで付与
    const ageAtDeath = (() => {
      const b = p.birth!
      const d = p.death!
      // inline ageAtDate to avoid circular import in some bundlers
      if (!b.month || !b.day || !d.month || !d.day) return d.year - b.year
      let age = d.year - b.year
      const beforeBirthday = d.month < b.month || (d.month === b.month && (d.day as number) < (b.day as number))
      if (beforeBirthday) age -= 1
      return age
    })()
    return `${y}（享年${ageAtDeath}）`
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
