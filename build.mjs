import { readFileSync, mkdirSync, writeFileSync, copyFileSync } from 'node:fs'
import { dirname } from 'node:path'
import { landscape, mark } from './art.mjs'
import { createCatalog } from './catalog.mjs'
const { date, groups, terms, pairs, examples } = JSON.parse(readFileSync('library.json', 'utf8'))
const base = 'https://acgwenku.github.io',
  main = 'https://www.v2dao.com'
const safe = (s) =>
  String(s)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
const urls = new Set(),
  byId = new Map(terms.map((t) => [t.id, t]))
const term = (k) => '/term/' + k + '/',
  group = (k) => '/topic/' + k + '/',
  pair = (p) => '/compare/' + p.keys.join('-') + '/',
  book = (b) => '/example/' + b.id + '/'
const link = (path, label, cls = '') => `<a class="${cls}" href="${path}">${safe(label)}</a>`
const chips = (ids) =>
  `<div class="chips">${ids.map((k) => link(term(k), byId.get(k).name, 'chip')).join('')}</div>`
const ref = (href, text) =>
  `<a href="${href}" target="_blank" rel="noopener noreferrer nofollow">${safe(text)} <span aria-hidden="true">↗</span></a>`
function gate(links) {
  if (!links.length) return ''
  return `<details class="gate"><summary>我已满 18 岁，查看 V2DAO 原始书目或标签</summary><p>V2DAO 为同一运营方的成人站。目标页含成人内容，列表会更新。请先确认符合当地年龄要求。</p><div class="links">${links.join('')}</div></details>`
}
const menu = [
  ['/', '词典'],
  ['/books/', '书库'],
  ['/match/', '选书'],
  ['/compare/', '辨析'],
  ['/examples/', '书例'],
  ['/about/', '说明'],
]
function page(path, title, desc, content, active = '/', type = null) {
  const missing = path === '/404.html'
  if (!missing) {
    if (urls.has(path)) throw Error(path)
    urls.add(path)
  }
  const current = base + path
  const meta = type
    ? `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...type, url: current }).replaceAll('<', '\\u003c')}</script>`
    : ''
  const html = `<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${safe(title)} · ACG 文库</title><meta name="description" content="${safe(desc)}">
<meta name="rating" content="adult"><meta name="rating" content="RTA-5042-1996-1400-1577-RTA"><meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#171737">${missing ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${current}">`}
<link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/style.css"><script src="/app.js" type="module"></script>${meta}</head><body>
<a href="#main" class="skip">跳到正文</a>
<header><div class="wrap nav"><a href="/" class="brand"><img aria-hidden="true" alt="" src="/mark.svg" width="34" height="34">ACG 文库 <small>18+</small></a><nav aria-label="主导航">${menu.map(([url, name]) => `<a href="${url}"${active === url ? ' aria-current="page"' : ''}>${name}</a>`).join('')}</nav></div></header>
<main id="main">${content}</main>
<footer><div class="wrap"><strong>ACG 文库 · 仅限 18 岁以上读者</strong><span>与 V2DAO 由同一运营方维护</span><a href="/about/">收录说明与隐私</a><a href="#main">返回页首 ↑</a></div></footer></body></html>`
  const file = 'public' + path + (missing ? '' : 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, html)
}
const crumbs = (items = []) =>
  `<div class="crumbs">${[link('/', '18X 词典'), ...items].join('<span>/</span>')}</div>`
const article = (heading, body, items = []) =>
  `<div class="wrap article">${crumbs(items)}${heading}${body}</div>`
const groupLink = (g) => link(group(g.id), g.name)
const groupTerms = (g) => terms.filter((t) => t.group === g.id)
const pairLinks = (ps) => `<div class="pairlinks">${ps.map((p) => link(pair(p), p.title)).join('')}</div>`
function card(t) {
  const keys = [t.name, ...t.aliases, ...t.entries.map((e) => e.label)]
  return `<a class="card" data-words="${safe(keys.join('|'))}" href="${term(t.id)}"><h3>${safe(t.name)}</h3><div class="alias">${safe(t.aliases.slice(0, 2).join(' · '))}</div><p>${safe(t.def)}</p></a>`
}
function grid(ts) {
  return `<div class="grid">${ts.map(card).join('')}</div>`
}
function fields(b) {
  return [
    ['分类', b.categories],
    ['标签', b.tags],
  ]
    .filter(([, ids]) => ids.length)
    .map(([kind, ids]) => `<div class="field"><b>${kind}</b>${chips(ids)}</div>`)
    .join('')
}
function bookList(bs) {
  return `<div class="booklist">${bs.map((b) => `<article><h3>${link(book(b), '《' + b.title + '》')}</h3>${fields(b)}<p>${safe(b.note)}</p>${link(book(b), '查看这条书例 →', 'more')}</article>`).join('')}</div>`
}
function search() {
  return `<form role="search" class="search" data-search autocomplete="off"><svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/></svg><input id="query" type="search" name="q" aria-label="查词或别称，多个关键词用逗号分隔" placeholder="输入标签或别称，多个词用逗号隔开" maxlength="120"><button type="reset" hidden>清空</button><button>查词</button></form><div id="status" role="status"></div>`
}
const intro = `<section class="hero"><div class="wrap"><div class="kicker">仅限成年人　/　V2DAO 自营</div><h1><em>18X</em> 小说标签词典</h1><p>从题材到内容预警，读懂成人书目里的缩写和别称。</p>${search()}<div class="quick"><span>常查</span>${['r18', 'ntr', 'ntl', 'wife', 'level', 'sm'].map((k) => link(term(k), byId.get(k).name)).join('')}</div></div></section>`
const catalog = createCatalog({
  date,
  terms,
  groups,
  examples,
  main,
  safe,
  link,
  term,
  ref,
  gate,
  article,
  page,
})
const count = terms.length
page(
  '/',
  '18X 小说标签词典｜R18 成人向题材、预警与书目辨析',
  `收录 ${count} 个有 V2DAO 目录记录的题材词条。查找 NTR、NTL、纯爱、人妻、高H 等题材，在 ${catalog.count} 本小说中按标签、作者和篇幅选书。仅限成年人。`,
  intro +
    `<div class="wrap directory">${catalog.ribbon}<div class="head"><h2>按题材查词</h2><span>${count} 个词条 · ${pairs.length} 组辨析</span></div>
<nav class="topics" aria-label="题材索引">${groups.map((g) => groupLink(g)).join('')}</nav>
<aside class="spot"><div><b>容易混淆</b>${link('/compare/', '全部辨析 →', 'more')}</div>${pairLinks([pairs[0], pairs[1], pairs[20], pairs[6]])}</aside>
<div id="lookup">${groups.map((g, i) => `<section><div class="head"><h2><i>${String(i + 1).padStart(2, '0')}</i>${groupLink(g)}</h2>${link(group(g.id), g.question + ' →', 'more')}</div>${grid(groupTerms(g))}</section>`).join('')}</div></div>`,
  '/',
  { '@type': 'DefinedTermSet', name: 'ACG 文库 18X 小说标签词典', inLanguage: 'zh-Hans' },
)
for (const g of groups) {
  const ts = groupTerms(g),
    ps = pairs.filter((p) => p.keys.some((k) => ts.some((t) => t.id === k)))
  page(
    group(g.id),
    g.name + '｜18X 题材索引',
    g.lead,
    article(
      `<h1>${g.name}</h1><p class="lead">${g.lead}</p>`,
      `<h2>${g.question}</h2>${grid(ts)}${ps.length ? '<h2>相近词辨析</h2>' + pairLinks(ps) : ''}<h2>继续浏览</h2><nav class="topics">${groups
        .filter((a) => g !== a)
        .map(groupLink)
        .join('')}</nav>`,
    ),
  )
}
function panel(t) {
  return `<section class="panel"><h2>${link(term(t.id), t.name)}</h2><p class="alias">${safe(t.aliases.join(' · '))}</p><p>${safe(t.def)}</p><p>${safe(t.tip)}</p>${link(term(t.id), '完整释义与书目 →', 'more')}</section>`
}
for (const t of terms) {
  const g = groups.find((g) => g.id === t.group),
    related = pairs.filter((p) => p.keys.includes(t.id)),
    bs = examples.filter((b) => b.terms.includes(t.id))
  const labels = t.entries.map((e) => (e.kind === 'tags' ? '标签' : '分类') + ' · ' + e.label)
  const refs = t.entries.flatMap((e, i) =>
    e.link ? [ref(main + '/novels/' + e.kind + '/' + encodeURIComponent(e.label), labels[i])] : [],
  )
  const list = `<section class="records"><h2>V2DAO 目录记录</h2><ul>${t.entries.map((e, i) => `<li>${safe(labels[i])}<b>${e.sample ? '本库 ' : ''}${e.count.toLocaleString('en-US')} 项</b></li>`).join('')}</ul><p>${date} 核对。${t.entries.some((e) => e.sample) ? '标有“本库”的数字仅统计本站书目。' : ''}各入口分别计数，可能重复收录同一作品。${refs.length < t.entries.length ? '部分列表仅展示统计。' : ''}</p>${gate(refs)}</section>`
  page(
    term(t.id),
    t.name + '是什么意思？' + t.aliases.slice(0, 2).join('、') + '｜18X 词典',
    t.def + ' ' + t.tip,
    article(
      `<h1>${t.name}</h1><p class="alias">相关写法　${safe(t.aliases.join(' · '))}</p><p class="lead">${safe(t.def)}</p>`,
      `<div class="columns"><div><h2>读标签时留意什么？</h2><p>${safe(t.tip)}</p>${related.length ? '<h2>常见区别</h2>' + pairLinks(related) : ''}<h2>相关词条</h2>${chips(t.related)}${link('/compare/', '任选两个词对照 →', 'more')}</div>${list}</div>${bs.length ? '<h2>书目用例</h2>' + bookList(bs) : ''}${catalog.fromTerm(t)}`,
      [groupLink(g)],
    ),
    '/',
    { '@type': 'DefinedTerm', name: t.name, description: t.def, inDefinedTermSet: base + '/' },
  )
}
const compare = '/compare/',
  examplesPath = '/examples/'
const picker = (label, id) =>
  `<label>${label}<select aria-label="${label}">${groups
    .map(
      (g) =>
        `<optgroup label="${g.name}">${groupTerms(g)
          .map((t) => `<option value="${t.id}"${t.id === id ? ' selected' : ''}>${safe(t.name)}</option>`)
          .join('')}</optgroup>`,
    )
    .join('')}</select></label>`
page(
  compare,
  '18X 题材辨析｜任选两个小说标签对照',
  '从 NTR 与 NTL、纯爱与无绿到 R18 与 R18G，逐项对比标签的含义、使用场景和常见误解。',
  article(
    '<h1>两个标签，差在哪？</h1><p class="lead">把两个词放在一起，看看它们分别回答哪个问题。</p>',
    `<section class="tool"><div id="pick" class="twins">${picker('第一个词', 'ntr')}${picker('第二个词', 'ntl')}</div><div id="hint" role="status"></div>
 <div class="twins" id="panels" aria-live="polite"></div>${terms.map((t) => `<template id="panel-${t.id}">${panel(t)}</template>`).join('')}
 ${pairs.map((p) => `<a class="more" data-pair="${p.keys.join(' ')}" href="${pair(p)}" hidden>读例子　${p.title} →</a>`).join('')}</section>
 <h2>${pairs.length} 组常见问题</h2>${pairLinks(pairs)}`,
  ),
  compare,
)
for (const p of pairs) {
  const set = p.keys.map((k) => byId.get(k)),
    bs = examples.filter((b) => p.keys.every((k) => b.terms.includes(k)))
  const links = pairs.filter((q) => q !== p && q.keys.some((k) => p.keys.includes(k)))
  page(
    pair(p),
    p.title + '｜18X 小说题材辨析',
    p.example,
    article(
      `<h1>${p.title}</h1><p class="lead">${p.example}</p>`,
      `<div class="twins">${set.map(panel).join('')}</div><div class="take"><h2>怎么判断</h2><p>${p.tip}</p></div>
 ${bs.length ? '<h2>同时出现这两个词的书例</h2>' + bookList(bs) : ''}${links.length ? '<h2>接着辨析</h2>' + pairLinks(links) : ''}${link(compare, '返回全部辨析 →', 'more')}`,
      [link(compare, '辨析')],
    ),
    compare,
  )
}
page(
  examplesPath,
  '成人小说书目用例｜从同一条记录看标签组合',
  '以公开书目中的真实标签组合，说明题材、叙事、尺度与人物设定如何同时出现。',
  article(
    `<h1>一条书目，几个线索</h1><p class="lead">用 ${examples.length} 条书目看分类和标签怎样组合。点选一个词读释义，点书名查看对照和来源。这里只列题名、分类和部分标签。</p>`,
    bookList(examples),
  ),
  examplesPath,
)
for (const b of examples) {
  const near = examples
    .filter((x) => x !== b)
    .map((x) => [x, x.terms.filter((k) => b.terms.includes(k)).length])
    .filter(([, n]) => n >= 2)
    .sort((a, z) => z[1] - a[1])
    .slice(0, 2)
    .map(([x]) => x)
  const ps = pairs.filter((p) => p.keys.some((k) => b.terms.includes(k))).slice(0, 4)
  page(
    book(b),
    '《' + b.title + '》标签怎么读？｜18X 书目用例',
    b.note,
    article(
      `<h1>《${safe(b.title)}》</h1>${catalog.exampleSummary(b.id)}<p class="lead">${safe(b.note)}</p>`,
      `<h2>分类与标签选读</h2>${fields(b)}${grid(b.terms.map((k) => byId.get(k)))}${catalog.exampleTools(b.id)}
 ${ps.length ? '<h2>容易混淆的词</h2>' + pairLinks(ps) : ''}${near.length ? '<h2>有共同标签的书例</h2>' + bookList(near) : ''}`,
      [link(examplesPath, '书例')],
    ),
    examplesPath,
  )
}
catalog.render()
page(
  '/about/',
  '词典收录说明、分级与隐私',
  'ACG 文库与 V2DAO 由同一运营方维护。面向成年人，说明词条、别称、书目来源和统计方法。',
  article(
    '<h1>词典收录说明</h1><p class="lead">ACG 文库与 V2DAO 由同一运营方维护，仅面向年满 18 岁、符合所在地年龄要求的读者。本站提供文字释义、书目检索和标签辨析。</p>',
    `<section class="copy"><h2>这些词从哪里来？</h2><p>${date}，我们对照了 V2DAO 小说目录的分类、标签和书名。每个词条至少对应一条主站记录。相关写法包含繁简体、缩写、读者习惯用语和相关搜索词，具体能在主站找到的名称单列在“目录记录”。</p>
 <h2>书库收录哪些作品？</h2><p>${link('/books/', '小说书库')} 列出 ${catalog.count} 本作品。书名、标签和字数来自 V2DAO 已发布的小说目录，章数另与书目记录核对。只展示部分分类和标签。平均每章字数由总字数除以章数得出。这里只核对书目，无法逐章确认内容。请留意主站提示。</p>
 <h2 id="method">哪些书可以对照？</h2>
 <p>${link('/match/', '选书对照')} 只比较有多章、至少两项具体题材重合且来自至少两个维度的书。篇幅、版本和完结标记不算题材。两本书还要有不同的标注，另需满足一项差异，例如完结状态不同、总字数相差至少一半，或平均章长相差至少一半（以较小值为准）。如果只共同标了两个词且两个词都出现在超过四分之一的候选书里，就不配对。</p>
 <p>共同标签越具体、差异项越少，配对越靠前。每本最多列 28 组。对照中的统计范围仅含参与筛选的书目，图表中相同字数不计作更长。按每分钟字数与每天分钟数估算阅读天数，默认值可改，未计入跳读或停顿。</p>
 <h2>收录与更正</h2><p>本站仅列书名、署名和目录数据，提供自行计算的对照与用时估算。没有作品正文、章节标题、原作简介、封面或下载。对版本或来源存疑的记录，仅保留书目信息，不参与配对。若有误标或权利问题，可在本站的${link('https://github.com/acgwenku/acgwenku.github.io/issues', '公开问题区')}提供书页网址与需要核对的字段，请勿公开个人证件或联络资料。</p>
 <h2>为什么数量不同？</h2><p>同一本书可以有多个标签，分类与标签也可能同名。以 ${link(term('r18'), 'R18')} 为例，R18、R-18 和 18X 都有独立记录。页面只展示核对当日各自的数量，没有合计或推算搜索热度。部分入口只列数字，收录情况会变化。“本库”计数只包括本站选入的作品。</p>
 <h2>分级能告诉我什么？</h2><p>书目标签没有统一标准。作者的提示、每一篇的具体内容和所在平台规则都需要单独确认。关于 R-18 与 R-18G 的平台用法，可参阅 <a href="https://www.pixiv.help/hc/zh-cn/articles/235585288" rel="noreferrer noopener">pixiv 的年龄限制说明</a>。</p>
 <h2>查词时会留下什么？</h2><p>搜索和双词对照在当前页面完成，本站脚本不保存查词记录。点开词条会访问独立的网址，浏览器和托管服务可能保留访问记录。成人站外链默认折叠，需主动展开并点击，站外内容适用对方的访问规则。</p>
 ${link('/', '回到词典 →', 'more')}</section>`,
  ),
  '/about/',
)
page(
  '/404.html',
  '找不到这一页',
  '请回到 18X 词典查找其他写法。',
  article('<h1>找不到这一页</h1>', '<p>可以试试标签的另一个写法。</p>' + link('/', '回到词典 →', 'more')),
)
writeFileSync(
  'public/sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...urls].map((url) => `<url><loc>${base + url}</loc><lastmod>${date}</lastmod></url>`).join('\n')}\n</urlset>\n`,
)
writeFileSync('public/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml\n`)
writeFileSync('public/mark.svg', mark())
writeFileSync('public/train.svg', landscape())
copyFileSync('style.css', 'public/style.css')
copyFileSync('model.mjs', 'public/model.js')
writeFileSync('public/app.js', readFileSync('app.mjs', 'utf8').replace('./model.mjs', './model.js'))
console.log({ pages: urls.size, terms: terms.length, pairs: pairs.length, examples: examples.length })
