/* ===== Ícones, dicas, avisos, confirmações e gráficos em SVG ===== */
const ICON = {
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  wallet: '<path d="M20 7H5a2 2 0 0 1 0-4h13v4z"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><circle cx="16.5" cy="14" r="1.2"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>', download: '<path d="M12 3v12"/><path d="M7 11l5 5 5-5"/><path d="M5 21h14"/>',
  upload: '<path d="M12 16V4"/><path d="M7 9l5-5 5 5"/><path d="M5 21h14"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>', check: '<path d="M5 12l5 5L20 7"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  pin: '<path d="M12 21s7-6.2 7-11a7 7 0 0 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>', back: '<path d="M15 18l-6-6 6-6"/>',
  cash: '<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2.5"/>', sheet: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h8"/>'
};
const ic = (n, s = 18) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[n] || ''}</svg>`;

/* ---- dica flutuante: qualquer elemento com data-tip (HTML já escapado) ---- */
const tipEl = $('#tip');
function showTip(e) {
  const t = e.target.closest?.('[data-tip]');
  if (!t) { tipEl.classList.remove('on'); return; }
  tipEl.innerHTML = t.dataset.tip; tipEl.classList.add('on');
  const r = tipEl.getBoundingClientRect(); let x = e.clientX + 14, y = e.clientY + 14;
  if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14; if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
  tipEl.style.left = Math.max(8, x) + 'px'; tipEl.style.top = Math.max(8, y) + 'px';
}
document.addEventListener('pointermove', showTip); document.addEventListener('pointerdown', showTip);
document.addEventListener('scroll', () => tipEl.classList.remove('on'), true);
const tipAttr = (title, lines) => `data-tip="${esc('<b>' + esc(title) + '</b>' + lines.map(esc).join('<br>'))}"`;

/* ---- avisos e confirmações dentro da página ---- */
function toast(msg, kind = '') {
  const el = document.createElement('div'); el.className = 'toast ' + kind; el.textContent = msg; $('#toasts').append(el);
  setTimeout(() => el.remove(), kind === 'err' ? 6000 : 3200);
}
function confirmBox({ title, text, ok = 'Confirmar', danger = false }) {
  return new Promise(res => {
    const m = $('#modal'), sc = $('#scrim');
    m.innerHTML = `<div class="mbox"><h3>${esc(title)}</h3><p>${esc(text)}</p><div class="row"><button class="btn" data-a="n">Cancelar</button><button class="btn ${danger ? 'danger' : 'primary'}" data-a="y">${esc(ok)}</button></div></div>`;
    m.classList.add('on'); sc.classList.add('on'); sc.style.zIndex = 110;
    const done = v => { m.classList.remove('on'); if (!$('#drawer').classList.contains('on')) sc.classList.remove('on'); sc.style.zIndex = ''; m.onclick = null; document.removeEventListener('keydown', key); res(v); };
    const key = e => { if (e.key === 'Escape') done(false); };
    document.addEventListener('keydown', key);
    m.onclick = e => { const b = e.target.closest('[data-a]'); if (b) done(b.dataset.a === 'y'); else if (e.target === m) done(false); };
    $('[data-a=n]', m).focus();
  });
}

/* ---- gráficos ---- */
const PAL = ['#2f80ff', '#5ab0ff', '#1b5fd0', '#8ccbff', '#0f3f8f', '#b5dcff', '#3fa9f5'];
const niceMax = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
const chartJobs = [];
function mountChart(el, draw) {
  const render = () => { const w = el.clientWidth, h = el.clientHeight; if (w < 40 || h < 40) return; el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(el.dataset.label || '')}">${draw(w, h)}</svg>`; };
  render();
  if (window.ResizeObserver) { let last = el.clientWidth; new ResizeObserver(() => { if (el.clientWidth !== last) { last = el.clientWidth; render(); } }).observe(el); }
}
function topRound(x, y, w, h, r) {
  if (h <= 0) return ''; r = Math.min(r, w / 2, h);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}
/* colunas agrupadas: spec = {labels, series:[{name,color,values,extra:[...]}], fmt, valueLabels} */
function colChart(w, h, spec) {
  const { labels, series, fmt = compact } = spec, L = 46, R = 6, T = 14, B = 26, iw = w - L - R, ih = h - T - B;
  const max = niceMax(Math.max(0, ...series.flatMap(s => s.values))), n = labels.length;
  let out = '';
  for (let i = 0; i <= 4; i++) { const y = T + ih - ih * i / 4; out += `<line class="gl" x1="${L}" x2="${w - R}" y1="${y}" y2="${y}"/><text x="${L - 7}" y="${y + 4}" text-anchor="end">${esc(fmt(max * i / 4))}</text>`; }
  const gw = iw / n, bw = Math.max(4, Math.min(34, (gw * .68) / series.length)), gap = 2;
  const skip = gw < 26 ? Math.ceil(26 / gw) : 1;
  labels.forEach((lb, i) => {
    const gx = L + gw * i + gw / 2 - (bw * series.length + gap * (series.length - 1)) / 2;
    series.forEach((s, k) => {
      const v = s.values[i] || 0, bh = ih * v / max, x = gx + k * (bw + gap), y = T + ih - bh;
      const lines = series.map(q => `${q.name}: ${(q.fmtTip || fmt)(q.values[i] || 0)}`).concat(spec.extra ? spec.extra(i) : []);
      out += `<g><rect x="${gx - 3}" y="${T}" width="${bw * series.length + gap * series.length + 6}" height="${ih + B - 4}" fill="transparent" ${tipAttr(lb, lines)}/>${v > 0 ? `<path class="mk" d="${topRound(x, y, bw, bh, 4)}" fill="${s.color}" pointer-events="none"/>` : ''}</g>`;
      if (spec.valueLabels && series.length === 1 && v > 0 && n <= 8) out += `<text x="${x + bw / 2}" y="${y - 5}" text-anchor="middle" style="fill:var(--ice);font-weight:600">${esc(fmt(v))}</text>`;
    });
    if (i % skip === 0) out += `<text x="${L + gw * i + gw / 2}" y="${h - 8}" text-anchor="middle">${esc(lb)}</text>`;
  });
  return out;
}
function chartBox(id, label, height) { return `<div class="chart" id="${id}" data-label="${esc(label)}" ${height ? `style="height:${height}px"` : ''}></div>`; }
function donut(items, centerLabel) {
  const total = items.reduce((a, b) => a + b.value, 0), R = 54, C = 2 * Math.PI * R; let off = 0, segs = '';
  items.forEach(it => {
    if (it.value <= 0) return; const len = C * it.value / total, vis = Math.max(0, len - (items.filter(q => q.value > 0).length > 1 ? 2.5 : 0));
    segs += `<circle cx="75" cy="75" r="${R}" fill="none" stroke="${it.color}" stroke-width="18" stroke-dasharray="${vis} ${C - vis}" stroke-dashoffset="${-off}" transform="rotate(-90 75 75)" ${tipAttr(it.label, [`${int(it.value)} (${pct(it.value / total)})`])}/>`;
    off += len;
  });
  const empty = total === 0 ? `<circle cx="75" cy="75" r="${R}" fill="none" stroke="#14284a" stroke-width="18"/>` : '';
  return `<div class="donutwrap"><div class="chart"><svg viewBox="0 0 150 150" role="img" aria-label="${esc(centerLabel)}">${empty}${segs}<text x="75" y="76" text-anchor="middle" style="fill:#fff;font:600 22px var(--f-head)">${int(total)}</text><text x="75" y="93" text-anchor="middle" style="font-size:10px">${esc(centerLabel)}</text></svg></div>
  <div class="legend">${items.map(it => `<span><i style="background:${it.color}"></i>${esc(it.label)}<em>${int(it.value)}</em></span>`).join('')}</div></div>`;
}
function rankList(items, fmt = int, emptyMsg = 'Sem dados no filtro atual.') {
  items = items.filter(i => i.value > 0); if (!items.length) return `<p class="muted" style="margin:0">${esc(emptyMsg)}</p>`;
  const max = Math.max(...items.map(i => i.value));
  return `<ol class="rank">${items.map((it, i) => `<li><span class="n">${i + 1}</span><div class="t"><b>${esc(it.label)}</b><div class="bar"><i style="width:${Math.max(3, it.value / max * 100)}%"></i></div></div><span class="val ${it.blur ? 'blurable' : ''}">${esc(fmt(it.value))}</span></li>`).join('')}</ol>`;
}
