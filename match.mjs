import { chapterSize, pairUrl, selectPairs } from './choose.mjs'
import { normalize, readingPlan } from './model.mjs'

const root = '/match/'
const fmt = (n) => n.toLocaleString('en-US')
const percent = (x, all) => Math.round((100 * x) / all)
const state = (b) => (b.done ? '已完结' : '连载中')
const name = (b) => '《' + b.title + '》'
const median = (values) => {
  values.sort((a, b) => a - b)
  const mid = Math.floor(values.length / 2)
  return Math.round((values[mid] + values[values.length - 1 - mid]) / 2)
}
const peer = (p, b) => (p.a === b ? p.b : p.a)
const mean = (b) => Math.round(chapterSize(b))
const scriptText = (s) => JSON.stringify(s).replaceAll('<', '\\u003c')

export function makeMatch({ entries, terms, term, article, page, link, safe, date }) {
  const dict = new Map(terms.map((t) => [t.id, t.name]))
  const { pairs, table, index, themes } = selectPairs(entries, terms)
  const active = entries.filter((b) => table.get(b).length)
  const tags = (keys) => keys.map((k) => dict.get(k)).join('、')
  const termList = (keys) =>
    `<div class="chips">${keys.map((k) => link(term(k), dict.get(k), 'chip')).join('')}</div>`
  const count = fmt(pairs.length)
  const intro = `<a class="duet" href="${root}"><span aria-hidden="true">A <i>／</i> B</span><span><b>两本小说，怎么选？</b><small>从 ${count} 组同题材书目中比较篇幅、章长和阅读用时</small></span><strong>去对照 →</strong></a>`

  function menu(b) {
    const list = table.get(b)
    if (!list.length) return ''
    return `<section class="against" id="against"><div class="head"><h2>和同题材小说对照</h2>${link(root, '换一本书 →', 'more')}</div>
    <p class="guide">下列 ${list.length} 本与本书至少有两项共同题材。选一本，比较每天读多久、哪一本能更早读完。</p>
    <div class="choices">${list
      .map((p) => {
        const x = peer(p, b)
        return `<a href="${pairUrl(b, x)}"><b>${safe(x.title)}</b><small>${state(x)} · ${fmt(x.words)} 字 · ${fmt(x.chapters)} 章</small><span>共同题材　${safe(tags(p.shared.slice(0, 3)))}</span></a>`
      })
      .join('')}</div></section>`
  }
  // The directory has a plain HTML path to every book. The filter only
  // narrows these links and does not expose the search query in a URL.
  function directory() {
    const search = `<form id="pair-find" role="search" autocomplete="off"><input type="search" placeholder="输入书名、作者或题材" aria-label="在可对照书目里搜索" maxlength="80"><button type="reset">清空</button></form><p class="guide" id="pair-count" role="status">共 ${active.length} 本可对照</p>`
    const cards = active
      .map(
        (b) =>
          `<a href="${b.url}#against" data-find="${safe(normalize([b.title, b.author, ...b.categories, ...b.tags].join('|')))}"><b>${safe(b.title)}</b><small>${safe(b.author || '未列作者')} · ${state(b)}</small><span>${table.get(b).length} 组对照 →</span></a>`,
      )
      .join('')
    const picks = []
    for (const k of ['swords', 'city', 'ntr', 'magic', 'love', 'old']) {
      const p = pairs.find(
        (p) =>
          p.shared.includes(k) &&
          p.a.done !== p.b.done &&
          p.a.title.length <= 9 &&
          p.b.title.length <= 9 &&
          !picks.some((q) => q.p === p),
      )
      if (p) picks.push({ k, p })
    }
    const samples = picks
      .map(
        ({ k, p }) =>
          `<a href="${pairUrl(p.a, p.b)}"><span>${safe(dict.get(k))}</span><b>${safe(p.a.title)} <i>与</i> ${safe(p.b.title)}</b><small>相差 ${fmt(Math.abs(p.a.words - p.b.words))} 字</small></a>`,
      )
      .join('')
    page(
      root,
      '两本小说怎么选？同题材篇幅对比与阅读时间估算',
      `从 ${active.length} 本书中按书名、作者或题材找对照，比较已列章节、连载进度和题材差异，自选每天的阅读时间。`,
      article(
        `<p class="overline">同题材选书　/　${count} 组对照</p><h1>两本小说，怎么选？</h1><p class="lead">总字数相近，读完一章的时间却可能差几倍。选两本看看，哪一本更适合你的阅读习惯。</p>`,
        `<section class="trials"><h2>从一组完结与连载的对照开始</h2><div class="choices">${samples}</div></section>
       <h2>从书名找对照</h2><p class="guide">选第一本，再从有共同标签的书目里挑另一本。</p>${search}<div class="choices" id="pair-list">${cards}</div>
       <p class="footnote">题材、章节和进度截至 ${date}。${link('/about/#method', '了解入选条件和算法 →', 'more')}</p>`,
        [link('/books/', '小说书库')],
      ),
      root,
    )
  }

  function profile(b, side, other) {
    const distinct = themes.get(b).filter((k) => !themes.get(other).includes(k))
    return `<section class="profile tone-${side}"><span class="side">${side.toUpperCase()}</span><span class="flag">${state(b)}</span>
      <h2>${link(b.url, b.title)}</h2><p>${safe(b.author || '未列作者')}</p>
      <dl><div><dt>总字数</dt><dd>${fmt(b.words)}</dd></div><div><dt>已列章节</dt><dd>${fmt(b.chapters)} 章</dd></div><div><dt>平均每章</dt><dd>${fmt(mean(b))} 字</dd></div></dl>
      <p class="own">只在这本标出的题材</p>${distinct.length ? termList(distinct) : '<p>本书所列题材在另一本中也有标注。</p>'}
      ${link(b.url, '查看书目与来源 →', 'more')}</section>`
  }
  function insight(a, b) {
    const [short, long] = a.words <= b.words ? [a, b] : [b, a]
    const [small, large] = chapterSize(a) <= chapterSize(b) ? [a, b] : [b, a]
    const gap = fmt(long.words - short.words)
    const first = short.words === long.words ? '两本书目前的总字数相同。' : `${name(short)}少 ${gap} 字。`
    const delta = mean(large) - mean(small)
    const second =
      delta === 0
        ? '两本平均每章字数接近。'
        : `${short.words !== long.words && small === short ? '它的平均章长也更短，' : '如果习惯每次读完一章，' + name(small) + '的平均章长更短，'}每章约少 ${fmt(delta)} 字。`
    const last =
      a.done !== b.done
        ? `希望从头读到结局，可以先看已完结的${name(a.done ? a : b)}。`
        : a.done
          ? '两本都已完结，可以直接比较读完全书的用时。'
          : '两本都在连载，以下按现有篇幅估算。'
    return first + second + last
  }
  function estimator(a, b) {
    const defaults = readingPlan(a, b, 300, 30)
    return `<section class="timer" id="reading-time"><div class="head"><h2>每天读一会儿，要读几天？</h2><small>按现有字数估算</small></div>
    <form id="pace" data-totals='${scriptText([a, b].map(({ words, chapters }) => ({ words, chapters })))}'>
    <label>每天读 <output for="minutes" id="minutes-label">30 分钟</output><input type="range" id="minutes" min="5" max="120" step="5" value="30"></label>
    <label>阅读速度<select id="speed">${[100, 150, 200, 250, 300, 350, 400, 500, 600, 800].map((n) => `<option value="${n}"${n === 300 ? ' selected' : ''}>每分钟 ${n} 字</option>`).join('')}</select></label>
    <button type="reset">恢复默认</button></form>
    <div id="estimates" aria-live="polite" aria-atomic="true">${[a, b].map((x, i) => `<div class="estimate tone-${i ? 'b' : 'a'}"><div><span class="side">${i ? 'B' : 'A'}</span><strong>${safe(x.title)}</strong><b data-days>${fmt(defaults[i].days)} 天</b></div><div class="track"><i style="width:${percent(x.words, Math.max(a.words, b.words))}%"></i></div><small data-session>${defaults[i].text}</small></div>`).join('')}</div>
    <p class="fine">按总字数除以每天可读字数，天数向上取整。章长是平均值，实际章节会有长短。条形长度按总字数比例显示。</p><noscript>未开启脚本时显示每天 30 分钟、每分钟 300 字的估算。</noscript></section>`
  }
  function context(p) {
    const { a, b, shared } = p
    // Use the full intersection while it has a meaningful sample. Otherwise
    // compare with the narrowest single category, naming the actual cohort.
    let keys = shared.slice()
    let group = index.get(keys[0]).filter((x) => keys.every((k) => themes.get(x).includes(k)))
    if (group.length < 5) {
      keys = shared.slice(0, 1)
      group = index.get(keys[0])
    }
    const n = group.length
    if (n < 5) return ''
    const middle = median(group.map((x) => x.words))
    const common = median(group.map((x) => chapterSize(x)))
    const finished = group.filter((x) => x.done).length
    const rank = (x) => group.filter((y) => y.words < x.words).length
    const alt = group
      .filter((x) => x !== a && x !== b)
      .sort((x, y) => Math.abs(x.words - middle) - Math.abs(y.words - middle))[0]
    return `<section class="benchmark"><h2>放回同题材书架看</h2>
    <p>可参与配对的书目里，标有“${safe(tags(keys))}”的有 ${n} 本，含完结 ${finished} 本。总字数中位数为 ${fmt(middle)} 字，平均章长的中位数为 ${fmt(common)} 字。</p>
    ${[a, b].map((x, i) => `<div class="measure tone-${i ? 'b' : 'a'}"><span class="side">${i ? 'B' : 'A'}</span><span>比其中 ${rank(x)} 本更长</span><div class="track"><i style="width:${percent(rank(x), n)}%"></i></div></div>`).join('')}
    <p class="fine">如想找接近中间篇幅的书，还可看${link(alt.url, name(alt), 'more')}，${fmt(alt.words)} 字，${state(alt)}。本组仅反映本站书目。</p></section>`
  }
  function detail(p) {
    const { a, b, shared } = p
    const sides = [a, b],
      title = sides.map(name).join('和')
    const summary = `${title}都标有${tags(shared)}。分别为 ${fmt(a.words)} 字和 ${fmt(b.words)} 字，${a.done === b.done ? '均为' + state(a) : '前者' + state(a) + '，后者' + state(b)}。按每天的阅读时间比较进度。`
    const more = sides.map((b) => link(b.url + '#against', '换一本和' + name(b) + '比 →', 'more')).join('')
    page(
      pairUrl(a, b),
      title + '怎么选？章长、进度与阅读时间',
      summary,
      article(
        `<p class="overline">选书对照　/　${date}</p><h1>${safe(title)}怎么选？</h1>
      <p class="lead">${safe(insight(a, b))}</p><div class="in-common"><b>共同题材</b>${termList(shared)}</div>`,
        `<div class="book-duo">${profile(a, 'a', b)}${profile(b, 'b', a)}</div>
      <p class="fine">标签来自已列书目。未列某一标签，不能证明作品没有相关情节。</p>
      ${estimator(a, b)}${context(p)}
      <section class="another"><h2>再比一组</h2>${more}${link(root, '从其他书名开始 →', 'more')}</section>
      <p class="footnote">计算使用 ${date} 的书目快照，连载作品以当前已列章节为限。${link('/about/#method', '计算方法与选书范围', 'more')}</p>`,
        [link('/books/', '小说书库'), link(root, '选书对照')],
      ),
      root,
      {
        '@type': 'WebPage',
        name: title + '选书对照',
        about: sides.map((b) => ({
          '@type': 'Book',
          name: b.title,
          url: 'https://acgwenku.github.io' + b.url,
        })),
      },
    )
  }
  return {
    intro,
    menu,
    render() {
      directory()
      for (const pair of pairs) detail(pair)
      console.log({ comparisons: pairs.length, participatingBooks: active.length })
    },
  }
}
