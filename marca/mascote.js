// Pingo, a mascote: um ponto com olhos pequenos e um caracol feito da mesma linha de caneta que desenha o livro. Pingo.criar({ expressao, tamanho, variante, vivo }) devolve um <svg> com .expressao(nome), .olhar(x, y) e .parar().
// Cada olho é um só traço grosso de pontas redondas (início, controlo, fim, espessura), por isso qualquer expressão se transforma em qualquer outra.
window.Pingo = (() => {
  const NS = 'http://www.w3.org/2000/svg', calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ABERTO = [0, -5.5, 0, 0, 0, 5.5, 12], SORRISO = [-9, 4, 0, -13, 9, 4, 6.5], FECHADO = [-8, 0, 0, 4, 8, 0, 5.5], GRANDE = [0, -2.5, 0, 0, 0, 2.5, 18], SEM = [0, 0, 0, 0, 0, 0, 0];
  // e, d: olhos; v: distância ao centro; y: altura; olha: desvio do olhar; sx, sy: corpo; r: inclinação; b: boca
  const N = { e: ABERTO, d: ABERTO, v: 18, y: 5, ox: 0, oy: 0, sx: 1, sy: 1, r: 0, b: SEM };
  const EXPRESSOES = {
    calmo: { nome: 'Calmo' }, feliz: { nome: 'Feliz', e: SORRISO, d: SORRISO, y: 4, sx: .98, sy: 1.03 }, curioso: { nome: 'Curioso', ox: 9, oy: -9, r: 9 }, surpreso: { nome: 'Surpreso', e: GRANDE, d: GRANDE, v: 20, y: 1, sx: .95, sy: 1.07 },
    piscar: { nome: 'A piscar o olho', d: SORRISO, r: -5 }, sono: { nome: 'Com sono', e: FECHADO, d: FECHADO, y: 11, sx: 1.06, sy: .92 }, triste: { nome: 'Triste', e: [2.5, -5, 0, 0, -2.5, 4.5, 11], d: [-2.5, -5, 0, 0, 2.5, 4.5, 11], y: 15, sx: 1.04, sy: .95 }, atento: { nome: 'Atento', oy: 11, e: [0, -4, 0, 0, 0, 4, 12], d: [0, -4, 0, 0, 0, 4, 12] },
    marco: { nome: 'Um marco', e: SORRISO, d: SORRISO, y: 1, sx: .95, sy: 1.08, cor: 1 } };
  // o caracol: olhos mais pequenos, juntos e em baixo; c é a inclinação do cabelo e k o quanto estica
  const cA = [0, -1, 0, 0, 0, 1, 10], cS = [-6, 3, 0, -8, 6, 3, 5], cF = [-5.5, 0, 0, 3, 5.5, 0, 4.5], cG = [0, -1, 0, 0, 0, 1, 14];
  const CARACOL = { calmo: {}, feliz: { e: cS, d: cS, y: 16, c: 7, k: 1.06 }, curioso: { c: 14 }, surpreso: { e: cG, d: cG, y: 13, v: 14, c: -4, k: 1.2 }, piscar: { d: cS, c: 10 }, sono: { e: cF, d: cF, y: 21, c: 26, k: .84 }, triste: { e: [1, -2, 0, 0, -1, 2, 9.5], d: [-1, -2, 0, 0, 1, 2, 9.5], y: 24, c: 34, k: .82 }, atento: { c: 8 }, marco: { e: cS, d: cS, y: 14, c: 0, k: 1.16 } };
  const BOCAS = { calmo: [-4, 0, 0, 5, 4, 0, 4], feliz: [-8, -2, 0, 10, 8, -2, 4.5], curioso: [-3, 0, 0, 2, 4, -1, 4], surpreso: [0, 0, 0, .5, 0, 1, 9], piscar: [-6, 0, 0, 8, 7, -2, 4.5], sono: [-3, 0, 0, 2, 3, 0, 4], triste: [-6, 3, 0, -5, 6, 3, 4.5], atento: [-3, 0, 0, 1, 3, 0, 4], marco: [-8, -2, 0, 11, 8, -2, 4.5] };
  const el = (n, a) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); return e; }, plano = x => [...x.e, ...x.d, x.v, x.y, x.ox, x.oy, x.sx, x.sy, x.r, x.cor || 0, ...x.b, x.c || 0, x.k || 1];
  function criar({ expressao = 'calmo', tamanho = 96, variante = 'caracol', vivo = true, rotulo = '' } = {}) {
    const s = el('svg', { viewBox: '-60 -60 120 120', width: tamanho, height: tamanho, class: 'pingo', style: 'overflow:visible', ...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': 'true' }) }), g = el('g', {}), o = variante === 'argola', cr = variante === 'caracol', tinta = 'var(--cor-ponto-vivido, #1c1d1f)', olho = o ? tinta : '#fff';
    const corpo = el('circle', { r: o ? 45.5 : 50, cx: 0, cy: 0, fill: o ? 'none' : tinta, ...(o ? { stroke: tinta, 'stroke-width': 9 } : {}) }), verm = el('circle', { r: 50, fill: 'var(--cor-ponto-marco, #cf3a14)', opacity: 0 }), T = [0, 1, 2].map(() => el('path', { fill: 'none', stroke: olho, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' })); const cab = [tinta, 'var(--cor-ponto-marco, #cf3a14)'].map(c => el('path', { d: 'M-2-28C-6-44-2-56 8-57C19-58 21-44 12-43C5-42 4-51 11-52', fill: 'none', stroke: c, 'stroke-width': 5, 'stroke-linecap': 'round' })); if (cr) g.append(...cab);
    g.append(corpo, ...(o ? [] : [verm]), ...T); s.append(g);
    let cara = 1; let nome = expressao, de, para, atual, t0, raf, extra = [0, 0], pisca = 0, relogio;
    const alvo = n => plano({ ...N, ...(cr ? { e: cA, d: cA, v: 13, y: 17 } : {}), ...EXPRESSOES[n], ...(cr ? { e: cA, d: cA, v: 13, y: 17, ...CARACOL[n] } : {}), b: variante === 'boca' ? BOCAS[n] : SEM });
    function pintar(p, f = 0) { const [v, y, ox, oy, sx, sy, r, cor] = p.slice(14, 22), gx = ox + extra[0], gy = oy + extra[1], lado = Math.hypot(gx, gy) > 14 ? 14 / Math.hypot(gx, gy) : 1, X = gx * lado, Y = Math.min(gy * lado * (cr ? .8 : 1), (cr ? 33 : 19) - y), vv = v * (1 - Math.abs(X) / 90);
      g.setAttribute('transform', `translate(0 ${50 * (1 - sy)}) rotate(${r} 0 50) scale(${sx} ${sy})`); verm.setAttribute('opacity', cor);
      if (cr) { for (const c of [corpo, verm]) { c.setAttribute('r', 50 - 8 * cara); c.setAttribute('cy', 8 * cara); } cab.forEach((c, i) => { c.setAttribute('transform', `translate(0 -30) rotate(${p[29] + X * .9}) scale(${.6 + .4 * cara} ${p[30] * cara}) translate(0 30)`); c.setAttribute('opacity', (i ? cor : 1) * Math.min(1, cara * 3)); }); }
      [[p.slice(0, 7), -vv], [p.slice(7, 14), vv], [p.slice(22, 29), 0]].forEach(([q, x], i) => { const cy = i === 2 ? y + 21 + Y : y + Y, k = i === 2 ? 1 : 1 - f; T[i].setAttribute('stroke-width', i === 2 ? q[6] : q[6] * (1 - f * .45)); T[i].setAttribute('d', `M${x + X + q[0] - (i < 2 ? f * 6 * (Math.abs(q[4] - q[0]) < 6) : 0)} ${cy + q[1] * k}Q${x + X + q[2]} ${cy + q[3] * k} ${x + X + q[4] + (i < 2 ? f * 6 * (Math.abs(q[4] - q[0]) < 6) : 0)} ${cy + q[5] * k + .01}`); T[i].setAttribute('visibility', q[6] < .1 ? 'hidden' : 'visible'); }); }
    function mudar(n, dur = 280) { nome = n; de = atual ? [...atual] : alvo(n); para = alvo(n); cancelAnimationFrame(raf); if (calmo || !atual) { atual = para; return pintar(atual); } t0 = null;
      const p = t => { t0 ??= t; const u = Math.min(1, (t - t0) / dur), k = 1 - (1 - u) ** 3; atual = de.map((a, i) => a + (para[i] - a) * k); pintar(atual, pisca); if (u < 1) raf = requestAnimationFrame(p); }; raf = requestAnimationFrame(p); }
    function piscadela() { let i; const p = t => { i ??= t; const u = Math.min(1, (t - i) / 170); pisca = Math.sin(u * Math.PI); pintar(atual, pisca); if (u < 1) requestAnimationFrame(p); else { pisca = 0; pintar(atual); } }; requestAnimationFrame(p); }
    const agendar = () => { relogio = setTimeout(() => { if (!s.isConnected) return; if (['calmo', 'curioso', 'atento', 'triste'].includes(nome) && !document.hidden) piscadela(); agendar(); }, 1800 + Math.random() * 3200); };
    mudar(expressao); if (vivo && !calmo) agendar();
    s.expressao = mudar; s.piscadela = piscadela; s.olhar = (x, y) => { extra = [x, y]; pintar(atual, pisca); }; s.parar = () => clearTimeout(relogio); s.olhos = a => { cara = a; T.forEach(t => t.setAttribute('opacity', a)); pintar(atual, pisca); }; // 0 devolve-o a um ponto simples
    Object.defineProperty(s, 'nome', { get: () => nome }); return s;
  }
  // segue o ponteiro com os olhos
  function seguir(p, onde = window) { if (calmo) return; onde.addEventListener('pointermove', e => { const r = p.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2, d = Math.hypot(x, y) || 1, k = Math.min(13, d / 14); p.olhar(x / d * k, y / d * k); }); }
  return { criar, seguir, EXPRESSOES };
})();
