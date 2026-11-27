/* ===== Pesquisa de clientes: busca, filtros avançados, atalhos, pesquisas salvas, ficha ===== */
const SKEYS = ['q', 'ent', 'pag', 'ctr', 'uf', 'cidade', 'serv', 'host', 'dom', 'pgt', 'from', 'to', 'vmin', 'vmax', 'saldo'];
const sblank = () => ({ q: '', ent: '', pag: '', ctr: '', uf: '', cidade: '', serv: '', host: '', dom: '', pgt: '', from: '', to: '', vmin: '', vmax: '', saldo: false });
Object.assign(S.cli, sblank(), { adv: false });
S.saved = (() => { try { return JSON.parse(localStorage.getItem('pc.saved') || '[]'); } catch (e) { return []; } })();
S.profileId = null;
const saveSaved = () => { try { localStorage.setItem('pc.saved', JSON.stringify(S.saved)); } catch (e) { /* sem armazenamento local */ } };
const SLAB = { q: 'Texto', ent: 'Entrega', pag: 'Pagamento', ctr: 'Contrato', uf: 'Estado', cidade: 'Cidade', serv: 'Serviço', host: 'Hospedagem', dom: 'Domínio', pgt: 'Pagamento via', from: 'Cadastro desde', to: 'Cadastro até', vmin: 'Valor mínimo', vmax: 'Valor máximo', saldo: 'Com saldo a receber' };
const QUICK = [['Atrasados', { ent: 'Atrasado' }], ['Vencem em 7 dias', { ent: 'Vence em breve' }], ['Com saldo a receber', { saldo: true }], ['Contratos a vencer', { ctr: 'Vence em 30 dias' }], ['Contratos encerrados', { ctr: 'Encerrado' }], ['Sem hospedagem', { host: 'Sem hospedagem' }], ['Novos (30 dias)', { from: '@30' }]];
const SORTS = [['cadastro:desc', 'Cadastro: mais recente'], ['cadastro:asc', 'Cadastro: mais antigo'], ['nome:asc', 'Nome: A a Z'], ['valor:desc', 'Maior valor'], ['areceber:desc', 'Maior saldo a receber'], ['limite:asc', 'Entrega mais próxima']];

const tokensOf = q => norm(q).split(/\s+/).filter(Boolean);
const hay = c => c._h || (c._h = norm([c.nome, c.cidade, c.uf, UF_NOME[c.uf], c.email, c.dominio, c.servico, c.hospedagem, c.dominioMetodo, c.plano, c.pagamento, c.obs].join(' ')));
function hl(text, tk) {
  text = String(text ?? ''); if (!tk.length) return esc(text);
  const chars = Array.from(text), n = chars.map(ch => { const x = ch.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); return x ? x[0] : ch; }).join(''), on = new Array(chars.length).fill(false);
  tk.forEach(t => { let i = n.indexOf(t); while (t && i !== -1) { for (let k = i; k < i + t.length; k++) on[k] = true; i = n.indexOf(t, i + t.length); } });
  let out = '', open = false; chars.forEach((ch, i) => { if (on[i] && !open) { out += '<mark>'; open = true; } if (!on[i] && open) { out += '</mark>'; open = false; } out += esc(ch); }); return out + (open ? '</mark>' : '');
}
function clientRows(all) {
  const f = S.cli, tk = tokensOf(f.q), cid = norm(f.cidade), vmin = f.vmin === '' ? NaN : parseMoney(f.vmin), vmax = f.vmax === '' ? NaN : parseMoney(f.vmax);
  return all.filter(c => {
    if (tk.length) { const h = hay(c), dg = c.cpf + c.whatsapp; for (const t of tk) { const d = onlyDigits(t); if (!(h.includes(t) || (d.length >= 3 && dg.includes(d)))) return false; } }
    return (!f.ent || c.ent_st === f.ent) && (!f.pag || c.pg_st === f.pag) && (!f.ctr || c.ctr_st === f.ctr) && (!f.uf || c.uf === f.uf) && (!cid || norm(c.cidade).includes(cid)) && (!f.serv || c.servico === f.serv) && (!f.host || c.hospedagem === f.host) && (!f.dom || c.dominioMetodo === f.dom) && (!f.pgt || c.pagamento === f.pgt) && (!f.from || c.cadastro >= f.from) && (!f.to || c.cadastro <= f.to) && (isNaN(vmin) || c.valor >= vmin) && (isNaN(vmax) || c.valor <= vmax) && (!f.saldo || c.areceber > 0);
  });
}
function sortRows(rows) {
  const { sort, dir } = S.cli, m = dir === 'asc' ? 1 : -1, key = { nome: c => norm(c.nome), cadastro: c => c.cadastro || '', valor: c => c.valor, areceber: c => c.areceber, limite: c => c.limite || '9999' }[sort] || (c => c.cadastro);
  return rows.slice().sort((a, b) => { const x = key(a), y = key(b); return (x > y ? 1 : x < y ? -1 : 0) * m; });
}
const activeCount = () => SKEYS.filter(k => k !== 'q' && S.cli[k] !== '' && S.cli[k] !== false).length;
function chipsHTML() {
  const f = S.cli, v = { from: fdate(f.from), to: fdate(f.to), vmin: brl(parseMoney(f.vmin)), vmax: brl(parseMoney(f.vmax)) };
  return SKEYS.filter(k => f[k] !== '' && f[k] !== false).map(k => `<button class="chip x" data-rmchip="${k}" aria-label="Remover filtro ${esc(SLAB[k])}">${esc(SLAB[k])}${k === 'saldo' ? '' : ': ' + esc(k === 'q' ? '“' + f[k] + '”' : v[k] || f[k])} ${ic('x', 12)}</button>`).join('');
}
function searchCard() {
  const f = S.cli, n = activeCount(), cities = [...new Set(Store.rows.map(c => c.cidade).filter(Boolean))].sort();
  const opt = (arr, key, all) => `<option value="">${all}</option>` + arr.map(v => `<option value="${esc(v)}" ${f[key] === v ? 'selected' : ''}>${esc(v)}</option>`).join('');
  const sel = (label, key, arr, all = 'Todos') => `<label class="fld"><span>${label}</span><select class="in" data-cf="${key}">${opt(arr, key, all)}</select></label>`;
  const txt = (label, key, ph, type = 'text', extra = '') => `<label class="fld"><span>${label}</span><input class="in" ${type === 'date' ? `data-cf="${key}"` : `data-ci="${key}"`} type="${type}" value="${esc(f[key])}" placeholder="${ph}" ${extra}></label>`;
  return `<section class="card" id="searchcard" aria-label="Pesquisa de clientes">
    <div class="sbar"><div class="field">${ic('search', 18)}<input class="in" id="q" type="search" placeholder="Pesquisar por nome, CPF, e-mail, telefone, cidade, domínio…" value="${esc(f.q)}" autocomplete="off" aria-label="Pesquisar clientes">${f.q ? '' : '<kbd>/</kbd>'}</div>
      <button class="btn" data-adv aria-expanded="${f.adv}" aria-controls="advbox">${ic('grid', 16)} Filtros <span class="nbadge" id="advn" ${n ? '' : 'hidden'}>${n}</span></button><button class="btn" data-clearsearch>Limpar</button></div>
    <div class="quick"><span class="lab">Atalhos</span>${QUICK.map((q, i) => `<button class="qchip" data-quick="${i}">${q[0]}</button>`).join('')}${S.saved.map((s, i) => `<span class="savedchip"><button class="qchip" data-applysaved="${i}" title="Aplicar pesquisa salva">${esc(s.name)}</button><button class="ibtn" style="width:26px;height:26px" data-delsaved="${i}" aria-label="Excluir pesquisa salva ${esc(s.name)}">${ic('x', 12)}</button></span>`).join('')}</div>
    <div class="adv" id="advbox" ${f.adv ? '' : 'hidden'}>
      ${sel('Estado', 'uf', UFS)}${txt('Cidade', 'cidade', 'Qualquer cidade', 'text', 'list="citydl" autocomplete="off"')}<datalist id="citydl">${cities.map(c => `<option value="${esc(c)}">`).join('')}</datalist>
      ${sel('Serviço', 'serv', SERVICOS)}${sel('Entrega', 'ent', ['No prazo', 'Vence em breve', 'Atrasado', 'Entregue', 'Entregue com atraso'], 'Todas')}
      ${sel('Pagamento', 'pag', ['Quitado', 'Parcial', 'Pendente'])}${sel('Contrato', 'ctr', ['Vigente', 'Vence em 30 dias', 'Encerrado'])}
      ${sel('Hospedagem', 'host', HOSPEDAGENS)}${sel('Domínio contratado em', 'dom', DOMINIOS)}${sel('Forma de pagamento', 'pgt', PAGTOS)}
      ${txt('Cadastro desde', 'from', '', 'date')}${txt('Cadastro até', 'to', '', 'date')}
      ${txt('Valor mínimo (R$)', 'vmin', '0,00', 'text', 'inputmode="decimal"')}${txt('Valor máximo (R$)', 'vmax', '0,00', 'text', 'inputmode="decimal"')}
      <label class="chk"><input type="checkbox" data-cf="saldo" ${f.saldo ? 'checked' : ''}> Só com saldo a receber</label>
    </div><div class="achips" id="achips"></div></section>
  <section class="card" id="resbox" style="margin-top:14px"><div class="ch" id="reshead"></div><div id="tbl"></div></section>`;
}
function tableHTML(all, rows) {
  const tk = tokensOf(S.cli.q); rows = sortRows(rows); const pages = Math.max(1, Math.ceil(rows.length / PER)); S.cli.page = Math.min(Math.max(1, S.cli.page), pages);
  const slice = rows.slice((S.cli.page - 1) * PER, S.cli.page * PER), w = Store.canWrite;
  const th = (k, l, cls = '') => `<th class="s ${cls}" data-sort="${k}" aria-sort="${S.cli.sort === k ? (S.cli.dir === 'asc' ? 'ascending' : 'descending') : 'none'}">${l}${S.cli.sort === k ? (S.cli.dir === 'asc' ? ' ↑' : ' ↓') : ''}</th>`;
  if (!rows.length) return `<div class="empty"><h3>Nenhum cliente encontrado</h3><p>Nada combina com essa pesquisa. Tente outras palavras ou remova algum filtro.</p><button class="btn" data-clearsearch>Limpar pesquisa</button></div>`;
  return `<div class="tablewrap"><table class="tbl stack"><thead><tr>${th('nome', 'Cliente')}<th>CPF</th><th>Serviço</th>${th('valor', 'Valor', 'r')}${th('areceber', 'A receber', 'r')}${th('limite', 'Entrega')}<th>Contrato</th><th></th></tr></thead><tbody>
  ${slice.map(c => `<tr><td class="first"><div class="cell-main"><button class="linkbtn" data-open="${esc(c.id)}">${hl(c.nome, tk)}</button><small>${hl(c.cidade, tk)}${c.cidade ? '/' : ''}${esc(c.uf)} · ${S.priv && !S.reveal.has(c.id) ? esc(mailMask(c.email)) : hl(c.email, tk)}</small></div></td>
    <td data-l="CPF" class="num mask">${esc(showCpf(c))}</td><td data-l="Serviço">${hl(c.servico, tk)}</td>
    <td data-l="Valor" class="r num">${money(c.valor)}</td><td data-l="A receber" class="r num">${c.areceber > 0 ? `<b>${money(c.areceber)}</b>` : chip('Quitado')}</td>
    <td data-l="Entrega"><div class="cv">${chip(c.ent_st)}<br><small class="muted num">limite ${fdate(c.limite)}</small></div></td><td data-l="Contrato"><div class="cv">${chip(c.ctr_st)}<br><small class="muted num">até ${fdate(c.termino)}</small></div></td>
    <td class="acts-cell"><button class="ibtn" data-open="${esc(c.id)}" aria-label="Abrir ficha de ${esc(c.nome)}" title="Ficha do cliente">${ic('users')}</button><button class="ibtn" data-reveal="${esc(c.id)}" aria-label="${S.reveal.has(c.id) ? 'Ocultar' : 'Mostrar'} dados sensíveis de ${esc(c.nome)}" title="${S.reveal.has(c.id) ? 'Ocultar' : 'Mostrar'} dados">${ic('eye')}</button>${w ? `<button class="ibtn" data-edit="${esc(c.id)}" aria-label="Editar ${esc(c.nome)}" title="Editar">${ic('edit')}</button><button class="ibtn del" data-del="${esc(c.id)}" aria-label="Remover ${esc(c.nome)}" title="Remover">${ic('trash')}</button>` : ''}</td></tr>`).join('')}
  </tbody></table></div>
  <div class="pager"><span>Página ${S.cli.page} de ${pages}</span><span class="row"><button class="btn sm" data-pg="-1" ${S.cli.page <= 1 ? 'disabled' : ''}>Anterior</button><button class="btn sm" data-pg="1" ${S.cli.page >= pages ? 'disabled' : ''}>Próxima</button></span></div>`;
}
function renderResults() {
  const all = Store.all(), rows = clientRows(all), n = activeCount(), cur = `${S.cli.sort}:${S.cli.dir}`, has = n || S.cli.q.trim();
  $('#achips').innerHTML = chipsHTML(); const b = $('#advn'); if (b) { b.textContent = n; b.hidden = !n; }
  $('#reshead').innerHTML = `<h2>Resultados</h2><div class="row" style="flex-wrap:wrap"><span class="muted num">${int(rows.length)} de ${int(all.length)} cliente(s)</span>
    <select class="in" id="sortSel" aria-label="Ordenar por" style="width:auto;min-height:34px">${SORTS.map(([v, l]) => `<option value="${v}" ${v === cur ? 'selected' : ''}>${l}</option>`).join('')}${SORTS.some(s => s[0] === cur) ? '' : `<option selected>Ordem personalizada</option>`}</select>
    <button class="btn sm" data-save-search ${has ? '' : 'disabled'}>Salvar pesquisa</button><button class="btn sm" data-export-res="csv" ${rows.length ? '' : 'disabled'}>${ic('download', 14)} CSV</button><button class="btn sm" data-export-res="xlsx" ${rows.length ? '' : 'disabled'}>${ic('sheet', 14)} Excel</button></div>`;
  $('#tbl').innerHTML = all.length ? tableHTML(all, rows) : emptyState();
}
function pageClientes(v, all) { v.innerHTML = searchCard(); renderResults(); }
function applySearch(f) { Object.assign(S.cli, sblank(), f, { page: 1 }); if (S.cli.from === '@30') S.cli.from = iso(addDays(today(), -29)); render(); }

function askSaveName() {
  const m = $('#modal'), sc = $('#scrim'); m.innerHTML = `<form class="mbox" id="svForm"><h3>Salvar pesquisa</h3><p>Dê um nome para voltar a esta pesquisa com um clique. Ela fica guardada neste navegador.</p><label class="lab" for="svName">Nome</label><input class="in" id="svName" maxlength="30" placeholder="Ex.: Atrasados de SP" style="margin:6px 0 14px"><div class="row"><button type="button" class="btn" data-a="n">Cancelar</button><button class="btn primary" type="submit">Salvar</button></div></form>`;
  m.classList.add('on'); sc.classList.add('on'); sc.style.zIndex = 110; $('#svName').focus();
  const done = () => { m.classList.remove('on'); sc.style.zIndex = ''; if (!$('#drawer').classList.contains('on')) sc.classList.remove('on'); };
  m.onclick = e => { if (e.target.closest('[data-a=n]') || e.target === m) done(); };
  $('#svForm').onsubmit = e => { e.preventDefault(); const name = $('#svName').value.trim(); if (!name) return; const f = {}; SKEYS.forEach(k => { if (S.cli[k] !== '' && S.cli[k] !== false) f[k] = S.cli[k]; }); S.saved = [...S.saved.filter(s => s.name !== name), { name, f }].slice(-12); saveSaved(); done(); render(); toast('Pesquisa salva.', 'ok'); };
}

/* ---- ficha do cliente (somente leitura) ---- */
function openProfile(id) {
  const c = Store.all().find(x => x.id === id), dr = $('#drawer'); if (!c) { if (S.profileId === id) closeDrawer(true); return; }
  S.profileId = id; const r = !S.priv || S.reveal.has(id), w = Store.canWrite, keep = $('.body', dr)?.scrollTop || 0;
  const row = (l, v) => `<dt>${l}</dt><dd>${v === '' || v == null ? '—' : v}</dd>`, done = c.valor ? Math.min(1, c.pago / c.valor) : 0;
  const rest = c.entregaEm ? `entregue em ${fdate(c.entregaEm)}` : c.dias === null ? '' : c.dias < 0 ? `${Math.abs(c.dias)} dia(s) de atraso` : c.dias === 0 ? 'vence hoje' : `faltam ${c.dias} dia(s)`;
  dr.innerHTML = `<header><div style="min-width:0"><h2 id="drTitle" style="overflow-wrap:anywhere">${esc(c.nome)}</h2><div class="row" style="flex-wrap:wrap;margin-top:6px;gap:6px">${chip(c.ent_st)}${chip(c.pg_st)}${chip(c.ctr_st)}${c.exemplo ? '<span class="chip mute">Exemplo</span>' : ''}</div></div><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></header>
  <div class="body">
    <fieldset class="fs"><legend>Contato</legend><dl class="dl">${row('CPF', `<span class="num">${esc(r ? cpfFmt(c.cpf) : cpfMask(c.cpf))}</span>`)}${row('WhatsApp', esc(r ? foneFmt(c.whatsapp) : foneMask(c.whatsapp)))}${row('E-mail', esc(r ? c.email : mailMask(c.email)))}</dl>${S.priv ? `<button class="btn sm" style="margin-top:12px" data-preveal="${esc(id)}">${ic('eye', 15)} ${r ? 'Ocultar' : 'Mostrar'} dados sensíveis</button>` : ''}</fieldset>
    <fieldset class="fs"><legend>Localização</legend><dl class="dl">${row('Estado', esc(UF_NOME[c.uf] || c.uf))}${row('Cidade', esc(c.cidade))}</dl></fieldset>
    <fieldset class="fs"><legend>Serviço, domínio e hospedagem</legend><dl class="dl">${row('Serviço', esc(c.servico))}${row('Domínio', esc(c.dominio))}${row('Domínio contratado em', esc(c.dominioMetodo))}${row('Hospedagem', esc(c.hospedagem))}${row('Plano', esc(c.plano))}</dl></fieldset>
    <fieldset class="fs"><legend>Financeiro</legend><dl class="dl">${row('Contrato', `<b class="num">${money(c.valor)}</b>`)}${row('Já pago', `<span class="num">${money(c.pago)}</span>`)}${row('A receber', `<b class="num">${money(c.areceber)}</b>`)}${row('Forma de pagamento', esc(c.pagamento))}</dl><div class="prog" role="img" aria-label="${pct(done)} pago"><i style="width:${done * 100}%"></i></div><small class="muted">${pct(done)} do contrato pago</small></fieldset>
    <fieldset class="fs"><legend>Contrato e prazo</legend><dl class="dl">${row('Cadastro', `<span class="num">${fdate(c.cadastro)}</span>`)}${row('Prazo de entrega', `${int(c.prazoDias)} dia(s)`)}${row('Data limite', `<span class="num">${fdate(c.limite)}</span> <small class="muted">${esc(rest)}</small>`)}${row('Entregue em', `<span class="num">${fdate(c.entregaEm)}</span>`)}${row('Início do contrato', `<span class="num">${fdate(c.inicio)}</span>`)}${row('Término do contrato', `<span class="num">${fdate(c.termino)}</span>`)}</dl></fieldset>
    ${c.obs ? `<fieldset class="fs"><legend>Observações</legend><p style="margin:0;overflow-wrap:anywhere">${esc(c.obs)}</p></fieldset>` : ''}
  </div>
  <footer><button class="btn" data-close>Fechar</button>${w ? `${c.areceber > 0 ? `<button class="btn" data-pay="${esc(id)}">${ic('cash', 15)} Registrar pagamento</button>` : ''}${c.entregaEm ? '' : `<button class="btn" data-deliver="${esc(id)}">${ic('check', 15)} Entregue</button>`}<button class="btn primary" data-edit="${esc(id)}">${ic('edit', 15)} Editar</button>` : ''}</footer>`;
  dr.classList.add('on'); $('#scrim').classList.add('on'); const b = $('.body', dr); if (b) b.scrollTop = keep;
}

/* ---- ações da pesquisa (chamadas pelos eventos globais) ---- */
function searchClick(t) {
  const q = s => t.closest(s); let el;
  if ((el = q('[data-adv]'))) { S.cli.adv = !S.cli.adv; $('#advbox').hidden = !S.cli.adv; el.setAttribute('aria-expanded', S.cli.adv); return true; }
  if (q('[data-clearsearch]')) { Object.assign(S.cli, sblank(), { page: 1 }); render(); return true; }
  if ((el = q('[data-quick]'))) { applySearch(QUICK[+el.dataset.quick][1]); return true; }
  if ((el = q('[data-applysaved]'))) { applySearch(S.saved[+el.dataset.applysaved].f); return true; }
  if ((el = q('[data-delsaved]'))) { S.saved.splice(+el.dataset.delsaved, 1); saveSaved(); render(); return true; }
  if ((el = q('[data-rmchip]'))) { const k = el.dataset.rmchip; S.cli[k] = k === 'saldo' ? false : ''; S.cli.page = 1; render(); return true; }
  if (q('[data-save-search]')) { askSaveName(); return true; }
  if ((el = q('[data-export-res]'))) { exportData(el.dataset.exportRes, sortRows(clientRows(Store.all())), 'pesquisa'); return true; }
  if ((el = q('[data-open]'))) { openProfile(el.dataset.open); return true; }
  if ((el = q('[data-preveal]'))) { const id = el.dataset.preveal; S.reveal.has(id) ? S.reveal.delete(id) : S.reveal.add(id); openProfile(id); return true; }
  return false;
}
function searchInput(t) {
  if (t.id === 'q') { S.cli.q = t.value; S.cli.page = 1; renderResults(); const k = $('.sbar kbd'); if (k) k.hidden = !!t.value; return true; }
  if (t.dataset.ci) { S.cli[t.dataset.ci] = t.value; S.cli.page = 1; renderResults(); return true; }
  return false;
}
function searchChange(t) {
  if (t.dataset.cf) { S.cli[t.dataset.cf] = t.type === 'checkbox' ? t.checked : t.value; S.cli.page = 1; renderResults(); return true; }
  if (t.id === 'sortSel') { const [s, d] = t.value.split(':'); if (d) { S.cli.sort = s; S.cli.dir = d; renderResults(); } return true; }
  return false;
}
