// O vídeo: a cara da pessoa a mudar ao longo dos anos. Tudo no browser: as fotografias não saem do aparelho.
// 1. MediaPipe marca 478 pontos em cada cara. 2. Cada fotografia é rodada e escalada para os olhos ficarem no mesmo sítio.
// 3. Entre duas fotografias, uma malha de triângulos leva os pontos de uma aos da outra enquanto as imagens se misturam (WebGL).
// 4. Cada quadro é desenhado a 30 por segundo e gravado em MP4 (WebCodecs) ou, sem isso, com o gravador do browser.
(() => {
  const $ = s => document.querySelector(s), LADO = 1024, FPS = 30, FF = 'Schibsted', PRETO = '#1c1d1f', VERM = '#cf3a14', DIA = 864e5, V = () => window.VIDA;
  const base = new URL('/terceiros/mediapipe/', location.href).href;

  // ---------- caras ----------
  let leitor = null;
  const obterLeitor = () => leitor ||= (async () => { const m = await import(/* webpackIgnore: true */ /* turbopackIgnore: true */ base + 'vision_bundle.mjs'), criar = delegate => m.FaceLandmarker.createFromOptions({ wasmLoaderPath: base + 'vision_wasm_internal.js', wasmBinaryPath: base + 'vision_wasm_internal.wasm' }, { baseOptions: { modelAssetPath: base + 'face_landmarker.task', delegate }, runningMode: 'IMAGE', numFaces: 5, minFaceDetectionConfidence: .3 }); return criar('CPU'); })().catch(e => { leitor = null; throw e; });
  const carregar = u => new Promise((ok, mau) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mau; i.src = u; });
  const OVAL = [10, 297, 284, 389, 454, 361, 397, 379, 400, 152, 176, 150, 172, 132, 234, 162, 54, 67], OLHO_E = [33, 133], OLHO_D = [362, 263], ALVO = { x: .5, y: .43, d: .235 };
  const guardadas = new Map();
  async function preparar(src) { // devolve a fotografia alinhada (LADO x LADO) e os pontos da cara nesse quadro
    if (guardadas.has(src)) return guardadas.get(src);
    const rec = await carregar(src), f = Foto.fonte(src), orig = f.orig === src ? rec : await carregar(f.orig), l = await obterLeitor(), caras = l.detect(rec).faceLandmarks || [];
    const w = rec.naturalWidth, h = rec.naturalHeight, meio = p => { const xs = p.map(q => q.x), ys = p.map(q => q.y); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, Math.max(...xs) - Math.min(...xs)]; };
    // com várias caras, a da pessoa é a maior e mais ao centro do recorte
    const cara = caras.map(p => { const [x, y, t] = meio(p); return { p, n: t - Math.hypot(x - .5, y - .5) * .8 }; }).sort((a, b) => b.n - a.n)[0]?.p;
    const med = ix => ix.reduce((s, i) => [s[0] + cara[i].x * w / ix.length, s[1] + cara[i].y * h / ix.length], [0, 0]);
    let a = LADO / Math.min(w, h), b = 0, tx = (LADO - w * a) / 2, ty = (LADO - h * a) / 2; // sem cara: só enquadra
    if (cara) { const e = med(OLHO_E), d = med(OLHO_D), dx = d[0] - e[0], dy = d[1] - e[1], r = ALVO.d * LADO / Math.hypot(dx, dy), an = -Math.atan2(dy, dx); a = r * Math.cos(an); b = r * Math.sin(an); const mx = (e[0] + d[0]) / 2, my = (e[1] + d[1]) / 2; tx = ALVO.x * LADO - (a * mx - b * my); ty = ALVO.y * LADO - (b * mx + a * my); }
    const c = document.createElement('canvas'); c.width = c.height = LADO; const g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    // o que a fotografia não cobre leva a própria fotografia, desfocada
    const mini = document.createElement('canvas'); mini.width = mini.height = 24; mini.getContext('2d').drawImage(rec, 0, 0, 24, 24); g.filter = 'blur(24px)'; g.drawImage(mini, -60, -60, LADO + 120, LADO + 120); g.filter = 'none';
    g.setTransform(a, b, -b, a, tx, ty); // desenha a fotografia inteira, e não só o recorte, para haver mais fundo
    const { k } = f, ow = orig.naturalWidth, oh = orig.naturalHeight, m = Math.min(ow, oh); if (orig === rec) g.drawImage(rec, 0, 0); else { const W = ow / m * k.z * w, H = oh / m * k.z * w; g.drawImage(orig, w * (.5 + k.x) - W / 2, w * (.5 + k.y) - H / 2, W, H); }
    let pts = null;
    if (cara) { pts = cara.map(p => [(a * p.x * w - b * p.y * h + tx) / LADO, (b * p.x * w + a * p.y * h + ty) / LADO]); const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length; OVAL.forEach(i => pts.push([cx + (pts[i][0] - cx) * 1.42, cy + (pts[i][1] - cy) * 1.42])); } // um anel à volta leva também o cabelo
    const r = { img: c, pts, tem: !!cara }; guardadas.set(src, r); return r;
  }
  const BORDA = (() => { const l = []; for (let i = 0; i <= 8; i++) l.push([i / 8, -.02], [i / 8, 1.02]); for (let i = 1; i < 8; i++) l.push([-.02, i / 8], [1.02, i / 8]); return l; })();
  function triangulos(P) { // Delaunay por inserção (Bowyer-Watson); chega para 500 pontos
    const n = P.length, p = [...P.map((q, i) => [q[0] + Math.sin(i * 12.9898) * 1e-6, q[1] + Math.cos(i * 78.233) * 1e-6]), [-20, -20], [20, -20], [0, 30]];
    const roda = (a, b, c) => { const [ax, ay] = p[a], [bx, by] = p[b], [cx, cy] = p[c], d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by)), A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy, x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d, y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d; return { a, b, c, x, y, r: (ax - x) ** 2 + (ay - y) ** 2 }; };
    let t = [roda(n, n + 1, n + 2)];
    for (let i = 0; i < n; i++) { const ar = new Map(), fica = []; for (const q of t) { if ((p[i][0] - q.x) ** 2 + (p[i][1] - q.y) ** 2 < q.r) for (const [u, v] of [[q.a, q.b], [q.b, q.c], [q.c, q.a]]) { const k = u < v ? u * 4096 + v : v * 4096 + u; ar.has(k) ? ar.set(k, null) : ar.set(k, [u, v]); } else fica.push(q); } for (const e of ar.values()) if (e) fica.push(roda(e[0], e[1], i)); t = fica; }
    return t.filter(q => q.a < n && q.b < n && q.c < n).flatMap(q => [q.a, q.b, q.c]);
  }

  // ---------- mistura em WebGL ----------
  function misturador() {
    const c = document.createElement('canvas'); c.width = c.height = LADO; const g = c.getContext('webgl', { preserveDrawingBuffer: true, antialias: true }); if (!g) throw new Error('Este browser não consegue fazer o vídeo.');
    const sh = (t, s) => { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x)); return x; }, pr = g.createProgram();
    g.attachShader(pr, sh(g.VERTEX_SHADER, 'attribute vec2 a,b;uniform float m;varying vec2 ua,ub;void main(){ua=a;ub=b;vec2 p=mix(a,b,m);gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}'));
    g.attachShader(pr, sh(g.FRAGMENT_SHADER, 'precision mediump float;varying vec2 ua,ub;uniform sampler2D A,B;uniform float t;void main(){gl_FragColor=vec4(mix(texture2D(A,ua).rgb,texture2D(B,ub).rgb,t),1.);}')); g.linkProgram(pr); g.useProgram(pr);
    const U = n => g.getUniformLocation(pr, n), buf = [g.createBuffer(), g.createBuffer()], ix = g.createBuffer(), tex = new Map(); g.uniform1i(U('A'), 0); g.uniform1i(U('B'), 1); g.viewport(0, 0, LADO, LADO);
    const textura = img => { if (tex.has(img)) return tex.get(img); const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, img); tex.set(img, t); if (tex.size > 4) { const [k, v] = tex.entries().next().value; g.deleteTexture(v); tex.delete(k); } return t; };
    let par = null;
    return { canvas: c, desenhar(A, B, t) { const k = A.img === B.img ? null : 1;
        if (!par || par.A !== A || par.B !== B) { const ambos = A.pts && B.pts, pa = [...(ambos ? A.pts : []), ...BORDA], pb = [...(ambos ? B.pts : []), ...BORDA], tr = triangulos(pa.map((p, i) => [(p[0] + pb[i][0]) / 2, (p[1] + pb[i][1]) / 2])); [pa, pb].forEach((p, i) => { const l = g.getAttribLocation(pr, 'ab'[i]); g.bindBuffer(g.ARRAY_BUFFER, buf[i]); g.bufferData(g.ARRAY_BUFFER, new Float32Array(p.flat()), g.STATIC_DRAW); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); }); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, ix); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(tr), g.STATIC_DRAW); par = { A, B, n: tr.length }; }
        const ta = textura(A.img), tb = textura(B.img); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, ta); g.activeTexture(g.TEXTURE1); g.bindTexture(g.TEXTURE_2D, tb); g.activeTexture(g.TEXTURE0); g.uniform1f(U('m'), k ? t : 0); g.uniform1f(U('t'), k ? t : 0); g.drawElements(g.TRIANGLES, par.n, g.UNSIGNED_SHORT, 0); } };
  }

  // ---------- guião ----------
  const suave = u => u * u * (3 - 2 * u), sair = u => 1 - (1 - u) ** 3, entre = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  function guiao(F) { // F: [{ d, A }]; abre do ponto, passa pelas idades, fecha no ponto de hoje
    const n = F.length, r = Math.min(1, 20 / (n * .6 + (n - 1) * 1.2)), para = .6 * r, muda = 1.2 * r, abre = 1.1, fecha = 1, fim = 2, corpo = n * para + (n - 1) * muda;
    return { total: abre + corpo + .5 + fecha + fim, em(t) { const c = t - abre; if (c <= 0) return { i: 0, u: 0, abre: entre(t, .35, abre), fecha: 0, fim: 0 }; if (c >= corpo) return { i: n - 1, u: 0, abre: 1, fecha: entre(c, corpo + .5, corpo + .5 + fecha), fim: entre(c, corpo + .5 + fecha * .7, corpo + .5 + fecha + .5) }; const p = para + muda, i = Math.min(n - 1, Math.floor(c / p)), x = c - i * p; return { i, u: i < n - 1 ? entre(x, para, p) : 0, abre: 1, fecha: 0, fim: 0 }; } };
  }
  const FORMATOS = { story: { W: 1080, H: 1920, x: 90, w: 900, y: 250, D: 860, cy: 856, faixa: 1330, pe: 1590 }, post: { W: 1080, H: 1350, x: 80, w: 920, y: 84, D: 740, cy: 612, faixa: 1024, pe: 1266 } };
  function pintor(F, M) {
    const v = V(), G = guiao(F), b = new Date(v.nasc), mesDe = ms => { const d = new Date(ms); return (d.getUTCFullYear() - v.ano0) * 12 + d.getUTCMonth(); }, m0 = mesDe(v.nasc), mh = mesDe(v.hoje), mf = mesDe(v.fim()), ms = v.marcos.map(m => mesDe(m.d)), dias = Math.round((v.hoje - v.nasc) / DIA) + 1;
    return { total: G.total, pintar(g, f, t) {
        const A = FORMATOS[f], e = G.em(t), a = F[e.i], z = F[Math.min(F.length - 1, e.i + 1)], u = suave(e.u); g.fillStyle = '#fff'; g.fillRect(0, 0, A.W, A.H);
        // o tempo corre entre as datas das duas fotografias; no fecho vai até hoje
        let d = e.abre < 1 ? v.nasc + (a.d - v.nasc) * suave(e.abre) : a.d + (z.d - a.d) * u; if (e.fecha) d = a.d + (v.hoje - a.d) * suave(Math.min(1, e.fecha * 1.3)); const agora = mesDe(d);
        // uma coluna por ano, doze meses de cima para baixo
        const n = v.idade + 1, p = A.w / n, r = p * .39, sitio = k => [A.x + (Math.floor(k / 12) + .5) * p, A.faixa + (k % 12 + .5) * p];
        for (let k = m0; k < mf; k++) { const [x, y] = sitio(k); g.beginPath(); g.arc(x, y, k <= agora ? r : r * .9, 0, 7); g.fillStyle = k <= agora ? PRETO : '#d3d5d9'; g.fill(); }
        for (const k of ms) if (k <= agora) { const [x, y] = sitio(k); g.beginPath(); g.arc(x, y, r * 2.3, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(x, y, r * 1.7, 0, 7); g.fillStyle = VERM; g.fill(); }
        // a cara: cresce do primeiro mês e volta ao mês de hoje
        const [x0, y0] = sitio(m0), [x1, y1] = sitio(mh), R = A.D / 2, cx = A.W / 2, kA = sair(e.abre), kF = suave(e.fecha), s = kA * (1 - kF), de = e.fecha ? [x1, y1] : [x0, y0], raio = r * 1.7 + (R - r * 1.7) * s, x = de[0] + (cx - de[0]) * s, y = de[1] + (A.cy - de[1]) * s;
        g.save(); g.beginPath(); g.arc(x, y, raio, 0, 7); g.clip(); if (s > .04) { M.desenhar(a.A, z.A, u); g.drawImage(M.canvas, x - raio, y - raio, raio * 2, raio * 2); } const cor = Math.max(1 - s * 5, 0); if (s <= .04 || cor) { g.globalAlpha = s <= .04 ? 1 : cor; g.fillStyle = e.fecha ? VERM : PRETO; g.fillRect(x - raio, y - raio, raio * 2, raio * 2); } g.restore();
        g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const tx = (1 - e.fim) * Math.min(1, e.abre * 3), D = new Date(d), an = v.anosEm(Math.max(v.nasc, d)), T = 116;
        if (tx > 0 && !e.fecha) { g.globalAlpha = tx; g.fillStyle = PRETO; g.font = `500 ${T}px ${FF}`; g.letterSpacing = '-3.5px'; g.fillText(D.getUTCFullYear(), A.x, A.y + T * .72); g.letterSpacing = '0px'; g.font = `400 46px ${FF}`; g.fillStyle = '#66696e'; g.textAlign = 'right'; g.fillText(an ? `${an} ${an === 1 ? 'ano' : 'anos'}` : 'nasci', A.x + A.w, A.y + T * .72); }
        if (e.fim) { g.globalAlpha = e.fim; g.textAlign = 'left'; g.fillStyle = PRETO; g.font = `500 112px ${FF}`; g.letterSpacing = '-3.4px'; ['Hoje é o meu', `dia ${v.num(dias)}.`, 'Vou fazer com', 'que conte.'].forEach((l, i) => g.fillText(l, A.x, A.cy - R + 150 + i * 122)); g.letterSpacing = '0px'; }
        g.globalAlpha = 1; PARTILHA.marca(g, A.x, A.pe, 44, PRETO); } };
  }

  // ---------- gravar ----------
  // A versão leve é para enviar: 720 px de largura e cerca de um terço do tamanho. O quadro desenha-se já nessa medida.
  async function gravar(P, f, leve, avanco, parar) {
    const B = FORMATOS[f], e0 = leve ? 2 / 3 : 1, taxa = leve ? 1.2e6 : 9e6, A = { W: Math.round(B.W * e0), H: Math.round(B.H * e0) }, c = document.createElement('canvas'); c.width = A.W; c.height = A.H; const g = c.getContext('2d', { alpha: false }), n = Math.round(P.total * FPS), cfg = { width: A.W, height: A.H, bitrate: taxa, framerate: FPS, avc: { format: 'avc' }, latencyMode: 'realtime' };
    if (leve) { g.setTransform(e0, 0, 0, e0, 0, 0); g.imageSmoothingQuality = 'high'; }
    let codec = null; if (window.VideoEncoder) for (const k of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) if ((await VideoEncoder.isConfigSupported({ ...cfg, codec: k }).catch(() => ({}))).supported) { codec = k; break; }
    if (codec) { const am = []; let avcC, erro; const e = new VideoEncoder({ output: (q, m) => { if (m?.decoderConfig?.description) avcC = new Uint8Array(m.decoderConfig.description.buffer || m.decoderConfig.description, m.decoderConfig.description.byteOffset || 0, m.decoderConfig.description.byteLength); const b = new Uint8Array(q.byteLength); q.copyTo(b); am.push({ dados: b, chave: q.type === 'key', t: q.timestamp }); }, error: x => { erro = x; } }); e.configure({ ...cfg, codec });
      for (let i = 0; i < n; i++) { if (erro) throw erro; if (parar()) { e.close(); return null; } P.pintar(g, f, i / FPS); const q = new VideoFrame(c, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) }); e.encode(q, { keyFrame: i % 60 === 0 }); q.close(); avanco(i / n); while (e.encodeQueueSize > 4) await new Promise(o => setTimeout(o, 4)); if (i % 6 === 0) await new Promise(o => setTimeout(o)); }
      await e.flush(); e.close(); if (erro) throw erro; return { blob: fazerMp4({ amostras: am, avcC, w: A.W, h: A.H, fps: FPS }), ext: 'mp4' }; }
    const tipo = ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(t => window.MediaRecorder?.isTypeSupported(t)); if (!tipo) throw new Error('Este browser não consegue gravar vídeo. Experimenta no Safari ou no Chrome, atualizados.');
    P.pintar(g, f, 0); const r = new MediaRecorder(c.captureStream(FPS), { mimeType: tipo, videoBitsPerSecond: taxa }), ps = []; r.ondataavailable = e => ps.push(e.data); const fim = new Promise(o => { r.onstop = o; }); r.start(); const t0 = performance.now(); let t = 0;
    while (t < P.total && !parar()) { await new Promise(requestAnimationFrame); t = (performance.now() - t0) / 1000; P.pintar(g, f, Math.min(t, P.total - .001)); avanco(Math.min(1, t / P.total)); } r.stop(); await fim; return parar() ? null : { blob: new Blob(ps, { type: tipo.split(';')[0] }), ext: tipo.includes('mp4') ? 'mp4' : 'webm' };
  }

  // ---------- janela ----------
  let P = null, f = 'story', t = 0, anda = false, raf, vez = 0, ocupado = false, feito = {}; const dl = $('#v'), cv = $('#v-cv'), calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const procura = Pingo.criar({ tamanho: 88, expressao: 'curioso' }); let lado; $('#v-estado').prepend(procura);
  const dizer = (txt, espera) => { $('#v-estado').hidden = !txt; if (txt) procura.expressao(espera ? 'curioso' : 'triste'); clearInterval(lado); if (txt && espera && !calmo) { let s = 1; lado = setInterval(() => { s = -s; procura.olhar(s < 0 ? -18 : 0, 0); }, 550); } else procura.olhar(0, 0); $('#v-txt').textContent = txt || ''; };
  function ver() { if (!P) return; const A = FORMATOS[f]; if (cv.width !== A.W / 2 || cv.height !== A.H / 2) { cv.width = A.W / 2; cv.height = A.H / 2; } const g = cv.getContext('2d'); g.setTransform(.5, 0, 0, .5, 0, 0); P.pintar(g, f, t); }
  function andar(s) { anda = s; cancelAnimationFrame(raf); $('#v-ver').textContent = s ? 'Parar' : 'Ver'; if (!s) return; let a; const p = x => { t = (t + (x - (a ?? x)) / 1000) % P.total; a = x; ver(); raf = requestAnimationFrame(p); }; raf = requestAnimationFrame(p); }
  const botoes = s => { $('#v-ok').disabled = $('#v-guardar').disabled = $('#v-leve').disabled = !s; $('#v-ver').hidden = !P; };
  const dataDa = x => { const v = V(), m = v.marcos.find(m => m.foto === x.foto && v.ano(m.d) === x.a); return m ? m.d : Math.max(v.nasc, Math.min(v.hoje, Date.UTC(x.a, 6, 1))); };
  async function abrir() {
    const id = ++vez, l = V().fotos(); P = null; feito = {}; t = 0; $('#v-nota').textContent = ''; cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); botoes(false); formato(f); $('#v-ok').hidden = $('#v-versoes').hidden = !navigator.canShare; $('#v-leve').hidden = !!navigator.canShare; $('#v-guardar').className = navigator.canShare ? 'texto' : 'acao'; dl.showModal(); dizer('A preparar. Da primeira vez demora um pouco mais', true);
    try { await obterLeitor(); const F = [], sem = []; for (const x of l) { if (id !== vez) return; dizer(`A procurar a tua cara em ${x.a}`, true); await new Promise(o => setTimeout(o, 10)); const A = await preparar(x.src); if (!A.tem) sem.push(x.a); F.push({ d: dataDa(x), A }); }
      if (id !== vez) return; F.sort((a, b) => a.d - b.d); P = pintor(F, misturador()); dizer(''); $('#v-nota').textContent = sem.length ? `Não encontrei a cara em ${sem.join(', ').replace(/, (\d+)$/, ' e $1')}. ${sem.length === 1 ? 'Essa fotografia passa' : 'Essas fotografias passam'} sem morfose. Ajusta o recorte ou troca.` : ''; botoes(true); if (calmo) { t = 2; ver(); } else andar(true);
    } catch (e) { console.error(e); if (id === vez) dizer(navigator.onLine === false ? 'Sem internet não consigo preparar o vídeo.' : 'Não consegui preparar o vídeo. Fecha e tenta outra vez.'); }
  }
  function formato(x) { f = x; document.querySelectorAll('[data-vf]').forEach(b => b.setAttribute('aria-pressed', b.dataset.vf === f)); cv.style.aspectRatio = f === 'story' ? '9/16' : '4/5'; ver(); }
  const chave = leve => f + (leve ? '-leve' : '');
  async function ficheiro(leve = false) { // grava uma vez por formato e por versão, e guarda o resultado
    const x = chave(leve), de = f; if (feito[x]) return feito[x]; const id = vez; ocupado = true; andar(false); botoes(false); document.querySelectorAll('[data-vf]').forEach(b => { b.disabled = true; }); const pg = $('#v-prog'); pg.hidden = false;
    try { const r = await gravar(P, de, leve, k => { const n = Math.floor(k * 20); pg.setAttribute('aria-valuenow', Math.round(k * 100)); [...pg.children].forEach((i, j) => i.classList.toggle('porvir', j > n)); }, () => id !== vez); if (!r) return null; return feito[x] = new File([r.blob], `tempooo-${x}.${r.ext}`, { type: r.blob.type }); }
    catch (e) { console.error(e); $('#v-nota').textContent = e.message?.startsWith('Este browser') ? e.message : 'Não consegui gravar o vídeo. Tenta outra vez.'; return null; }
    finally { ocupado = false; pg.hidden = true; document.querySelectorAll('[data-vf]').forEach(b => { b.disabled = false; }); if (id === vez) { botoes(true); if (!calmo) andar(true); } }
  }
  const guardar = q => { const a = document.createElement('a'); a.href = URL.createObjectURL(q); a.download = q.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 3e4); };
  $('#v-guardar').onclick = async () => { const q = await ficheiro(); if (q) guardar(q); }; $('#v-leve').onclick = async () => { const q = await ficheiro(true); if (q) guardar(q); };
  // o iPhone só abre a partilha logo a seguir a um toque: se a gravação demorou, o botão pede um segundo toque
  $('#v-ok').onclick = async () => { const havia = feito[chave(true)], q = await ficheiro(true); if (!q) return; if (!navigator.canShare({ files: [q] })) return guardar(q); try { await navigator.share({ files: [q] }); } catch (e) { if (e.name === 'NotAllowedError' && !havia) $('#v-nota').textContent = 'O vídeo está pronto. Toca outra vez em Partilhar.'; else if (e.name !== 'AbortError') guardar(q); } };
  $('#v-ver').onclick = () => andar(!anda); document.querySelectorAll('[data-vf]').forEach(b => { b.onclick = () => formato(b.dataset.vf); });
  $('#v-fechar').onclick = () => dl.close(); dl.onclose = () => { vez++; andar(false); P = null; }; $('#video').onclick = abrir;
  window.MORFOSE = { preparar, obterLeitor, get P() { return P; }, ficheiro, atualizar() { const n = V().fotos().length; $('#video').disabled = n < 2; $('#video-nota').textContent = n < 2 ? (n ? 'Falta mais uma fotografia para fazer o vídeo.' : 'Com duas fotografias já há vídeo.') : ''; } };
})();
