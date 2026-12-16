// Uma linha por ano. Muda só em quantos pontos se divide: 12 meses, 52 semanas ou 365 dias.
// Os dias não cabem legíveis numa só linha: cada ano dobra em 2 linhas no computador e em 5 no telemóvel.
// Ao mudar de vista os pontos partem-se ou juntam-se: cada ponto fino nasce do ponto grosso que o contém.
import * as Armazem from '@/lib/armazem';
import * as Copia from '@/lib/copia';

(() => {
  const $ = s => document.querySelector(s), DIA = 864e5, utc = s => Date.parse(s + 'T00:00:00Z');
  const EXEMPLO = new URLSearchParams(location.search).has('exemplo'), agoraD = new Date();
  const HOJE = Date.UTC(agoraD.getFullYear(), agoraD.getMonth(), agoraD.getDate()), iso = ms => new Date(ms).toISOString().slice(0, 10);
  const LIMITE = Date.UTC(agoraD.getFullYear() - 100, agoraD.getMonth(), agoraD.getDate()); // 100 anos, no máximo
  let NASC = utc('1986-03-14'), ANO0 = 1986, intro = null;
  const COR = { vivido: '#1c1d1f', contorno: '#85888e', claro: '#d3d5d9', marco: '#cf3a14', texto2: '#66696e' };
  const ORDEM = ['meses', 'semanas', 'dias'];
  let idade = 82, vista = 'semanas', V = {}, W = 0, sel = 6, foco = -1, anim = null;
  let cats = ['Família', 'Relações', 'Viagens', 'Profissional', 'Educação', 'Conquistas'].map((nome, i) => ({ id: 'c' + i, nome, icone: ['pessoas', 'coracao', 'aviao', 'mala', 'capelo', 'taca'][i] })), filtro = '', seguinte = 6;
  const escolhida = {}, soltas = {}; // por ano: a fotografia escolhida ('' = nenhuma) e as juntas sem marco
  const doAno = {}; // original -> o recorte só do ano. O marco mostra o momento, o ano mostra a cara. Os que deixam de ter fotografia ficam por gravar, e "Anular" volta a encontrá-los
  let marcos = [{ d: NASC, nome: 'Nasci', foto: null, cat: 'c0', nasc: true }];
  if (EXEMPLO) { const x = window.EXEMPLO; x.categorias.forEach(c => cats.push({ id: 'c' + seguinte++, ...c })); marcos = x.marcos.map(([d, nome, c, f, nota], k) => ({ d: utc(d), nome, nota, foto: f ? `/exemplo/${f}.jpg` : null, cat: cats.find(q => q.nome === c).id, nasc: !k })); sel = marcos.findIndex(m => m.nome === x.escolhido); document.documentElement.dataset.exemplo = ''; } else sel = 0;
  const visivel = m => !filtro || m.cat === filtro, visiveis = () => marcos.filter(visivel);
  const fotosDe = a => [...new Set([...marcos.filter(m => m.foto && ano(m.d) === a).map(m => m.foto), ...(soltas[a] || [])])];
  const fotoAno = a => { const f = fotosDe(a), e = escolhida[a]; return e === '' ? null : f.includes(e) ? e : f[0] || null; };
  const naAno = f => f && (doAno[Foto.fonte(f).orig] || f); // o que se vê no ano; escolhida e soltas guardam sempre a fotografia do marco
  const num = n => String(Math.floor(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
  const fmt = (ms, o) => new Intl.DateTimeFormat('pt-PT', { ...o, timeZone: 'UTC' }).format(ms);
  const longa = ms => fmt(ms, { day: 'numeric', month: 'long', year: 'numeric' });
  const anosEm = ms => { const a = new Date(ms), b = new Date(NASC), k = x => x.getUTCMonth() * 40 + x.getUTCDate(); return a.getUTCFullYear() - ANO0 - (k(a) < k(b) ? 1 : 0); };
  const ano = ms => new Date(ms).getUTCFullYear(), FIM = () => { const b = new Date(NASC); return Date.UTC(ANO0 + idade, b.getUTCMonth(), b.getUTCDate()); };

  // ---------- guardar no aparelho ----------
  // Cada mudança chama guardar(). Só começa a valer depois de haver data de nascimento, e nunca na vida de exemplo.
  let ativo = false, avisado = false, falhou = false, copia = null;
  function estado() {
    const usadas = new Set([...marcos.map(m => m.foto), ...Object.values(soltas).flat()].filter(Boolean)), origs = new Set([...usadas].map(u => Foto.fonte(u).orig)), seus = Object.entries(doAno).filter(([o]) => origs.has(o));
    return { nasc: NASC, idade, vista, cats: cats.map(c => ({ ...c })), seguinte, avisado, copia, marcos: marcos.map(m => ({ ...m })), soltas: Object.fromEntries(Object.entries(soltas).filter(([, l]) => l.length).map(([a, l]) => [a, [...l]])),
      escolhida: Object.fromEntries(Object.entries(escolhida).filter(([, f]) => f === '' || usadas.has(f))), ...(seus.length ? { doAno: Object.fromEntries(seus) } : {}), fotos: [...new Set([...usadas, ...seus.map(([, u]) => u)])].map(url => { const { orig, k } = Foto.fonte(url); return { url, orig, k: { ...k } }; }) };
  }
  const guardar = () => { if (ativo) estadoDaCopia(); if (ativo) Armazem.guardar(estado, ok => { if (ok) falhou = false; else if (!falhou) { falhou = true; aviso('Não consegui guardar neste aparelho. Se fechares a página, perdes o que mudaste.'); } }); };
  function repor(e) {
    NASC = e.nasc; ANO0 = ano(NASC); idade = Math.max(e.idade, anosEm(HOJE) + 1); vista = e.vista; cats = e.cats; seguinte = e.seguinte; avisado = e.avisado; copia = e.copia || null; marcos = e.marcos; sel = marcos.length - 1;
    Object.assign(soltas, e.soltas); Object.assign(escolhida, e.escolhida); Object.assign(doAno, e.doAno); e.fotos.forEach(f => Foto.repor(f.url, { orig: f.orig, k: f.k })); ate.value = idade; ativo = true;
  }

  // ---------- as três divisões do ano ----------
  const colunaDe = { // coluna do ponto que contém um dia
    meses: ms => new Date(ms).getUTCMonth(),
    semanas: ms => Math.min(51, Math.floor((ms - Date.UTC(ano(ms), 0, 1)) / (7 * DIA))),
    dias: ms => Math.round((ms - Date.UTC(ano(ms), 0, 1)) / DIA) };
  const inicio = { meses: (a, c) => Date.UTC(a, c, 1), semanas: (a, c) => Date.UTC(a, 0, 1 + 7 * c), dias: (a, c) => Date.UTC(a, 0, 1 + c) };
  const numero = { meses: ms => (ano(ms) - ANO0) * 12 + new Date(ms).getUTCMonth() - new Date(NASC).getUTCMonth() + 1, semanas: ms => (ms - NASC) / DIA / 7 + 1, dias: ms => (ms - NASC) / DIA + 1 };

  function construir(v) {
    const movel = W < 640, esq = movel ? 44 : 60, topo = 30, q = { v, esq, movel };
    // larg: distância entre pontos; gap: altura de um ano; sub: linhas por ano
    const M = { meses: movel ? { larg: (W - esq) / 12, gap: 15, d: 10 } : { larg: 42, gap: 15, d: 10.5 },
      semanas: movel ? { larg: (W - esq) / 52, gap: 8, d: 4.2 } : { larg: Math.min(14, (W - esq) / 52), gap: 13, d: 8.5 },
      dias: movel ? { larg: (W - esq - 6) / 74, gap: 27, d: 3, sub: 74 } : { larg: Math.min(4.4, (W - esq - 6) / 183), gap: 16, d: 3, sub: 183 } }[v];
    Object.assign(q, M); q.topo = topo;
    q.xy = (a, c) => M.sub ? [esq + (c % M.sub + .5) * M.larg, topo + (a - ANO0) * M.gap + Math.floor(c / M.sub) * M.larg] : [esq + (c + .5) * M.larg, topo + (a - ANO0) * M.gap];
    q.pontos = []; q.mapa = new Map();
    const cols = { meses: 12, semanas: 52, dias: 366 }[v];
    for (let a = ANO0; a <= ANO0 + idade; a++) for (let c = 0; c < cols; c++) {
      const i0 = inicio[v](a, c), i1 = c === cols - 1 || (v === 'dias') ? (v === 'dias' ? i0 + DIA : Date.UTC(a + 1, 0, 1)) : inicio[v](a, c + 1);
      if (ano(i0) !== a || i1 <= NASC || i0 >= FIM()) continue;
      const [x, y] = q.xy(a, c), e = i1 <= HOJE ? 0 : i0 <= HOJE ? 1 : 2;
      q.mapa.set(a * 400 + c, q.pontos.length); q.pontos.push({ x, y, i0, i1, e, a });
    }
    q.de = ms => q.mapa.get(ano(ms) * 400 + colunaDe[v](ms));
    q.largura = (M.sub || (v === 'dias' ? 365 : cols)) * M.larg;
    q.altura = topo + (idade + 1) * M.gap + 4;
    return q;
  }

  // ---------- desenho ----------
  const cv = $('#vida'), cx = cv.getContext('2d'), cache = {};
  const dpr = () => Math.min(3, devicePixelRatio || 1);
  function carimbo(e, d) { // 0 vivido, 1 agora, 2 por viver
    const k = e + '|' + d.toFixed(2); if (cache[k]) return cache[k];
    const f = dpr() * 2, n = Math.max(2, Math.ceil(d * f)), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), r = n / 2, t = Math.max(1.1 * f, n * .11);
    const cheio = (cor, a0 = 0, a1 = 7) => { g.fillStyle = cor; g.beginPath(); g.arc(r, r, r, a0, a1); g.fill(); };
    if (e === 0) cheio(COR.vivido);
    else if (d < 3.6) cheio(e === 1 ? COR.marco : COR.claro);
    else { g.lineWidth = t; g.strokeStyle = e === 1 ? COR.vivido : COR.contorno; g.beginPath(); g.arc(r, r, r - t / 2, 0, 7); g.stroke(); if (e === 1) cheio(COR.vivido, Math.PI / 2, Math.PI * 1.5); }
    return cache[k] = c;
  }
  const ease = u => u < .5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
  function tamanho(h) { const f = dpr(), w = Math.round(W * f), k = Math.round(h * f); if (cv.width !== w || cv.height !== k) { cv.width = w; cv.height = k; cv.style.width = W + 'px'; cv.style.height = h + 'px'; } cx.setTransform(f, 0, 0, f, 0, 0); cx.clearRect(0, 0, W, h); }

  function desenhar() {
    const q = V[vista];
    if (anim) {
      const { fino, grosso, pais, u, abre } = anim, k = ease(abre ? u : 1 - u); // 0: juntos, 1: separados
      tamanho(Math.round(grosso.altura + (fino.altura - grosso.altura) * k));
      const d = Math.round((grosso.d + (fino.d - grosso.d) * k) * 4) / 4;
      fino.pontos.forEach((p, i) => { const g = grosso.pontos[pais[i]]; if (!g) return;
        cx.drawImage(carimbo(p.e, d), g.x + (p.x - g.x) * k - d / 2, g.y + (p.y - g.y) * k - d / 2, d, d); });
      return;
    }
    tamanho(q.altura);
    if (intro) { // os dias vividos nascem por ordem; os que faltam aparecem depois
      cx.globalAlpha = intro.eixos; eixos(q); cx.globalAlpha = 1;
      q.pontos.forEach((p, i) => { if (p.e === 2) { if (!intro.resto) return; cx.globalAlpha = intro.resto; } else { const u = intro.k - i; if (u <= 0) return; cx.globalAlpha = Math.min(1, u / 8); }
        cx.drawImage(carimbo(p.e, q.d), p.x - q.d / 2, p.y - q.d / 2, q.d, q.d); });
      cx.globalAlpha = 1; return;
    }
    eixos(q);
    for (const p of q.pontos) cx.drawImage(carimbo(p.e, q.d), p.x - q.d / 2, p.y - q.d / 2, q.d, q.d);
    const i = q.pontos.findIndex(p => p.e === 1); if (q.d < 3.6 && i >= 0) { const p = q.pontos[i]; agora(p.x, p.y); }
    const ativos = new Set(foco >= 0 ? visiveis().filter(m => q.de(m.d) === foco) : marcos[sel] && visivel(marcos[sel]) ? [marcos[sel]] : []);
    visiveis().sort((a, b) => ativos.has(a) - ativos.has(b)).forEach(m => { const p = q.pontos[q.de(m.d)]; if (p) marco(p.x, p.y, q, !!m.foto, ativos.has(m)); });
    if (foco >= 0 && !ativos.size) { const p = q.pontos[foco]; cx.strokeStyle = COR.vivido; cx.lineWidth = 1.5; cx.beginPath(); cx.arc(p.x, p.y, q.d / 2 + 3, 0, 7); cx.stroke(); }
  }
  function disco(x, y, r, cor) { cx.fillStyle = cor; cx.beginPath(); cx.arc(x, y, r, 0, 7); cx.fill(); }
  function agora(x, y) { disco(x, y, 5.5, '#fff'); cx.strokeStyle = COR.vivido; cx.lineWidth = 1.2; cx.beginPath(); cx.arc(x, y, 3.6, 0, 7); cx.stroke(); cx.fillStyle = COR.vivido; cx.beginPath(); cx.arc(x, y, 3.6, Math.PI / 2, Math.PI * 1.5); cx.fill(); }
  function marco(x, y, q, foto, on) {
    const r = Math.max(q.d * .62, q.movel ? 3.4 : 3.8) * (on ? 1.35 : 1), fora = foto ? r + 3.6 : r;
    disco(x, y, fora + 1.6, '#fff'); disco(x, y, r, COR.marco);
    if (foto) { cx.strokeStyle = COR.marco; cx.lineWidth = on ? 2 : 1.4; cx.beginPath(); cx.arc(x, y, r + 2.8, 0, 7); cx.stroke(); }
  }
  function eixos(q) {
    cx.font = '13px Schibsted'; cx.fillStyle = COR.texto2; cx.textBaseline = 'middle'; cx.textAlign = 'left';
    const passo = q.gap >= 24 ? 1 : q.gap >= 13 ? 5 : 10;
    for (let a = ANO0; a <= ANO0 + idade; a++) if (a === ANO0 || (a % passo === 0 && (a - ANO0) * q.gap > 18)) cx.fillText(a, 0, q.topo + (a - ANO0) * q.gap);
    if (margem) { const y = q.topo + (margem - ANO0) * q.gap; cx.fillStyle = '#fff'; cx.fillRect(0, y - 14, q.esq - 10, 28); cx.fillStyle = COR.marco; cx.font = '600 13px Schibsted'; cx.fillText(margem, 0, y); cx.font = '13px Schibsted'; cx.fillStyle = COR.texto2; }
    if (q.sub) return;
    if (q.movel) cx.font = '12px Schibsted'; cx.textAlign = q.v === 'meses' ? 'center' : 'left';
    for (let m = 0; m < 12; m++) { const n = fmt(Date.UTC(2023, m, 1), { month: 'long' }), x = q.v === 'meses' ? q.xy(2023, m)[0] : q.esq + q.largura * m / 12 + q.d / 2;
      cx.fillText(n.slice(0, 3), x - (q.v === 'meses' ? 0 : q.d / 2), 10); }
  }
  let margem = 0;

  // ---------- lista dos marcos: à esquerda no computador, por baixo dos pontos no telemóvel ----------
  function lista() {
    const ol = $('#marcos'); (innerWidth >= 1100 ? $('.lado') : $('.tela')).append(ol);
    ol.textContent = '';
    marcos.forEach((m, k) => { if (!visivel(m)) return;
      const li = document.createElement('li'), b = document.createElement('button'), a = document.createElement('span'), n = document.createElement('span'), i = document.createElement('i');
      i.className = 'ponto ' + (m.foto ? 'com-foto' : 'marco'); n.className = 'nome'; b.className = 'item'; b.type = 'button'; a.className = 'ano'; a.textContent = ano(m.d); n.textContent = m.nome; b.append(a, i, n); const ic = cats.find(c => c.id === m.cat)?.icone; if (ic) b.append(Ponto.figura(ic));
      b.dataset.k = k; b.onclick = () => { sel = k; foco = -1; ler(); mostrar(); seguirLista(); soar(); }; li.append(b); { const e = document.createElement('button'); e.type = 'button'; e.className = 'texto e'; e.textContent = 'Editar'; e.setAttribute('aria-label', 'Editar ' + m.nome); e.onclick = () => abrirMarco(m); li.append(e); } if (m.nota) { const p = document.createElement('p'); p.className = 'nota'; p.textContent = m.nota; li.append(p); }; ol.append(li);
    });
  }
  const vazio = Pingo.criar({ expressao: 'curioso', tamanho: 64 }); vazio.setAttribute('hidden', ''); $('#l-foto').before(vazio);
  function ler() {
    const q = V[vista], p = foco >= 0 ? q.pontos[foco] : null, ms = p ? visiveis().filter(m => q.de(m.d) === foco) : marcos[sel] && visivel(marcos[sel]) ? [marcos[sel]] : [];
    $('#editar').hidden = !!p && !ms.length || !ms.length; if (ms.length) $('#editar').dataset.k = marcos.indexOf(ms[0]);
    document.querySelectorAll('#marcos button[data-k]').forEach(b => b.setAttribute('aria-pressed', ms.includes(marcos[b.dataset.k]))); titulo();
    if (!p && !ms.length) { $('#l-foto').hidden = true; vazio.removeAttribute('hidden'); $('#l-cat').hidden = true; const c = cats.find(c => c.id === filtro); $('#l-titulo').textContent = c ? `Ainda sem marcos em ${c.nome}` : 'Ainda sem marcos'; $('#l-sub').textContent = 'Junta o primeiro.'; return; }
    const dia = ms.length ? ms[0].d : Math.max(NASC, p.i0);
    const quando = ms.length ? ms.map(m => m.nome).join(' e ') : vista === 'meses' ? fmt(dia, { month: 'long', year: 'numeric' }) : vista === 'semanas' ? `Semana de ${longa(dia)}` : longa(dia);
    $('#l-titulo').textContent = (quando[0] || '').toUpperCase() + quando.slice(1);
    const lc = $('#l-cat'), ct = ms.length === 1 && cats.find(c => c.id === ms[0].cat); lc.hidden = !ct; if (ct) lc.replaceChildren(...(ct.icone ? [Ponto.figura(ct.icone)] : []), ct.nome);
    const id = anosEm(dia), un = { meses: 'mês', semanas: 'semana', dias: 'dia' }[vista];
    $('#l-sub').textContent = `${ms.length ? longa(dia) + ', ' : ''}${id} ${id === 1 ? 'ano' : 'anos'}, ${un} ${num(numero[vista](dia))}`;
    vazio.setAttribute('hidden', ''); let f = ms.find(m => m.foto)?.foto; for (let a = ano(Math.min(dia, HOJE)); !f && a >= ANO0; a--) f = naAno(fotoAno(a)); // sem fotografia de um marco, representa o ano
    const im = $('#l-foto'); im.hidden = !f; if (f && im.getAttribute('src') !== f) im.src = f;
  }
  // Cada marco tem a sua nota: grave na infância, aguda perto de hoje. Se calhar na do anterior, desce dois degraus.
  function notas() { let antes; return marcos.map(m => { let k = Math.round((m.d - NASC) / Math.max(DIA, HOJE - NASC) * 12); if (k === antes) k = Math.max(0, k - 2); return antes = k; }); }
  const lado = p => p ? p.x / W * 2 - 1 : 0; // o som vem do lado onde o ponto está
  function soar() { const q = V[vista]; SOM.acordar(); SOM.marco(notas()[sel], .42, .16, lado(q.pontos[q.de(marcos[sel].d)])); }
  function seguirLista() { // no computador a lista tem rolagem própria: o marco escolhido fica sempre à vista
    const c = $('.lado'), b = innerWidth >= 1100 && c.querySelector('#marcos [aria-pressed=true]'); if (!b || c.scrollHeight <= c.clientHeight) return; const r = b.getBoundingClientRect(), q = c.getBoundingClientRect(); if (r.bottom > q.bottom - 24) c.scrollTop += r.bottom - q.bottom + 80; else if (r.top < q.top + 8) c.scrollTop -= q.top - r.top + 80;
  }
  function titulo() {
    $('#contagem').innerHTML = 'Hoje é o teu <span>dia\u00a0' + num(intro ? intro.dias : numero.dias(HOJE)) + '.</span>';
  }
  // ao escolher na lista, o ponto aparece no ecrã e abre um anel
  let onda = null;
  function mostrar() {
    const q = V[vista], p = q.pontos[q.de(marcos[sel].d)]; if (!p) return desenhar(); const r = cv.getBoundingClientRect(), y = r.top + p.y, calma = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (y < 130 || y > innerHeight - 40) scrollTo({ top: scrollY + y - innerHeight * .45, behavior: calma ? 'auto' : 'smooth' });
    if (calma) return desenhar(); cancelAnimationFrame(onda); let ini;
    const f = t => { ini ??= t; const u = Math.min(1, (t - ini) / 900); if (anim) return; desenhar(); if (u < 1) { const k = 1 - (1 - u) ** 3; cx.globalAlpha = 1 - u; cx.strokeStyle = COR.marco; cx.lineWidth = 2; cx.beginPath(); cx.arc(p.x, p.y, 8 + k * 26, 0, 7); cx.stroke(); cx.globalAlpha = 1; onda = requestAnimationFrame(f); } };
    onda = requestAnimationFrame(f);
  }
  // um ponto preso abre um balão com a ação de juntar um marco nesse momento
  let preso = false;
  function soltar() { if (!preso) return; preso = false; foco = -1; $('#balao').hidden = true; ler(); desenhar(); }
  function prender(i) {
    const q = V[vista], p = q.pontos[i], bl = $('#balao'), d = Math.max(NASC, p.i0); preso = true; foco = i; ler(); desenhar(); $('#b-t').textContent = $('#l-titulo').textContent; const n = anosEm(d); $('#b-s').textContent = d > HOJE ? `Vais ter ${n} anos` : n ? `Tinhas ${n} ${n === 1 ? 'ano' : 'anos'}` : 'No teu primeiro ano'; $('#b-ok').hidden = d > HOJE; $('#b-ok').onclick = () => abrirMarco(null, d);
    bl.hidden = false; const w = bl.offsetWidth, h = bl.offsetHeight, cima = p.y - h - 14, r = cv.getBoundingClientRect(); bl.style.left = Math.max(0, Math.min(W - w, p.x - w / 2)) + 'px'; bl.style.top = (r.top + cima > 96 ? cima : p.y + 14) + 'px';
  }
  addEventListener('keydown', e => { if (e.key === 'Escape') soltar(); }); document.addEventListener('pointerdown', e => { if (preso && !e.target.closest('.tela')) soltar(); });
  function apontar(ev) {
    if (anim || (preso && ev.type !== 'click')) return; const era = preso ? foco : -1; if (preso) soltar(); const q = V[vista], r = cv.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; let m = 500, i = -1;
    const a = ANO0 + Math.floor((y - q.topo + (q.sub ? 6 : q.gap / 2)) / q.gap), naMargem = x < q.esq - 4 && a >= ANO0 && a <= ano(HOJE);
    if (margem !== (naMargem ? a : 0)) { margem = naMargem ? a : 0; desenhar(); }
    if (naMargem && ev.type === 'click') return abrirAno(a);
    q.pontos.forEach((p, k) => { const s = (p.x - x) ** 2 + (p.y - y) ** 2; if (s < m) { m = s; i = k; } });
    if (i >= 0) { let dm = ev.pointerType === 'touch' || q.movel ? 260 : 100; for (const k of visiveis()) { const j = q.de(k.d), p = q.pontos[j]; if (!p) continue; const s = (p.x - x) ** 2 + (p.y - y) ** 2; if (s < dm) { dm = s; i = j; } } }
    if (ev.type === 'click' && i >= 0) { const k = marcos.findIndex(k => visivel(k) && q.de(k.d) === i); if (k >= 0) { sel = k; i = -1; setTimeout(seguirLista); soar(); } else if (i !== era) return prender(i); else i = -1; }
    if (i !== foco || ev.type === 'click') { foco = i; ler(); desenhar(); }
  }
  cv.addEventListener('pointermove', apontar); cv.addEventListener('click', apontar);
  cv.addEventListener('pointerleave', e => { margem = 0; if (preso) return; if (e.pointerType !== 'touch') { foco = -1; ler(); desenhar(); } });

  // ---------- controlos ----------
  let raf;
  function mudar(v, ja) {
    if (v === vista && !ja) return; soltar(); cancelAnimationFrame(raf); const de = vista; vista = v; foco = -1; anim = null;
    document.querySelectorAll('[data-v]').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === v));
    ler(); if (ja || matchMedia('(prefers-reduced-motion: reduce)').matches) { guardar(); lista(); ler(); return desenhar(); }
    const abre = ORDEM.indexOf(v) > ORDEM.indexOf(de), fino = V[abre ? v : de], grosso = V[abre ? de : v];
    const pais = fino.pontos.map(p => grosso.de(Math.max(NASC, p.i0)));
    guardar(); $('#marcos').style.visibility = 'hidden'; const ini = performance.now();
    const passo = t => { const u = Math.min(1, Math.max(0, (t - ini) / 1000)); if (u < 1) { anim = { fino, grosso, pais, u, abre }; desenhar(); raf = requestAnimationFrame(passo); }
      else { anim = null; lista(); $('#marcos').style.visibility = ''; ler(); desenhar(); } };
    raf = requestAnimationFrame(passo);
  }
  document.querySelectorAll('[data-v]').forEach(b => b.onclick = () => mudar(b.dataset.v));
  function tudo() { cancelAnimationFrame(raf); cancelAnimationFrame(onda); anim = null; $('#marcos').style.visibility = ''; W = $('.tela').clientWidth; for (const v of ORDEM) V[v] = construir(v); lista(); ler(); desenhar(); selects(); faixa(); window.PARTILHA?.atualizar(); }
  const ate = $('#ate'); ate.oninput = () => { const v = +ate.value; if (v > anosEm(HOJE) && v <= 120) { idade = v; tudo(); } }; ate.onblur = () => { ate.value = idade; };

  // ---------- marcos ----------
  const dlg = $('#novo'); let aEditar = null, semFoto = false, previa = null;
  const opcoes = (sel, primeira, v) => { sel.textContent = ''; sel.add(new Option(primeira, '')); cats.forEach(c => { const o = new Option(c.nome, c.id); if (c.icone) o.dataset.icone = c.icone; sel.add(o); }); sel.value = v; };
  function selects() {
    const f = $('#filtro'); opcoes(f, 'Todos', '');
    guardar(); [...f.options].forEach(o => { o.dataset.n = o.value ? marcos.filter(m => m.cat === o.value).length : marcos.length; }); f.value = filtro;
  }
  const semana = () => $('#f-ano-n').textContent = $('#f-data').value.slice(0, 4) || 'esse ano';
  function fotoNoForm() { const src = previa || (!semFoto && aEditar?.foto); for (const x of ['#f-ano-l', '#f-tirar', '#f-ajustar', '#f-mini']) $(x).hidden = !src; if (src) $('#f-mini').src = src; $('#f-foto-t').textContent = src ? 'Trocar' : 'Juntar fotografia'; semana(); }
  function abrirMarco(m, ms) {
    soltar(); aEditar = m; semFoto = false; previa = null; const f = dlg.querySelector('form'); f.reset(); $('#f-nome').removeAttribute('aria-invalid'); $('#f-data').value = ''; opcoes($('#f-cat'), 'Sem categoria', m ? m.cat || '' : filtro);
    $('#n-t').textContent = m ? 'Editar marco' : 'Novo marco'; $('#f-ok').textContent = m ? 'Guardar' : 'Juntar marco'; $('#apagar').hidden = !m || m.nasc;
    const outros = marcos.filter(x => !x.nasc).map(x => x.d); $('#f-data').dataset.min = m?.nasc ? iso(LIMITE) : iso(NASC); $('#f-data').dataset.max = iso(m?.nasc && outros.length ? Math.min(...outros) : HOJE);
    if (m) { $('#f-nome').value = m.nome; $('#f-nota').value = m.nota || ''; $('#f-data').value = iso(m.d); $('#f-ano').checked = !!m.foto && fotoAno(ano(m.d)) === m.foto; }
    else if (ms != null) $('#f-data').value = iso(Math.max(NASC, Math.min(HOJE, ms)));
    fotoNoForm(); dlg.showModal();
  }
  $('#abrir').onclick = () => abrirMarco(null); $('#editar').onclick = e => abrirMarco(marcos[e.currentTarget.dataset.k]); $('#fechar').onclick = () => dlg.close();
  $('#f-data').addEventListener('input', semana);
  const marcarAno = () => { const a = +$('#f-data').value.slice(0, 4); if (a && !fotoAno(a)) $('#f-ano').checked = true; };
  async function fotoDoMarco(f) { const u = await Foto.receber(f); if (!u) return; previa = u; semFoto = false;
    if (!$('#f-data').value) { const d = await Foto.dataDe(f); if (d && d >= iso(NASC) && d <= iso(HOJE)) $('#f-data').value = d; } // a fotografia já sabe quando foi
    marcarAno(); fotoNoForm(); }
  $('#f-foto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) fotoDoMarco(f); };
  $('#f-ajustar').onclick = async () => { const u = await Foto.ajustar(previa || aEditar.foto); if (u) { previa = u; fotoNoForm(); } };
  $('#f-tirar').onclick = () => { previa = null; semFoto = true; $('#f-ano').checked = false; fotoNoForm(); $('#f-foto').focus(); };
  // largar ou colar uma fotografia em cima da janela também serve
  const ficheiros = (d, fn) => { d.addEventListener('dragover', e => e.preventDefault()); d.addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) fn(f); }); d.addEventListener('paste', e => { const f = [...e.clipboardData.files][0]; if (f) { e.preventDefault(); fn(f); } }); };
  ficheiros(dlg, fotoDoMarco);
  let relogio; const aviso = (t, volta, dura = 8000) => { ([...document.querySelectorAll('dialog[open]')].pop() || document.body).append($('#aviso')); $('#aviso-t').textContent = t; $('#aviso-v').hidden = !volta; $('#aviso').hidden = false; clearTimeout(relogio); relogio = setTimeout(() => { $('#aviso').hidden = true; }, dura); $('#aviso-v').onclick = () => { $('#aviso').hidden = true; volta(); }; }; SOM.aoMudar = t => aviso(t, null, 3000);
  $('#apagar').onclick = () => { const m = aEditar, e = { ...escolhida }; sel = Math.max(0, marcos.indexOf(m) - 1); marcos = marcos.filter(x => x !== m); if (!marcos[sel] || !visivel(marcos[sel])) sel = Math.max(0, marcos.findIndex(visivel)); dlg.close(); foco = -1; tudo();
    aviso(`${m.nome} apagado.`, () => { marcos.push(m); marcos.sort((a, b) => a.d - b.d); Object.assign(escolhida, e); sel = marcos.indexOf(m); tudo(); }); };
  dlg.querySelector('form').onsubmit = ev => {
    ev.preventDefault(); const nome = $('#f-nome').value.trim(); $('#f-nome').toggleAttribute('aria-invalid', false); if (!nome) { $('#f-nome').setAttribute('aria-invalid', 'true'); return $('#f-nome').focus(); } if (!$('#f-data').validar()) return;
    if (!aEditar && marcos.length >= 2000) { dlg.close(); return aviso('Já tens 2000 marcos, que é o máximo.'); } // o mesmo teto da cópia em ficheiro
    const m = aEditar || { foto: null }, antes = m.foto, aAntes = m.d && ano(m.d); Object.assign(m, { nome, nota: $('#f-nota').value.trim(), d: utc($('#f-data').value), cat: $('#f-cat').value || null });
    if (m.nasc) { NASC = m.d; ANO0 = ano(NASC); idade = Math.max(idade, anosEm(HOJE) + 1); ate.value = idade; }
    const era = antes && fotoAno(aAntes) === antes;
    if (previa) m.foto = previa; else if (semFoto) m.foto = null; if (!aEditar) marcos.push(m); marcos.sort((a, b) => a.d - b.d); const a = ano(m.d);
    if (m.foto) { if ($('#f-ano').checked) escolhida[a] = m.foto; else if (fotoAno(a) === m.foto) escolhida[a] = fotosDe(a).find(x => x !== m.foto) || (era || !aEditar ? '' : escolhida[a]); }
    if (filtro && m.cat !== filtro) filtro = ''; const novo = !aEditar && !avisado && !EXEMPLO; if (novo) avisado = true; sel = marcos.indexOf(m); foco = -1; dlg.close(); tudo(); if (novo) aviso('Fica guardado só neste aparelho.');
  };

  // ---------- categorias ----------
  $('#filtro').onchange = e => { filtro = e.target.value; foco = -1; if (!marcos[sel] || !visivel(marcos[sel])) sel = Math.max(0, marcos.findIndex(visivel)); lista(); ler(); desenhar(); };
  const dc = $('#cats'); let apagada = null;
  function listaCats() {
    const ul = $('#c-lista'); ul.textContent = '';
    cats.forEach(c => { const li = document.createElement('li'), i = document.createElement('input'), b = document.createElement('button'); i.value = c.nome; i.maxLength = 24; i.className = 'linha'; i.setAttribute('aria-label', 'Nome da categoria ' + c.nome);
      i.onchange = () => { const v = i.value.trim(); if (v) c.nome = v; else i.value = c.nome; selects(); };
      b.type = 'button'; b.className = 'redondo'; b.append(Ponto.icone('fechar')); b.setAttribute('aria-label', 'Apagar ' + c.nome);
      b.onclick = () => { const seus = marcos.filter(m => m.cat === c.id); apagada = { c, pos: cats.indexOf(c), seus }; cats = cats.filter(x => x !== c); seus.forEach(m => { m.cat = null; }); if (filtro === c.id) filtro = '';
        $('#c-aviso').textContent = `${c.nome} apagada.` + (seus.length ? ` ${seus.length === 1 ? 'Um marco fica' : seus.length + ' marcos ficam'} sem categoria.` : ''); $('#c-anular').hidden = false; listaCats(); tudo(); $('#c-anular').focus(); };
      const ib = document.createElement('button'); ib.type = 'button'; ib.className = 'redondo'; ib.setAttribute('aria-label', `Ícone de ${c.nome}`); if (c.icone) ib.append(Ponto.figura(c.icone)); else { const o = document.createElement('i'); o.className = 'ponto porvir'; ib.append(o); }
      ib.onclick = () => Ponto.escolherIcone(ib, c.icone, k => { c.icone = k; listaCats(); tudo(); $('#c-lista').children[cats.indexOf(c)].querySelector('button').focus(); });
      li.append(ib, i, b); ul.append(li); });
  }
  const abrirCats = () => { $('#c-aviso').textContent = ''; $('#c-anular').hidden = true; listaCats(); dc.showModal(); };
  $('#filtro').addEventListener('acao', abrirCats); $('#f-cat').addEventListener('acao', abrirCats);
  $('#c-anular').onclick = () => { cats.splice(apagada.pos, 0, apagada.c); apagada.seus.forEach(m => { m.cat = apagada.c.id; }); $('#c-aviso').textContent = ''; $('#c-anular').hidden = true; listaCats(); tudo(); $('#c-nova').focus(); };
  $('#c-form').onsubmit = e => { e.preventDefault(); const v = $('#c-nova').value.trim(); if (!v) return; cats.push({ id: 'c' + seguinte++, nome: v }); $('#c-nova').value = ''; listaCats(); selects(); };
  $('#c-fechar').onclick = () => dc.close();
  dc.onclose = () => { if (dlg.open) { const v = $('#f-cat').value; opcoes($('#f-cat'), 'Sem categoria', cats.some(c => c.id === v) ? v : ''); } };

  // ---------- uma fotografia por ano ----------
  const da = $('#ano'); let aberto = 0;
  function faixa() {
    const ol = $('#faixa'); ol.textContent = ''; let n = 0; const fim = ano(HOJE);
    for (let a = ANO0; a <= fim; a++) { const f = fotoAno(a), li = document.createElement('li'), b = document.createElement('button'), o = document.createElement('span'), t = document.createElement('span'); if (f) n++;
      b.type = 'button'; b.setAttribute('aria-label', `${a}, ${f ? 'com fotografia' : 'sem fotografia'}`); o.className = 'o'; if (f) { const i = new Image(); i.src = naAno(f); i.alt = ''; o.append(i); } t.textContent = a;
      b.append(o, t); b.onclick = () => abrirAno(a); li.append(b); ol.append(li); }
    $('#f-conta').textContent = !n ? 'Escolhe uma por ano. O vídeo passa de uma para a seguinte e salta os anos vazios.' : `${n} de ${fim - ANO0 + 1} anos ${n === 1 ? 'tem' : 'têm'} fotografia. O vídeo passa de uma para a seguinte e salta os anos vazios.`; window.MORFOSE?.atualizar(); $('#f-priv').hidden = $('#a-priv').hidden = marcos.some(m => m.foto) || Object.values(soltas).some(l => l.length); guardar();
  }
  function abrirAno(a) { soltar(); aberto = a; $('#a-t').textContent = a; const id = a - ANO0; $('#a-sub').textContent = id ? `O ano em que fizeste ${id}.` : 'O ano em que nasceste.'; grelhaAno(); if (!da.open) da.showModal(); }
  const nomeFoto = f => { const m = marcos.find(m => m.foto === f); return m ? m.nome : 'Sem marco'; };
  function grelhaAno() {
    const g = $('#a-fotos'), fs = fotosDe(aberto), atual = fotoAno(aberto); g.textContent = '';
    const op = (onde, f, nome, fn) => { const b = document.createElement('button'), o = document.createElement('span'), t = document.createElement('span'); b.type = 'button'; o.className = f ? 'o' : 'o mais'; t.className = 'nome'; t.textContent = nome; if (f) { const i = new Image(); i.src = naAno(f); i.alt = ''; o.append(i); b.setAttribute('aria-pressed', f === atual); } else o.append(Ponto.icone('mais')); b.append(o, t); b.onclick = fn; onde.append(b); };
    const escolher = f => { escolhida[aberto] = f; grelhaAno(); faixa(); ler(); };
    fs.forEach(f => op(g, f, nomeFoto(f), () => escolher(f))); op(g, null, 'Nova', () => $('#a-foto').click());
    $('#a-dica').textContent = atual ? 'A marcada representa este ano no vídeo.' : fs.length ? 'Escolhe a que representa este ano no vídeo.' : 'Ainda sem fotografias neste ano.'; $('#a-acoes').hidden = !atual; $('#a-apagar').hidden = marcos.some(m => m.foto === atual); // a de um marco tira-se no marco
  }
  const trocar = (a, b) => { marcos.forEach(m => { if (m.foto === a) m.foto = b; }); for (const k in soltas) soltas[k] = soltas[k].map(f => f === a ? b : f); for (const k in escolhida) if (escolhida[k] === a) escolhida[k] = b; };
  const dizer = deMarco => [`Ajustar para ${aberto}`, 'Aproxima a tua cara.' + (deMarco ? ' O marco fica como está.' : '')];
  async function fotoDoAno(f) { const u = await Foto.receber(f, dizer()); if (!u) return; (soltas[aberto] ||= []).push(u); escolhida[aberto] = u; grelhaAno(); faixa(); ler(); }
  $('#a-foto').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) fotoDoAno(f); }; ficheiros(da, fotoDoAno);
  $('#a-ajustar').onclick = async () => { const a = fotoAno(aberto), o = Foto.fonte(a).orig, deMarco = marcos.some(m => m.foto === a), u = await Foto.ajustar(naAno(a), dizer(deMarco)); if (!u) return;
    if (deMarco) doAno[o] = u; else { delete doAno[o]; trocar(a, u); } grelhaAno(); tudo(); };
  $('#a-nenhuma').onclick = () => { escolhida[aberto] = ''; grelhaAno(); faixa(); ler(); };
  $('#a-apagar').onclick = () => { const a = aberto, f = fotoAno(a), s = Object.fromEntries(Object.entries(soltas).map(([k, v]) => [k, [...v]])), e = { ...escolhida };
    for (const k in soltas) soltas[k] = soltas[k].filter(x => x !== f); delete escolhida[a]; grelhaAno(); tudo(); ($('#a-fotos button')).focus();
    aviso('Fotografia apagada.', () => { for (const k in soltas) delete soltas[k]; Object.assign(soltas, s); for (const k in escolhida) delete escolhida[k]; Object.assign(escolhida, e); if (da.open) grelhaAno(); tudo(); }); };
  $('#a-fechar').onclick = () => da.close();

  // ---------- foco ----------
  // O browser devolve o foco ao botão que abriu a janela, mas as listas são refeitas e esse botão pode já não existir.
  const devolver = (d, onde) => d.addEventListener('close', () => { const a = document.activeElement; if (a === document.body || d.contains(a)) onde()?.focus({ preventScroll: true }); });
  devolver(dlg, () => $(`#marcos [data-k="${sel}"]`) || $('#abrir')); devolver(da, () => $('#faixa').children[aberto - ANO0]?.querySelector('button'));

  // ---------- apagar tudo ----------
  const li = $('#limpar-d'); $('#limpar').onclick = () => { li.showModal(); $('#li-nao').focus(); }; $('#li-x').onclick = $('#li-nao').onclick = () => li.close();
  $('#li-ok').onclick = async () => { ativo = false; try { await Armazem.apagarTudo(); SOM.esquecer(); location.reload(); } catch (e) { console.error(e); ativo = true; li.close(); aviso('Não consegui apagar. Tenta outra vez.'); } };

  // ---------- cópia em ficheiro ----------
  const grande = iso => new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  function estadoDaCopia() { $('#copia-estado').textContent = !copia ? 'Ainda não tens uma cópia.' : `Última cópia feita a ${grande(copia.feita)}.${copia.marca === Armazem.assinatura(estado()) ? '' : ' Já mudaste coisas depois disso.'}`; }
  // guardar: o ficheiro faz-se ao abrir a janela, porque o iPhone só deixa partilhar logo a seguir ao toque
  const co = $('#copia-d'); let pronta = null, vezCopia = 0;
  async function prepararCopia() {
    const id = ++vezCopia, b = $('#co-ok'); pronta = null; $('#co-erro').textContent = ''; b.disabled = true; b.textContent = 'A preparar o ficheiro...';
    try { const e = estado(), marca = Armazem.assinatura(e), c = await Copia.fazer(e); if (id !== vezCopia) return; pronta = { ...c, marca }; }
    catch (e) { console.error(e); if (id !== vezCopia) return; $('#co-erro').textContent = e instanceof Copia.ErroDeCopia ? e.message : 'Não consegui fazer o ficheiro. Tenta outra vez.'; }
    b.disabled = false; b.textContent = 'Guardar o ficheiro'; if (co.open) b.focus();
  }
  const abrirCopiar = () => { co.showModal(); prepararCopia(); };
  $('#copiar').onclick = $('#li-copiar').onclick = $('#tr-copiar').onclick = abrirCopiar; $('#co-x').onclick = () => co.close(); co.addEventListener('close', () => { vezCopia++; pronta = null; });
  $('#co-ok').onclick = async () => {
    if (!pronta) return prepararCopia(); const { ficheiro, feita, marca } = pronta; let partilhar = false; try { partilhar = !!navigator.canShare?.({ files: [ficheiro] }); } catch {}
    if (partilhar) try { await navigator.share({ files: [ficheiro] }); } catch (e) { if (e.name === 'AbortError' || e.name === 'InvalidStateError') return; partilhar = false; }
    if (!partilhar) { const a = document.createElement('a'); a.href = URL.createObjectURL(ficheiro); a.download = ficheiro.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4); }
    copia = { feita, marca }; guardar(); co.close();
  };
  // abrir: lê e valida tudo primeiro; só depois troca, numa transação
  const tr = $('#trocar-d'), RECADO = 'tempooo-recado'; let aberta = null, aTrocar = false;
  // enquanto troca, a janela não responde: um segundo toque ou um "Manter" a meio deixavam a app sem gravar ou perdiam o que se escrevesse
  const bloquear = sim => { aTrocar = sim; tr.querySelectorAll('button').forEach(b => { b.disabled = sim; }); $('#entrada').inert = sim; }; tr.addEventListener('cancel', e => { if (aTrocar) e.preventDefault(); }); tr.addEventListener('keydown', e => { if (aTrocar && e.key === 'Escape') e.preventDefault(); });
  const quantos = (m, f) => `${num(m)} ${m === 1 ? 'marco' : 'marcos'}${f ? ` e ${num(f)} ${f === 1 ? 'fotografia' : 'fotografias'}` : ', sem fotografias'}`;
  async function trocarVida() {
    if (aTrocar) return; bloquear(true);
    const antes = ativo, { vida, imagens, faltam } = aberta; ativo = false; aviso('A abrir a cópia...');
    try { await Armazem.substituir(vida, imagens); try { sessionStorage.setItem(RECADO, 'A tua vida está de volta.' + (faltam ? ` ${faltam === 1 ? 'Faltava 1 fotografia' : `Faltavam ${num(faltam)} fotografias`} neste ficheiro.` : '')); } catch {} location.reload(); }
    catch (e) { if (e instanceof Armazem.Mudou) return location.reload(); console.error(e); ativo = antes; bloquear(false); tr.close(); aviso(e?.name === 'QuotaExceededError' ? 'Não há espaço neste aparelho para abrir a cópia.' : 'Não consegui abrir a cópia. Tenta outra vez.'); }
  }
  async function receberCopia(f) {
    aviso('A abrir a cópia...'); try { aberta = await Copia.abrir(f, window.ICONES); } catch (e) { return aviso(e.message); }
    if (!ativo) return trocarVida(); $('#aviso').hidden = true; const a = estado(), m = a.marcos.length, n = a.fotos.length;
    $('#tr-nova').textContent = `A cópia é de ${grande(aberta.vida.copia.feita)} e tem ${quantos(aberta.vida.marcos.length, aberta.vida.fotos.length)}.`;
    $('#tr-atual').textContent = `Substitui o que tens agora neste aparelho: ${quantos(m, n)}. Para não ${m + n === 1 ? 'o perderes' : 'os perderes'}, guarda primeiro uma cópia.`; tr.showModal(); $('#tr-nao').focus();
  }
  const escolhe = document.createElement('input'); escolhe.type = 'file'; escolhe.accept = '.zip,application/zip,application/x-zip-compressed'; escolhe.onchange = () => { const f = escolhe.files[0]; escolhe.value = ''; if (f) receberCopia(f); };
  $('#abrir-copia').onclick = $('#e-copia').onclick = () => escolhe.click(); $('#tr-ok').onclick = trocarVida; $('#tr-x').onclick = $('#tr-nao').onclick = () => tr.close();
  function recado() { try { const t = sessionStorage.getItem(RECADO); sessionStorage.removeItem(RECADO); if (t) aviso(t); } catch {} }

  // ---------- o que as imagens de partilha precisam ----------
  window.VIDA = { get nasc() { return NASC; }, get ano0() { return ANO0; }, hoje: HOJE, get idade() { return idade; }, get marcos() { return marcos; }, notas, get cats() { return cats; }, anosEm, longa, num, colunaDe, inicio, ano, fim: FIM, iso,
    fotos: () => { const l = []; for (let a = ANO0; a <= ano(HOJE); a++) { const f = fotoAno(a); if (f) l.push({ a, src: naAno(f), foto: f }); } return l; }, COR };

  // ---------- entrada ----------
  // O Pingo cai de cima, salta e fica em cima da pergunta, a ver o que se escreve. Com a resposta, passa a ser o primeiro dia.
  const fase = f => { document.documentElement.dataset.fase = f; $('main').inert = f !== 'pronta'; $('.topo').inert = f !== 'pronta'; };
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches, vivo = $('#vivo'), pingo = Pingo.criar({ tamanho: 120, expressao: 'sono' }); vivo.append(pingo);
  const quadro = (dur, f) => new Promise(ok => { let ini; const p = t => { ini ??= t; const u = Math.min(1, (t - ini) / dur); f(u); u < 1 ? requestAnimationFrame(p) : ok(); }; requestAnimationFrame(p); });
  const por = (x, y, d, sx = 1, sy = 1) => { vivo.style.transform = `translate(${x - 60}px,${y - 60}px) scale(${d / 100 * sx},${d / 100 * sy})`; };
  let alvo = null;
  function assentar() { // pousado no topo das letras, por cima do "Q"
    const h = $('#entrada h2'), fs = parseFloat(getComputedStyle(h).fontSize), b = $('#base').getBoundingClientRect(), d = Math.max(60, fs * 1.25); return { x: h.getBoundingClientRect().left + d / 2, y: b.bottom - fs * .82 - d / 2, d };
  }
  async function entrada() {
    fase('entrada'); alvo = assentar(); vivo.hidden = false;
    if (!calmo) { // queda livre com ressalto; achata ao bater
      const { x, y, d } = alvo, g = 3600, e = .56; por(x, -80, d); await new Promise(o => setTimeout(o, 450));
      let pos = -80, v = 0, bate = 0, antes, saltos = 0;
      await new Promise(ok => { const p = t => { const dt = Math.min(.022, (t - (antes ?? t)) / 1000); antes = t; v += g * dt; pos += v * dt; bate *= Math.exp(-dt * 14);
        if (pos >= y) { pos = y; bate = Math.min(.36, v / 4600); v = -v * e; saltos++; if (saltos === 1) { pingo.expressao('surpreso', 120); $('#entrada').classList.add('ver'); } if (-v < 140) return ok(); }
        const estica = Math.min(.12, Math.abs(v) / 16000); por(x, pos + d * bate / 2, d, 1 + bate - estica, 1 - bate + estica); requestAnimationFrame(p); }; requestAnimationFrame(p); });
      await quadro(160, u => por(x, y, d, 1 + .06 * (1 - u), 1 - .06 * (1 - u)));
    } else por(alvo.x, alvo.y, alvo.d);
    $('#entrada').classList.add('ver'); if (calmo) ver(); else setTimeout(ver, 350); $('#e-dia').focus({ preventScroll: true });
  }
  // olha para o campo onde se está a escrever
  function ver() { if (document.documentElement.dataset.fase !== 'entrada') return; const c = document.activeElement.closest?.('#entrada input'), r = c?.getBoundingClientRect(); pingo.expressao('calmo'); if (!r) return pingo.olhar(0, 0); const x = r.left + r.width / 2 - alvo.x, y = r.top - alvo.y, m = Math.hypot(x, y) || 1; pingo.olhar(x / m * 13, y / m * 13); }
  addEventListener('resize', () => { if (document.documentElement.dataset.fase === 'entrada' && $('#entrada').classList.contains('ver')) { alvo = assentar(); por(alvo.x, alvo.y, alvo.d); } });
  const campos = ['#e-dia', '#e-mes', '#e-ano'].map(x => $(x));
  campos.forEach(c => c.addEventListener('focus', ver));
  Ponto.tres(campos, () => { $('#e-erro').textContent = ''; $('#entrada').classList.toggle('completa', campos.every((k, j) => k.value.length >= (j === 2 ? 4 : 1))); if ($('#entrada').classList.contains('completa')) { pingo.olhar(0, 0); pingo.expressao('feliz'); } else ver(); });
  $('#entrada').onsubmit = async ev => {
    ev.preventDefault(); const [d, m, a] = campos.map(c => +c.value), ms = Date.UTC(a, m - 1, d), v = new Date(ms);
    const erro = !d || !m || !a ? 'Falta o dia, o mês ou o ano.' : v.getUTCDate() !== d || v.getUTCMonth() !== m - 1 ? 'Essa data não existe no calendário.' : ms > HOJE ? 'Essa data ainda não chegou.' : a < 1000 ? 'Escreve o ano com quatro algarismos.' : ms < LIMITE ? 'O tempooo conta vidas até aos 100 anos. Confirma o ano.' : '';
    if (erro) { $('#e-erro').textContent = erro; setTimeout(() => { pingo.expressao(ms > HOJE ? 'surpreso' : 'triste'); }, 0); return campos[/o ano( com|\.$)/.test(erro) && a ? 2 : !d ? 0 : !m ? 1 : !a || ms < LIMITE || ms > HOJE ? 2 : 0].focus(); }
    if (document.documentElement.dataset.fase !== 'entrada') return;
    SOM.acordar(); document.activeElement.blur(); NASC = ms; ANO0 = a; idade = Math.max(82, anosEm(HOJE) + 10); ate.value = idade; marcos[0].d = NASC; sel = 0; ativo = !EXEMPLO;
    intro = { k: 0, resto: 0, eixos: 0, dias: 1 }; tudo(); scrollTo(0, 0); fase('conta');
    const chegou = () => { SOM.tocar({ tipo: 'baque', v: .45 }); SOM.tocar({ tipo: 'acorde', k: 5, v: .42 }); };
    const q = V[vista], p0 = q.pontos[0], total = numero.dias(HOJE), n = q.pontos.filter(p => p.e < 2).length;
    if (!calmo) {
      const r = cv.getBoundingClientRect(), x1 = r.left + p0.x, y1 = r.top + p0.y, de = alvo;
      await quadro(750, u => { const k = ease(u); pingo.olhos(Math.max(0, 1 - k * 1.6)); por(de.x + (x1 - de.x) * k, de.y + (y1 - de.y) * k - Math.sin(k * Math.PI) * 90, de.d + (q.d - de.d) * k); });
      intro.k = 1; desenhar(); vivo.hidden = true;
      SOM.tocar({ tipo: 'baque', v: .35 }); SOM.nota(0, .34, lado(p0)); let tocou = -1, j = 0;
      await quadro(Math.min(2800, 900 + n), u => { const k = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; intro.k = 1 + k * (n + 8); intro.dias = 1 + (total - 1) * k; intro.eixos = Math.min(1, u * 3); titulo(); desenhar();
        const t = performance.now(); if (t - tocou >= 75 && u < .97) { SOM.nota(Math.round(k * 9) + [0, 2, 1, 3][j++ % 4], .1, lado(q.pontos[Math.min(n - 1, Math.floor(k * n))])); tocou = t; } }); // uma nota a cada 75 ms, por mais pontos que entrem
      chegou();
      await quadro(700, u => { intro.resto = u; desenhar(); });
    } else chegou();
    vivo.hidden = true; intro = null; ler(); desenhar(); fase('pronta'); $('h1').focus({ preventScroll: true });
  };
  Promise.all(['400', '500', '600'].map(p => document.fonts.load(p + ' 20px Schibsted'))).then(async () => {
    let vida = null; if (!EXEMPLO) try { vida = await Armazem.ler(); } catch (e) { console.error(e); } if (vida) { repor(vida); document.documentElement.dataset.volta = ''; }
    cx.textBaseline = 'alphabetic'; cx.font = '600 100px Schibsted'; const ax = cx.measureText('x').actualBoundingBoxAscent / 100 + 'em'; document.querySelectorAll('.marca').forEach(m => m.style.setProperty('--x', ax));
    const p = new URLSearchParams(location.search).get('v'); if (ORDEM.includes(p)) vista = p; tudo(); mudar(vista, true); if (EXEMPLO || vida) fase('pronta'); else entrada(); if (vida) recado(); document.body.dataset.pronto = '1'; });
  addEventListener('resize', () => { if ($('.tela').clientWidth !== W) tudo(); });
})();
