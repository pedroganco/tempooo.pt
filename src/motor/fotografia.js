// Entrada de fotografias: lê (incluindo HEIC), endireita, tira os metadados, recorta com zoom e devolve um JPEG quadrado.
// Nada sai do browser. Foto.receber(ficheiro) e Foto.ajustar(url) devolvem um URL novo, ou null se a pessoa cancelar.
// Os dois aceitam [título, frase] para a janela dizer para que serve o recorte.
window.Foto = (() => {
  const base = '/', origem = new Map(), LADO = 800, MAX = 2000; // origem: recorte -> { orig, k }
  let heif = null;
  const libheif = () => heif ||= new Promise((ok, mau) => { const s = document.createElement('script'); s.src = base + 'terceiros/libheif/libheif-bundle.js'; s.onload = async () => { try { let l = window.libheif; if (typeof l === 'function') l = await l(); if (l?.ready) await l.ready; ok(l); } catch (e) { mau(e); } }; s.onerror = mau; document.head.append(s); });
  async function lerHeic(f) {
    const l = await libheif(), im = new l.HeifDecoder().decode(new Uint8Array(await f.arrayBuffer())); if (!im?.length) throw new Error('HEIC sem imagem');
    const i = im.find(x => x.is_primary?.()) || im[0], w = i.get_width(), h = i.get_height(); if (!(w * h <= 1e8)) throw new Error('HEIC grande demais'); const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), d = g.createImageData(w, h);
    await new Promise((ok, mau) => i.display(d, r => r ? ok() : mau(new Error('HEIC ilegível')))); g.putImageData(d, 0, 0); return c;
  }
  const carregar = url => new Promise((ok, mau) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => mau(new Error('imagem ilegível')); i.src = url; });
  const paraUrl = c => new Promise(ok => c.toBlob(b => ok(URL.createObjectURL(b)), 'image/jpeg', .9));
  // A data em que a fotografia foi tirada está nos metadados como "AAAA:MM:DD HH:MM:SS". A mais antiga é a original.
  async function dataDe(f) { const t = new TextDecoder('latin1').decode(await f.slice(0, 1 << 20).arrayBuffer()), l = [...t.matchAll(/((?:19|20)\d\d):([01]\d):([0-3]\d) [0-2]\d:[0-5]\d:[0-5]\d/g)].map(m => `${m[1]}-${m[2]}-${m[3]}`).filter(d => !Number.isNaN(Date.parse(d))).sort(); return l[0] || ''; }
  // Um SVG é um documento, não uma fotografia. Os tetos travam ficheiros feitos para encher a memória.
  async function abrir(f) {
    if (f.size > 100 * 2 ** 20) throw new Error('Este ficheiro é grande demais. Experimenta uma fotografia até 100 MB.');
    if (/svg/i.test(f.type) || /\.svgz?$/i.test(f.name || '')) throw new Error('Não consegui abrir este ficheiro. Experimenta uma fotografia em JPG, PNG ou HEIC.');
    let fonte; const u = URL.createObjectURL(f);
    try { fonte = await carregar(u); await fonte.decode?.(); } catch { const c = new TextDecoder('latin1').decode(await f.slice(4, 32).arrayBuffer()); if (!/ftyp.*(hei|hev|mif1|msf1)/s.test(c)) throw new Error('Não consegui abrir este ficheiro. Experimenta uma fotografia em JPG, PNG ou HEIC.'); try { fonte = await lerHeic(f); } catch { throw new Error('Não consegui ler este HEIC. Exporta-o em JPG e tenta outra vez.'); } }
    const w = fonte.naturalWidth || fonte.width, h = fonte.naturalHeight || fonte.height, e = Math.min(1, MAX / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.round(w * e); c.height = Math.round(h * e); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(fonte, 0, 0, c.width, c.height);
    const url = await paraUrl(c); URL.revokeObjectURL(u); return url;
  }

  // ---------- janela de recorte ----------
  let dl, cv, zm, er, fim, im, k, inteira; // inteira: o URL da original, tal como foi pedido (im.src vem sempre absoluto)
  function montar() {
    dl = document.createElement('dialog'); dl.className = 'recorte'; dl.setAttribute('aria-labelledby', 'r-t'); dl.setAttribute('aria-describedby', 'r-sub');
    dl.innerHTML = `<div class="cabeca"><h2 id="r-t"></h2><button type="button" class="redondo" data-icone="fechar" aria-label="Cancelar"></button></div><p id="r-sub"></p>
      <div class="recorte-area"><canvas width="640" height="640" tabindex="0" role="img" aria-label="Arrasta para mover. Setas movem, mais e menos aproximam."></canvas><p class="recorte-espera"><span class="espera"><i></i><i></i><i></i></span><span>A abrir a fotografia</span></p></div>
      <label class="zoom"><span class="so-leitor">Aproximar</span><i class="ponto" style="--d:7px"></i><input type="range" class="regua" min="1" max="5" step="0.01" value="1"><i class="ponto" style="--d:15px"></i></label><p class="erro" role="alert"></p>
      <div class="fim"><button type="button" class="acao">Usar fotografia</button></div>`;
    document.body.append(dl); Ponto.iniciar(dl); cv = dl.querySelector('canvas'); zm = dl.querySelector('input'); er = dl.querySelector('.erro');
    dl.querySelector('.redondo').onclick = () => dl.close(); dl.onclose = () => { fim?.(null); fim = null; };
    dl.querySelector('.acao').onclick = async () => { if (!im) return; const u = await cortar(); origem.set(u, { orig: inteira, k: { ...k } }); const f = fim; fim = null; dl.close(); f(u); };
    const dedos = new Map(); let d0 = 0;
    cv.onpointerdown = e => { try { cv.setPointerCapture(e.pointerId); } catch {} dedos.set(e.pointerId, [e.clientX, e.clientY]); d0 = 0; };
    cv.onpointermove = e => { const a = dedos.get(e.pointerId); if (!a || !im) return; const r = cv.getBoundingClientRect(); dedos.set(e.pointerId, [e.clientX, e.clientY]);
      if (dedos.size === 1) mover((e.clientX - a[0]) / r.width, (e.clientY - a[1]) / r.width); else { const [p, q] = [...dedos.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d0) aproximar(k.z * d / d0, ((p[0] + q[0]) / 2 - r.left) / r.width, ((p[1] + q[1]) / 2 - r.top) / r.width); d0 = d; } };
    cv.onpointerup = cv.onpointercancel = e => { dedos.delete(e.pointerId); d0 = 0; };
    cv.addEventListener('wheel', e => { e.preventDefault(); if (!im) return; const r = cv.getBoundingClientRect(); aproximar(k.z * Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .002)), (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width); }, { passive: false });
    cv.onkeydown = e => { const m = { ArrowLeft: [.02, 0], ArrowRight: [-.02, 0], ArrowUp: [0, .02], ArrowDown: [0, -.02] }[e.key]; if (m) mover(...m); else if (e.key === '+') aproximar(k.z * 1.1); else if (e.key === '-') aproximar(k.z / 1.1); else return; e.preventDefault(); };
    zm.oninput = () => im && aproximar(+zm.value);
  }
  // k: x e y são o centro da imagem face ao centro do recorte, em lados do recorte; z=1 é a imagem a cobrir o recorte todo
  const medida = () => { const m = Math.min(im.naturalWidth, im.naturalHeight); return [im.naturalWidth / m * k.z, im.naturalHeight / m * k.z]; };
  function prender() { const [w, h] = medida(), a = (w - 1) / 2, b = (h - 1) / 2; k.x = Math.max(-a, Math.min(a, k.x)); k.y = Math.max(-b, Math.min(b, k.y)); }
  function mover(x, y) { if (!im) return; k.x += x; k.y += y; prender(); pintar(); }
  function aproximar(z, px = .5, py = .5) { z = Math.max(1, Math.min(5, z)); const f = z / k.z, a = px - .5, b = py - .5; k.x = a - (a - k.x) * f; k.y = b - (b - k.y) * f; k.z = z; zm.value = z; prender(); pintar(); }
  function por(g, L) { const [w, h] = medida(); g.imageSmoothingQuality = 'high'; g.drawImage(im, L * (.5 + k.x - w / 2), L * (.5 + k.y - h / 2), L * w, L * h); }
  function pintar() { const g = cv.getContext('2d'), L = cv.width; g.clearRect(0, 0, L, L); if (!im) return; por(g, L); g.fillStyle = 'rgb(255 255 255/.72)'; g.beginPath(); g.rect(0, 0, L, L); g.arc(L / 2, L / 2, L / 2 - 2, 0, Math.PI * 2); g.fill('evenodd'); }
  function cortar() { const c = document.createElement('canvas'); c.width = c.height = LADO; por(c.getContext('2d'), LADO); return paraUrl(c); }

  async function janela(preparar, ponto, [titulo, frase] = ['Ajustar fotografia', 'Enquadra o momento.']) {
    if (!dl) montar(); dl.querySelector('#r-t').textContent = titulo; dl.querySelector('#r-sub').textContent = frase; im = null; k = { x: 0, y: 0, z: 1 }; zm.value = 1; er.textContent = ''; pintar(); dl.classList.add('a-abrir'); dl.querySelector('.acao').disabled = true; dl.showModal();
    const res = new Promise(ok => { fim = ok; }), meu = fim;
    try { const u = await preparar(), i = await carregar(u); if (fim !== meu) return res; im = i; inteira = u; if (ponto) k = { ...ponto }; else if (i.naturalHeight > i.naturalWidth) k.y = (i.naturalHeight / i.naturalWidth - 1) * .15; zm.value = k.z; prender(); pintar(); dl.querySelector('.acao').disabled = false; cv.focus({ preventScroll: true }); }
    catch (e) { if (fim === meu) er.textContent = e.message; } dl.classList.remove('a-abrir'); return res;
  }
  return { repor: (u, o) => origem.set(u, o), receber: (f, dizer) => janela(() => abrir(f), null, dizer), ajustar: (u, dizer) => { const o = origem.get(u); return janela(async () => o?.orig || u, o?.k, dizer); }, dataDe, abrir, fonte: u => origem.get(u) || { orig: u, k: { x: 0, y: 0, z: 1 } } };
})();
