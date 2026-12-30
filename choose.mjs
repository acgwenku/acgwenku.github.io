// Produce one reading comparison per eligible, unordered pair. A stable identifier
// survives changes in book order, title, and glossary spellings.
const byId = (a, b) => (a.id < b.id ? -1 : a.id === b.id ? 0 : 1)
export const pairUrl = (a, b) => '/match/' + [a.id, b.id].sort().join('~') + '/'
export const chapterSize = (b) => b.words / b.chapters
const differs = (x, y) => Math.max(x, y) >= 1.5 * Math.min(x, y)
export function selectPairs(entries, terms, limit = 28) {
  const axes = new Map(terms.map((t) => [t.id, t.group]))
  const usable = entries.filter((b) => !b.catalogOnly && b.chapters > 1).sort(byId)
  const themes = new Map(),
    index = new Map()
  for (const b of usable) {
    const keys = b.keys.filter((k) => axes.get(k) !== 'length')
    themes.set(b, keys)
    for (const key of keys) {
      if (!index.has(key)) index.set(key, [])
      index.get(key).push(b)
    }
  }
  const candidates = []
  for (const a of usable) {
    const left = themes.get(a)
    if (left.length < 2) continue
    const common = new Map()
    for (const key of left) {
      for (const b of index.get(key)) {
        if (a.id >= b.id) continue
        if (!common.has(b)) common.set(b, [])
        common.get(b).push(key)
      }
    }
    for (const [b, shared] of common) {
      if (shared.length < 2 || !shared.some((k) => axes.get(k) !== axes.get(shared[0]))) continue
      const right = themes.get(b)
      if (left.length === shared.length && right.length === shared.length) continue
      if (a.done === b.done && !differs(a.words, b.words) && !differs(chapterSize(a), chapterSize(b)))
        continue
      shared.sort((x, y) => index.get(x).length - index.get(y).length || (x < y ? -1 : 1))
      // Two ubiquitous terms alone are a weak reason to suggest a second book.
      if (shared.length === 2 && index.get(shared[0]).length > usable.length / 4) continue
      const weight = shared.reduce((s, k) => s + Math.log(usable.length / index.get(k).length), 0)
      const score = Math.round(
        (10000 * weight) / (1 + (left.length + right.length - 2 * shared.length) * 0.12),
      )
      candidates.push({ a, b, shared, score })
    }
  }
  candidates.sort((u, v) => v.score - u.score || byId(u.a, v.a) || byId(u.b, v.b))
  const table = new Map(entries.map((b) => [b, []])),
    pairs = []
  for (const p of candidates) {
    const { a, b } = p
    if (table.get(a).length >= limit || table.get(b).length >= limit) continue
    table.get(a).push(p)
    table.get(b).push(p)
    pairs.push(p)
  }
  return { pairs, table, index, themes }
}
