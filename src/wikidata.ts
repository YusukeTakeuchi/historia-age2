// Wikidata API wrapper using wikibase-sdk
// Note: Requires `wikibase-sdk` dependency and network access at runtime.

import { WBK, type EntityId } from 'wikibase-sdk'
import type { Person, DateParts } from './types'
import { parseWikidataTime } from './domain'

const wbk = WBK({ instance: 'https://www.wikidata.org' })

export type Suggestion = { id: string; label: string; description?: string }

export async function searchPersons(query: string, limit = 20, language = 'ja'): Promise<Suggestion[]> {
  const url = wbk.searchEntities({ search: query, limit, language })
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Search failed: ${res.status}`)
  const data = await res.json()
  // data.search: [{ id, label, description }]
  return (data.search ?? []).map((s: any) => ({ id: s.id, label: s.label, description: s.description }))
}

export async function getPersons(ids: string[], language = 'ja'): Promise<Person[]> {
  if (ids.length === 0) return []
  const url = wbk.getEntities({ ids: ids as unknown as EntityId[], languages: [language, 'en'], props: ['claims', 'labels', 'descriptions'] })
  const res = await fetch(url)
  if (!res.ok) throw new Error(`getEntities failed: ${res.status}`)
  const data = await res.json()
  const entities = data.entities || {}

  const persons: Person[] = []
  for (const id of ids) {
    const e = entities[id]
    if (!e) continue
    const label = e.labels?.[language]?.value ?? e.labels?.['en']?.value ?? id
    const description = e.descriptions?.[language]?.value ?? e.descriptions?.['en']?.value
    const birth = findDateClaim(e, 'P569')
    const death = findDateClaim(e, 'P570')
    persons.push({ id, label, description, birth, death })
  }
  return persons
}

function findDateClaim(entity: any, pid: 'P569' | 'P570'): DateParts | null {
  const claim = entity.claims?.[pid]?.[0]
  const time: string | undefined = claim?.mainsnak?.datavalue?.value?.time
  return parseWikidataTime(time)
}
