// O logótipo: "temp" e três pontos, um vivido, um a meio e um por viver. Fora da licença MIT: ver LICENSE.md nesta pasta.

// Para a página: vai dentro de <span class="marca" role="img" aria-label="tempooo">.
export const LOGOTIPO = `<span aria-hidden="true">temp</span><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="50" fill="currentColor"/></svg><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" stroke-width="8"/><path d="M50 4a46 46 0 0 0 0 92z" fill="currentColor"/></svg><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="45.5" fill="none" stroke="currentColor" stroke-width="9"/></svg>`;

// Para as imagens e o vídeo: desenha o logótipo seguido de ".pt" num canvas, com a base do texto em (x, y) e o corpo s.
export function desenharLogotipo(g, x, y, s, cor, F) {
  const bola = (cx, cy, r) => { g.fillStyle = cor; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); };
  const anel = (cx, cy, r, e) => { g.strokeStyle = cor; g.lineWidth = e; g.beginPath(); g.arc(cx, cy, r - e / 2, 0, 7); g.stroke(); };
  g.font = `600 ${s}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = cor; g.letterSpacing = `${-.02 * s}px`; g.fillText('temp', x, y);
  const r = g.measureText('x').actualBoundingBoxAscent * .52; let cx = x + g.measureText('temp').width + r + s * .03; g.letterSpacing = '0px';
  bola(cx, y - r, r); cx += 2 * r + s * .045; anel(cx, y - r, r, r * .17); g.beginPath(); g.arc(cx, y - r, r * .95, Math.PI / 2, Math.PI * 1.5); g.fill(); cx += 2 * r + s * .045; anel(cx, y - r, r, r * .18);
  g.fillText('.pt', cx + r + s * .05, y);
}
