// MP4 mínimo: uma faixa de vídeo H.264, com o índice no início para abrir logo no telemóvel.
// amostras: [{ dados: Uint8Array, chave: bool }], todas com a mesma duração e por ordem de apresentação.
window.fazerMp4 = ({ amostras, avcC, w, h, fps }) => {
  const txt = s => [...s].map(c => c.charCodeAt(0)), u32 = n => [n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255], u16 = n => [n >>> 8 & 255, n & 255], zeros = n => Array(n).fill(0);
  const caixa = (nome, ...p) => { const c = p.flat(); return [...u32(c.length + 8), ...txt(nome), ...c]; }, cheia = (nome, v, f, ...p) => caixa(nome, [v, f >> 16 & 255, f >> 8 & 255, f & 255], ...p);
  const n = amostras.length, esc = fps * 1000, d = 1000, total = n * d, ms = Math.round(n / fps * 1000), matriz = [0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000].flatMap(u32);
  const ftyp = caixa('ftyp', txt('isom'), u32(512), txt('isomiso2avc1mp41')), chaves = amostras.flatMap((a, i) => a.chave ? [i + 1] : []), bytes = amostras.reduce((s, a) => s + a.dados.length, 0);
  const moov = inicio => caixa('moov',
    cheia('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(ms), u32(0x10000), u16(0x100), zeros(10), matriz, zeros(24), u32(2)),
    caixa('trak', cheia('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(ms), zeros(8), u16(0), u16(0), u16(0), u16(0), matriz, u32(w << 16 >>> 0), u32(h << 16 >>> 0)),
      caixa('mdia', cheia('mdhd', 0, 0, u32(0), u32(0), u32(esc), u32(total), u16(0x55c4), u16(0)), cheia('hdlr', 0, 0, u32(0), txt('vide'), zeros(12), txt('tempooo'), [0]),
        caixa('minf', cheia('vmhd', 0, 1, zeros(8)), caixa('dinf', cheia('dref', 0, 0, u32(1), cheia('url ', 0, 1))),
          caixa('stbl',
            cheia('stsd', 0, 0, u32(1), caixa('avc1', zeros(6), u16(1), zeros(16), u16(w), u16(h), u32(0x480000), u32(0x480000), u32(0), u16(1), zeros(32), u16(24), u16(65535), caixa('avcC', [...avcC]), caixa('colr', txt('nclx'), u16(1), u16(1), u16(1), [0]))),
            cheia('stts', 0, 0, u32(1), u32(n), u32(d)), cheia('stss', 0, 0, u32(chaves.length), chaves.flatMap(u32)), cheia('stsc', 0, 0, u32(1), u32(1), u32(n), u32(1)),
            cheia('stsz', 0, 0, u32(0), u32(n), amostras.flatMap(a => u32(a.dados.length))), cheia('stco', 0, 0, u32(1), u32(inicio)))))));
  const tam = moov(0).length, inicio = ftyp.length + tam + 8;
  return new Blob([new Uint8Array(ftyp), new Uint8Array(moov(inicio)), new Uint8Array([...u32(bytes + 8), ...txt('mdat')]), ...amostras.map(a => a.dados)], { type: 'video/mp4' });
};
