import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { matches, filterBooks } from './model.mjs'
const read = (file) => readFileSync(file, 'utf8')
const { groups, terms, pairs, examples } = JSON.parse(read('library.json'))
const books = JSON.parse(read('books.json'))
const base = 'https://acgwenku.github.io',
  v2 = 'https://www.v2dao.com'
const readPage = (url) => read('public' + url + 'index.html')
const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1])
const pages = [...read('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => {
  assert.ok(m[1].startsWith(base + '/'))
  return m[1].slice(base.length)
})
const unique = (arr) => assert.equal(new Set(arr).size, arr.length)
test('directory has real records and all references resolve', () => {
  const ids = terms.map((t) => t.id)
  unique(ids)
  unique(terms.map((t) => t.name))
  unique(examples.map((b) => b.id))
  unique(pairs.map((p) => [...p.keys].sort().join()))
  for (const g of groups) assert.ok(terms.some((t) => t.group === g.id))
  for (const t of terms) {
    assert.ok(groups.some((g) => g.id === t.group))
    assert.ok(t.entries.length && t.aliases.length && t.def && t.tip)
    assert.ok(
      t.related.every((k) => ids.includes(k) && k !== t.id),
      t.name,
    )
    for (const entry of t.entries) {
      assert.ok(['categories', 'tags'].includes(entry.kind))
      assert.ok(Number.isInteger(entry.count) && entry.count > 0)
      assert.ok([t.name, ...t.aliases].some((a) => a.toLowerCase() === entry.label.toLowerCase()))
    }
    const dom = readPage('/term/' + t.id + '/')
    const data = JSON.parse(dom.match(/application\/ld\+json">(.+?)<\/script>/)[1])
    assert.equal(data.name, t.name)
    assert.equal(data.description, t.def)
    for (const alias of t.aliases) assert.ok(dom.includes(alias), alias)
  }
  for (const p of pairs) {
    assert.equal(p.keys.length, 2)
    unique(p.keys)
    assert.ok(p.keys.every((k) => ids.includes(k)))
  }
  for (const b of examples) {
    assert.match(b.id, /^[a-zA-Z0-9_-]+$/)
    assert.deepEqual(new Set([...b.categories, ...b.tags]), new Set(b.terms))
    assert.ok(b.terms.length >= 2 && b.note)
    assert.ok(b.terms.every((k) => ids.includes(k)))
  }
})
test('local lookup supports variants and comma-separated alternatives', () => {
  for (const [q, id] of [
    ['１８ｘ', 'r18'],
    ['R‐18', 'r18'],
    ['r-18g', 'ratingg'],
    ['Netorare', 'ntr'],
    ['純愛', 'love'],
    ['s/m', 'sm'],
    ['女强', 'agency'],
    ['1V1', 'one'],
    ['BDSM', 'bdsm'],
    ['NTL，人妻', 'wife'],
  ]) {
    const t = terms.find((t) => t.id === id)
    assert.ok(matches([t.name, ...t.aliases].join('|'), q), q)
  }
  assert.ok(!matches('NTL|寝取り', 'ntr'))
  assert.ok(!matches('R18', 'xss'))
  assert.ok(matches('h', ''))
})
test('all canonical pages are discoverable from the home page without scripts', () => {
  unique(pages)
  assert.equal(pages.length, 5 + terms.length + groups.length + pairs.length + books.length)
  const pending = new Set(['/']),
    titles = [],
    descs = []
  for (const path of pending) {
    assert.ok(pages.includes(path), path)
    const body = readPage(path)
    assert.ok(body.includes('rel="canonical" href="' + base + path + '"'))
    titles.push(body.match(/<title>([^<]+)<\/title>/)[1])
    descs.push(body.match(/name="description" content="([^"]+)"/)[1])
    const visible = body.replaceAll(/<template[^>]*>[\s\S]*?<\/template>/g, '')
    for (const href of hrefs(visible)) {
      const link = href.split('#')[0]
      if (!link.startsWith('/')) continue
      if (link.endsWith('/')) pending.add(link)
      else assert.ok(existsSync('public' + link), link)
    }
  }
  unique(titles)
  unique(descs)
  assert.deepEqual(pending, new Set(pages))
  const files = readdirSync('public', { recursive: true }).filter((f) => f.endsWith('.html'))
  assert.equal(files.length, pages.length + 1)
  assert.ok(read('public/404.html').includes('noindex'))
  assert.ok(read('public/robots.txt').includes(base + '/sitemap.xml'))
})
test('only reviewed destinations appear behind an adult disclosure, no automatic navigation or trackers', () => {
  const refs = terms
    .flatMap((t) =>
      t.entries
        .filter((e) => e.link)
        .map((e) => v2 + '/novels/' + e.kind + '/' + encodeURIComponent(e.label)),
    )
    .concat(books.map((b) => v2 + '/contents/' + b.id))
  unique(refs)
  const found = []
  for (const path of [...pages, '/404.html']) {
    const body = path === '/404.html' ? read('public/404.html') : readPage(path)
    assert.equal((body.match(/<h1>/g) || []).length, 1)
    assert.match(body, /name="rating" content="adult"/)
    assert.match(body, /同一运营方/)
    assert.match(body, /仅限 18 岁以上/)
    assert.doesNotMatch(body, /http-equiv|<iframe|<video|<audio| download|src="(?:http|\/\/)/i)
    const closed = body.replaceAll(/<details class="gate">[\s\S]*?<\/details>/g, (gate) => {
      assert.match(gate, /<summary>我已满 18 岁/)
      for (const tag of gate.matchAll(/<a .*?>/g)) {
        assert.ok(tag[0].includes('rel="noopener noreferrer nofollow"'))
        found.push(hrefs(tag[0])[0])
      }
      return ''
    })
    assert.ok(!closed.includes(v2))
    for (const href of hrefs(closed))
      assert.ok(
        (href.startsWith('/') && !href.startsWith('//')) ||
          href.startsWith('#') ||
          href === base + path ||
          href === 'https://www.pixiv.help/hc/zh-cn/articles/235585288',
        href,
      )
  }
  assert.deepEqual(found.sort(), refs.sort())
  assert.doesNotMatch(
    read('public/app.js') + read('public/model.js'),
    /innerHTML|localStorage|sessionStorage|fetch\(|location\.|sendBeacon|document\.cookie/,
  )
})
test('R18 spellings stay separate, no guessed category or tag links', () => {
  const r = terms.find((t) => t.id === 'r18').entries
  for (const name of ['R18', '18X', 'R-18']) assert.equal(r.filter((e) => e.label === name).length, 1)
  for (const id of ['wife', 'harem'])
    assert.ok(!readPage('/term/' + id + '/').includes('/novels/categories/'))
  const picker = readPage('/compare/')
  assert.equal([...picker.matchAll(/<template id="panel-/g)].length, terms.length)
})

test('every novel has a unique public detail link, correct source fields and a static directory path', () => {
  const directory = readPage('/books/'),
    seen = new Set(examples.map((b) => b.id))
  assert.ok(books.length >= 500 && books.length <= 1000)
  unique(books.map((b) => b.id))
  unique(books.map((b) => b.title))
  assert.equal([...directory.matchAll(/class="volume"/g)].length, books.length)
  const labels = new Map(terms.flatMap((t) => t.entries.map((e) => [e.kind + '/' + e.label, t.id])))
  for (const b of books) {
    assert.match(b.id, /^[a-zA-Z0-9_-]+$/)
    assert.ok(b.categories.length + b.tags.length > 0)
    assert.ok(Number.isSafeInteger(b.words) && b.words > 0)
    assert.ok(Number.isSafeInteger(b.chapters) && b.chapters > 0)
    assert.equal(typeof b.done, 'boolean')
    assert.ok(b.title && !/[<>\n]/.test(b.title))
    const url = (seen.has(b.id) ? '/example/' : '/book/') + b.id + '/'
    const body = readPage(url)
    assert.ok(directory.includes('href="' + url + '"'))
    assert.ok(body.includes('href="' + v2 + '/contents/' + b.id + '"'))
    assert.ok(body.includes(b.words.toLocaleString('en-US')))
    assert.ok(body.includes(b.chapters.toLocaleString('en-US') + ' 章'))
    assert.ok(body.includes(b.done ? '已完结' : '连载中'))
    for (const kind of ['categories', 'tags'])
      for (const label of b[kind]) {
        const id = labels.get(kind + '/' + label)
        assert.ok(id, kind + '/' + label)
        if (!seen.has(b.id)) assert.ok(body.includes('href="/term/' + id + '/"'))
      }
  }
  for (const e of examples) {
    const b = books.find((b) => b.id === e.id)
    assert.equal(b.title, e.title)
    for (const field of ['tags', 'categories'])
      assert.ok(
        e[field].every((k) => b[field].some((name) => labels.get(field + '/' + name) === k)),
        e.title + ' ' + field,
      )
  }
  for (const t of terms) {
    for (const e of t.entries.filter((e) => e.sample)) {
      assert.equal(e.count, books.filter((b) => b[e.kind].includes(e.label)).length, e.label)
      assert.ok(!e.link)
    }
  }
  assert.ok(!directory.includes('https://www.v2dao.com/contents/'))
})
test('filters intersect title, aliases, keywords, length and state; ordering is stable', () => {
  const sample = [
    { terms: ['ntr', 'swords'], done: '1', key: '松林|作者甲|ntr|武侠', words: 49999, chapters: 20 },
    { terms: ['ntr', 'city'], done: '0', key: '松林续|作者乙|ntr|都市', words: 50000, chapters: 15 },
    { terms: ['love', 'old'], done: '1', key: '京城|作者丙|纯爱|古风', words: 300000, chapters: 120 },
  ]
  const dict = [
    ['ntr', ['ntr', '寝取られ']],
    ['love', ['纯爱', '純愛']],
  ]
  const run = (options) => filterBooks(sample, dict, options)
  assert.deepEqual(run({ topic: 'ntr', query: '武侠', state: '1', lengthBand: 'brief' }), [sample[0]])
  assert.deepEqual(run({ query: '寝取られ 作者乙', lengthBand: 'middle' }), [sample[1]])
  assert.deepEqual(run({ query: '松林，ＮＴＲ' }), [sample[0], sample[1]])
  assert.deepEqual(run({ topic: 'ntr', query: '纯爱' }), [])
  assert.deepEqual(run({ query: '純愛', lengthBand: 'long' }), [sample[2]])
  assert.deepEqual(run({ order: 'large' }), [sample[2], sample[1], sample[0]])
  assert.deepEqual(run({ order: 'chapters' }), [sample[2], sample[0], sample[1]])
  assert.deepEqual(run({ order: 'small' }), sample)
  assert.deepEqual(run({}), sample)
})
