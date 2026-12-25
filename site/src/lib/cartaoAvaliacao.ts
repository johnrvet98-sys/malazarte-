// Cartões em retrato (640 × 1120) para o leque de avaliações, desenhados em SVG.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

function quebrar(texto: string, max: number) {
  const linhas: string[] = []
  let atual = ''
  for (const p of texto.split(' ')) {
    if ((atual + ' ' + p).trim().length > max) { linhas.push(atual.trim()); atual = p } else atual += ' ' + p
  }
  if (atual.trim()) linhas.push(atual.trim())
  return linhas
}

const DEFS = `<defs>
<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8C6100"/><stop offset=".3" stop-color="#D4A017"/><stop offset=".5" stop-color="#FFF1A6"/><stop offset=".72" stop-color="#FFD326"/><stop offset="1" stop-color="#A87500"/></linearGradient>
<radialGradient id="r" cx=".9" cy=".05" r="1.1"><stop offset="0" stop-color="#3d2e0b"/><stop offset=".5" stop-color="#100e0b"/><stop offset="1" stop-color="#060606"/></radialGradient>
</defs><rect width="640" height="1120" fill="url(#r)"/><rect x="18" y="18" width="604" height="1084" rx="34" fill="none" stroke="url(#g)" stroke-opacity=".35" stroke-width="2"/>`
const estrela = (x: number, y: number, s = 2) => `<path transform="translate(${x} ${y}) scale(${s})" d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z" fill="url(#g)"/>`
const url = (svg: string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="640" height="1120" viewBox="0 0 640 1120">${DEFS}${svg}</svg>`)
const SERIF = `font-family="Georgia,'Times New Roman',serif"`, SANS = `font-family="Helvetica,Arial,sans-serif"`

export function cartaoAvaliacao(nome: string, texto: string, estrelas: number) {
  const linhas = quebrar(texto, 19)
  const tam = 46, alt = 60
  const y0 = 600 - ((linhas.length - 1) * alt) / 2
  return url(`
${Array.from({ length: estrelas }, (_, i) => estrela(58 + i * 54, 120)).join('')}
<g ${SERIF} font-style="italic" font-size="${tam}" fill="#F3F1EC">${linhas.map((l, i) => `<text x="58" y="${y0 + i * alt}">${esc(l)}</text>`).join('')}</g>
<rect x="58" y="940" width="96" height="2" fill="url(#g)"/>
<text x="58" y="1000" ${SANS} font-weight="700" font-size="40" fill="#F3F1EC">${esc(nome)}</text>
<text x="58" y="1044" ${SANS} font-size="22" letter-spacing="5" fill="#858585">AVALIAÇÃO NO GOOGLE</text>`)
}

export function cartaoNota(nota: string, total: number) {
  return url(`
<text x="320" y="560" text-anchor="middle" ${SANS} font-weight="700" font-size="250" letter-spacing="-18" fill="url(#g)">${esc(nota)}</text>
${Array.from({ length: 5 }, (_, i) => estrela(152 + i * 70, 620, 2.6)).join('')}
<text x="320" y="770" text-anchor="middle" ${SANS} font-size="30" letter-spacing="6" fill="#F3F1EC">${total} AVALIAÇÕES</text>
<text x="320" y="814" text-anchor="middle" ${SANS} font-size="24" letter-spacing="6" fill="#858585">NO GOOGLE</text>`)
}

export function cartaoConvite() {
  return url(`
${estrela(272, 330, 4)}
<g ${SERIF} font-style="italic" font-size="54" fill="#F3F1EC" text-anchor="middle">
<text x="320" y="540">Cortou com</text><text x="320" y="608">a gente?</text></g>
<text x="320" y="700" text-anchor="middle" ${SANS} font-size="28" letter-spacing="5" fill="url(#g)">DEIXE A SUA AVALIAÇÃO</text>
<rect x="272" y="760" width="96" height="2" fill="url(#g)"/>`)
}
