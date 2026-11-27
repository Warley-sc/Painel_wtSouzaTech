/* ===== Estado da interface, filtros e a página "Visão geral" ===== */
const S = {
  page: 'painel', priv: true,
  f: { preset: 'all', ano: 'Todos', sem: 'Todos', tri: 'Todos', mes: 'Todos', serv: 'Todos', uf: null, metric: 'n' },
  cli: { q: '', ent: '', pag: '', uf: '', serv: '', sort: 'cadastro', dir: 'desc', page: 1 }
};
const PRESETS = [['all', 'Tudo'], ['7', '7 dias'], ['30', '30 dias'], ['90', '90 dias'], ['365', '12 meses'], ['ytd', 'Este ano']];

function filterRows(all, f, { uf = true, preset = true } = {}) {
  const t = today(), n = { '7': 7, '30': 30, '90': 90, '365': 365 }[f.preset];
  return all.filter(c => {
    if (!c.d) return false;
    if (preset && n && !(c.d >= addDays(t, -(n - 1)) && c.d <= t)) return false;
    if (preset && f.preset === 'ytd' && c.ano !== String(t.getFullYear())) return false;
    if (f.ano !== 'Todos' && c.ano !== f.ano) return false;
    if (f.sem !== 'Todos' && c.sem !== f.sem) return false;
    if (f.tri !== 'Todos' && c.tri !== f.tri) return false;
    if (f.mes !== 'Todos' && MESES[c.mes] !== f.mes) return false;
    if (f.serv !== 'Todos' && c.servico !== f.serv) return false;
    if (uf && f.uf && c.uf !== f.uf) return false;
    return true;
  });
}
const sum = (rows, k) => rows.reduce((a, c) => a + (Number(c[k]) || 0), 0);
function kpi(rows) {
  const n = rows.length, ctr = sum(rows, 'valor'), rec = sum(rows, 'pago');
  const cnt = (k, v) => rows.filter(c => c[k] === v).length, atr = cnt('ent_st', 'Atrasado'), atr2 = cnt('ent_st', 'Entregue com atraso');
  return { n, ctr, rec, arec: sum(rows, 'areceber'), tkt: n ? ctr / n : 0, pct: ctr ? rec / ctr : 0, atr, atr2, venc: cnt('ent_st', 'Vence em breve'), saldo: rows.filter(c => c.areceber > 0).length, sematr: n ? 1 - (atr + atr2) / n : 0, vig: rows.filter(c => c.ctr_st === 'Vigente' || c.ctr_st === 'Vence em 30 dias').length };
}
const groupBy = (rows, key) => { const m = new Map(); rows.forEach(c => { const k = key(c); const o = m.get(k) || { n: 0, valor: 0, pago: 0 }; o.n++; o.valor += c.valor; o.pago += c.pago; m.set(k, o); }); return m; };
const optList = (arr, cur, all = 'Todos') => [all, ...arr].map(v => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');
const blur = html => `<span class="blurable">${html}</span>`;
const money = (v, o = brl) => `<span class="blurable">${esc(o(v))}</span>`;

function filtersHTML(all) {
  const f = S.f, anos = [...new Set(all.map(c => c.ano).filter(Boolean))].sort();
  const act = f.preset !== 'all' || f.ano !== 'Todos' || f.sem !== 'Todos' || f.tri !== 'Todos' || f.mes !== 'Todos' || f.serv !== 'Todos' || f.uf;
  return `<section class="card filters" aria-label="Filtros do painel">
    <div class="fld"><span>Período</span><div class="seg" role="group" aria-label="Período">${PRESETS.map(([k, l]) => `<button data-preset="${k}" aria-pressed="${f.preset === k}">${l}</button>`).join('')}</div></div>
    <label class="fld" style="width:96px"><span>Ano</span><select class="in" data-f="ano">${optList(anos, f.ano)}</select></label>
    <label class="fld" style="width:104px"><span>Semestre</span><select class="in" data-f="sem">${optList(['S1', 'S2'], f.sem)}</select></label>
    <label class="fld" style="width:104px"><span>Trimestre</span><select class="in" data-f="tri">${optList(['T1', 'T2', 'T3', 'T4'], f.tri)}</select></label>
    <label class="fld" style="width:96px"><span>Mês</span><select class="in" data-f="mes">${optList(MESES, f.mes)}</select></label>
    <label class="fld" style="flex:1 1 170px;max-width:240px"><span>Serviço</span><select class="in" data-f="serv">${optList(SERVICOS, f.serv)}</select></label>
    ${f.uf ? `<button class="chip x" data-clearuf title="Remover filtro de estado">Estado: ${esc(UF_NOME[f.uf])} ${ic('x', 12)}</button>` : ''}
    ${act ? `<button class="btn sm" data-clearall>Limpar filtros</button>` : ''}
  </section>`;
}
function kpiHTML(k, rows) {
  const card = (l, v, s, cls = '') => `<div class="card kpi ${cls}"><div class="l">${l}</div><div class="v num">${v}</div><div class="s">${s}</div></div>`;
  return `<section class="grid kpis" aria-label="Indicadores">
    ${card('Clientes', int(k.n), `${int(k.vig)} contratos vigentes`)}
    ${card('Valor contratado', money(k.ctr, brl0), 'Soma dos contratos do filtro')}
    ${card('Valor recebido', money(k.rec, brl0), `${pct(k.pct)} do contratado`)}
    ${card('A receber', money(k.arec, brl0), `${int(k.saldo)} contrato(s) com saldo`)}
    ${card('Ticket médio', money(k.tkt, brl0), 'Valor médio por cliente')}
    ${card('Entregas atrasadas', int(k.atr), `${pct(k.sematr)} sem atraso · ${int(k.venc)} vencem em 7 dias`, k.atr ? 'alert' : '')}
  </section>`;
}
function timeline(rows) {
  if (!rows.length) return { labels: [], c: [], r: [], n: [] };
  const ds = rows.map(c => c.d), a = new Date(Math.min(...ds)), b = new Date(Math.max(...ds)), keys = [];
  for (let d = new Date(a.getFullYear(), a.getMonth(), 1); d <= b; d = new Date(d.getFullYear(), d.getMonth() + 1, 1)) keys.push(d.getFullYear() * 12 + d.getMonth());
  const ks = keys.slice(-24), m = new Map(ks.map(k => [k, { n: 0, c: 0, r: 0 }]));
  rows.forEach(c => { const o = m.get(c.d.getFullYear() * 12 + c.d.getMonth()); if (o) { o.n++; o.c += c.valor; o.r += c.pago; } });
  return { labels: ks.map(k => `${MESES[k % 12]}/${String(Math.floor(k / 12)).slice(2)}`), c: ks.map(k => m.get(k).c), r: ks.map(k => m.get(k).r), n: ks.map(k => m.get(k).n) };
}
function cityAgg(rows) {
  const m = new Map();
  rows.forEach(c => { const key = norm(c.cidade) + '|' + c.uf; if (!c.cidade) return; const o = m.get(key) || { nome: c.cidade, uf: c.uf, n: 0, valor: 0, pos: CITY_BY.get(key) ? [CITY_BY.get(key).lat, CITY_BY.get(key).lon] : null }; o.n++; o.valor += c.valor; m.set(key, o); });
  return m;
}
const tableSimple = (head, body, empty) => body ? `<div class="tablewrap"><table class="tbl stack"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>` : `<p class="muted" style="margin:0">${empty}</p>`;

function pagePainel(v, all) {
  if (!all.length) { v.innerHTML = emptyState(); return; }
  const base = filterRows(all, S.f, { uf: false }), rows = S.f.uf ? base.filter(c => c.uf === S.f.uf) : base, k = kpi(rows), f = S.f;
  const byUF = groupBy(base, c => c.uf), cities = cityAgg(rows), mkey = f.metric;
  const seen = rows.filter(c => c.cidade && !CITY_BY.has(norm(c.cidade) + '|' + c.uf)).length;
  const scope = f.uf ? [...cities.values()].filter(c => c.uf === f.uf).sort((a, b) => b[mkey] - a[mkey]).slice(0, 8).map(c => ({ label: c.nome, value: c[mkey], blur: mkey === 'valor' })) :
    UFS.map(u => ({ label: UF_NOME[u], value: byUF.get(u)?.[mkey] || 0, blur: mkey === 'valor' })).sort((a, b) => b.value - a.value).slice(0, 8);
  const fmt = mkey === 'n' ? int : brl0;
  const tl = timeline(rows), anos = [...new Set(rows.map(c => c.ano))].sort();
  const sv = SERVICOS.map((s, i) => ({ label: s, value: rows.filter(c => c.servico === s).length, color: PAL[i % PAL.length] }));
  const gp = (key, list) => list.map(l => ({ label: l, value: rows.filter(c => c[key] === l).length }));
  const ent = ['No prazo', 'Vence em breve', 'Atrasado', 'Entregue', 'Entregue com atraso'].map((l, i) => ({ label: l, value: rows.filter(c => c.ent_st === l).length, color: ['#2f80ff', '#8ccbff', '#ff6b7a', '#1b5fd0', '#f5b942'][i] }));
  const pg = ['Quitado', 'Parcial', 'Pendente'].map((l, i) => ({ label: l, value: rows.filter(c => c.pg_st === l).length, color: ['#2f80ff', '#8ccbff', '#ff6b7a'][i] }));
  const t = today(), win = n => { const cur = x => x.filter(c => c.d >= addDays(t, -(n - 1)) && c.d <= t), prv = x => x.filter(c => c.d >= addDays(t, -(2 * n - 1)) && c.d < addDays(t, -(n - 1))); const o = filterRows(all, { ...f, preset: 'all', ano: 'Todos', sem: 'Todos', tri: 'Todos', mes: 'Todos' }); const a = cur(o), b = prv(o); return { n: a.length, v: sum(a, 'valor'), dn: b.length ? a.length / b.length - 1 : null }; };
  const wins = [[7, 'Últimos 7 dias'], [30, 'Últimos 30 dias'], [60, 'Últimos 60 dias'], [90, 'Últimos 90 dias'], [365, 'Últimos 12 meses']].map(([n, l]) => ({ l, ...win(n) }));
  const rec = rows.filter(c => c.areceber > 0).sort((a, b) => b.areceber - a.areceber).slice(0, 8), prox = rows.filter(c => !c.entregaEm && c.limite).sort((a, b) => a.limite.localeCompare(b.limite)).slice(0, 8);
  v.innerHTML = filtersHTML(all) + kpiHTML(k, rows) + `
  <section class="grid g-map">
    <div class="card"><div class="ch"><h2>Mapa do Brasil</h2><div class="seg" role="group" aria-label="O que o mapa mostra"><button data-metric="n" aria-pressed="${mkey === 'n'}">Clientes</button><button data-metric="valor" aria-pressed="${mkey === 'valor'}">Faturamento</button></div></div><div class="mapbox" id="mapbox"></div></div>
    <div class="card"><div class="ch"><h2>${f.uf ? 'Cidades · ' + esc(UF_NOME[f.uf]) : 'Estados que mais compram'}</h2><span class="hint">${mkey === 'n' ? 'por clientes' : 'por faturamento'}</span></div>${rankList(scope, fmt, f.uf ? 'Nenhuma cidade cadastrada neste estado.' : 'Sem dados no filtro atual.')}${seen && MapMod.mode === 'real' ? `<p class="muted" style="font-size:12px;margin:12px 0 0">${seen} cliente(s) em cidades fora da lista do mapa aparecem nos números, mas não como ponto.</p>` : ''}${MapMod.mode === 'tiles' ? `<p class="muted" style="font-size:12px;margin:12px 0 0">Mapa de blocos: os contornos reais não carregaram agora. Recarregue a página para tentar de novo.</p>` : ''}</div>
  </section>
  <section class="grid g-2">
    <div class="card"><div class="ch"><h2>Evolução mensal</h2><span class="hint">contratado x recebido · últimos meses do filtro</span></div>${tl.labels.length ? chartBox('c-men', 'Evolução mensal do valor contratado e recebido') : '<p class="muted">Sem dados no filtro atual.</p>'}</div>
    <div class="card"><div class="ch"><h2>Acompanhamento anual</h2><span class="hint">contratado x recebido</span></div>${chartBox('c-ano', 'Valor contratado e recebido por ano')}</div>
  </section>
  <section class="grid g-4">
    <div class="card"><div class="ch"><h2>Trimestral</h2></div>${chartBox('c-tri', 'Contratado por trimestre', 190)}</div>
    <div class="card"><div class="ch"><h2>Semestral</h2></div>${chartBox('c-sem', 'Contratado por semestre', 190)}</div>
    <div class="card"><div class="ch"><h2>Cadastros por dia da semana</h2></div>${chartBox('c-dia', 'Cadastros por dia da semana', 190)}</div>
    <div class="card"><div class="ch"><h2>Serviços</h2></div>${donut(sv, 'clientes')}</div>
  </section>
  <section class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr))" aria-label="Janelas móveis">${wins.map(w => `<div class="card kpi"><div class="l">${w.l}</div><div class="v num">${int(w.n)} <small style="font:500 13px var(--f-body);color:var(--muted)">cliente(s)</small></div><div class="s">${money(w.v, brl0)} contratados</div><div class="muted" style="font-size:12px;margin-top:4px">${w.dn === null ? 'Sem período anterior' : (w.dn >= 0 ? '▲ ' : '▼ ') + pct(Math.abs(w.dn)) + ' vs. período anterior'}</div></div>`).join('')}</section>
  <section class="grid g-4">
    <div class="card"><div class="ch"><h2>Domínios</h2><span class="hint">como foram contratados</span></div>${rankList(gp('dominioMetodo', DOMINIOS).sort((a, b) => b.value - a.value))}</div>
    <div class="card"><div class="ch"><h2>Hospedagem</h2><span class="hint">provedores</span></div>${rankList(gp('hospedagem', HOSPEDAGENS).sort((a, b) => b.value - a.value))}</div>
    <div class="card"><div class="ch"><h2>Status das entregas</h2></div>${donut(ent, 'clientes')}</div>
    <div class="card"><div class="ch"><h2>Pagamentos</h2></div>${donut(pg, 'clientes')}</div>
  </section>
  <section class="grid g-2">
    <div class="card"><div class="ch"><h2>Maiores valores a receber</h2><button class="btn sm" data-go="financeiro">Ver financeiro</button></div>${tableSimple('<th>Cliente</th><th>Serviço</th><th class="r">A receber</th>', rec.map(c => `<tr><td class="first"><div class="cell-main"><b>${esc(c.nome)}</b><small>${esc(c.cidade)}/${esc(c.uf)}</small></div></td><td data-l="Serviço">${esc(c.servico)}</td><td class="r num" data-l="A receber"><b>${money(c.areceber)}</b></td></tr>`).join(''), 'Ninguém com saldo em aberto neste filtro.')}</div>
    <div class="card"><div class="ch"><h2>Próximas entregas</h2><button class="btn sm" data-go="prazos">Ver prazos</button></div>${tableSimple('<th>Cliente</th><th>Limite</th><th>Situação</th>', prox.map(c => `<tr><td class="first"><div class="cell-main"><b>${esc(c.nome)}</b><small>${esc(c.servico)}</small></div></td><td data-l="Limite" class="num">${fdate(c.limite)}</td><td data-l="Situação"><div class="cv">${chip(c.ent_st)}${c.dias !== null ? ` <small class="muted">${c.dias < 0 ? Math.abs(c.dias) + ' d de atraso' : c.dias === 0 ? 'hoje' : c.dias + ' d'}</small>` : ''}</div></td></tr>`).join(''), 'Nenhuma entrega pendente neste filtro.')}</div>
  </section>`;
  const box = $('#mapbox'), draw = () => MapMod.render(box, { byUF, cities, metric: mkey, sel: f.uf, priv: S.hide, onSelect: uf => { S.f.uf = uf; render(); }, rerender: draw });
  draw();
  if (tl.labels.length) mountChart($('#c-men'), (w, h) => colChart(w, h, { labels: tl.labels, series: [{ name: 'Contratado', color: '#2f80ff', values: tl.c, fmtTip: brl0 }, { name: 'Recebido', color: '#8ccbff', values: tl.r, fmtTip: brl0 }], fmt: compact, extra: i => [`${int(tl.n[i])} cliente(s) cadastrados`] }));
  const ys = anos.length ? anos : [String(t.getFullYear())], yv = k => ys.map(y => sum(rows.filter(c => c.ano === y), k));
  mountChart($('#c-ano'), (w, h) => colChart(w, h, { labels: ys, series: [{ name: 'Contratado', color: '#2f80ff', values: yv('valor'), fmtTip: brl0 }, { name: 'Recebido', color: '#8ccbff', values: yv('pago'), fmtTip: brl0 }], fmt: compact, valueLabels: true, extra: i => [`${int(rows.filter(c => c.ano === ys[i]).length)} cliente(s)`] }));
  const per = (id, labels, key, test, color) => mountChart($(id), (w, h) => colChart(w, h, { labels, series: [{ name: 'Contratado', color, values: labels.map((l, i) => sum(rows.filter(c => test(c, l, i)), key)), fmtTip: brl0 }], fmt: compact, extra: i => [`${int(rows.filter(c => test(c, labels[i], i)).length)} cliente(s)`] }));
  per('#c-tri', ['T1', 'T2', 'T3', 'T4'], 'valor', (c, l) => c.tri === l, '#2f80ff'); per('#c-sem', ['S1', 'S2'], 'valor', (c, l) => c.sem === l, '#3fa9f5');
  mountChart($('#c-dia'), (w, h) => colChart(w, h, { labels: DIAS, series: [{ name: 'Cadastros', color: '#5ab0ff', values: DIAS.map((l, i) => rows.filter(c => c.dow === i).length), fmtTip: int }], fmt: int, valueLabels: true }));
}
function emptyState() {
  const can = Store.canWrite;
  return `<section class="card empty"><div class="logo" style="width:54px;height:54px;border-radius:16px"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 3v18h18"/><path d="M7 15l4-5 3 3 5-7"/></svg></div>
    <h3>Nenhum cliente cadastrado ainda</h3><p>${can ? 'Cadastre o primeiro cliente, importe sua planilha ou carregue clientes de exemplo para ver o painel funcionando.' : 'Quando houver clientes, o painel e o mapa aparecem aqui.'}</p>
    ${can ? `<div class="row"><button class="btn primary" data-new>${ic('plus')} Novo cliente</button><button class="btn" data-go="admin">${ic('upload')} Importar planilha</button><button class="btn" data-examples>Carregar exemplos</button></div>` : ''}</section>`;
}
