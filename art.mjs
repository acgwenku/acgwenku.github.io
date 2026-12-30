// Original night train landscape. All positions are deterministic so rebuilt pages stay identical.
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
const path = (d, fill, other = '') => `<path d="${d}" fill="${fill}" ${other}/>`
const shape = (x, y, w, h, c, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`
const disk = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const line = (d, stroke, width = 1) => path(d, 'none', `stroke="${stroke}" stroke-width="${width}"`)
const wrap = (w, h, a) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${a}</svg>`
const grad = (id, cols) =>
  `<linearGradient id="${id}" x2="0" y2="1">${cols.map((c, i) => `<stop offset="${i / (cols.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`
const bird = (x, y, z) =>
  `<g transform="translate(${x} ${y}) scale(${z})">${path('M0 0Q8 -1 13 5Q20 0 27 1Q20 2 13 8Q6 2 0 0', '#18183e')}</g>`
function cloud(x, y, k) {
  const profile =
    'M0 80 Q25 63 51 64 Q55 41 82 43 Q87 19 116 25 C128 -9 181 -13 195 22 Q225 8 241 42 Q274 36 283 63 Q308 63 339 81 Z'
  return `<g transform="translate(${x} ${y}) scale(${k})">${path(profile, '#7161ab')}${path('M11 80L46 73Q83 46 100 65Q129 37 162 50Q178 26 201 34Q229 35 233 55Q268 52 277 72L338 81Z', '#645699')}${path('M87 84Q123 60 165 67Q177 44 204 57Q218 45 239 66L303 83Z', '#5d4c92')}${shape(-32, 80, 275, 4, '#9a78c1', 2)}</g>`
}
export function landscape() {
  const far = '#865199',
    town = '#34386f',
    iron = '#121533'
  const car = `${shape(0, 0, 164, 54, '#173762', 6)}${shape(2, 1, 160, 47, '#fff0c5', 4)}${shape(8, -5, 61, 6, '#7aa0bd', 2)}${shape(100, -4, 29, 5, '#345680', 1)}${shape(1, 30, 162, 9, '#ff7143')}${shape(2, 41, 160, 2, '#e5463c')}${repeat(8, (i) => shape(i * 19 + 8, 7, 15, 19, '#164061', 2) + shape(i * 19 + 9, 8, 13, 13, i % 3 ? '#ffd67b' : '#ffa25d', 1) + shape(i * 19 + 9, 8, 13, 3, '#fff1a0'))}${repeat(2, (i) => shape(i * 95 + 22, 48, 26, 9, iron, 3) + line(`M${i * 95 + 23} 5v41m22 0V5`, '#62809e'))}`
  return wrap(
    1000,
    430,
    `<defs>${grad('sky', ['#161742', '#514697', '#b672a0', '#ffc998'])}${grad('lake', ['#46408a', '#292653'])}</defs>
 ${shape(0, 0, 1000, 430, 'url(#sky)')}
 ${repeat(100, (i) => disk((i * 277) % 999, (i * 61) % 205, 0.6 + (i % 3) / 3, '#fff9e6'))}
 ${disk(718, 88, 52, '#fff2bc') + disk(718, 88, 65, '#ffdfa329') + disk(718, 88, 77, '#ffdfa311')}
 ${cloud(17, 125, 1.45) + cloud(242, 89, 0.94) + cloud(742, 74, 0.94) + cloud(494, 130, 0.54) + cloud(576, 169, 0.42)}
 ${path('M0 212L240 164L333 186L445 137L486 169L535 155L698 216L806 176L940 151L1000 183V286H0Z', '#cd7ea1')}
 ${path('M0 232L322 208L396 182L488 201L573 179L667 215L747 223L844 170L903 178L963 151L1000 165V270H0Z', far)}
 ${shape(0, 241, 1000, 189, 'url(#lake)')}
 ${repeat(98, (i) => shape((i * 197) % 991, 245 + ((i * 23) % 184), 13 + ((i * 13) % 42), 1 + (i % 2), i % 3 ? '#6659a2' : '#a987bb', 1))}
 ${path('M448 256L550 219L590 211L673 219L766 165L809 178L920 112L1000 147V261L518 267Z', '#553f84')}
 ${repeat(63, (i) => {
   const x = i * 9 + 454,
     y = 257 - ((i * 19) % 23) - Math.floor(i * 0.63)
   return (
     shape(x, y, 14, 265 - y, i % 4 ? town : '#4e4788') +
     shape(x + 1, y + 1, 11, 6, i % 3 ? '#9775bd' : '#f7d3a1')
   )
 })}
 ${path('M336 304Q521 252 603 265T820 225L1000 211V317Z', '#292659')}
 ${repeat(12, (i) => shape(370 + i * 73, 339, 14, 120, iron) + line(`M${377 + i * 73} 343l60 60m0 -60l-60 60`, iron, 5))}
 <g transform="translate(365 277)">${repeat(4, (i) => `<g transform="translate(${i * 166} 0)">${car}</g>`)}</g>
 ${shape(305, 334, 695, 12, iron)}${shape(333, 348, 667, 4, '#575484')}
 ${repeat(4, (i) => {
   const x = 330 + i * 202
   return (
     shape(x, 203, 5, 136, iron) +
     shape(x - 26, 213, 59, 4, iron) +
     line(`M${x - 22} 214l24 25 24 -25M${x} 216q101 34 202 0M${x} 245h202M${x} 211l202 35`, iron, 1.7)
   )
 })}
 ${line('M285 55Q596 238 936 144L1000 113M390 43Q621 206 936 135L1000 107', iron, 1.6)}
 ${shape(930, 76, 10, 346, iron)}${shape(905, 102, 60, 5, iron)}${shape(903, 134, 64, 5, iron)}
 ${bird(495, 64, 0.91) + bird(522, 88, 0.62) + bird(564, 51, 0.47)}
 ${path('M0 262Q226 268 396 340L600 430H0ZM666 430L861 396L909 365L1000 348V430Z', '#0e112e')}
 ${repeat(65, (i) => {
   const x = 770 + ((i * 83) % 260),
     y = 435 - (x - 780) * 0.33 - ((i * 13) % 44)
   return (
     path(`M${x} 430l${i % 2 ? -10 : 8} ${Math.round(y - 430)}l12 23Z`, iron) +
     disk(x, y, 2 + (i % 3), i % 3 ? '#f5ad4b' : '#ffefb3')
   )
 })}`,
  )
}
export function mark() {
  return wrap(
    40,
    40,
    shape(0, 0, 40, 40, '#ffce70', 11) +
      path('M5 10Q13 8 19 13V32Q12 27 5 29ZM35 10Q27 8 21 13V32Q28 27 35 29Z', '#201c45') +
      path('M26 8v13l3-3 3 3V8Z', '#f67563'),
  )
}
