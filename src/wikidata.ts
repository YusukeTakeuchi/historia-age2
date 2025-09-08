// Wikidata API wrapper using wikibase-sdk
// Note: Requires `wikibase-sdk` dependency and network access at runtime.

import { WBK, type EntityId } from 'wikibase-sdk'
import type { Person, DateParts } from './types'
import { parseWikidataTime } from './domain'

const wbk = WBK({ instance: 'https://www.wikidata.org' })

export type Suggestion = { id: string; label: string; description?: string }

export async function searchPersons(query: string, limit = 20, language = 'ja'): Promise<Suggestion[]> {
  // First, search items by label (type=item). Then filter to humans (P31=Q5).
  const url = wbk.searchEntities({ search: query, limit, language, type: 'item' })
  const res = await fetch(url)
  if (!res.ok) throw new Error(`Search failed: ${res.status}`)
  const data = await res.json()
  const hits: { id: string }[] = data.search ?? []
  const ids = hits.map((h) => h.id)
  if (!ids.length) return []

  const entUrl = wbk.getEntities({
    ids: ids as unknown as EntityId[],
    languages: [language, 'en'],
    props: ['claims', 'labels', 'descriptions'],
  })
  const eRes = await fetch(entUrl)
  if (!eRes.ok) throw new Error(`getEntities failed: ${eRes.status}`)
  const eData = await eRes.json()
  const entities = eData.entities || {}

  const isHuman = (e: any) => {
    const claims = e?.claims?.['P31'] as any[] | undefined
    if (!claims) return false
    return claims.some((c) => c?.mainsnak?.datavalue?.value?.id === 'Q5')
  }

  const out: Suggestion[] = []
  for (const id of ids) {
    const e = entities[id]
    if (!e) continue
    if (!isHuman(e)) continue
    const label = e.labels?.[language]?.value ?? e.labels?.['en']?.value ?? id
    const description = e.descriptions?.[language]?.value ?? e.descriptions?.['en']?.value
    out.push({ id, label, description })
  }
  return out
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
