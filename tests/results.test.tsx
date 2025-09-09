import { describe, it, expect, vi } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import { Results } from '../src/ui/Results'
import type { Person } from '../src/types'

const person: Person = {
  id: 'Q1',
  label: 'テスト人物',
  birth: { year: 1950, month: 6, day: 10 },
  death: { year: 2000, month: 5, day: 1 },
}

describe('Results component', () => {
  it('renders header with colored birth/death', () => {
    render(<Results years={[1990, 1999, 2000, 2005]} people={[person]} />)
    const birthTh = screen.getByText('生年')
    const deathTh = screen.getByText('没年')
    expect(birthTh).toHaveClass('th-birth')
    expect(deathTh).toHaveClass('th-death')
  })

  it('shows death year with 享年 in death column', () => {
    render(<Results years={[2000]} people={[person]} />)
    expect(screen.getByText('2000（享年49）')).toBeInTheDocument()
  })

  it('applies cell classes for unborn/alive/dead', () => {
    render(<Results years={[1990, 1999, 2000, 2005]} people={[person]} />)
    const row = screen.getByText('テスト人物').closest('tr')!
    const cells = within(row).getAllByRole('cell')
    // order: birth, death, ...years cells
    const yearCells = cells.slice(2)
    expect(yearCells[0]).toHaveClass('cell-alive') // 1990
    expect(yearCells[1]).toHaveClass('cell-alive') // 1999
    expect(yearCells[2]).toHaveClass('cell-dead') // 2000 (dead in that year)
    expect(yearCells[3]).toHaveClass('cell-dead') // 2005
  })

  it('shows controls only when opMode=true and callbacks provided', async () => {
    const onRemove = vi.fn()
    const onUp = vi.fn()
    const onDown = vi.fn()
    const { rerender } = render(<Results years={[1990]} people={[person]} />)
    expect(screen.queryByTitle('削除')).toBeNull()
    rerender(<Results years={[1990]} people={[person]} opMode onRemove={onRemove} onMoveUp={onUp} onMoveDown={onDown} />)
    const del = screen.getByTitle('削除')
    expect(del).toBeInTheDocument()
  })
})

