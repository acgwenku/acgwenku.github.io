import { matches } from './model.mjs'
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
