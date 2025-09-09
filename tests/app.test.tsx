import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../src/ui/App'

vi.mock('../src/wikidata', async () => {
  return {
    searchPersons: vi.fn(),
    getPersons: vi.fn(),
  }
})

import { searchPersons, getPersons } from '../src/wikidata'

describe('App integration (AsyncSelect + add person)', () => {
  // use real timers; debounce is 500ms so tests wait ~600ms

  it('searches via debounce and adds a picked person', async () => {
    ;(searchPersons as unknown as any).mockResolvedValue([
      { id: 'Q42', label: 'Douglas Adams', description: 'writer' },
    ])
    ;(getPersons as unknown as any).mockResolvedValue([
      {
        id: 'Q42',
        label: 'Douglas Adams',
        birth: { year: 1952, month: 3, day: 11 },
        death: { year: 2001, month: 5, day: 11 },
      },
    ])

    render(<App />)

    // React-Select input is a combobox
    const combo = screen.getByRole('combobox')
    await userEvent.type(combo, 'doug')

    // wait for debounce (500ms)
    await new Promise((r) => setTimeout(r, 600))

    // Option should appear and be clickable
    const opt = await screen.findByText('Douglas Adams')
    await userEvent.click(opt)

    // After selection, a row for the person should be present
    const nameCells = await screen.findAllByText('Douglas Adams')
    expect(nameCells.length).toBeGreaterThan(0)

    // Table should include age/death columns text for some year
    expect(screen.getByText('生年')).toBeInTheDocument()
    expect(screen.getByText('没年')).toBeInTheDocument()
  })
})
