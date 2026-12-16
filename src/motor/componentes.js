// Comportamento dos componentes do tempooo. Sem dependências.
// Ponto.menu(select), Ponto.data(input), Ponto.contador(el), Ponto.icone(nome)
window.Ponto = (() => {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  // ---------- ícones: 5 por 5 pontos ----------
  const DESENHOS = { baixo: '.....x...x.x.x...x.......', mais: '..x....x..xxxxx..x....x..', menos: '..........xxxxx..........', fechar: 'x...x.x.x...x...x.x.x...x', visto: '........xx..x..x.x...x...'.slice(0, 25), partilhar: '..x...x.x.x.x.x..x....x..', guardar: '..x....x..x.x.x.x.x...x..', editar: '...x...x.x.x.x.x.x..xx...', foto: '.xxx.x...xx.x.xx...x.xxx.', calendario: 'x.x.xxxxxxx...xx...xxxxxx' };
  DESENHOS.visto = '.........x...x.x.x...x...';
  const caminho = n => [...DESENHOS[n]].map((c, i) => c === 'x' ? `<circle cx="${i % 5 * 3 + 1.5}" cy="${Math.floor(i / 5) * 3 + 1.5}" r="1.3"/>` : '').join('');
  const icone = n => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 15 15'); s.setAttribute('class', 'icone'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = caminho(n); return s; };
  // ícones de categoria: 9 por 9 pontos, em icones.js
  const pontos9 = t => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 27 27'); s.setAttribute('class', 'figura'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = [...t].map((c, i) => c === 'x' ? `<circle cx="${i % 9 * 3 + 1.5}" cy="${Math.floor(i / 9) * 3 + 1.5}" r="1.38"/>` : '').join(''); return s; };
  const figura = n => pontos9(window.ICONES[n][2]);
  // escolha de ícone: Ponto.escolherIcone(botão, atual, aoEscolher)
  function escolherIcone(bt, atual, fn) {
    const p = el('div', 'icones-painel'); p.popover = 'auto'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Escolher ícone');
    for (const [g, t] of [['ideias', 'Ideias'], ['formas', 'Formas']]) { p.append(el('h3', '', t)); const d = el('div', 'icones-grelha'); for (const [k, v] of Object.entries(window.ICONES)) if (v[1] === g) { const b = el('button'); b.type = 'button'; b.title = v[0]; b.setAttribute('aria-label', v[0]); b.setAttribute('aria-pressed', k === atual); b.append(figura(k)); b.onclick = () => { p.hidePopover(); fn(k); }; d.append(b); } p.append(d); }
    if (atual) { const b = el('button', 'texto', 'Sem ícone'); b.type = 'button'; b.onclick = () => { p.hidePopover(); fn(null); }; p.append(b); }
    bt.after(p); p.showPopover(); const q = bt.getBoundingClientRect(), h = p.offsetHeight; p.style.left = Math.max(12, Math.min(q.left, innerWidth - p.offsetWidth - 12)) + 'px'; p.style.top = Math.max(12, q.bottom + 6 + h > innerHeight - 12 ? Math.min(q.top - h - 6, innerHeight - h - 12) : q.bottom + 6) + 'px';
    p.addEventListener('toggle', e => { if (e.newState === 'closed') p.remove(); }); (p.querySelector('[aria-pressed=true]') || p.querySelector('button')).focus();
  }
  document.documentElement.style.setProperty('--visto', `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 15 15" fill="#fff">${caminho('visto')}</svg>`)}")`);

  // Faz com que mudar .value por código também atualize o que se vê
  function vigiar(campo, fn) { const p = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(campo), 'value'); Object.defineProperty(campo, 'value', { configurable: true, get() { return p.get.call(this); }, set(v) { p.set.call(this, v); fn(); } }); }

  function quantos(n) { const s = el('span', 'quantos'); s.setAttribute('aria-hidden', 'true'); if (!n) s.append(el('i', 'zero')); else if (n <= 5) for (let i = 0; i < n; i++) s.append(el('i')); else s.append(el('i'), String(n)); return s; }

  // ---------- menu ----------
  // O <select> continua a guardar o valor e a lançar "change". data-n na opção mostra a quantidade; data-acao no select junta uma ação ao fundo; data-justo dá ao painel a largura do botão.
  let serie = 0;
  function menu(sel) {
    const id = 'menu' + ++serie, cx = el('div', 'menu'), bt = el('button', 'menu-botao'), nome = el('span', 'nome'), pn = el('div', 'menu-painel'), ul = el('ul'); let ativa = 0, escrita = '', rel;
    bt.type = 'button'; bt.setAttribute('aria-haspopup', 'listbox'); bt.setAttribute('aria-expanded', 'false'); bt.setAttribute('aria-controls', id);
    ul.id = id; ul.tabIndex = -1; ul.setAttribute('role', 'listbox'); pn.popover = 'auto';
    const rot = () => sel.getAttribute('aria-label') || sel.dataset.rotulo || ''; sel.replaceWith(cx); bt.append(nome); cx.append(sel, bt, pn); pn.append(ul); sel.tabIndex = -1;
    const ops = () => [...sel.options];
    function mostrar() { const o = sel.selectedOptions[0]; nome.textContent = o?.text || ''; bt.querySelectorAll('.quantos,.icone,.figura').forEach(x => x.remove()); if (o?.dataset.icone) nome.before(figura(o.dataset.icone)); [...bt.childNodes].forEach(x => x.nodeType === 3 && x.remove()); if (o?.dataset.n) bt.append(' ', quantos(+o.dataset.n)); bt.append(icone('baixo'));
      bt.setAttribute('aria-label', `${rot()}: ${o?.text || ''}${o?.dataset.n ? ' ' + o.dataset.n : ''}`); ul.setAttribute('aria-label', rot()); }
    function encher() { ul.textContent = ''; ops().forEach((o, i) => { const li = el('li'); li.id = `${id}-${i}`; li.setAttribute('role', 'option'); li.setAttribute('aria-selected', o.selected); if (o.dataset.icone) li.append(figura(o.dataset.icone)); li.append(el('span', 'nome', o.text)); if (o.dataset.n) { li.append(quantos(+o.dataset.n)); li.setAttribute('aria-label', `${o.text}, ${o.dataset.n}`); }
        li.onclick = () => escolher(i); li.onpointermove = () => marcar(i, false); ul.append(li); });
      pn.querySelector('.texto')?.remove(); if (sel.dataset.acao) { const b = el('button', 'texto', sel.dataset.acao); b.type = 'button'; b.onclick = () => { pn.hidePopover(); sel.dispatchEvent(new Event('acao')); }; pn.append(b); } }
    function marcar(i, ver = true) { const l = ul.children; l[ativa]?.classList.remove('ativa'); ativa = Math.max(0, Math.min(l.length - 1, i)); l[ativa].classList.add('ativa'); ul.setAttribute('aria-activedescendant', l[ativa].id); if (ver) l[ativa].scrollIntoView({ block: 'nearest' }); }
    function escolher(i) { const mudou = sel.selectedIndex !== i; sel.selectedIndex = i; mostrar(); pn.hidePopover(); bt.focus(); if (mudou) sel.dispatchEvent(new Event('change', { bubbles: true })); }
    function situar() { const r = bt.getBoundingClientRect(), justo = 'justo' in sel.dataset; if (justo) pn.style.width = r.width + 'px'; const baixo = innerHeight - r.bottom - 16, cima = r.top - 16, h = Math.min(pn.scrollHeight + 4, 420), sobe = baixo < h && cima > baixo; if (!justo) { pn.style.minWidth = Math.max(r.width, 210) + 'px'; pn.style.maxWidth = 'calc(100vw - 24px)'; } pn.style.maxHeight = Math.min(420, sobe ? cima : baixo) + 'px';
      pn.style.left = Math.max(12, Math.min(r.left, innerWidth - pn.offsetWidth - 12)) + 'px'; pn.style.top = sobe ? 'auto' : r.bottom + 6 + 'px'; pn.style.bottom = sobe ? innerHeight - r.top + 6 + 'px' : 'auto'; }
    const fechar = () => { if (pn.matches(':popover-open')) situar(); };
    pn.addEventListener('toggle', e => { const a = e.newState === 'open'; bt.setAttribute('aria-expanded', a); (a ? addEventListener : removeEventListener)('scroll', fechar, true); (a ? addEventListener : removeEventListener)('resize', fechar); });
    const abrir = () => { encher(); pn.showPopover(); situar(); marcar(Math.max(0, sel.selectedIndex)); ul.focus({ preventScroll: true }); };
    let estava = false; bt.onpointerdown = () => { estava = pn.matches(':popover-open'); }; bt.onclick = () => { if (estava) { estava = false; if (pn.matches(':popover-open')) pn.hidePopover(); } else abrir(); };
    bt.onkeydown = e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); abrir(); } };
    ul.onkeydown = e => { const k = e.key, n = ul.children.length; const m = { ArrowDown: ativa + 1, ArrowUp: ativa - 1, Home: 0, End: n - 1 }[k];
      if (m !== undefined) marcar(m); else if (k === 'Enter' || k === ' ') escolher(ativa); else if (k === 'Escape') { pn.hidePopover(); bt.focus(); } else if (k === 'Tab') { if (!sel.dataset.acao || e.shiftKey) { pn.hidePopover(); bt.focus(); } return; }
      else if (k.length === 1 && !e.metaKey && !e.ctrlKey) { clearTimeout(rel); escrita += k.toLowerCase(); rel = setTimeout(() => { escrita = ''; }, 600); const i = ops().findIndex(o => o.text.toLowerCase().startsWith(escrita)); if (i >= 0) marcar(i); } else return; e.preventDefault(); e.stopPropagation(); };
    vigiar(sel, mostrar); new MutationObserver(mostrar).observe(sel, { childList: true, subtree: true, attributes: true }); mostrar(); return { abrir };
  }

  // ---------- data: dia, mês e ano ----------
  // O <input type="hidden"> guarda AAAA-MM-DD (ou "" enquanto a data não serve) e lança "input". min e max são respeitados em .validar().
  function tres(campos, aoMudar) { campos.forEach((c, i) => { c.addEventListener('input', () => { c.value = c.value.replace(/\D/g, ''); aoMudar(); if (i < 2 && (c.value.length === 2 || +c.value > (i ? 1 : 3))) campos[i + 1].focus(); });
    c.addEventListener('keydown', e => { if (e.key === 'Backspace' && !c.value && i) campos[i - 1].focus(); }); c.addEventListener('focus', () => c.select()); }); }
  const ler = ([d, m, a]) => { const ms = Date.UTC(a, m - 1, d), v = new Date(ms); return d && m && a > 999 && v.getUTCDate() === d && v.getUTCMonth() === m - 1 ? v.toISOString().slice(0, 10) : ''; };
  function data(inp) {
    const g = el('div', 'tres'), er = el('p', 'erro'), cs = ['Dia', 'Mês', 'Ano'].map((n, i) => { const l = el('label', '', n), c = el('input', 'linha'); c.inputMode = 'numeric'; c.maxLength = i === 2 ? 4 : 2; c.autocomplete = 'off'; l.append(c); g.append(l); return c; });
    g.setAttribute('role', 'group'); g.setAttribute('aria-label', inp.dataset.rotulo || 'Data'); er.setAttribute('role', 'alert'); inp.after(g, er); const base = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value'); let dentro = false;
    const limpar = () => { er.textContent = ''; cs.forEach(c => c.removeAttribute('aria-invalid')); };
    const porCampos = () => { if (dentro) return; const v = base.get.call(inp).split('-'); cs[0].value = v[2] ? +v[2] : ''; cs[1].value = v[1] ? +v[1] : ''; cs[2].value = v[0] || ''; limpar(); };
    vigiar(inp, porCampos); tres(cs, () => { limpar(); dentro = true; inp.value = ler(cs.map(c => +c.value)); dentro = false; inp.dispatchEvent(new Event('input')); }); porCampos();
    inp.focar = () => cs[0].focus();
    inp.validar = () => { const v = base.get.call(inp), mi = inp.dataset.min, ma = inp.dataset.max, pt = s => s.split('-').reverse().map(Number).join('/'), m = cs.some(c => !c.value) ? 'Falta o dia, o mês ou o ano.' : !v ? 'Essa data não existe no calendário.' : mi && v < mi ? `Tem de ser a partir de ${pt(mi)}.` : ma && v > ma ? `Tem de ser até ${pt(ma)}.` : '';
      limpar(); er.textContent = m; if (m) { cs.forEach(c => c.setAttribute('aria-invalid', 'true')); (cs.find(c => !c.value) || cs[0]).focus(); } return !m; };
    return inp;
  }

  // ---------- contador ----------
  function contador(cx) { const i = cx.querySelector('input'); const bt = (n, r, p) => { const b = el('button', 'redondo'); b.type = 'button'; b.setAttribute('aria-label', r); b.append(icone(n)); b.onclick = () => { i.value = Math.max(+i.min, Math.min(+i.max, +i.value + p)); i.dispatchEvent(new Event('input')); ver(); }; return b; };
    const a = bt('menos', 'Menos um', -1), z = bt('mais', 'Mais um', 1), ver = () => { a.disabled = +i.value <= +i.min; z.disabled = +i.value >= +i.max; }; i.before(a); i.after(z); i.addEventListener('input', ver); vigiar(i, ver); ver(); }

  function iniciar(r = document) { r.querySelectorAll('[data-icone]:not(option)').forEach(x => x.prepend(icone(x.dataset.icone))); r.querySelectorAll('select[data-menu]').forEach(menu); r.querySelectorAll('input[data-data]').forEach(data); r.querySelectorAll('.contador').forEach(contador); }
  iniciar(); return { icone, figura, pontos9, escolherIcone, menu, data, contador, quantos, tres, iniciar, DESENHOS };
})();
