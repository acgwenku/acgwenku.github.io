export function normalize(s) {
  return s
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[\s‐‑–—\-_./·]+/gu, '')
}
export function matches(words, query) {
  const keys = words.split('|').map(normalize)
  const chunks = query
    .trim()
    .split(/[、，,｜|]+/u)
    .map(normalize)
    .filter(Boolean)
  return !chunks.length || chunks.some((q) => keys.some((k) => k.includes(q)))
}

// Multiple words mean all conditions must be met. A spelling can match a field or the label it resolves to.
export function filterBooks(
  rows,
  dictionary,
  { query = '', topic = '', state = '', lengthBand = '', order = 'index' } = {},
) {
  const needles = query
    .split(/[\s,，、|｜]+/u)
    .map(normalize)
    .filter(Boolean)
    .map((q) => ({
      q,
      keys: new Set(dictionary.filter(([, aliases]) => aliases.includes(q)).map(([key]) => key)),
    }))
  const hits = rows.filter((r) => {
    if (topic && !r.terms.includes(topic)) return false
    if (state !== '' && r.done !== state) return false
    if (lengthBand === 'brief' && r.words >= 50000) return false
    if (lengthBand === 'middle' && (r.words < 50000 || r.words >= 300000)) return false
    if (lengthBand === 'long' && r.words < 300000) return false
    return needles.every(({ q, keys }) => r.key.includes(q) || r.terms.some((k) => keys.has(k)))
  })
  if (order === 'small') hits.sort((x, y) => x.words - y.words)
  if (order === 'large') hits.sort((x, y) => y.words - x.words)
  if (order === 'chapters') hits.sort((x, y) => y.chapters - x.chapters)
  return hits
}

// Use raw totals throughout. Only round up when a partial reading session is needed.
export function readingPlan(a, b, speed, minutes) {
  if (![speed, minutes].every((x) => Number.isFinite(x) && x > 0)) throw RangeError('Invalid pace')
  return [a, b].map(({ words, chapters }) => {
    const days = Math.ceil(words / (minutes * speed))
    const perChapter = words / (chapters * speed)
    const duration =
      perChapter < 1 ? '不到 1 分钟' : '约 ' + Math.round(perChapter).toLocaleString('zh-Hans') + ' 分钟'
    const full = Math.floor((minutes * speed * chapters) / words)
    const text =
      '平均每章' +
      duration +
      '，' +
      (days === 1
        ? '一天内可读完当前篇幅。'
        : full
          ? '每天约能读完 ' + full.toLocaleString('zh-Hans') + ' 个平均长度的章节。'
          : '按此速度，平均读完一章要分 ' + Math.ceil(words / (chapters * speed * minutes)) + ' 天。')
    return { days, text }
  })
}
