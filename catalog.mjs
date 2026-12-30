import { readFileSync } from 'node:fs'
import { normalize as normalText } from './model.mjs'
import { makeMatch } from './match.mjs'

const records = JSON.parse(readFileSync('books.json', 'utf8'))
const format = (n) => n.toLocaleString('en-US')
const shelf = '/books/'

export function createCatalog({
  date,
  terms,
  examples,
  groups,
  main,
  safe,
  link,
  term,
  ref,
  gate,
  article,
  page,
}) {
  const ids = new Map(terms.map((t) => [t.id, t]))
  const labels = new Map()
  for (const t of terms)
    for (const e of t.entries) {
      const key = e.kind + '/' + e.label
      if (labels.has(key)) throw Error('Duplicate record ' + key)
      labels.set(key, t.id)
    }
  const notes = new Map(examples.map((b) => [b.id, b]))
  const entries = records.map((b) => {
    const example = notes.get(b.id)
    const url = (example ? '/example/' : '/book/') + b.id + '/'
    const keys = [
      ...new Set(
        ['categories', 'tags'].flatMap((kind) =>
          b[kind].map((label) => {
            const key = labels.get(kind + '/' + label)
            if (!key) throw Error('Unverified field ' + label + ' for ' + b.id)
            return key
          }),
        ),
      ),
    ]
    return { ...b, url, example, keys }
  })
  const match=makeMatch({entries,terms,term,article,page,link,safe,date})
  const count = entries.length
  const done = entries.filter((b) => b.done).length
  const index = new Map(terms.map((t) => [t.id, entries.filter((b) => b.keys.includes(t.id))]))
  const state = (b) => (b.done ? '已完结' : '连载中')
  const details = (b) => `${format(b.words)} 字 · ${format(b.chapters)} 章`
  const caption = `${format(count)} 本小说 · ${format(done)} 本已完结`
  const path = (k) => shelf + '#tag-' + k
  const ribbon = `<a class="ribbon" href="/books/"><span class="bindings" aria-hidden="true"><i></i><i></i><i></i></span><span><b>18X 小说书库</b><small>${caption}</small></span><strong>按题材选书 <span aria-hidden="true">→</span></strong></a>`
  function mini(list) {
    return `<div class="suggest">${list.map((b) => `<a href="${b.url}"><strong>${safe(b.title)}</strong><small>${state(b)} · ${details(b)}</small></a>`).join('')}</div>`
  }
  function fromTerm(t) {
    const books = index.get(t.id)
    if (!books.length) return ''
    const picks = books.filter((b) => !b.example)
    return `<section class="selection"><div class="head"><h2>书库中含“${safe(t.name)}”的小说</h2>${link(path(t.id), '查看 ' + books.length + ' 本 →', 'more')}</div>${mini((picks.length ? picks : books).slice(0, 6))}</section>`
  }
  function renderFields(b) {
    return ['categories', 'tags']
      .filter((kind) => b[kind].length)
      .map(
        (kind) =>
          `<div class="field"><b>${kind === 'tags' ? '标签' : '分类'}</b><div class="chips">${b[kind].map((label) => link(term(labels.get(kind + '/' + label)), label, 'chip')).join('')}</div></div>`,
      )
      .join('')
  }
  function row(b, i) {
    const text = normalText([b.title, b.author, ...b.categories, ...b.tags].join('|'))
    const focus = [...new Set([...b.categories, ...b.tags])].slice(0, 4)
    return `<a class="volume" href="${b.url}" data-key="${safe(text)}" data-terms="${b.keys.join(' ')}" data-words="${b.words}" data-chapters="${b.chapters}" data-done="${Number(b.done)}">
 <div class="spine s${i % 5}" aria-hidden="true">${String(i + 1).padStart(3, '0')}</div>
 <div class="vbody"><h2>${safe(b.title)}</h2><span>${safe(b.author || '未列作者')} · ${details(b)}</span><div class="marks">${focus.map((k) => `<span>${safe(k)}</span>`).join('')}</div></div>
 <span class="progress${b.done ? ' complete' : ''}">${state(b)}</span></a>`
  }
  function opt(group) {
    const options = terms.filter((t) => t.group === group.id && index.get(t.id).length)
    return options.length
      ? `<optgroup label="${safe(group.name)}">${options.map((t) => `<option value="${t.id}">${safe(t.name)}（${index.get(t.id).length}）</option>`).join('')}</optgroup>`
      : ''
  }
  function directory() {
    const controls = `<form role="search" autocomplete="off" id="finder">
   <div class="bookquery"><input type="search" name="query" aria-label="书名、作者或标签" maxlength="120" placeholder="搜书名、作者、题材或别称"><button type="reset">清空筛选</button></div>
   <label>题材<select name="topic"><option value="">全部题材</option>${groups.map(opt).join('')}</select></label>
   <label>连载状态<select name="state"><option value="">全部状态</option><option value="1">已完结</option><option value="0">连载中</option></select></label>
   <label>篇幅<select name="lengthBand"><option value="">全部字数</option><option value="brief">不足 5 万字</option><option value="middle">5 万至不足 30 万字</option><option value="long">30 万字及以上</option></select></label>
   <label>排列方式<select name="order"><option value="index">目录顺序</option><option value="small">字数从少到多</option><option value="large">字数从多到少</option><option value="chapters">章节从多到少</option></select></label></form>`
    const words = terms.map((t) => [
      t.id,
      [t.name, ...t.aliases, ...t.entries.map((e) => e.label)].map(normalText),
    ])
    const data = `<script id="glossary" type="application/json">${JSON.stringify(words).replaceAll('<', '\\u003c')}</script>`
    page(
      shelf,
      '18X 小说书库｜按标签、作者、字数和进度查书',
      caption + '。在同一页筛选成人向书目的题材、连载进度和篇幅，查看分类、章节与关联词。',
      article(
        `<div class="shelfhead"><h1>18X 小说书库</h1><p>${caption}</p></div>
  <p class="guide">选一个题材，再输入另一个词，可以查两者的交集。每本书都列有字数与章数，部分书目还可查看来源。</p>`,
        `${match.intro}${controls}${data}
  <div id="matches" role="status" tabindex="-1">共 ${format(count)} 本</div>
  <div id="volumes">${entries.map(row).join('')}</div>
  <nav id="pager" aria-label="书库翻页" hidden><button type="button">上一页</button><label><select aria-label="跳到指定页"></select></label><button type="button">下一页</button></nav>
  <p class="footnote">${date} 核对。字数和章数取自书目统计，连载中的作品可能有变化。仅限 18 岁以上读者。</p>`,
      ),
      shelf,
    )
  }
  function source(b) {
    if (b.catalogOnly) return '<p class="record-note">本条仅列书目信息，暂不提供站外入口。</p>'
    return gate([ref(main + '/contents/' + b.id, 'V2DAO 书目 · ' + b.title)])
  }
  function similar(b) {
    const scores = new Map()
    for (const k of b.keys) {
      const list = index.get(k)
      for (const x of list) if (x !== b && !x.catalogOnly) scores.set(x, (scores.get(x) || 0) + 1 / Math.sqrt(list.length))
    }
    return [...scores]
      .sort(([x, s], [y, z]) => z - s || Math.abs(x.words - b.words) - Math.abs(y.words - b.words))
      .slice(0, 3)
      .map(([x]) => x)
  }
  function detail(b) {
    const other = similar(b)
    const guide = b.keys
      .map((k) => ids.get(k))
      .filter((t) => t.group !== 'length')
      .sort((a, z) => index.get(a.id).length - index.get(z.id).length)
    const shown = (guide.length ? guide : b.keys.map((k) => ids.get(k))).slice(0, 4)
    const writer = b.author ? safe(b.author) : '未列作者'
    const names = b.keys.map((k) => ids.get(k).name)
    const summary = `${b.author ? b.author + ' · ' : ''}${state(b)} · ${details(b)}。${names.join('、')}。`
    const stats = `<dl class="facts"><div><dt>进度</dt><dd>${state(b)}</dd></div><div><dt>总字数</dt><dd>${format(b.words)}</dd></div><div><dt>已列章节</dt><dd>${format(b.chapters)} 章</dd></div><div><dt>平均每章</dt><dd>约 ${format(Math.round(b.words / b.chapters))} 字</dd></div></dl>`
    const byline = `<p class="byline">${writer}<span>书目核对　${date}</span></p>`
    const links = source(b)
    const gloss = `<section class="notebook"><h2>题材怎么读</h2>${shown.map((t) => `<div><h3>${link(term(t.id), t.name)}</h3><p>${safe(t.def)}</p>${link(path(t.id), '查看含此词的书目（' + index.get(t.id).length + '） →', 'more')}</div>`).join('')}</section>`
    const nearby = other.length
      ? `<section class="selection"><h2>有共同标签的书目</h2>${mini(other)}</section>`
      : ''
    page(
      b.url,
      '《' +
        b.title +
        '》' +
        (b.author ? ' · ' + b.author : '') +
        '｜' +
        state(b) +
        ' · ' +
        format(b.chapters) +
        ' 章',
      b.title + '。' + summary,
      article(
        `<h1>《${safe(b.title)}》</h1>${byline}${stats}`,
        `<section class="sourcefields"><h2>分类与标签</h2>${renderFields(b)}${links}</section>${match.menu(b)}${gloss}${nearby}${link(shelf, '返回书库 →', 'more')}`,
        [link(shelf, '小说书库')],
      ),
      shelf,
      {
        '@type': 'Book',
        name: b.title,
        ...(b.author ? { author: { '@type': 'Person', name: b.author } } : {}),
        keywords: names,
      },
    )
  }
  function render() {
    directory()
    for (const b of entries) if (!b.example) detail(b)
    match.render()
  }
  function exampleSummary(id) {
    const b = entries.find((x) => x.id === id)
    return `<p class="byline">${b.author ? safe(b.author) + ' · ' : ''}${state(b)} · ${details(b)}${link(shelf, '查看书库 →')}</p>`
  }
  function exampleTools(id) {
    const b=entries.find(b=>b.id===id)
    return source(b)+match.menu(b)
  }
  return { ribbon:ribbon+match.intro, render, fromTerm, exampleSummary,exampleTools, count }
}
