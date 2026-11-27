/* ===== Documentos: cálculo do orçamento, modelos, gerador de PDF próprio (offline) e versão para impressão ===== */
const numOf = x => { if (typeof x === 'number') return isFinite(x) ? x : 0; const v = parseMoney(x); return isNaN(v) ? 0 : v; };
function orcCalc(o) {
  const itens = (o.itens || []).map(i => { const q = numOf(i.qtd), u = numOf(i.unit); return { desc: i.desc || '', qtd: q, unit: u, total: sum2(q * u) }; });
  const sub = sum2(itens.reduce((a, i) => a + i.total, 0)), desc = Math.min(sub, Math.max(0, numOf(o.desconto))), serv = sum2(sub - desc);
  const dom = o.dominio?.on ? sum2(numOf(o.dominio.valor)) : 0, hos = o.hosp?.on ? sum2(numOf(o.hosp.valor)) : 0, dh = sum2(dom + hos);
  const pct = Math.min(100, Math.max(0, numOf(o.entradaPct))), hasDH = !!(o.dominio?.on || o.hosp?.on);
  let modo = o.modo || 'ambos'; if (!hasDH) modo = 'servico';
  const mk = (titulo, total, key) => { const entrada = sum2(total * pct / 100); return { key, titulo, total, entrada, saldo: sum2(total - entrada), pct }; };
  const opcoes = []; if (modo === 'ambos' || modo === 'servico') opcoes.push(mk('Somente o serviço', serv, 'servico')); if (hasDH && (modo === 'ambos' || modo === 'pacote')) opcoes.push(mk('Serviço + domínio e hospedagem', sum2(serv + dh), 'pacote'));
  const entrega = o.dataEntrada && numOf(o.prazoDias) ? iso(addDays(parse(o.dataEntrada), numOf(o.prazoDias))) : '';
  return { itens, sub, desc, serv, dom, hos, dh, pct, opcoes, modo, hasDH, entrega };
}
const docDoc = s => { const d = onlyDigits(s); return d.length === 14 ? 'CNPJ ' + cnpjFmt(d) : d ? 'CPF ' + cpfFmt(d) : ''; };
const linhas = t => String(t || '').split(/\r?\n/).map(s => s.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
const perLabel = p => { const n = Number(p) || 0; return n ? (n % 12 === 0 ? `${n / 12} ano(s)` : `${n} mês(es)`) : ''; };
function budgetModel(o, e = emp()) {
  const k = orcCalc(o), c = o.cliente || {}, two = k.opcoes.length > 1;
  const cli = [c.nome || 'Cliente não informado', docDoc(c.doc), c.email, c.whatsapp && 'WhatsApp ' + foneFmt(c.whatsapp), [c.cidade, c.uf].filter(Boolean).join('/'), c.endereco].filter(Boolean);
  const dh = []; if (o.dominio?.on) dh.push({ item: 'Domínio', det: [o.dominio.nome, o.dominio.provedor, o.dominio.plano].filter(Boolean).join(' · ') || '—', renov: o.dominio.renov ? 'Renovação em ' + fdate(o.dominio.renov) : '', per: perLabel(o.dominio.periodo), valor: k.dom });
  if (o.hosp?.on) dh.push({ item: 'Hospedagem', det: [o.hosp.provedor, o.hosp.plano].filter(Boolean).join(' · ') || '—', renov: o.hosp.renov ? 'Renovação em ' + fdate(o.hosp.renov) : '', per: perLabel(o.hosp.periodo), valor: k.hos });
  const val = o.emissao && numOf(o.validadeDias) ? iso(addDays(parse(o.emissao), numOf(o.validadeDias))) : '';
  const opcoes = k.opcoes.map((p, i) => ({ ...p, rotulo: two ? `Opção ${i + 1}` : 'Investimento', det: p.key === 'pacote' ? `Serviços ${brl(k.serv)} + domínio e hospedagem ${brl(k.dh)}` : 'Valor dos serviços', entradaData: o.dataEntrada, saldoData: k.entrega }));
  const secoes = [['O que está incluso', linhas(o.incluso)], ['O que não está incluso', linhas(o.naoIncluso)], ['Condições', linhas(o.condicoes)], ['Observações', linhas(o.obs)]].filter(s => s[1].length);
  return { tipo: 'orc', accent: /^#[0-9a-f]{6}$/i.test(e.cor) ? e.cor : '#1B5FD0', logo: e.logo, brand: empNome(e), titulo: 'ORÇAMENTO', numero: o.numero, emissao: o.emissao, validade: val, projeto: o.titulo || '', descricao: o.descricao || '',
    pres: empLines(e), cli, prazoDias: numOf(o.prazoDias), dataEntrada: o.dataEntrada, entrega: k.entrega, itens: k.itens, sub: k.sub, desc: k.desc, serv: k.serv, dh, dhTotal: k.dh, opcoes, two,
    pagto: { forma: o.forma, pix: o.usarPix !== false ? e.pix : '', titular: e.pixTitular }, secoes, pct: k.pct, aviso: 'Este documento é um orçamento comercial e não possui valor fiscal.', rodape: [empNome(e), e.whatsapp && foneFmt(e.whatsapp), e.email].filter(Boolean).join('  ·  ') };
}
function receiptModel(r, e = emp()) {
  const c = r.cliente || {};
  return { tipo: 'rec', accent: /^#[0-9a-f]{6}$/i.test(e.cor) ? e.cor : '#1B5FD0', logo: e.logo, brand: empNome(e), titulo: 'RECIBO', numero: r.numero, emissao: r.data, pres: empLines(e),
    cli: [c.nome || 'Cliente', docDoc(c.doc), c.email, c.whatsapp && 'WhatsApp ' + foneFmt(c.whatsapp), [c.cidade, c.uf].filter(Boolean).join('/')].filter(Boolean),
    valor: r.valor, extenso: extenso(r.valor), ref: r.ref, forma: r.forma, data: r.data, orc: r.orc, contrato: r.contrato, pagoAte: r.pagoAte, saldo: r.saldo,
    aviso: 'Recibo de pagamento. Não substitui nota fiscal.', rodape: [empNome(e), e.whatsapp && foneFmt(e.whatsapp), e.email].filter(Boolean).join('  ·  ') };
}

/* ---- escritor de PDF (sem bibliotecas) ---- */
const PdfLib = (() => {
  const W = 595.28, H = 841.89, WIN = { 8364: 128, 8218: 130, 402: 131, 8222: 132, 8230: 133, 8224: 134, 8225: 135, 710: 136, 8240: 137, 352: 138, 8249: 139, 338: 140, 381: 142, 8216: 145, 8217: 146, 8220: 147, 8221: 148, 8226: 149, 8211: 150, 8212: 151, 732: 152, 8482: 153, 353: 154, 8250: 155, 339: 156, 382: 158, 376: 159 };
  const bytesOf = s => { const out = []; for (const ch of String(s)) { let c = ch.codePointAt(0); if (c === 0xA0) c = 32; if (c < 256) out.push(c); else out.push(WIN[c] || 63); } return out; };
  const lit = s => '(' + bytesOf(s).map(b => b === 40 || b === 41 || b === 92 ? '\\' + String.fromCharCode(b) : b < 32 || b > 126 ? '\\' + b.toString(8).padStart(3, '0') : String.fromCharCode(b)).join('') + ')';
  const rgb = h => { h = /^#[0-9a-f]{6}$/i.test(h) ? h : '#000000'; return [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' '); };
  const f2 = n => (Math.round(n * 100) / 100).toString();
  let mctx = null; const FONT = 'Helvetica, Arial, "Liberation Sans", Arimo, sans-serif';
  const measure = (s, size, bold) => { mctx = mctx || document.createElement('canvas').getContext('2d'); mctx.font = `${bold ? 'bold ' : ''}100px ${FONT}`; return mctx.measureText(String(s)).width * size / 100; };
  class Doc {
    constructor() { this.pages = []; this.imgs = []; this.addPage(); }
    addPage() { this.cur = []; this.pages.push(this.cur); }
    op(s) { this.cur.push(s); }
    w(s, size, bold) { return measure(s, size, bold); }
    wrap(s, size, bold, maxW) {
      const out = []; String(s).split(/\r?\n/).forEach(par => {
        let line = ''; par.split(/\s+/).filter(Boolean).forEach(word => {
          const t = line ? line + ' ' + word : word; if (measure(t, size, bold) <= maxW) { line = t; return; }
          if (line) out.push(line); line = '';
          while (measure(word, size, bold) > maxW) { let n = word.length; while (n > 1 && measure(word.slice(0, n), size, bold) > maxW) n--; out.push(word.slice(0, n)); word = word.slice(n); }
          line = word;
        }); out.push(line);
      }); return out;
    }
    text(x, y, s, { size = 10, bold = false, color = '#111111', align = 'l' } = {}) {
      s = String(s); if (!s) return; const wd = measure(s, size, bold); if (align === 'r') x -= wd; else if (align === 'c') x -= wd / 2;
      this.op(`BT /${bold ? 'F2' : 'F1'} ${f2(size)} Tf ${rgb(color)} rg ${f2(x)} ${f2(H - y - size * .78)} Td ${lit(s)} Tj ET`);
    }
    rect(x, y, w, h, { fill, stroke, r = 0, lw = .8 } = {}) {
      const X = x, Y = H - y - h; let p;
      if (r > 0) { r = Math.min(r, w / 2, h / 2); const k = r * .5523; p = `${f2(X + r)} ${f2(Y)} m ${f2(X + w - r)} ${f2(Y)} l ${f2(X + w - r + k)} ${f2(Y)} ${f2(X + w)} ${f2(Y + r - k)} ${f2(X + w)} ${f2(Y + r)} c ${f2(X + w)} ${f2(Y + h - r)} l ${f2(X + w)} ${f2(Y + h - r + k)} ${f2(X + w - r + k)} ${f2(Y + h)} ${f2(X + w - r)} ${f2(Y + h)} c ${f2(X + r)} ${f2(Y + h)} l ${f2(X + r - k)} ${f2(Y + h)} ${f2(X)} ${f2(Y + h - r + k)} ${f2(X)} ${f2(Y + h - r)} c ${f2(X)} ${f2(Y + r)} l ${f2(X)} ${f2(Y + r - k)} ${f2(X + r - k)} ${f2(Y)} ${f2(X + r)} ${f2(Y)} c h`; } else p = `${f2(X)} ${f2(Y)} ${f2(w)} ${f2(h)} re`;
      this.op(`q ${fill ? rgb(fill) + ' rg ' : ''}${stroke ? rgb(stroke) + ' RG ' + f2(lw) + ' w ' : ''}${p} ${fill && stroke ? 'B' : fill ? 'f' : 'S'} Q`);
    }
    line(x1, y1, x2, y2, { color = '#cccccc', lw = .8 } = {}) { this.op(`q ${rgb(color)} RG ${f2(lw)} w ${f2(x1)} ${f2(H - y1)} m ${f2(x2)} ${f2(H - y2)} l S Q`); }
    image(img, x, y, w, h) { let i = this.imgs.indexOf(img); if (i < 0) { this.imgs.push(img); i = this.imgs.length - 1; } this.op(`q ${f2(w)} 0 0 ${f2(h)} ${f2(x)} ${f2(H - y - h)} cm /Im${i + 1} Do Q`); }
    build(footer) {
      if (footer) { const keep = this.cur; this.pages.forEach((p, i) => { this.cur = p; footer(this, i + 1, this.pages.length); }); this.cur = keep; }
      const te = new TextEncoder(), chunks = [], offs = []; let pos = 0; const push = u => { chunks.push(u); pos += u.length; }, str = s => push(te.encode(s));
      const nImg = this.imgs.length, firstImg = 5, firstPage = firstImg + nImg, nPages = this.pages.length;
      const kids = this.pages.map((_, i) => `${firstPage + i * 2 + 1} 0 R`).join(' ');
      const objs = []; const obj = (n, fn) => { objs.push([n, fn]); };
      obj(1, () => str('<< /Type /Catalog /Pages 2 0 R >>')); obj(2, () => str(`<< /Type /Pages /Kids [${kids}] /Count ${nPages} >>`));
      obj(3, () => str('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>')); obj(4, () => str('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'));
      this.imgs.forEach((im, i) => obj(firstImg + i, () => { str(`<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.bytes.length} >>\nstream\n`); push(im.bytes); str('\nendstream'); }));
      const xo = this.imgs.map((_, i) => `/Im${i + 1} ${firstImg + i} 0 R`).join(' ');
      this.pages.forEach((ops, i) => {
        const body = te.encode(ops.join('\n')), cn = firstPage + i * 2, pn = cn + 1;
        obj(cn, () => { str(`<< /Length ${body.length} >>\nstream\n`); push(body); str('\nendstream'); });
        obj(pn, () => str(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${cn} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R >>${nImg ? ` /XObject << ${xo} >>` : ''} >> >>`));
      });
      objs.sort((a, b) => a[0] - b[0]); str('%PDF-1.4\n'); push(new Uint8Array([37, 226, 227, 207, 211, 10]));
      objs.forEach(([n, fn]) => { offs[n] = pos; str(`${n} 0 obj\n`); fn(); str('\nendobj\n'); });
      const total = objs.length + 1, xr = pos; str(`xref\n0 ${total}\n0000000000 65535 f \n`); for (let n = 1; n < total; n++) str(String(offs[n]).padStart(10, '0') + ' 00000 n \n');
      str(`trailer\n<< /Size ${total} /Root 1 0 R /Info << /Producer (Painel de Clientes) >> >>\nstartxref\n${xr}\n%%EOF`);
      const out = new Uint8Array(pos); let p = 0; chunks.forEach(c => { out.set(c, p); p += c.length; }); return out.buffer;
    }
  }
  /* imagem -> JPEG com fundo branco, pronto para o PDF */
  function loadImg(dataUrl) {
    return new Promise(res => {
      if (!dataUrl) return res(null); const im = new Image();
      im.onload = () => { try { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); cx.drawImage(im, 0, 0, w, h); const b = atob(cv.toDataURL('image/jpeg', .92).split(',')[1]), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); res({ bytes: a, w, h }); } catch (e) { res(null); } };
      im.onerror = () => res(null); im.src = dataUrl;
    });
  }
  return { Doc, loadImg, W, H };
})();

/* ---- desenho do PDF (orçamento e recibo) ---- */
async function pdfFromModel(m) {
  const { Doc, loadImg, W } = PdfLib, d = new Doc(), M = 40, CW = W - 2 * M, A = m.accent, INK = '#1c2433', MUT = '#5b6678', LINE = '#dbe3f0', SOFT = '#f4f7fc';
  const logo = await loadImg(m.logo); let y = 0;
  const top = () => { d.rect(0, 0, W, 9, { fill: A }); y = 34; };
  const need = h => { if (y + h > 800) { d.addPage(); top(); d.text(M, y, m.brand, { size: 9, bold: true, color: A }); d.text(W - M, y, `${m.titulo} ${m.numero || ''}`, { size: 9, color: MUT, align: 'r' }); y += 22; } };
  const label = (t, x = M, yy = y) => d.text(x, yy, t.toUpperCase(), { size: 8, bold: true, color: A });
  const section = t => { need(40); y += 8; d.text(M, y, t, { size: 11.5, bold: true, color: A }); y += 17; d.line(M, y - 3, M + CW, y - 3, { color: LINE }); y += 4; };
  top();
  /* cabeçalho */
  let hb = 0;
  if (logo) { const k = Math.min(150 / logo.w, 62 / logo.h, 1.6), w = logo.w * k, h = logo.h * k; d.image(logo, M, y, w, h); hb = h; } else { d.text(M, y + 2, m.brand, { size: 20, bold: true, color: A }); hb = 28; }
  d.text(W - M, y - 2, m.titulo, { size: 24, bold: true, color: A, align: 'r' });
  d.text(W - M, y + 30, 'Nº ' + (m.numero || '—'), { size: 11, bold: true, color: INK, align: 'r' });
  d.text(W - M, y + 46, 'Emitido em ' + fdate(m.emissao), { size: 9.5, color: MUT, align: 'r' });
  if (m.tipo === 'orc' && m.validade) d.text(W - M, y + 59, 'Válido até ' + fdate(m.validade), { size: 9.5, color: MUT, align: 'r' });
  y += Math.max(hb, 72) + 12; d.line(M, y, W - M, y, { color: LINE, lw: 1 }); y += 14;
  /* partes */
  const bw = (CW - 14) / 2, partes = [[m.tipo === 'orc' ? 'Prestador' : 'Recebido por', m.pres], [m.tipo === 'orc' ? 'Cliente' : 'Pago por', m.cli]];
  const wr = partes.map(([, L]) => L.map((s, i) => d.wrap(s, i ? 9.2 : 10.5, i === 0, bw - 22)));
  const bh = Math.max(...wr.map(b => b.reduce((a, l, i) => a + l.length * (i ? 12.2 : 14), 0))) + 38; need(bh + 10);
  partes.forEach(([t], i) => { const x = M + i * (bw + 14); d.rect(x, y, bw, bh, { fill: SOFT, stroke: LINE, r: 6 }); label(t, x + 11, y + 11); let yy = y + 27; wr[i].forEach((ls, li) => ls.forEach(s => { d.text(x + 11, yy, s, { size: li ? 9.2 : 10.5, bold: li === 0, color: li ? '#33405a' : INK }); yy += li ? 12.2 : 14; })); });
  y += bh + 14;
  if (m.tipo === 'orc') {
    if (m.projeto) { need(60); label('Projeto'); y += 13; d.wrap(m.projeto, 13, true, CW).forEach(s => { d.text(M, y, s, { size: 13, bold: true, color: INK }); y += 17; }); }
    if (m.descricao) { d.wrap(m.descricao, 9.6, false, CW).forEach(s => { need(14); d.text(M, y, s, { size: 9.6, color: '#33405a' }); y += 13; }); y += 2; }
    const info = [['Prazo de entrega', m.prazoDias ? `${m.prazoDias} dias após a entrada` : '—'], ['Previsão de entrega', m.entrega ? fdate(m.entrega) : 'a combinar'], ['Validade da proposta', m.validade ? fdate(m.validade) : '—']];
    need(48); const iw = (CW - 20) / 3; info.forEach(([t, v], i) => { const x = M + i * (iw + 10); d.rect(x, y, iw, 38, { stroke: LINE, r: 6 }); d.text(x + 10, y + 8, t.toUpperCase(), { size: 7.5, bold: true, color: MUT }); d.text(x + 10, y + 21, v, { size: 10.5, bold: true, color: INK }); }); y += 50;
    /* serviços */
    section('Serviços');
    const cols = [M + 8, M + CW - 215, M + CW - 140, M + CW - 8], dw = cols[1] - cols[0] - 16;
    const head = () => { d.rect(M, y, CW, 20, { fill: A, r: 4 }); d.text(cols[0], y + 6, 'Descrição', { size: 8.5, bold: true, color: '#ffffff' }); d.text(cols[1] + 28, y + 6, 'Qtd', { size: 8.5, bold: true, color: '#ffffff', align: 'r' }); d.text(cols[2] + 40, y + 6, 'Valor unit.', { size: 8.5, bold: true, color: '#ffffff', align: 'r' }); d.text(cols[3], y + 6, 'Total', { size: 8.5, bold: true, color: '#ffffff', align: 'r' }); y += 24; };
    need(70); head();
    m.itens.forEach((it, i) => { const ls = d.wrap(it.desc || '—', 10, false, dw), h = Math.max(1, ls.length) * 13 + 8; if (y + h > 800) { need(900); head(); } if (i % 2) d.rect(M, y - 3, CW, h, { fill: SOFT }); ls.forEach((s, k) => d.text(cols[0], y + k * 13, s, { size: 10, color: INK })); d.text(cols[1] + 28, y, String(it.qtd).replace('.', ','), { size: 10, align: 'r', color: INK }); d.text(cols[2] + 40, y, brl(it.unit), { size: 10, align: 'r', color: INK }); d.text(cols[3], y, brl(it.total), { size: 10, bold: true, align: 'r', color: INK }); y += h; });
    d.line(M, y, W - M, y, { color: LINE }); y += 8;
    const tot = (t, v, b) => { need(18); d.text(M + CW - 150, y, t, { size: b ? 11 : 9.5, bold: b, color: b ? INK : MUT, align: 'r' }); d.text(cols[3], y, v, { size: b ? 11 : 9.5, bold: b, color: b ? A : INK, align: 'r' }); y += b ? 18 : 14; };
    if (m.desc > 0) { tot('Subtotal', brl(m.sub)); tot('Desconto', '- ' + brl(m.desc)); } tot('Total dos serviços', brl(m.serv), true);
    /* domínio e hospedagem */
    if (m.dh.length) {
      section('Domínio e hospedagem');
      const c2 = [M + 8, M + 92, M + CW - 118, M + CW - 8], w2 = c2[2] - c2[1] - 28;
      need(60); d.rect(M, y, CW, 20, { fill: A, r: 4 }); [['Item', c2[0], 'l'], ['Detalhes', c2[1], 'l'], ['Período', c2[2] + 20, 'r'], ['Valor', c2[3], 'r']].forEach(([t, x, al]) => d.text(x, y + 6, t, { size: 8.5, bold: true, color: '#ffffff', align: al })); y += 24;
      m.dh.forEach((r, i) => { const ls = d.wrap(r.det, 10, false, w2), h = ls.length * 13 + (r.renov ? 12 : 0) + 8; need(h + 4); if (i % 2) d.rect(M, y - 3, CW, h, { fill: SOFT }); d.text(c2[0], y, r.item, { size: 10, bold: true, color: INK }); ls.forEach((s, k) => d.text(c2[1], y + k * 13, s, { size: 10, color: INK })); if (r.renov) d.text(c2[1], y + ls.length * 13, r.renov, { size: 8.5, color: MUT }); d.text(c2[2] + 20, y, r.per || '—', { size: 10, align: 'r', color: INK }); d.text(c2[3], y, brl(r.valor), { size: 10, bold: true, align: 'r', color: INK }); y += h; });
      d.line(M, y, W - M, y, { color: LINE }); y += 8; need(20); d.text(M + CW - 150, y, 'Total domínio e hospedagem', { size: 11, bold: true, color: INK, align: 'r' }); d.text(M + CW - 8, y, brl(m.dhTotal), { size: 11, bold: true, color: A, align: 'r' }); y += 20;
    }
    /* investimento */
    need(210); section(m.two ? 'Investimento · escolha uma opção' : 'Investimento');
    const n = m.opcoes.length, ow = n > 1 ? (CW - 14) / 2 : CW, oh = 146; need(oh + 8);
    m.opcoes.forEach((p, i) => {
      const x = M + i * (ow + 14); d.rect(x, y, ow, oh, { fill: '#ffffff', stroke: A, r: 8, lw: 1.2 }); d.rect(x, y, ow, 22, { fill: A, r: 8 }); d.rect(x, y + 12, ow, 10, { fill: A });
      d.text(x + 12, y + 6.5, `${p.rotulo} · ${p.titulo}`, { size: 9.5, bold: true, color: '#ffffff' });
      d.wrap(p.det, 8.3, false, ow - 24).slice(0, 2).forEach((s, k) => d.text(x + 12, y + 28 + k * 10, s, { size: 8.3, color: MUT }));
      d.text(x + 12, y + 50, brl(p.total), { size: 20, bold: true, color: A }); d.line(x + 12, y + 80, x + ow - 12, y + 80, { color: LINE });
      d.text(x + 12, y + 88, `Entrada (${String(p.pct).replace('.', ',')}%)`, { size: 9.5, bold: true, color: INK }); d.text(x + ow - 12, y + 88, brl(p.entrada), { size: 9.5, bold: true, color: INK, align: 'r' }); d.text(x + 12, y + 100, p.entradaData ? 'até ' + fdate(p.entradaData) : 'para iniciar o projeto', { size: 8.3, color: MUT });
      d.text(x + 12, y + 116, 'Saldo na entrega', { size: 9.5, bold: true, color: INK }); d.text(x + ow - 12, y + 116, brl(p.saldo), { size: 9.5, bold: true, color: INK, align: 'r' }); d.text(x + 12, y + 128, p.saldoData ? 'em ' + fdate(p.saldoData) : 'na conclusão do projeto', { size: 8.3, color: MUT });
    }); y += oh + 12;
    /* pagamento */
    const pl = []; if (m.pagto.forma) pl.push(['Forma de pagamento', m.pagto.forma]); if (m.pagto.pix) pl.push(['Chave Pix', m.pagto.pix + (m.pagto.titular ? ' · ' + m.pagto.titular : '')]); pl.push(['Condição', `Entrada de ${String(m.pct).replace('.', ',')}% para iniciar e saldo na entrega do projeto.`]);
    section('Pagamento'); pl.forEach(([t, v]) => { const ls = d.wrap(v, 10, false, CW - 130); need(ls.length * 13 + 4); d.text(M, y, t, { size: 10, bold: true, color: INK }); ls.forEach((s, k) => d.text(M + 130, y + k * 13, s, { size: 10, color: '#33405a' })); y += ls.length * 13 + 3; });
    m.secoes.forEach(([t, L]) => { section(t); L.forEach(s => { const ls = d.wrap(s, 10, false, CW - 16); need(ls.length * 13 + 3); d.text(M + 2, y, '•', { size: 10, bold: true, color: A }); ls.forEach((x, k) => d.text(M + 14, y + k * 13, x, { size: 10, color: '#33405a' })); y += ls.length * 13 + 3; }); });
    /* aceite */
    need(150); y += 12; d.rect(M, y, CW, 118, { fill: SOFT, stroke: LINE, r: 8 }); label('Aceite da proposta', M + 14, y + 12);
    d.wrap('Ao assinar abaixo ou realizar o pagamento da entrada, o cliente declara estar de acordo com este orçamento e com as condições descritas.', 9.2, false, CW - 28).forEach((s, k) => d.text(M + 14, y + 28 + k * 12, s, { size: 9.2, color: '#33405a' }));
    const sx = [M + 14, M + CW / 2 + 10], sw = CW / 2 - 24, sn = [(m.cli[0] || 'Cliente'), m.pres[0] || m.brand], st = ['Cliente', 'Prestador'];
    sx.forEach((x, i) => { d.line(x, y + 88, x + sw, y + 88, { color: '#7a869b', lw: .7 }); d.text(x, y + 92, d.wrap(sn[i], 9, true, sw)[0], { size: 9, bold: true, color: INK }); d.text(x, y + 104, st[i], { size: 8, color: MUT }); });
    d.text(M + 14, y + 66, 'Local e data: ______________________________', { size: 9, color: MUT }); y += 130;
  } else {
    /* recibo */
    need(130); d.rect(M, y, CW, 70, { fill: SOFT, stroke: LINE, r: 8 }); label('Valor recebido', M + 16, y + 12); d.text(M + 16, y + 28, brl(m.valor), { size: 26, bold: true, color: A });
    d.wrap('(' + m.extenso + ')', 9.5, false, CW - 32).slice(0, 2).forEach((s, k) => d.text(M + 16, y + 56 + k * 11, s, { size: 9, color: MUT })); y += 86;
    d.wrap(`Recebi de ${m.cli[0]} a quantia de ${brl(m.valor)} (${m.extenso}), referente a ${m.ref}.`, 11, false, CW).forEach(s => { d.text(M, y, s, { size: 11, color: INK }); y += 16; }); y += 8;
    const det = [['Data do pagamento', fdate(m.data)], ['Forma de pagamento', m.forma || '—']]; if (m.orc) det.push(['Orçamento', m.orc]);
    if (m.contrato > 0) { det.push(['Valor total do contrato', brl(m.contrato)], ['Total pago até agora', brl(m.pagoAte)], ['Saldo restante', brl(m.saldo)]); }
    section('Detalhes'); det.forEach(([t, v]) => { need(16); d.text(M, y, t, { size: 10, bold: true, color: INK }); d.text(M + 170, y, v, { size: 10, color: '#33405a' }); y += 16; });
    need(120); y += 50; d.line(M + CW / 2 - 110, y, M + CW / 2 + 110, y, { color: '#7a869b', lw: .7 }); d.text(M + CW / 2, y + 5, m.pres[0] || m.brand, { size: 10, bold: true, color: INK, align: 'c' }); d.text(M + CW / 2, y + 19, m.pres[1] || '', { size: 8.5, color: MUT, align: 'c' }); y += 40;
  }
  return d.build((doc, p, n) => { doc.line(M, 805, W - M, 805, { color: LINE }); doc.text(M, 811, m.rodape || m.brand, { size: 8, color: MUT }); doc.text(W - M, 811, `Página ${p} de ${n}`, { size: 8, color: MUT, align: 'r' }); doc.text(M, 823, m.aviso, { size: 7.5, color: '#8a94a6' }); });
}

/* ---- versão HTML para impressão / salvar pelo navegador ---- */
function htmlFromModel(m) {
  const A = m.accent, e = esc, b = n => brl(n), nl = s => e(s);
  const css = `*{box-sizing:border-box}body{margin:0;font:12px/1.45 Helvetica,Arial,sans-serif;color:#1c2433;-webkit-print-color-adjust:exact;print-color-adjust:exact}@page{size:A4;margin:12mm 13mm 14mm}.top{height:8px;background:${A};margin:-12mm -13mm 18px}.hd{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding-bottom:12px;border-bottom:1px solid #dbe3f0}.hd img{max-width:160px;max-height:66px;display:block}.brand{font-size:22px;font-weight:700;color:${A}}.ti{text-align:right}.ti h1{margin:0;font-size:26px;color:${A};letter-spacing:.02em}.ti b{display:block;margin-top:6px;font-size:12.5px}.ti span{display:block;color:#5b6678;font-size:11px}.two{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:14px 0}.box{background:#f4f7fc;border:1px solid #dbe3f0;border-radius:7px;padding:10px 12px}.lb{font-size:9px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:${A};margin-bottom:5px}.box b{display:block;font-size:12.5px}.box div{color:#33405a;font-size:11px;overflow-wrap:anywhere}h2{margin:16px 0 6px;font-size:13.5px;color:${A};padding-bottom:4px;border-bottom:1px solid #dbe3f0;break-after:avoid}.proj{font-size:15px;font-weight:700;margin:4px 0}.info{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:8px 0}.info div{border:1px solid #dbe3f0;border-radius:7px;padding:7px 10px}.info small{display:block;font-size:8.5px;letter-spacing:.06em;text-transform:uppercase;color:#5b6678;font-weight:700}.info b{font-size:12px}table{width:100%;border-collapse:collapse}th{background:${A};color:#fff;font-size:10px;text-align:left;padding:6px 8px}th:first-child{border-radius:5px 0 0 5px}th:last-child{border-radius:0 5px 5px 0}td{padding:6px 8px;vertical-align:top;overflow-wrap:anywhere}tr{break-inside:avoid}tbody tr:nth-child(even) td{background:#f4f7fc}.r{text-align:right;white-space:nowrap}.tot{display:flex;justify-content:flex-end;gap:24px;margin-top:6px;font-size:12px}.tot.big{font-size:13.5px;font-weight:700}.tot .v{min-width:100px;text-align:right}.tot.big .v{color:${A}}.mut{color:#5b6678}.opts{display:grid;gap:12px;margin-top:8px;break-inside:avoid}.opts.n2{grid-template-columns:1fr 1fr}.opt{border:1.5px solid ${A};border-radius:9px;overflow:hidden}.opt .oh{background:${A};color:#fff;font-weight:700;font-size:11px;padding:6px 12px}.opt .ob{padding:10px 12px}.opt .tt{font-size:22px;font-weight:700;color:${A};margin:4px 0 8px}.opt .rw{display:flex;justify-content:space-between;gap:8px;border-top:1px solid #dbe3f0;padding:6px 0 0;margin-top:6px;font-weight:700;font-size:11.5px}.opt small{display:block;color:#5b6678;font-weight:400;font-size:10px}.kv{display:grid;grid-template-columns:130px 1fr;gap:3px 10px;margin:3px 0}.kv b{font-weight:700}ul{margin:2px 0 0;padding-left:0;list-style:none}li{position:relative;padding-left:14px;margin:2px 0;color:#33405a}li:before{content:'•';position:absolute;left:2px;color:${A};font-weight:700}.accept{margin-top:20px;background:#f4f7fc;border:1px solid #dbe3f0;border-radius:9px;padding:12px 14px;break-inside:avoid}.sg{display:grid;grid-template-columns:1fr 1fr;gap:34px;margin-top:44px}.sg div{border-top:1px solid #7a869b;padding-top:4px;font-size:10.5px}.sg small{display:block;color:#5b6678}.ft{margin-top:24px;border-top:1px solid #dbe3f0;padding-top:6px;color:#5b6678;font-size:9.5px;display:flex;justify-content:space-between;gap:12px}.ft i{font-style:normal;color:#8a94a6}.val{background:#f4f7fc;border:1px solid #dbe3f0;border-radius:9px;padding:12px 16px;margin:6px 0 12px}.val .n{font-size:30px;font-weight:700;color:${A}}.sig1{width:260px;margin:50px auto 0;border-top:1px solid #7a869b;text-align:center;padding-top:4px;font-weight:700}`;
  const party = (t, L) => `<div class="box"><div class="lb">${e(t)}</div>${L.map((s, i) => i ? `<div>${nl(s)}</div>` : `<b>${nl(s)}</b>`).join('')}</div>`;
  const head = `<div class="top"></div><div class="hd"><div>${m.logo ? `<img src="${e(m.logo)}" alt="">` : `<div class="brand">${e(m.brand)}</div>`}</div><div class="ti"><h1>${e(m.titulo)}</h1><b>Nº ${e(m.numero || '—')}</b><span>Emitido em ${fdate(m.emissao)}</span>${m.validade ? `<span>Válido até ${fdate(m.validade)}</span>` : ''}</div></div>`;
  let body;
  if (m.tipo === 'orc') {
    body = `<div class="two">${party('Prestador', m.pres)}${party('Cliente', m.cli)}</div>
    ${m.projeto ? `<div class="lb">Projeto</div><div class="proj">${nl(m.projeto)}</div>` : ''}${m.descricao ? `<div class="mut" style="white-space:pre-line">${nl(m.descricao)}</div>` : ''}
    <div class="info"><div><small>Prazo de entrega</small><b>${m.prazoDias ? m.prazoDias + ' dias após a entrada' : '—'}</b></div><div><small>Previsão de entrega</small><b>${m.entrega ? fdate(m.entrega) : 'a combinar'}</b></div><div><small>Validade da proposta</small><b>${m.validade ? fdate(m.validade) : '—'}</b></div></div>
    <h2>Serviços</h2><table><thead><tr><th>Descrição</th><th class="r">Qtd</th><th class="r">Valor unit.</th><th class="r">Total</th></tr></thead><tbody>${m.itens.map(i => `<tr><td>${nl(i.desc || '—')}</td><td class="r">${String(i.qtd).replace('.', ',')}</td><td class="r">${b(i.unit)}</td><td class="r"><b>${b(i.total)}</b></td></tr>`).join('')}</tbody></table>
    ${m.desc > 0 ? `<div class="tot mut"><span>Subtotal</span><span class="v">${b(m.sub)}</span></div><div class="tot mut"><span>Desconto</span><span class="v">- ${b(m.desc)}</span></div>` : ''}<div class="tot big"><span>Total dos serviços</span><span class="v">${b(m.serv)}</span></div>
    ${m.dh.length ? `<h2>Domínio e hospedagem</h2><table><thead><tr><th>Item</th><th>Detalhes</th><th class="r">Período</th><th class="r">Valor</th></tr></thead><tbody>${m.dh.map(r => `<tr><td><b>${e(r.item)}</b></td><td>${nl(r.det)}${r.renov ? `<div class="mut" style="font-size:10px">${e(r.renov)}</div>` : ''}</td><td class="r">${e(r.per || '—')}</td><td class="r"><b>${b(r.valor)}</b></td></tr>`).join('')}</tbody></table><div class="tot big"><span>Total domínio e hospedagem</span><span class="v">${b(m.dhTotal)}</span></div>` : ''}
    <h2>${m.two ? 'Investimento · escolha uma opção' : 'Investimento'}</h2><div class="opts ${m.opcoes.length > 1 ? 'n2' : ''}">${m.opcoes.map(p => `<div class="opt"><div class="oh">${e(p.rotulo)} · ${e(p.titulo)}</div><div class="ob"><small>${e(p.det)}</small><div class="tt">${b(p.total)}</div><div class="rw"><span>Entrada (${String(p.pct).replace('.', ',')}%)<small>${p.entradaData ? 'até ' + fdate(p.entradaData) : 'para iniciar o projeto'}</small></span><span>${b(p.entrada)}</span></div><div class="rw"><span>Saldo na entrega<small>${p.saldoData ? fdate(p.saldoData) : ''}</small></span><span>${b(p.saldo)}</span></div></div></div>`).join('')}</div>
    <h2>Pagamento</h2>${m.pagto.forma ? `<div class="kv"><b>Forma de pagamento</b><span>${e(m.pagto.forma)}</span></div>` : ''}${m.pagto.pix ? `<div class="kv"><b>Chave Pix</b><span>${e(m.pagto.pix)}${m.pagto.titular ? ' · ' + e(m.pagto.titular) : ''}</span></div>` : ''}<div class="kv"><b>Condição</b><span>Entrada de ${String(m.pct).replace('.', ',')}% para iniciar e saldo na entrega do projeto.</span></div>
    ${m.secoes.map(([t, L]) => `<h2>${e(t)}</h2><ul>${L.map(s => `<li>${nl(s)}</li>`).join('')}</ul>`).join('')}
    <div class="accept"><div class="lb">Aceite da proposta</div><div class="mut">Ao assinar abaixo ou realizar o pagamento da entrada, o cliente declara estar de acordo com este orçamento e com as condições descritas.</div><div class="mut" style="margin-top:12px">Local e data: ______________________________</div><div class="sg"><div><b>${nl(m.cli[0] || 'Cliente')}</b><small>Cliente</small></div><div><b>${nl(m.pres[0] || m.brand)}</b><small>Prestador</small></div></div></div>`;
  } else {
    body = `<div class="two">${party('Recebido por', m.pres)}${party('Pago por', m.cli)}</div><div class="val"><div class="lb">Valor recebido</div><div class="n">${b(m.valor)}</div><div class="mut">(${e(m.extenso)})</div></div>
    <p style="font-size:13px">Recebi de <b>${nl(m.cli[0])}</b> a quantia de <b>${b(m.valor)}</b> (${e(m.extenso)}), referente a ${nl(m.ref)}.</p>
    <h2>Detalhes</h2><div class="kv"><b>Data do pagamento</b><span>${fdate(m.data)}</span></div><div class="kv"><b>Forma de pagamento</b><span>${e(m.forma || '—')}</span></div>${m.orc ? `<div class="kv"><b>Orçamento</b><span>${e(m.orc)}</span></div>` : ''}${m.contrato > 0 ? `<div class="kv"><b>Valor do contrato</b><span>${b(m.contrato)}</span></div><div class="kv"><b>Total pago até agora</b><span>${b(m.pagoAte)}</span></div><div class="kv"><b>Saldo restante</b><span>${b(m.saldo)}</span></div>` : ''}
    <div class="sig1">${nl(m.pres[0] || m.brand)}<small style="display:block;font-weight:400;color:#5b6678">${nl(m.pres[1] || '')}</small></div>`;
  }
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${e(m.titulo)} ${e(m.numero || '')}</title><style>${css}</style></head><body>${head}${body}<div class="ft"><span>${e(m.rodape || m.brand)}</span><i>${e(m.aviso)}</i></div></body></html>`;
}

/* ---- entrega: baixar o PDF ou imprimir pelo navegador ---- */
async function docSavePdf(m, nome) {
  try { const buf = await pdfFromModel(m); if (await saveFile(`${nome}.pdf`, buf)) toast('PDF pronto.', 'ok'); } catch (e) { console.error(e); toast('Não foi possível gerar o PDF.', 'err'); }
}
function docPrint(m) {
  const f = document.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden'; document.body.append(f);
  const clean = () => setTimeout(() => f.remove(), 60000);
  f.onload = () => { try { const w = f.contentWindow; w.focus(); w.print(); } catch (e) { toast('A impressão não está disponível nesta tela. Use “Baixar PDF”.', 'err'); f.remove(); return; } clean(); };
  f.srcdoc = htmlFromModel(m);
}
const docFile = m => `${m.tipo === 'orc' ? 'orcamento' : 'recibo'}-${(m.numero || 'sem-numero').toLowerCase()}`;
function docAction(m, how) { const mode = how || emp().pdfPadrao; return mode === 'navegador' ? docPrint(m) : docSavePdf(m, docFile(m)); }
