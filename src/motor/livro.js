// O meu livro: um livro desenhado num só traço, que se folheia. Cada marco ocupa uma dupla de páginas, sempre as duas à vista.
// O Pingo é a ponta da caneta: percorre o caminho, a linha aparece atrás dele, e fica parado onde ela acaba.
window.LIVRO = (() => {
  const $ = s => document.querySelector(s), NS = 'http://www.w3.org/2000/svg', calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, V = () => window.VIDA;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; }, cam = a => { const p = document.createElementNS(NS, 'path'); for (const k in a) p.setAttribute(k, a[k]); return p; };
  const dl = $('#livro'), palco = $('#lv-palco'), base = $('#lv-base'), topo = $('#lv-topo'), pingo = Pingo.criar({ tamanho: 72, expressao: 'calmo' }); pingo.classList.add('lv-pingo');
  let G, duplas = [], i = 0, ocupado = false, vez = 0, notas = [], esq, dir, folha;

  // ---------- geometria ----------
  // ondular: a altura de uma página aberta, da lombada (0) à margem (1)
  const ondular = u => onda(u) * G.o, onda = u => { const P = [[0, 20], [.05, 6], [.13, -8], [.3, -18], [.6, -15], [.85, -5], [1, 2]]; for (let k = 1; k < P.length; k++) if (u <= P[k][0]) { const [a, b] = P[k - 1], [c, d] = P[k], t = (u - a) / (c - a), s = t * t * (3 - 2 * t); return b + (d - b) * s; } return 2; };
  const tremer = (x, y, k = 1) => [x + (Math.sin(y * .031 + x * .011) * 1.5 + Math.sin(y * .083) * .7) * k, y + (Math.sin(x * .027 + y * .013) * 1.5 + Math.sin(x * .071) * .7) * k];
  function curva(P) { // Catmull-Rom: uma linha contínua por todos os pontos
    let d = `M${P[0].map(n => n.toFixed(1))}`; for (let k = 0; k < P.length - 1; k++) { const a = P[k - 1] || P[k], b = P[k], c = P[k + 1], e = P[k + 2] || c; d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(n => n.toFixed(1))}`; } return d;
  }
  function medir() {
    // três formatos: ecrã grande, telemóvel ao alto e telemóvel deitado. 'so' é o traço dos dois últimos, mais leve.
    const deitado = innerHeight < 500 && innerWidth > innerHeight, pe = !deitado && innerWidth < 760, so = deitado || pe;
    dl.classList.toggle('deitado', deitado); dl.classList.toggle('pe', pe);
    const r = palco.parentElement.getBoundingClientRect(), alto = Math.min(540, Math.max(400, r.height / (r.width / 390)));
    G = deitado ? { so, W: 720, H: 330, gx: 360, w: 282, y0: 24, h: 256, o: .55 } : pe ? { so, W: 390, H: alto, gx: 195, w: 180, y0: 26, h: alto - 78, o: .55 } : { so, W: 1200, H: 730, gx: 600, w: 470, y0: 62, h: 570, o: 1 };
    G.s = Math.min(r.width / G.W, r.height / G.H, 1.15); palco.style.width = G.W + 'px'; palco.style.height = G.H + 'px'; palco.style.transform = `translate(-50%,-50%) scale(${G.s})`; palco.classList.toggle('so', so);
    G.borda = (innerWidth / G.s - G.W) / 2; [base, topo].forEach(s => s.setAttribute('viewBox', `0 0 ${G.W} ${G.H}`));
  }
  function traco() { // o caminho inteiro, sem levantar a caneta
    const { gx, w, y0, h, so } = G, n = 11, lado = (s, y, ida, f = 0) => Array.from({ length: n + 1 }, (_, k) => { const u = ida ? k / n : 1 - k / n; return tremer(gx + s * u * (w + f), y + ondular(u)); }), vert = (x, a, b, curv) => [.2, .4, .6, .8].map(t => tremer(x + Math.sin(t * Math.PI) * curv, a + (b - a) * t, 1.4)), y1 = y0 + h, chao = y1 + 34;
    // q: folga à volta do livro; no telemóvel há pouca, e o Pingo acaba encostado ao canto em vez de sair para a direita
    const q = so ? .35 : 1, P = [], entrada = -G.borda - 60; for (let x = entrada; x < gx - w - 70 * q; x += 90) P.push(tremer(x, chao, 2));
    P.push([gx - w - 34 * q, chao - 3], [gx - w - 8 * q, y1 + 22], ...lado(-1, y1, false), ...vert(gx + 3, y1 + 18 * G.o, y0 + 18 * G.o, 5 * q), ...lado(-1, y0, true), [gx - w - 5 * q, y0 + 9], ...vert(gx - w, y0, y1, -5 * q), [gx - w - 6 * q, y1 + 12 * G.o], ...lado(-1, y1 + 13 * G.o, false, 4 * q).slice(1), ...lado(1, y1 + 13 * G.o, true, 5 * q).slice(1), [gx + w + 13 * q, y1 + 4], ...vert(gx + w, y1, y0, 5 * q), [gx + w + 4 * q, y0 + 9], ...lado(1, y0, false), ...vert(gx - 3, y0 + 18 * G.o, y1 + 18 * G.o, -4 * q), ...lado(1, y1, true));
    if (so) P.push([gx + w + 5, y1 + 16], [gx + w, chao - 4], [gx + w - 14, chao], [gx + w - 26, chao + 1]);
    else P.push([gx + w + 14, y1 + 22], [gx + w + 40, chao - 1], [gx + w + 62, chao + 1], [gx + w + 78, chao]);
    return curva(P);
  }

  // ---------- páginas ----------
  function pagina(c) { const p = el('div', 'lv-pag ' + c); p.style.cssText = `top:${G.y0}px;width:${G.w}px;height:${G.h}px;${c === 'e' ? `left:${G.gx - G.w}px` : `left:${G.gx}px`}`; return p; }
  const argola = r => { // moldura de uma fotografia: a mesma caneta dá uma volta e meia
    const s = document.createElementNS(NS, 'svg'), P = []; s.setAttribute('viewBox', '-120 -120 240 240'); s.setAttribute('class', 'lv-argola'); s.setAttribute('aria-hidden', 'true'); for (let k = 0; k <= 34; k++) { const a = -2.2 + k * .22, q = 106 + Math.sin(k * .7 + r) * 1.8 + k * .13; P.push([Math.cos(a) * q, Math.sin(a) * q]); } s.append(cam({ d: curva(P), class: 'lv-linha fina' })); return s; };
  function figura(m, k) { const f = el('div', 'lv-fig'); if (m.foto) { const i = new Image(); i.src = m.foto; i.alt = ''; f.append(i, argola(k)); } else { const c = V().cats.find(c => c.id === m.cat); f.classList.add('sem'); f.append(c?.icone ? Ponto.figura(c.icone) : el('i', 'ponto marco')); } return f; }
  function texto(m) { const v = V(), t = el('div', 'lv-txt'), n = v.anosEm(m.d); t.append(el('p', 'lv-ano', v.ano(m.d)), el('h3', m.nome.length > 22 ? 'longo' : '', m.nome), el('p', 'lv-data', `${v.longa(m.d)}${m.nasc ? '' : `, ${n} ${n === 1 ? 'ano' : 'anos'}`}`)); if (m.nota) t.append(el('p', 'lv-nota', m.nota)); return t; }
  const numero = d => el('p', 'lv-num', V().num(Math.round((d - V().nasc) / 864e5) + 1));
  function encher() {
    notas = V().notas(); const v = V(), hoje = Math.round((v.hoje - v.nasc) / 864e5) + 1;
    duplas = [{ nome: 'Capa', e: () => [], d: () => { const t = el('div', 'lv-rosto'); t.append(el('h3', '', 'A minha vida, até hoje'), el('p', '', `Desde ${v.longa(v.nasc)}`)); return [t]; } },
      ...v.marcos.map((m, k) => ({ m, nome: `${v.ano(m.d)}, ${m.nome}`, e: () => [figura(m, k)], d: () => [texto(m), numero(m.d)] })),
      { nome: 'Hoje', fim: true, e: () => { const t = el('div', 'lv-rosto'); t.append(el('h3', '', 'Hoje')); return [t, numero(v.hoje)]; }, d: () => { const t = el('div', 'lv-rosto'); t.append(el('h3', '', 'Esta página ainda está em branco.')); const b = el('button', 'acao com-marco', 'Juntar marco'); b.type = 'button'; b.onclick = e => { e.stopPropagation(); dl.close(); $('#abrir').click(); }; t.append(b); return [t]; } }];
  }
  // um título ou uma nota compridos encolhem a letra, por níveis, até caberem na folha
  const APERTOS = ['aperto1', 'aperto2', 'aperto3', 'aperto4'];
  function caber(p) { const t = p.querySelector('.lv-txt'); p.classList.remove(...APERTOS); if (!t) return; const e = getComputedStyle(p), cima = parseFloat(e.paddingTop), baixo = p.clientHeight - parseFloat(e.paddingBottom) + 14; for (const a of APERTOS) { if (t.offsetTop >= cima && t.offsetTop + t.offsetHeight <= baixo) return; p.classList.remove(...APERTOS); p.classList.add(a); } }
  const por = (p, l) => { p.replaceChildren(...l); if (p.isConnected) caber(p); };
  function mostrar() { por(esq, duplas[i].e()); por(dir, duplas[i].d()); indice(); }
  function indice() {
    const d = duplas[i]; $('#lv-onde').textContent = d.m ? `${d.nome}. Marco ${i} de ${duplas.length - 2}` : d.nome; $('#lv-antes').disabled = i === 0; $('#lv-depois').disabled = i === duplas.length - 1; if (document.activeElement === document.body || document.activeElement?.disabled) (i ? $('#lv-antes') : $('#lv-depois')).focus({ preventScroll: true });
    const p = $('#lv-pontos'); p.replaceChildren(...duplas.slice(1, -1).map((x, k) => { const b = el('button', 'lv-p'); b.type = 'button'; b.setAttribute('aria-label', x.nome); if (k + 1 === i) b.setAttribute('aria-current', 'true'); b.append(el('i', 'ponto' + (k + 1 === i ? ' marco' : k + 1 < i ? '' : ' porvir'))); b.onclick = () => { ir(k + 1); $('#lv-pontos [aria-current]')?.focus({ preventScroll: true }); }; return b; })); const at = p.querySelector('[aria-current]'); if (at) p.scrollLeft = at.offsetLeft - p.offsetLeft - p.clientWidth / 2 + 13;
    pingo.expressao(d.fim ? 'feliz' : d.m?.nasc ? 'surpreso' : 'calmo'); pingo.olhar(-12, -7);
  }

  // ---------- folhear ----------
  function ir(n) {
    if (ocupado || n === i || n < 0 || n >= duplas.length) return; const frente = n > i, de = i; i = n; SOM.acordar(); SOM.tocar({ tipo: 'papel', v: .5 });
    const soar = () => { if (duplas[n].m) SOM.marco(notas[n - 1], .36, .14, frente ? -.4 : .4); }; let soou = false; if (calmo) { soar(); return mostrar(); } ocupado = true; const id = vez;
    // a folha que se vira tem na frente a direita da dupla anterior e no verso a esquerda da seguinte
    const A = duplas[frente ? de : n], B = duplas[frente ? n : de], f = pagina('d'), v = pagina('e'); por(f, A.d()); por(v, B.e()); f.inert = v.inert = true; f.style.transformOrigin = '0 0'; v.style.transformOrigin = '100% 0'; palco.insertBefore(f, null); palco.insertBefore(v, null); caber(f); caber(v); f.classList.add('vira'); v.classList.add('vira');
    if (frente) por(dir, duplas[n].d()); else por(esq, duplas[n].e());
    folha = folha || cam({ class: 'lv-linha folha' }); topo.append(folha); indice(); const dur = Math.abs(n - de) > 1 ? 650 : 820; let t0;
    const passo = t => { if (id !== vez) return limpar(); t0 ??= t; const u = Math.min(1, (t - t0) / dur), k = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, an = (frente ? k : 1 - k) * Math.PI, c = Math.cos(an), s = Math.sin(an), L = .2, { gx, w, y0, h } = G, m = 10; if (u > .72 && !soou) { soou = true; soar(); } // a nota cai quando a folha assenta
      // a folha dobra um pouco enquanto sobe
      const beira = (y, forca) => Array.from({ length: m + 1 }, (_, j) => { const q = j / m; return tremer(gx + q * w * c + Math.sin(q * Math.PI) * s * (frente ? 24 : -24) * G.o, y + ondular(q) * Math.abs(c) + 20 * G.o * (1 - Math.abs(c)) * (1 - q) - q * w * s * forca, .7); });
      const a = beira(y0, L), b = beira(y0 + h, L * .8).reverse(); const [p, q] = [a.at(-1), b[0]], meio = [.06, .3, .6, .94].map(z => tremer(p[0] + (q[0] - p[0]) * z + 3, p[1] + (q[1] - p[1]) * z, 1.2)); folha.setAttribute('d', curva([...a, ...meio, ...b])); const meia = c > 0; f.style.visibility = meia ? 'visible' : 'hidden'; v.style.visibility = meia ? 'hidden' : 'visible'; f.style.transform = `matrix(${Math.max(.001, c)},${-s * L},0,1,0,0)`; v.style.transform = `matrix(${Math.max(.001, -c)},${s * L},0,1,0,0)`;
      pingo.olhar(-12 + (frente ? -k : k - 1) * 2, -7 - s * 5); if (u < 1) requestAnimationFrame(passo); else limpar(); };
    const limpar = () => { f.remove(); v.remove(); folha.remove(); ocupado = false; if (id === vez) mostrar(); }; requestAnimationFrame(passo);
  }

  // ---------- abrir: a caneta desenha ----------
  async function abrir(n = 0) {
    SOM.acordar(); const pousar = () => { SOM.tocar({ tipo: 'baque', v: .4 }); SOM.tocar({ tipo: 'acorde', k: 2, v: .36 }); };
    vez++; const id = vez; ocupado = false; i = 0; palco.classList.remove('pronto'); dl.showModal(); $('#lv-depois').focus({ preventScroll: true }); medir(); encher(); i = Math.max(0, Math.min(duplas.length - 1, n)); montar(); if (calmo) { palco.classList.add('pronto'); return pousar(); }
    const p = base.firstChild, L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = L; ocupado = true; pingo.expressao('atento'); const dur = G.so ? 2000 : 2600; let t0, tocou = -1, j = 0;
    await new Promise(ok => { const passo = t => { if (id !== vez) return ok(); t0 ??= t; const u = Math.min(1, (t - t0) / dur), k = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2, q = p.getPointAtLength(L * k); p.style.strokeDashoffset = L * (1 - k); const r = u > .94 ? (u - .94) / .06 : 0; lugar(q.x, q.y - r * TAM() / 2, .45 + r * .55);
      // a caneta: uma nota a cada 130 ms, mais aguda quando vai em cima e à medida que o desenho avança
      const ag = performance.now(); if (ag - tocou >= 130 && u < .93) { SOM.nota(Math.round(4 * Math.max(0, Math.min(1, 1 - (q.y - G.y0) / G.h)) + 3 * k) + [0, 2, 1, 3][j++ % 4], .17, (q.x - G.gx) / G.w); tocou = ag; }
      u < 1 ? requestAnimationFrame(passo) : ok(); }; requestAnimationFrame(passo); });
    if (id !== vez) return; pousar(); p.style.strokeDasharray = ''; palco.classList.add('pronto'); ocupado = false; indice();
  }
  const TAM = () => G.so ? 34 : 56, lugar = (x, y, e = 1) => { pingo.style.transform = `translate(${x - 36}px,${y - 36}px) scale(${e * TAM() / 60})`; };
  function montar() {
    palco.querySelectorAll('.lv-pag').forEach(x => x.remove()); base.replaceChildren(cam({ d: traco(), class: 'lv-linha' })); topo.replaceChildren(); esq = pagina('e'); palco.insertBefore(esq, topo); esq.onclick = () => ir(i - 1); dir = pagina('d'); palco.insertBefore(dir, topo); dir.onclick = () => ir(i + 1); palco.append(pingo);
    const p = base.firstChild, f = p.getPointAtLength(p.getTotalLength()); lugar(f.x, f.y - TAM() / 2); mostrar();
  }
  $('#lv-antes').onclick = () => ir(i - 1); $('#lv-depois').onclick = () => ir(i + 1); $('#lv-fechar').onclick = () => dl.close(); dl.onclose = () => { vez++; };
  document.addEventListener('keydown', e => { if (!dl.open) return; const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: duplas.length - 1 }[e.key]; if (k !== undefined) { e.preventDefault(); ir(k); } });
  let x0 = null; palco.addEventListener('pointerdown', e => { x0 = e.clientX; }); palco.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) { ir(i + (e.clientX < x0 ? 1 : -1)); const engole = q => q.stopPropagation(); palco.addEventListener('click', engole, { capture: true, once: true }); setTimeout(() => palco.removeEventListener('click', engole, { capture: true }), 50); } x0 = null; });
  addEventListener('resize', () => { if (dl.open) { vez++; ocupado = false; medir(); montar(); palco.classList.add('pronto'); } });
  $('#abrir-livro').onclick = () => abrir(); return { abrir, ir };
})();
