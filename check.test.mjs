import test from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { matches } from './model.mjs'
const read = (file) => readFileSync(file, 'utf8')
const { groups, terms, pairs, examples } = JSON.parse(read('library.json'))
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
  assert.equal(pages.length, 4 + terms.length + groups.length + pairs.length + examples.length)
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
    for (const link of hrefs(visible)) {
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
    .concat(examples.map((b) => v2 + '/contents/' + b.id))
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
