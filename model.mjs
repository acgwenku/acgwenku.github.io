function normalize(s) {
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
