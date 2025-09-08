// Wikidata API wrapper using wikibase-sdk
// Note: Requires `wikibase-sdk` dependency and network access at runtime.

import { WBK, type EntityId } from 'wikibase-sdk'
import type { Person, DateParts } from './types'
import { parseWikidataTime } from './domain'

const wbk = WBK({ instance: 'https://www.wikidata.org', sparqlEndpoint: 'https://query.wikidata.org/sparql' })

export type Suggestion = { id: string; label: string; description?: string }

export async function searchPersons(query: string, limit = 20, language = 'ja'): Promise<Suggestion[]> {
  if (!query.trim()) return []
  const lit = sparqlLiteral(query.trim())
  const langs = `${language},en`
  const sparql = `
SELECT ?item ?itemLabel ?itemDescription ?num WHERE {
  SERVICE wikibase:mwapi {
    bd:serviceParam wikibase:api "EntitySearch" .
    bd:serviceParam wikibase:endpoint "www.wikidata.org" .
    bd:serviceParam mwapi:search ${lit} .
    bd:serviceParam mwapi:language "${language}" .
    ?item wikibase:apiOutputItem mwapi:item .
    ?num wikibase:apiOrdinal true .
  }
  ?item wdt:P31 wd:Q5 .
  SERVICE wikibase:label { bd:serviceParam wikibase:language "${langs}". }
}
ORDER BY ?num
LIMIT ${limit}
`
  const url = wbk.sparqlQuery(sparql)
  const res = await fetch(url)
  if (!res.ok) throw new Error(`SPARQL search failed: ${res.status}`)
  const data = await res.json()
  const bindings: any[] = data?.results?.bindings ?? []
  return bindings.map((b) => {
    const uri: string = b.item?.value
    const id = uri?.split('/').pop() || ''
    const label: string = b.itemLabel?.value || id
    const description: string | undefined = b.itemDescription?.value
    return { id, label, description }
  })
}

function sparqlLiteral(s: string): string {
  // Use JSON stringification to escape quotes/backslashes safely for SPARQL string literal
  return JSON.stringify(s)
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
