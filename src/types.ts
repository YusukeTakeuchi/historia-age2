export type DateParts = {
  year: number
  month?: number | null
  day?: number | null
}

export type Person = {
  id: string // Wikidata QID
  label: string
  description?: string
  birth?: DateParts | null
  death?: DateParts | null
}

