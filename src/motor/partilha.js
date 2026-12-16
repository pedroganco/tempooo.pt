import { desenharLogotipo } from '../../marca/logotipo.js';
import { ENDERECO } from '../configuracao.js';

// Imagens para partilhar, desenhadas no browser: nada é enviado para lado nenhum.
// Story 1080x1920 (250 px livres em cima e 320 em baixo, para a interface e o autocolante de ligação) e publicação 1080x1350.
window.PARTILHA = (() => {
  const $ = s => document.querySelector(s), DIA = 864e5, VERM = '#cf3a14', PRETO = '#1c1d1f', F = 'Schibsted';
  window.FACTOS ||= [];
  const escolhido = {}, extra = {}; // por opção (portugal, mundo): a frase escolhida, e a que veio da página principal sem estar nas 8
  let tipo = 'mapa', formato = 'story', fora = new Set(), pronto = false;
  const V = () => window.VIDA, utc = s => Date.parse(s + 'T00:00:00Z');
  const mes = ms => new Intl.DateTimeFormat('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(ms);

  // ---------- factos ----------
  function frase(f, eu) { // "Tinhas 3 anos quando caiu o Muro de Berlim"
    const v = V(), d = utc(f.d), n = v.nasc, N = eu ? 'Nasci' : 'Nasceste', T = eu ? 'Tinha' : 'Tinhas', dias = Math.round((d - n) / DIA);
    if (dias === 0) return `${N} no dia em que ${f.t}.`;
    if (v.ano(d) === v.ano(n)) return `${N} no ano em que ${f.t}.`;
    if (dias < 0) { const a = v.ano(n) - v.ano(d); return `${N} ${a} ${a === 1 ? 'ano' : 'anos'} depois: ${f.t}.`; }
    const x = new Date(d), y = new Date(n), m = (x.getUTCFullYear() - y.getUTCFullYear()) * 12 + x.getUTCMonth() - y.getUTCMonth() - (x.getUTCDate() < y.getUTCDate() ? 1 : 0), a = Math.floor(m / 12);
    return a ? `${T} ${a} ${a === 1 ? 'ano' : 'anos'} quando ${f.t}.` : m ? `${T} ${m} ${m === 1 ? 'mês' : 'meses'} quando ${f.t}.` : `${T} ${dias} ${dias === 1 ? 'dia' : 'dias'} quando ${f.t}.`;
  }
  // O mais pessoal primeiro: o dia, o ano, um aniversário, e depois a vida em partes iguais de tempo (e não de número de factos),
  // a alternar Portugal e mundo. Em cada escolha, os factos fortes ganham.
  // Com pt, só Portugal (true) ou só o resto do mundo (false).
  function escolher(pt) {
    const v = V(), nasc = v.iso(v.nasc), hoje = v.iso(v.hoje), a0 = +nasc.slice(0, 4), anoDe = f => +f.d.slice(0, 4), fim = window.FACTOS.filter(f => f.d <= hoje && (pt === undefined || !!f.pt === pt)), viv = fim.filter(f => f.d > nasc), l = new Set();
    const melhor = (x, pt) => [...x].sort((a, b) => !!b.forte - !!a.forte || (b.pt === pt) - (a.pt === pt))[0], juntar = f => f && l.add(f), livres = x => x.filter(f => !l.has(f));
    juntar(fim.find(f => f.d === nasc)); const doAno = fim.filter(f => anoDe(f) === a0); juntar(melhor(livres(doAno), true)); juntar(melhor(livres(doAno), false));
    juntar(livres(viv).find(f => f.d.slice(5) === nasc.slice(5)));
    const n = 8 - l.size, p = (v.hoje - v.nasc) / n; for (let k = 0; k < n; k++) juntar(melhor(livres(viv).filter(f => anoDe(f) !== a0 && utc(f.d) >= v.nasc + k * p && utc(f.d) < v.nasc + (k + 1) * p + 1), k % 2 === 0));
    return [...l].sort((a, b) => a.d < b.d ? -1 : 1);
  }
  function lista(k) { const l = escolher(k === 'portugal'), x = extra[k]; return x && !l.includes(x) ? [...l, x].sort((a, b) => a.d < b.d ? -1 : 1) : l; }
  function redondo() { const v = V(), h = Math.round((v.hoje - v.nasc) / DIA) + 1, n = (Math.floor(h / 1000) + 1) * 1000; return { hoje: h, n, d: v.nasc + (n - 1) * DIA, faltam: n - h }; }

  // ---------- desenho ----------
  const bola = (g, x, y, r, cor) => { g.fillStyle = cor; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const anel = (g, x, y, r, e, cor) => { g.strokeStyle = cor; g.lineWidth = e; g.beginPath(); g.arc(x, y, r - e / 2, 0, 7); g.stroke(); };
  function marca(g, x, y, s, cor) { // o logótipo com o nosso endereço, ou só o endereço de quem publicar a sua versão
    if (ENDERECO === 'tempooo.pt') desenharLogotipo(g, x, y, s, cor, F);
    else { g.font = `600 ${s}px ${F}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = cor; g.letterSpacing = '0px'; g.fillText(ENDERECO, x, y); }
    if ('exemplo' in document.documentElement.dataset) { g.save(); g.font = `400 ${s * .56}px ${F}`; g.textAlign = 'right'; g.globalAlpha = .8; g.fillText('Pessoa inventada, com fotografias geradas por IA', g.canvas.width / (g.getTransform().a < 1 ? g.getTransform().a : 1) - x, y); g.restore(); g.textAlign = 'left'; }
  }
  function linhas(g, t, larg) { if (t.includes('\n')) return t.split('\n').flatMap(x => linhas(g, x, larg)); const p = t.split(' '), l = []; let a = ''; for (const x of p) { const b = a ? a + ' ' + x : x; if (a && g.measureText(b).width > larg) { l.push(a); a = x; } else a = b; } l.push(a);
    while (l.length > 1 && !l.at(-1).includes(' ') && l.at(-2).split(' ').length > 2) { const q = l.at(-2).split(' '), u = q.pop(); l[l.length - 2] = q.join(' '); l[l.length - 1] = u + ' ' + l.at(-1); } return l; }
  function titulo(g, t, x, y, larg, s, cor, max = 4) { let l; do { g.font = `500 ${s}px ${F}`; g.letterSpacing = `${-.03 * s}px`; l = linhas(g, t, larg); s -= 4; } while (l.length > max && s > 40); s += 4;
    g.fillStyle = cor; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; l.forEach((z, i) => g.fillText(z, x, y + s * .78 + i * s * 1.06)); g.letterSpacing = '0px'; return y + s * .78 + (l.length - 1) * s * 1.06 + s * .25; }
  function mapa(g, x, y, w, h, { ate, sinal, marcos }) { // 52 semanas por linha, um ano por linha
    const v = V(), n = v.idade + 1, py = h / n, px = w / 52, r = Math.min(py, px) * .39, pos = ms => [x + (v.colunaDe.semanas(ms) + .5) * px, y + (v.ano(ms) - v.ano0 + .5) * py];
    for (let a = v.ano0; a <= v.ano0 + v.idade; a++) for (let c = 0; c < 52; c++) { const i0 = v.inicio.semanas(a, c), i1 = c === 51 ? Date.UTC(a + 1, 0, 1) : i0 + 7 * DIA; if (i1 <= v.nasc || i0 >= v.fim()) continue;
      const cx = x + (c + .5) * px, cy = y + (a - v.ano0 + .5) * py; i1 <= ate + DIA ? bola(g, cx, cy, r, PRETO) : i1 <= v.hoje ? bola(g, cx, cy, r, '#b9bcc2') : anel(g, cx, cy, r, Math.max(1.4, r * .24), '#b9bcc2'); }
    (marcos || []).forEach(m => { const [a, b] = pos(m.d); bola(g, a, b, r * 2.5, '#fff'); bola(g, a, b, r * 1.75, VERM); });
    if (sinal) { const [a, b] = pos(sinal); bola(g, a, b, r * 5, '#fff'); anel(g, a, b, r * 4.4, r * .7, VERM); bola(g, a, b, r * 2.6, VERM); }
  }
  const imgs = {}; const img = src => imgs[src] ||= new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  function cara(g, i, x, y, r) { g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const s = Math.min(i.naturalWidth, i.naturalHeight); g.drawImage(i, (i.naturalWidth - s) / 2, (i.naturalHeight - s) * .35, s, s, x - r, y - r, 2 * r, 2 * r); g.restore(); }

  // Portugal e Mundo são a mesma imagem, com listas diferentes. Enquanto os factos não chegam, ficam as duas à vista.
  const acontecimento = (k, nome, vazio) => ({ nome, tem: () => !window.FACTOS.length || lista(k).length > 0, async desenhar(g, A) { const v = V(); fundo(g, A, '#fff'); const f = escolhido[k] || lista(k)[0], d = f ? utc(f.d) : v.hoje; const y = titulo(g, f ? frase(f, true) : vazio, A.x, A.y, A.w, 92, PRETO, 4); mapa(g, A.x, y + 48, A.w, A.y1 - 84 - y - 48, { ate: d, sinal: f ? Math.max(d, v.nasc) : 0 }); marca(g, A.x, A.y1, 44, PRETO); } });
  const CARTOES = {
    mapa: { nome: 'Mapa', async desenhar(g, A) { const v = V(); fundo(g, A, '#fff'); const y = titulo(g, `Já vivi ${v.num(redondo().hoje)} dias.`, A.x, A.y, A.w, 104, PRETO, 2); mapa(g, A.x, y + 44, A.w, A.y1 - 84 - y - 44, { ate: v.hoje, marcos: v.marcos }); marca(g, A.x, A.y1, 44, PRETO); } },
    portugal: acontecimento('portugal', 'Portugal', 'Portugal na minha vida.'),
    mundo: acontecimento('mundo', 'Mundo', 'O mundo na minha vida.'),
    dia: { nome: 'Próximo', async desenhar(g, A) { const v = V(), r = redondo(); fundo(g, A, '#b8300d'); const y = titulo(g, `O meu dia ${v.num(r.n)}\né a ${mes(r.d).replace(/ de (\d+)$/, '\nde $1')}.`, A.x, A.y, A.w, 116, '#fff', 3);
      const h = A.y1 - 190 - y - 60, n = r.faltam; let c = 1; while (Math.ceil(n / c) * (A.w / c) > h) c++; const p = A.w / c, top = y + 60; for (let i = 0; i < n; i++) { const a = A.x + (i % c + .5) * p, b = top + (Math.floor(i / c) + .5) * p; i === n - 1 ? bola(g, a, b, p * .39, '#fff') : anel(g, a, b, p * .39, Math.max(2, p * .055), '#fff'); }
      g.font = `500 46px ${F}`; g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(`${n === 1 ? 'Falta' : 'Faltam'} ${n} ${n === 1 ? 'dia' : 'dias'}.`, A.x, A.y1 - 100); marca(g, A.x, A.y1, 44, '#fff'); } },
    marcos: { nome: 'Marcos', async desenhar(g, A) { const v = V(); fundo(g, A, PRETO); const l = v.marcos.filter(m => !fora.has(m)), y = titulo(g, 'A minha vida em pontos.', A.x, A.y, A.w, 92, '#fff', 2) + 50, h = A.y1 - 100 - y, max = Math.min(l.length, Math.floor(h / 66)), p = Math.min(112, h / Math.max(1, max)), s = Math.min(50, p * .56);
      const sel = l.length <= max ? l : Array.from({ length: max }, (_, i) => l[Math.round(i * (l.length - 1) / (max - 1))]); g.textBaseline = 'middle';
      if (sel.length > 1) { g.strokeStyle = '#5b5e64'; g.lineWidth = 3; g.beginPath(); g.moveTo(A.x + 15, y + p / 2); g.lineTo(A.x + 15, y + p * (sel.length - .5)); g.stroke(); }
      sel.forEach((m, i) => { const b = y + p * (i + .5); bola(g, A.x + 15, b, 24, PRETO); bola(g, A.x + 15, b, 15, '#ff6a42'); g.font = `400 ${s}px ${F}`; g.fillStyle = '#a9acb2'; g.fillText(v.ano(m.d), A.x + 66, b); g.font = `500 ${s}px ${F}`; g.fillStyle = '#fff'; let t = m.nome; while (g.measureText(t).width > A.w - 66 - s * 2.9 && t.length > 3) t = t.slice(0, -1); g.fillText(t === m.nome ? t : t.trim() + '...', A.x + 66 + s * 2.9, b); });
      marca(g, A.x, A.y1, 44, '#fff'); } },
    fotos: { nome: 'Fotos', tem: () => V().fotos().length > 1, async desenhar(g, A) { fundo(g, A, '#fff'); let l = V().fotos(); if (l.length > 9) l = Array.from({ length: 9 }, (_, i) => l[Math.round(i * (l.length - 1) / 8)]);
      const y = titulo(g, `Eu, de ${l[0].a} a ${l.at(-1).a}.`, A.x, A.y, A.w, 104, PRETO, 2) + 40, I = await Promise.all(l.map(f => img(f.src))), n = l.length - 1, p = Math.min(A.w / Math.max(n, 3), 240), r = p * .45;
      const ano = (t, x, b, s) => { g.font = `500 ${s}px ${F}`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = '#66696e'; g.fillText(t, x, b); };
      // as idades anteriores em fila, a mais recente em grande
      for (let i = 0; i < n; i++) { const a = A.x + r + (n > 1 ? i * Math.min((A.w - 2 * r) / (n - 1), p * 1.15) : 0); if (I[i]) cara(g, I[i], a, y + r, r); ano(l[i].a, a, y + 2 * r + 42, 30); }
      const t = y + 2 * r + 90, R = Math.min(A.w, A.y1 - 150 - t) / 2; if (I[n]) cara(g, I[n], A.x + A.w / 2, t + R, R); ano(l[n].a, A.x + A.w / 2, t + 2 * R + 50, 38);
      marca(g, A.x, A.y1, 44, PRETO); } },
  };
  const fundo = (g, A, cor) => { g.fillStyle = cor; g.fillRect(0, 0, A.W, A.H); };
  let vez = 0;
  async function desenhar() {
    const id = ++vez, st = formato === 'story', A = st ? { W: 1080, H: 1920, x: 90, w: 900, y: 250, y1: 1590 } : { W: 1080, H: 1350, x: 80, w: 920, y: 84, y1: 1266 };
    const c = document.createElement('canvas'); c.width = A.W; c.height = A.H; await CARTOES[tipo].desenhar(c.getContext('2d'), A); if (id !== vez) return;
    const cv = $('#p-cv'); cv.width = A.W; cv.height = A.H; cv.getContext('2d').drawImage(c, 0, 0);
    cv.setAttribute('aria-label', { mapa: 'Mapa da tua vida em semanas', portugal: escolhido.portugal ? frase(escolhido.portugal, true) : 'Um acontecimento de Portugal na tua vida', mundo: escolhido.mundo ? frase(escolhido.mundo, true) : 'Um acontecimento do mundo na tua vida', dia: 'O teu próximo dia redondo', marcos: 'Lista dos teus marcos', fotos: 'As tuas fotografias por ano' }[tipo]);
  }

  // ---------- diálogo ----------
  function painel() {
    const tp = $('#p-tipos'); tp.textContent = ''; for (const [k, c] of Object.entries(CARTOES)) { if (c.tem && !c.tem()) continue; const b = document.createElement('button'); b.type = 'button'; b.textContent = c.nome; b.setAttribute('aria-pressed', k === tipo); b.onclick = () => { tipo = k; painel(); $(`#p-tipos [aria-pressed=true]`).focus(); }; tp.append(b); }
    document.querySelectorAll('[data-f]').forEach(b => { b.setAttribute('aria-pressed', b.dataset.f === formato); b.onclick = () => { formato = b.dataset.f; painel(); }; });
    const x = $('#p-extra'); x.textContent = '';
    if (tipo === 'portugal' || tipo === 'mundo') { const k = tipo, l = lista(k); if (!l.includes(escolhido[k])) escolhido[k] = l[0]; const s = document.createElement('select'); s.dataset.justo = ''; s.setAttribute('aria-label', 'Acontecimento'); l.forEach((f, i) => s.add(new Option(frase(f, true), i))); s.value = l.indexOf(escolhido[k]); s.onchange = () => { escolhido[k] = l[s.value]; desenhar(); }; x.append(s); Ponto.menu(s); }
    if (tipo === 'marcos') { const d = document.createElement('div'); d.className = 'lista-m'; V().marcos.forEach(m => { const l = document.createElement('label'), i = document.createElement('input'); i.type = 'checkbox'; i.checked = !fora.has(m); i.onchange = () => { i.checked ? fora.delete(m) : fora.add(m); desenhar(); }; l.className = 'caixa'; l.append(i, m.nome); d.append(l); }); x.append(d); }
    $('#p-nota').textContent = { marcos: 'Esta imagem mostra nomes. Confirma que as outras pessoas concordam.', mapa: 'Os marcos aparecem sem nome.', fotos: 'Esta imagem mostra caras. Confirma que as outras pessoas, ou os pais das crianças, concordam.' }[tipo] || '';
    $('#p-ok').hidden = !navigator.canShare; $('#p-guardar').className = navigator.canShare ? 'texto' : 'acao'; desenhar();
  }
  const ficheiro = async () => { await desenhar(); const b = await new Promise(ok => $('#p-cv').toBlob(ok, 'image/png')); return new File([b], `tempooo-${tipo}-${formato}.png`, { type: 'image/png' }); };
  const guardar = f => { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); };
  const abrir = (t, f) => { if (t) tipo = t; if (f) escolhido[t] = extra[t] = f; if (CARTOES[tipo].tem && !CARTOES[tipo].tem()) tipo = 'mapa'; painel(); $('#p').showModal(); };
  $('#partilhar').onclick = () => abrir('mapa'); $('#p-fechar').onclick = () => $('#p').close();
  $('#p-guardar').onclick = async () => guardar(await ficheiro());
  $('#p-ok').onclick = async () => { const f = await ficheiro(); if (navigator.canShare({ files: [f] })) try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') guardar(f); } else guardar(f); };

  function atualizar() { // lista "O mundo na tua vida"
    const ol = $('#mundo'), l = escolher(); ol.textContent = ''; $('.mundo').hidden = !l.length; 
    const ha = new Set([...l, ...escolher(true), ...escolher(false)]); for (const x of [escolhido, extra]) for (const k in x) if (!ha.has(x[k])) delete x[k]; // a data de nascimento pode ter mudado
   
    l.forEach(f => { const li = document.createElement('li'), b = document.createElement('button'), a = document.createElement('span'), t = document.createElement('span'), p = Ponto.icone('partilhar'); b.type = 'button'; a.className = 'ano'; t.className = 'frase'; const sl = document.createElement('i'); sl.className = 'so-leitor'; sl.textContent = 'Partilhar'; a.textContent = f.d.slice(0, 4); t.textContent = frase(f, false); b.append(a, t, sl, p); b.onclick = () => abrir(f.pt ? 'portugal' : 'mundo', f); li.append(b); ol.append(li); });
  }
  return { atualizar, frase, escolher, marca };
})();
