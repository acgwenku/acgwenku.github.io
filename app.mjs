import { matches, filterBooks, normalize, readingPlan } from './model.mjs'
const form = document.querySelector('[data-search]')
if (form) {
  const input = form.elements.q,
    list = document.getElementById('lookup'),
    out = document.getElementById('status')
  const cards = [...list.querySelectorAll('[data-words]')]
  const sections = [...list.querySelectorAll('section')]
  const count = () => {
    const query = input.value.trim()
    const hits = cards.filter((card) => {
      card.hidden = !matches(card.dataset.words, query)
      return !card.hidden
    })
    for (const section of sections) section.hidden = !section.querySelector('[data-words]:not([hidden])')
    out.textContent = !query
      ? ''
      : hits.length
        ? `找到 ${hits.length} 个相关词条`
        : '没有找到相关词条，试试 R18、纯爱或 NTR。'
    form.querySelector('[type=reset]').hidden = !query
    list.classList.toggle('filtered', !!query)
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    count()
    const first = list.querySelector('[data-words]:not([hidden])')
    if (first) {
      first.focus()
      first.scrollIntoView({ block: 'center' })
    }
  })
  input.addEventListener('input', count)
  form.addEventListener('reset', () => {
    requestAnimationFrame(() => {
      count()
      input.focus()
    })
  })
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      form.reset()
    }
  })
  window.addEventListener('pageshow', count)
  count()
}
const tool = document.querySelector('#pick')
if (tool) {
  const [a, b] = tool.querySelectorAll('select'),
    panels = document.querySelector('#panels'),
    hint = document.querySelector('#hint')
  const draw = () => {
    const selected = [a.value, b.value]
    const two = new Set(selected).size === 2
    hint.textContent = two ? '' : '两个位置选中了同一个词，请换一个词再比较。'
    panels.replaceChildren(
      ...[...new Set(selected)].map((id) => document.getElementById('panel-' + id).content.cloneNode(true)),
    )
    for (const link of document.querySelectorAll('[data-pair]'))
      link.hidden = !two || !link.dataset.pair.split(' ').every((id) => selected.includes(id))
  }
  tool.addEventListener('change', draw)
  window.addEventListener('pageshow', draw)
  draw()
}
document.documentElement.classList.add('ready')

const finder = document.querySelector('#finder')
if (finder) {
  const container = document.getElementById('volumes')
  const stats = document.getElementById('matches')
  const nav = document.getElementById('pager')
  const [prev, next] = nav.querySelectorAll('button')
  const jump = nav.querySelector('select')
  const dict = JSON.parse(document.getElementById('glossary').textContent)
  const rows = [...container.querySelectorAll('.volume')].map((node) => ({
    node,
    key: node.dataset.key,
    terms: node.dataset.terms.split(' '),
    done: node.dataset.done,
    words: Number(node.dataset.words),
    chapters: Number(node.dataset.chapters),
  }))
  const size = 36
  let hits = [],
    current = 0
  function show(index, move = false) {
    const pages = Math.ceil(hits.length / size)
    current = Math.max(0, Math.min(index, pages - 1))
    const start = current * size
    const visible = hits.slice(start, start + size)
    container.replaceChildren(...visible.map((row) => row.node))
    stats.textContent = hits.length
      ? `共 ${hits.length.toLocaleString('zh-Hans')} 本　·　第 ${start + 1}–${start + visible.length} 本`
      : '所选条件没有匹配书目。可减少关键词，或清空筛选。'
    jump.value = String(current)
    nav.hidden = pages <= 1
    prev.disabled = current === 0
    next.disabled = current + 1 >= pages
    if (move) {
      stats.focus({ preventScroll: true })
      stats.scrollIntoView({ block: 'start' })
    }
  }
  function refresh() {
    hits = filterBooks(rows, dict, Object.fromEntries(new FormData(finder)))
    jump.replaceChildren(
      ...Array.from(
        { length: Math.ceil(hits.length / size) },
        (_, n) => new Option('第 ' + (n + 1) + ' 页', String(n)),
      ),
    )
    show(0)
  }
  function readTag() {
    const hash = new URL(document.URL).hash
    if (hash.startsWith('#tag-')) {
      const key = hash.slice(5)
      if (dict.some(([id]) => id === key)) finder.elements.topic.value = key
    }
    refresh()
  }
  function clearHash() {
    const current = new URL(document.URL)
    if (current.hash.startsWith('#tag-')) history.replaceState(null, '', current.pathname)
  }
  finder.addEventListener('submit', (event) => {
    event.preventDefault()
    refresh()
    show(0, true)
  })
  finder.addEventListener('input', (event) => {
    if (event.target.name === 'topic') clearHash()
    refresh()
  })
  finder.addEventListener('reset', () => {
    clearHash()
    requestAnimationFrame(() => {
      refresh()
      finder.elements.query.focus()
    })
  })
  prev.addEventListener('click', () => show(current - 1, true))
  next.addEventListener('click', () => show(current + 1, true))
  jump.addEventListener('change', () => show(Number(jump.value), true))
  window.addEventListener('hashchange', readTag)
  window.addEventListener('pageshow', (event) => {
    if (!event.persisted) readTag()
  })
  readTag()
}

const pace = document.getElementById('pace')
if (pace) {
  const [a, b] = JSON.parse(pace.dataset.totals)
  const minutes = document.getElementById('minutes'),
    speed = document.getElementById('speed')
  const refresh = () => {
    const plan = readingPlan(a, b, Number(speed.value), Number(minutes.value))
    document.getElementById('minutes-label').textContent = minutes.value + ' 分钟'
    document.querySelectorAll('.estimate').forEach((node, i) => {
      node.querySelector('[data-days]').textContent = plan[i].days.toLocaleString('zh-Hans') + ' 天'
      node.querySelector('[data-session]').textContent = plan[i].text
    })
  }
  pace.addEventListener('input', refresh)
  pace.addEventListener('change', refresh)
  pace.addEventListener('reset', () => requestAnimationFrame(refresh))
  pace.addEventListener('submit', (e) => e.preventDefault())
  window.addEventListener('pageshow', refresh)
  refresh()
}
const findPair = document.getElementById('pair-find')
if (findPair) {
  const input = findPair.querySelector('input'),
    items = [...document.querySelectorAll('[data-find]')]
  function narrow() {
    const keys = input.value
      .split(/[\s，,、]+/u)
      .map(normalize)
      .filter(Boolean)
    let count = 0
    for (const a of items) {
      a.hidden = !keys.every((q) => a.dataset.find.includes(q))
      if (!a.hidden) count++
    }
    document.getElementById('pair-count').textContent = count
      ? '共 ' + count + ' 本可对照'
      : '未找到可对照书目。请减少条件或到书库查看其他书目。'
  }
  findPair.addEventListener('submit', (e) => {
    e.preventDefault()
    narrow()
  })
  findPair.addEventListener('reset', () => requestAnimationFrame(narrow))
  input.addEventListener('input', narrow)
  window.addEventListener('pageshow', narrow)
  narrow()
}
