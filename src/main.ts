import { searchPersons, getPersons, type Suggestion } from './wikidata'
import { state, setYearsFromInput, addPersons } from './state'
import { cellFor, formatCell, yearString } from './domain'

const yearsInput = document.getElementById('years-input') as HTMLInputElement
const yearsApply = document.getElementById('years-apply') as HTMLButtonElement
const yearsPills = document.getElementById('years-pills') as HTMLSpanElement
const personInput = document.getElementById('person-input') as HTMLInputElement
const suggestions = document.getElementById('suggestions') as HTMLDivElement
const selected = document.getElementById('selected') as HTMLDivElement
const results = document.getElementById('results') as HTMLDivElement

function render() {
  renderYearsPills()
  renderSelected()
  renderResults()
}

function renderYearsPills() {
  yearsPills.innerHTML = state.years.map((y) => `<span class="pill">${y}</span>`).join('')
}

function renderSelected() {
  selected.textContent = state.persons.length ? `${state.persons.length} 人物が選択されています` : ''
}

function renderResults() {
  if (!state.years.length || !state.persons.length) {
    results.innerHTML = '<div class="muted">年と人物を入力してください</div>'
    return
  }
  const head = `<thead><tr><th>人物\\年</th><th>生年</th><th>没年</th>${state.years
    .map((y) => `<th>${y}</th>`)
    .join('')}</tr></thead>`
  const bodyRows = state.persons
    .map((p) => {
      const tds = state.years
        .map((y) => {
          const c = cellFor(p, y)
          return `<td>${formatCell(c)}</td>`
        })
        .join('')
      const birth = yearString(p.birth)
      const death = yearString(p.death)
      return `<tr><th>${escapeHtml(p.label)}</th><td>${birth}</td><td>${death}</td>${tds}</tr>`
    })
    .join('')
  results.innerHTML = `<table>${head}<tbody>${bodyRows}</tbody></table>`
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string))
}

yearsApply.addEventListener('click', () => {
  setYearsFromInput(yearsInput.value)
  render()
})

// Suggest search with debounce
let searchTimer: number | undefined
personInput.addEventListener('input', () => {
  const q = personInput.value.trim()
  window.clearTimeout(searchTimer)
  if (!q) {
    suggestions.innerHTML = ''
    return
  }
  searchTimer = window.setTimeout(async () => {
    try {
      suggestions.innerHTML = '<span class="muted">検索中…</span>'
      const items = await searchPersons(q)
      suggestions.innerHTML = renderSuggestions(items)
      bindSuggestionClicks(items)
    } catch (e) {
      suggestions.innerHTML = `<span class="muted">検索失敗: ${(e as Error).message}</span>`
    }
  }, 200)
})

function renderSuggestions(items: Suggestion[]): string {
  if (!items.length) return '<span class="muted">候補なし</span>'
  const list = items
    .map((s, i) => `<div data-idx="${i}" style="cursor:pointer; padding:4px 0;">${escapeHtml(s.label)} <span class="muted small">${
      s.description || ''
    }</span></div>`)
    .join('')
  return list
}

function bindSuggestionClicks(items: Suggestion[]) {
  const nodes = Array.from(suggestions.querySelectorAll('[data-idx]')) as HTMLDivElement[]
  nodes.forEach((node) => {
    node.addEventListener('click', async () => {
      const idx = Number(node.dataset.idx)
      const picked = items[idx]
      suggestions.innerHTML = '<span class="muted">取得中…</span>'
      try {
        const [person] = await getPersons([picked.id])
        if (person) addPersons([person])
        suggestions.innerHTML = ''
        personInput.value = ''
        render()
      } catch (e) {
        suggestions.innerHTML = `<span class=muted>取得失敗: ${(e as Error).message}</span>`
      }
    })
  })
}

render()
