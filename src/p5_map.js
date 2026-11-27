/* ===== Mapa do Brasil: contornos reais (biblioteca Datamaps) ou mapa de blocos de reserva ===== */
const TILES = { RR:[0,2],AP:[0,4],AM:[1,1],PA:[1,3],MA:[1,4],CE:[1,5],RN:[1,6],AC:[2,0],RO:[2,1],MT:[2,2],TO:[2,3],PI:[2,4],PE:[2,5],PB:[2,6],MS:[3,2],GO:[3,3],BA:[3,4],AL:[3,5],SE:[3,6],DF:[4,3],MG:[4,4],ES:[4,5],PR:[5,3],SP:[5,4],RJ:[5,5],SC:[6,3],RS:[7,3] };
const MapMod = {
  geo: null, mode: 'none', vb: null, showCities: false,
  init() {
    try { this.geo = this.buildReal(); if (this.geo) this.toCache(this.geo); } catch (e) { console.warn('Mapa real indisponível:', e); this.geo = null; }
    if (!this.geo) this.geo = this.fromCache();
    if (this.geo) this.mode = 'real'; else { this.geo = this.buildTiles(); this.mode = 'tiles'; }
  },
  featureUF(f) {
    const names = this._n || (this._n = new Map(Object.entries(UF_NOME).map(([u, n]) => [norm(n), u]).concat([['federal district', 'DF']])));
    const p = f.properties || {};
    for (const c of [f.id, p.id, p.name, p.NAME, p.NAME_1, p.nome, p.sigla, p.abbrev, p.postal, p.hasc, p.HASC_1, p.iso_3166_2, p.code]) {
      if (c == null) continue; const s = String(c), n = norm(s);
      if (names.has(n)) return names.get(n);
      const up = s.toUpperCase(), m = up.match(/(?:^|[^A-Z])([A-Z]{2})$/);
      if (UFS.includes(up)) return up; if (m && UFS.includes(m[1])) return m[1];
    }
    return null;
  },
  buildReal() {
    const P = window.Datamaps && window.Datamaps.prototype; if (!P || !window.topojson) return null;
    let t = null; for (const k of Object.keys(P)) if (/topo/i.test(k) && /bra/i.test(k)) t = P[k];
    if (!t) for (const k of Object.keys(P)) if (/topo$/i.test(k)) t = P[k];
    if (typeof t === 'string') t = JSON.parse(t); if (!t || !t.objects) return null;
    const out = []; for (const key of Object.keys(t.objects)) { const fc = window.topojson.feature(t, t.objects[key]); out.push(...(fc.features || [fc])); }
    const found = new Map(); out.forEach(f => { const uf = this.featureUF(f); if (uf && !found.has(uf)) found.set(uf, f); });
    if (found.size < 20) return null;
    const rings = []; // [uf, ring]
    found.forEach((f, uf) => { const g = f.geometry; if (!g) return; const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : []; polys.forEach(pl => { const r = pl[0]; if (!r || r.length < 4) return; const cl = r.reduce((a, p) => a + p[0], 0) / r.length; if (cl > -34.3) return; rings.push([uf, r]); }); });
    const K = Math.cos(15 * Math.PI / 180), lon0 = -74.3, lat0 = 5.4, S = 14, X = ([lo, la]) => 12 + (lo - lon0) * K * S, Y = ([lo, la]) => 12 + (lat0 - la) * S;
    const st = {}; UFS.forEach(u => st[u] = { uf: u, d: '', box: [1e9, 1e9, -1e9, -1e9], big: 0, c: null });
    rings.forEach(([uf, r]) => {
      const s = st[uf]; let d = 'M', ar = 0, cx = 0, cy = 0;
      const pts = r.map(p => [X(p), Y(p)]);
      pts.forEach(([x, y], i) => { d += (i ? 'L' : '') + x.toFixed(1) + ' ' + y.toFixed(1); s.box = [Math.min(s.box[0], x), Math.min(s.box[1], y), Math.max(s.box[2], x), Math.max(s.box[3], y)]; });
      for (let i = 0; i < pts.length - 1; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], cr = x0 * y1 - x1 * y0; ar += cr; cx += (x0 + x1) * cr; cy += (y0 + y1) * cr; }
      s.d += d + 'Z'; ar /= 2; if (Math.abs(ar) > s.big && ar !== 0) { s.big = Math.abs(ar); s.c = [cx / (6 * ar), cy / (6 * ar)]; }
    });
    UFS.forEach(u => { const s = st[u]; if (!s.d) { s.d = null; return; } if (!s.c) s.c = [(s.box[0] + s.box[2]) / 2, (s.box[1] + s.box[3]) / 2]; });
    const all = UFS.map(u => st[u]).filter(s => s.d); const box = [Math.min(...all.map(s => s.box[0])), Math.min(...all.map(s => s.box[1])), Math.max(...all.map(s => s.box[2])), Math.max(...all.map(s => s.box[3]))];
    return { st, box: [box[0] - 8, box[1] - 8, box[2] + 8, box[3] + 8], proj: ([lat, lon]) => [X([lon, lat]), Y([lon, lat])], real: true };
  },
  proj() { const K = Math.cos(15 * Math.PI / 180), lon0 = -74.3, lat0 = 5.4, S = 14; return ([lat, lon]) => [12 + (lon - lon0) * K * S, 12 + (lat0 - lat) * S]; },
  toCache(g) { try { localStorage.setItem('pc.geo.v1', JSON.stringify({ st: g.st, box: g.box })); } catch (e) { /* sem espaço */ } },
  fromCache() { try { const o = JSON.parse(localStorage.getItem('pc.geo.v1') || 'null'); if (o && o.st && o.box) return { st: o.st, box: o.box, proj: this.proj(), real: true }; } catch (e) { /* cache inválido */ } return null; },
  buildTiles() {
    const T = 62, st = {}; UFS.forEach(u => { const [r, c] = TILES[u]; const x = 14 + c * T, y = 14 + r * T; st[u] = { uf: u, d: `M${x + 8} ${y}H${x + T - 14}Q${x + T - 6} ${y} ${x + T - 6} ${y + 8}V${y + T - 14}Q${x + T - 6} ${y + T - 6} ${x + T - 14} ${y + T - 6}H${x + 8}Q${x} ${y + T - 6} ${x} ${y + T - 14}V${y + 8}Q${x} ${y} ${x + 8} ${y}Z`, box: [x, y, x + T - 6, y + T - 6], c: [x + (T - 6) / 2, y + (T - 6) / 2 + 3] }; });
    return { st, box: [0, 0, 7 * T + 28, 8 * T + 28], proj: null, real: false };
  },
  color(t) {
    if (t <= 0) return '#0c1a35'; const A = [[16, 36, 74], [31, 95, 204], [70, 166, 255]], x = Math.min(1, t) * 2, i = x >= 1 ? 1 : 0, f = x - i;
    return 'rgb(' + A[i].map((v, k) => Math.round(v + (A[i + 1][k] - v) * f)).join(',') + ')';
  },
  /* ctx: {byUF:Map, cities:Map, metric:'n'|'valor', sel, priv, onSelect(uf|null)} */
  render(box, ctx) {
    if (!this.geo) this.init();
    const g = this.geo, sel = ctx.sel && g.st[ctx.sel]?.d ? ctx.sel : null, metric = ctx.metric;
    const val = u => ctx.byUF.get(u)?.[metric] || 0, max = Math.max(1, ...UFS.map(val));
    const full = g.box, w0 = full[2] - full[0], h0 = full[3] - full[1];
    let target = full;
    if (sel && g.real) { const b = g.st[sel].box, pw = Math.max(b[2] - b[0], 30) * .3, ph = Math.max(b[3] - b[1], 30) * .3; target = [b[0] - pw, b[1] - ph, b[2] + pw, b[3] + ph]; }
    const tw = target[2] - target[0], th = target[3] - target[1], scale = tw / w0;
    const cityOn = g.real && (sel || this.showCities);
    let paths = '', labs = '';
    UFS.forEach(u => {
      const s = g.st[u]; if (!s.d) return; const n = ctx.byUF.get(u)?.n || 0, v = val(u);
      const lines = [`${int(n)} cliente(s)`]; if (!ctx.priv) lines.push(brl0(ctx.byUF.get(u)?.valor || 0));
      paths += `<path class="st${sel === u ? ' sel' : ''}${sel && sel !== u ? ' dim' : ''}" d="${s.d}" fill="${this.color(Math.sqrt(v / max))}" data-uf="${u}" tabindex="0" role="button" aria-label="${esc(UF_NOME[u])}: ${n} cliente(s)" aria-pressed="${sel === u}" ${tipAttr(UF_NOME[u], lines)}/>`;
      if (!g.real || !sel) labs += `<text class="stlab" x="${s.c[0].toFixed(1)}" y="${(s.c[1] + 3).toFixed(1)}" style="font-size:${g.real ? 8.5 : 12}px">${u}</text>`;
    });
    let cityG = '';
    if (cityOn) {
      const list = [...ctx.cities.values()].filter(c => c.pos && (!sel || c.uf === sel) && c[metric] > 0).sort((a, b) => b[metric] - a[metric]);
      const cmax = Math.max(1, ...list.map(c => c[metric])), base = Math.max(1.4, (sel ? 13 : 22) * scale);
      list.forEach((c, i) => {
        const [x, y] = g.proj(c.pos), r = Math.max(base * .3, base * Math.sqrt(c[metric] / cmax));
        const lines = [`${c.uf} · ${int(c.n)} cliente(s)`]; if (!ctx.priv) lines.push(brl0(c.valor));
        cityG += `<circle class="city" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(2)}" ${tipAttr(c.nome, lines)}/>`;
        if (sel && i < 5) cityG += `<text class="citylab" x="${(x + r + 2).toFixed(1)}" y="${(y + 3).toFixed(1)}" style="font-size:${Math.max(4.5, 8.5 * scale).toFixed(1)}px">${esc(c.nome)}</text>`;
      });
    }
    const prev = this.vb && this.vb.join() !== target.join() && box.dataset.drawn ? this.vb : target;
    box.innerHTML = `<svg viewBox="${prev[0]} ${prev[1]} ${prev[2] - prev[0]} ${prev[3] - prev[1]}" preserveAspectRatio="xMidYMid meet" role="group" aria-label="Mapa do Brasil por estado"><g>${paths}</g><g>${labs}</g><g>${cityG}</g></svg>
      <div class="mapui"><div class="row">${sel ? `<button class="btn sm" data-mapback>${ic('back', 15)} Brasil</button><span class="chip info">${esc(UF_NOME[sel])}</span>` : ''}</div>
      <div class="row">${g.real ? `<button class="btn sm" data-mapcity aria-pressed="${!!cityOn}">${ic('pin', 15)} Cidades ${cityOn ? 'ligadas' : 'desligadas'}</button>` : ''}</div></div>
      <div class="maplegend"><span>0</span><i></i><span>${metric === 'n' ? int(max) : compact(max)}</span></div>
      <div class="maphint">${g.real ? (sel ? 'Clique de novo no estado para voltar' : 'Clique em um estado para ver as cidades') : 'Clique em um estado para filtrar'}</div>`;
    box.dataset.drawn = '1';
    const svg = $('svg', box);
    if (prev !== target) {
      const t0 = performance.now(), from = prev.slice(), D = 480, ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const step = now => { const k = Math.min(1, (now - t0) / D), e = ease(k), v = from.map((a, i) => a + (target[i] - a) * e); svg.setAttribute('viewBox', `${v[0]} ${v[1]} ${v[2] - v[0]} ${v[3] - v[1]}`); if (k < 1) requestAnimationFrame(step); };
      if (matchMedia('(prefers-reduced-motion:reduce)').matches) svg.setAttribute('viewBox', `${target[0]} ${target[1]} ${tw} ${th}`); else requestAnimationFrame(step);
    }
    this.vb = target;
    box.onclick = e => {
      if (e.target.closest('[data-mapback]')) return ctx.onSelect(null);
      if (e.target.closest('[data-mapcity]')) { this.showCities = !this.showCities; return ctx.rerender(); }
      const p = e.target.closest('[data-uf]'); if (p) ctx.onSelect(p.dataset.uf === sel ? null : p.dataset.uf);
    };
    box.onkeydown = e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset?.uf) { e.preventDefault(); ctx.onSelect(e.target.dataset.uf === sel ? null : e.target.dataset.uf); } };
  }
};
