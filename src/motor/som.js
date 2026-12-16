// O som do tempooo: madeira, gerada no aparelho, sem ficheiros nem bibliotecas. Também cuida dos dois botões de ligar e desligar.
// SOM.nota(k) toca o degrau k de uma escala pentatónica (0 = grave, 12 = agudo). SOM.tocar({ tipo, k, v, pan, em }) aceita também 'baque', 'papel' e 'acorde'.
// SOM.acordar() só se chama dentro de um toque ou tecla: antes disso o browser não deixa tocar. Nada na app espera pelo som.
window.SOM = (() => {
  const ESC = [0, 2, 4, 7, 9], BASE = 261.63, ECO = [[.137, .16], [.211, .12]], TAU = 2 * Math.PI, CHAVE = 'tempooo-som', Contexto = window.AudioContext || window.webkitAudioContext;
  const freq = k => BASE * 2 ** ((ESC[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5)) / 12);
  // seca, curta, com o toque da baqueta
  const madeira = (f, s) => (Math.sin(TAU * f * s) * Math.exp(-s * 7) + .35 * Math.sin(TAU * f * 3.93 * s) * Math.exp(-s * 24) + .12 * Math.sin(TAU * f * 9.2 * s) * Math.exp(-s * 60)) * Math.min(1, s / .002);
  let ctx, entra, eco, ligado = true, toque = -1e9; const feitos = {};
  try { ligado = localStorage.getItem(CHAVE) !== 'nao'; } catch {}
  function mesa() { // volume, eco curto e um travão para nunca distorcer
    entra = ctx.createGain(); const trava = ctx.createDynamicsCompressor(); trava.threshold.value = -10; trava.ratio.value = 12; trava.attack.value = .003; trava.release.value = .15; entra.connect(trava); trava.connect(ctx.destination);
    eco = ctx.createGain(); eco.connect(entra); for (const [t, g] of ECO) { const d = ctx.createDelay(1), a = ctx.createGain(); d.delayTime.value = t; a.gain.value = g; eco.connect(d); d.connect(a); a.connect(entra); }
  }
  function amostra(tipo, k) {
    const id = tipo + k; if (feitos[id]) return feitos[id]; const sr = ctx.sampleRate, dura = tipo === 'baque' ? .5 : tipo === 'papel' ? .45 : .9, b = ctx.createBuffer(1, Math.ceil(dura * sr), sr), x = b.getChannelData(0), f = freq(k); let g = 0, h = 0, r = 7;
    for (let i = 0; i < x.length; i++) { const s = i / sr, fim = Math.min(1, (dura - s) / .03);
      if (tipo === 'baque') x[i] = (Math.sin(TAU * (70 * s + 60 * (1 - Math.exp(-s * 22)) / 22)) * Math.exp(-s * 11) + .25 * Math.sin(TAU * 210 * s) * Math.exp(-s * 30)) * Math.min(1, s / .002) * fim; // os 210 Hz são para se ouvir na coluna de um telemóvel
      else if (tipo === 'papel') { r = (r * 16807) % 2147483647; const u = s / dura, w = r / 1073741823.5 - 1, a = .12 + .3 * Math.sin(Math.PI * u); g += a * (w - g); h += .05 * (g - h); x[i] = (g - h) * Math.sin(Math.PI * u) ** 2 * (.8 + .2 * Math.sin(s * 95)) * .8; }
      else x[i] = madeira(f, s) * fim; }
    return feitos[id] = b;
  }
  function por({ tipo = 'nota', k = 0, v = .3, pan = 0 }, quando) {
    if (tipo === 'acorde') return [[k, 0], [k + 2, .07], [k + 5, .14]].forEach(([q, d]) => por({ k: q, v: v * .7, pan }, quando + d));
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner?.(); s.buffer = amostra(tipo, k); g.gain.value = v; s.connect(g); if (p) { p.pan.value = Math.max(-1, Math.min(1, pan)) * .5; g.connect(p); } (p || g).connect(tipo === 'papel' ? entra : eco); s.start(quando);
  }
  function acordar() {
    if (!ligado || !Contexto) return; toque = performance.now();
    try {
      if (!ctx) { try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch {} ctx = new Contexto(); mesa(); } // 'ambient': não para a música da pessoa e respeita o modo silencioso
      if (ctx.state !== 'running' && !document.hidden) ctx.resume().catch(() => {});
    } catch (e) { console.warn(e); }
  }
  document.addEventListener('visibilitychange', () => { if (ctx) (document.hidden ? ctx.suspend() : ligado ? ctx.resume() : Promise.resolve()).catch(() => {}); });
  function tocar(e) {
    // se o browser não deixou tocar, as notas ficavam em fila e saíam todas juntas mais tarde: só se espera um instante depois do toque
    if (!ligado || !entra || document.hidden || (ctx.state !== 'running' && performance.now() - toque > 300)) return;
    try { por(e, ctx.currentTime + .005 + (e.em || 0)); } catch (x) { console.warn(x); }
  }
  const nota = (k, v = .3, pan = 0) => tocar({ k, v, pan });

  // ---------- os botões, no topo e no livro ----------
  const FIG = { true: '............x...x...xx....xxxxx.x..xxxxx.x..xxxxx.x..x..xx....x...x...x..........', false: '............x.......xx.....xxxx..x.xxxxx...x.xxxx..x.x..xx........x..............' };
  const botoes = document.querySelectorAll('.som');
  const ver = () => botoes.forEach(b => { b.replaceChildren(Ponto.pontos9(FIG[ligado])); b.setAttribute('aria-pressed', ligado); b.title = ligado ? 'Desligar o som' : 'Ligar o som'; b.hidden = !Contexto; });
  botoes.forEach(b => b.onclick = () => {
    ligado = !ligado; let t = ligado ? 'Som ligado.' : 'Som desligado.'; try { localStorage.setItem(CHAVE, ligado ? 'sim' : 'nao'); t += ' Fica assim neste aparelho.'; } catch {}
    if (entra) { entra.gain.cancelScheduledValues(0); entra.gain.setTargetAtTime(ligado ? 1 : 0, ctx.currentTime, .02); } ver(); if (ligado) { acordar(); nota(5, .3); } window.SOM.aoMudar?.(t); }); ver();
  return { acordar, tocar, nota,
    /** A nota de um marco e a sua sombra, cinco degraus abaixo. */
    marco: (k, v, sombra, pan = 0) => { nota(k, v, pan); tocar({ k: k - 5, v: sombra, pan, em: .09 }); },
    esquecer: () => { try { localStorage.removeItem(CHAVE); } catch {} } };
})();
