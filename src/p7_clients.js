/* ===== Clientes: tabela, cadastro/edição (gaveta), exclusão, prazos e financeiro ===== */
S.reveal = new Set();
const PER = 10;
const showCpf = c => (S.priv && !S.reveal.has(c.id)) ? cpfMask(c.cpf) : cpfFmt(c.cpf);
const showFone = c => (S.priv && !S.reveal.has(c.id)) ? foneMask(c.whatsapp) : foneFmt(c.whatsapp);
const showMail = c => (S.priv && !S.reveal.has(c.id)) ? mailMask(c.email) : (c.email || '—');
const guard = fn => async (...a) => { try { return await fn(...a); } catch (e) { toast(e?.code === 'quota_exceeded' ? 'O limite de armazenamento foi atingido. Remova clientes antigos.' : e?.code === 'resource_exhausted' ? 'Muitas ações seguidas. Aguarde alguns segundos.' : 'Não foi possível salvar. Você precisa ter permissão de edição.', 'err'); console.error(e); return null; } };

/* ---- formulário em gaveta ---- */
const FORM_EMPTY = () => ({ nome: '', cpf: '', email: '', whatsapp: '', uf: '', cidade: '', servico: SERVICOS[0], dominio: '', dominioMetodo: DOMINIOS[0], hospedagem: HOSPEDAGENS[0], plano: PLANOS[0], pagamento: PAGTOS[0], valor: '', pago: '0', cadastro: iso(today()), prazoDias: 30, inicio: iso(today()), termino: iso(addDays(today(), 365)), entregaEm: '', obs: '', domVenc: '', hospVenc: '', domRenov: '', hospRenov: '' });
let formCur = null, formDirty = false;
const sel = (id, arr, cur, ph) => `<select class="in" id="${id}">${ph ? `<option value="">${ph}</option>` : ''}${arr.map(o => `<option ${o === cur ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
const fld = (label, inner, id, cls = '') => `<div class="fld ${cls}"><label class="lab" for="${id}">${label}</label>${inner}<div class="ferr" data-err="${id}"></div></div>`;
function openForm(c) {
  if (!Store.canWrite) return toast('Você precisa de permissão de edição para cadastrar ou alterar clientes.', 'err');
  formCur = c ? { ...c } : null; formDirty = false; S.profileId = null;
  const d = c ? { ...c, valor: String(c.valor).replace('.', ','), pago: String(c.pago).replace('.', ','), domRenov: c.domRenov ? String(c.domRenov).replace('.', ',') : '', hospRenov: c.hospRenov ? String(c.hospRenov).replace('.', ',') : '', cpf: cpfFmt(c.cpf), whatsapp: foneFmt(c.whatsapp) } : FORM_EMPTY();
  const dr = $('#drawer');
  dr.innerHTML = `<header><h2 id="drTitle">${c ? 'Editar cliente' : 'Novo cliente'}</h2><button class="ibtn" data-close aria-label="Fechar">${ic('x')}</button></header>
  <form class="body" id="cform" novalidate autocomplete="off">
    <fieldset class="fs"><legend>Identificação</legend><div class="fgrid">
      ${fld('Nome completo *', `<input class="in" id="f_nome" value="${esc(d.nome)}" maxlength="80">`, 'f_nome', 'full')}
      ${fld('CPF *', `<input class="in num" id="f_cpf" inputmode="numeric" placeholder="000.000.000-00" value="${esc(d.cpf)}">`, 'f_cpf')}
      ${fld('WhatsApp', `<input class="in num" id="f_zap" inputmode="tel" placeholder="(00) 00000-0000" value="${esc(d.whatsapp)}">`, 'f_zap')}
      ${fld('E-mail', `<input class="in" id="f_email" type="email" value="${esc(d.email)}" maxlength="80">`, 'f_email', 'full')}
    </div></fieldset>
    <fieldset class="fs"><legend>Localização</legend><div class="fgrid">
      ${fld('Estado *', sel('f_uf', UFS, d.uf, 'Escolha'), 'f_uf')}
      ${fld('Cidade *', `<input class="in" id="f_cidade" list="citylist" value="${esc(d.cidade)}" maxlength="60"><datalist id="citylist">${citiesOf(d.uf).map(n => `<option value="${esc(n)}">`).join('')}</datalist>`, 'f_cidade')}
    </div></fieldset>
    <fieldset class="fs"><legend>Serviço, domínio e hospedagem</legend><div class="fgrid">
      ${fld('Serviço contratado *', sel('f_serv', SERVICOS, d.servico), 'f_serv', 'full')}
      ${fld('Domínio (endereço do site)', `<input class="in" id="f_dom" placeholder="meusite.com.br" value="${esc(d.dominio)}" maxlength="80">`, 'f_dom', 'full')}
      ${fld('Como o domínio foi contratado', sel('f_dm', DOMINIOS, d.dominioMetodo), 'f_dm')}
      ${fld('Provedor de hospedagem', sel('f_host', HOSPEDAGENS, d.hospedagem), 'f_host')}
      ${fld('Plano de hospedagem', sel('f_plano', PLANOS, d.plano), 'f_plano')}
      ${fld('Forma de pagamento', sel('f_pg', PAGTOS, d.pagamento), 'f_pg')}
    </div></fieldset>
    <fieldset class="fs"><legend>Financeiro</legend><div class="fgrid">
      ${fld('Valor do contrato (R$) *', `<input class="in num" id="f_valor" inputmode="decimal" placeholder="0,00" value="${esc(d.valor)}">`, 'f_valor')}
      ${fld('Valor já pago (R$)', `<input class="in num" id="f_pago" inputmode="decimal" placeholder="0,00" value="${esc(d.pago)}">`, 'f_pago')}
    </div></fieldset>
    <fieldset class="fs"><legend>Contrato e prazo de entrega</legend><div class="fgrid">
      ${fld('Data do cadastro *', `<input class="in" id="f_cad" type="date" value="${esc(d.cadastro)}">`, 'f_cad')}
      ${fld('Prazo de entrega (1 a 60 dias) *', `<input class="in num" id="f_prazo" type="number" min="1" max="60" value="${esc(d.prazoDias)}">`, 'f_prazo')}
      ${fld('Início do contrato', `<input class="in" id="f_ini" type="date" value="${esc(d.inicio)}">`, 'f_ini')}
      ${fld('Término do contrato', `<input class="in" id="f_fim" type="date" value="${esc(d.termino)}">`, 'f_fim')}
      ${fld('Entregue em (deixe vazio se ainda não entregou)', `<input class="in" id="f_ent" type="date" value="${esc(d.entregaEm)}">`, 'f_ent', 'full')}
      <div class="full banner" id="limInfo" style="margin:0"></div>
    </div></fieldset>
    <fieldset class="fs"><legend>Renovações de domínio e hospedagem</legend><div class="fgrid">
      ${fld('Domínio vence em', `<input class="in" id="f_dv" type="date" value="${esc(d.domVenc)}">`, 'f_dv')}
      ${fld('Valor da renovação do domínio (R$)', `<input class="in num" id="f_dr" inputmode="decimal" placeholder="0,00" value="${esc(d.domRenov)}">`, 'f_dr')}
      ${fld('Hospedagem vence em', `<input class="in" id="f_hv" type="date" value="${esc(d.hospVenc)}">`, 'f_hv')}
      ${fld('Valor da renovação da hospedagem (R$)', `<input class="in num" id="f_hr" inputmode="decimal" placeholder="0,00" value="${esc(d.hospRenov)}">`, 'f_hr')}
    </div></fieldset>
    <fieldset class="fs"><legend>Observações</legend>${fld('Anotações internas', `<textarea class="in" id="f_obs" maxlength="500">${esc(d.obs)}</textarea>`, 'f_obs')}</fieldset>
  </form>
  <footer><button class="btn" data-close type="button">Cancelar</button><button class="btn primary" id="saveBtn" type="button">${ic('check', 16)} Salvar</button></footer>`;
  dr.classList.add('on'); $('#scrim').classList.add('on'); updLim();
  setTimeout(() => $('#f_nome').focus(), 120);
}
function updLim() {
  const c = parse($('#f_cad')?.value), p = Number($('#f_prazo')?.value), b = $('#limInfo'); if (!b) return;
  b.className = 'full banner' + (p > 60 || p < 1 ? ' bad' : ''); b.innerHTML = c && p >= 1 && p <= 60 ? `${ic('clock', 16)}<span>Data limite de entrega: <b>${fdate(iso(addDays(c, p)))}</b></span>` : `${ic('clock', 16)}<span>Informe o cadastro e um prazo de 1 a 60 dias.</span>`;
}
function readForm() {
  const g = id => $('#' + id).value;
  return { nome: g('f_nome'), cpf: g('f_cpf'), whatsapp: g('f_zap'), email: g('f_email'), uf: g('f_uf'), cidade: g('f_cidade'), servico: g('f_serv'), dominio: g('f_dom'), dominioMetodo: g('f_dm'), hospedagem: g('f_host'), plano: g('f_plano'), pagamento: g('f_pg'), valor: parseMoney(g('f_valor')), pago: g('f_pago').trim() ? parseMoney(g('f_pago')) : 0, cadastro: g('f_cad'), prazoDias: Number(g('f_prazo')), inicio: g('f_ini'), termino: g('f_fim'), entregaEm: g('f_ent'), obs: g('f_obs'), domVenc: g('f_dv'), hospVenc: g('f_hv'), domRenov: g('f_dr').trim() ? parseMoney(g('f_dr')) : 0, hospRenov: g('f_hr').trim() ? parseMoney(g('f_hr')) : 0 };
}
function validate(d) {
  const e = {}; if (d.nome.trim().length < 3) e.f_nome = 'Informe o nome completo.';
  if (!cpfOk(d.cpf)) e.f_cpf = 'CPF inválido. Confira os 11 dígitos.';
  else if (Store.rows.some(r => r.cpf === onlyDigits(d.cpf) && r.id !== formCur?.id)) e.f_cpf = 'Já existe um cliente com este CPF.';
  if (d.whatsapp && onlyDigits(d.whatsapp).length < 10) e.f_zap = 'Telefone incompleto.';
  if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) e.f_email = 'E-mail inválido.';
  if (!d.uf) e.f_uf = 'Escolha o estado.'; if (!d.cidade.trim()) e.f_cidade = 'Informe a cidade.';
  if (!(d.valor >= 0) || isNaN(d.valor)) e.f_valor = 'Informe o valor do contrato.';
  if (isNaN(d.pago) || d.pago < 0) e.f_pago = 'Valor pago inválido.'; else if (d.pago > d.valor) e.f_pago = 'O valor pago não pode passar do contrato.';
  if (!parse(d.cadastro)) e.f_cad = 'Informe a data do cadastro.';
  if (!(d.prazoDias >= 1 && d.prazoDias <= 60)) e.f_prazo = 'O prazo deve ser de 1 a 60 dias.';
  if (d.inicio && d.termino && d.termino < d.inicio) e.f_fim = 'O término vem antes do início.';
  if (isNaN(d.domRenov) || d.domRenov < 0) e.f_dr = 'Valor inválido.'; if (isNaN(d.hospRenov) || d.hospRenov < 0) e.f_hr = 'Valor inválido.';
  if (d.entregaEm && d.cadastro && d.entregaEm < d.cadastro) e.f_ent = 'A entrega não pode ser antes do cadastro.';
  return e;
}
async function submitForm() {
  const d = readForm(), errs = validate(d);
  $$('.ferr', $('#drawer')).forEach(x => x.textContent = ''); $$('.in.err', $('#drawer')).forEach(x => x.classList.remove('err'));
  const ids = Object.keys(errs);
  if (ids.length) { ids.forEach(k => { $(`[data-err=${k}]`).textContent = errs[k]; $('#' + k).classList.add('err'); }); $('#' + ids[0]).focus(); return; }
  const btn = $('#saveBtn'); btn.disabled = true;
  const id = await guard(() => Store.save({ ...d, id: formCur?.id, criadoEm: formCur?.criadoEm, exemplo: formCur?.exemplo }))();
  btn.disabled = false; if (!id) return;
  formDirty = false; closeDrawer(true); toast(formCur ? 'Cliente atualizado.' : 'Cliente cadastrado.', 'ok');
}
async function closeDrawer(force) {
  if (!force && formDirty && !(await confirmBox({ title: 'Descartar alterações?', text: 'As mudanças feitas neste cadastro ainda não foram salvas.', ok: 'Descartar', danger: true }))) return;
  $('#drawer').classList.remove('on'); $('#scrim').classList.remove('on'); formDirty = false; S.profileId = null;
}
async function removeClient(c) {
  if (!(await confirmBox({ title: 'Remover cliente?', text: `${c.nome} será removido definitivamente, junto com o histórico de valores. Esta ação não pode ser desfeita.`, ok: 'Remover', danger: true }))) return;
  if (await guard(() => Store.remove(c))() !== null) toast('Cliente removido.', 'ok');
}
function askAmount(c) {
  return new Promise(res => {
    const m = $('#modal'), sc = $('#scrim'); m.innerHTML = `<form class="mbox" id="amtForm"><h3>Registrar pagamento</h3><p>${esc(c.nome)} · falta receber <b class="num">${esc(brl(c.areceber))}</b></p><label class="lab" for="amt">Valor recebido (R$)</label><input class="in num" id="amt" inputmode="decimal" value="${esc(String(c.areceber.toFixed(2)).replace('.', ','))}" style="margin:6px 0 4px"><div class="ferr" id="amtErr" style="margin-bottom:12px"></div><div class="row"><button type="button" class="btn" data-a="n">Cancelar</button><button class="btn primary" type="submit">Registrar</button></div></form>`;
    m.classList.add('on'); sc.classList.add('on'); sc.style.zIndex = 110; $('#amt').select();
    const done = v => { m.classList.remove('on'); sc.style.zIndex = ''; if (!$('#drawer').classList.contains('on')) sc.classList.remove('on'); res(v); };
    m.onclick = e => { if (e.target.closest('[data-a=n]') || e.target === m) done(null); };
    $('#amtForm').onsubmit = e => { e.preventDefault(); const v = parseMoney($('#amt').value); if (!(v > 0)) { $('#amtErr').textContent = 'Informe um valor maior que zero.'; return; } if (v > c.areceber + 0.001) { $('#amtErr').textContent = 'O valor passa do que falta receber.'; return; } done(v); };
  });
}
const payClientOld = async c => { const v = await askAmount(c); if (v === null) return; if (await guard(() => Store.patch(c.id, { pago: Math.min(c.valor, Math.round((c.pago + v) * 100) / 100) }, 'Registrou pagamento', c.nome))() !== null) toast('Pagamento registrado.', 'ok'); };
const markDelivered = async c => { if (await guard(() => Store.patch(c.id, { entregaEm: iso(today()) }, 'Marcou como entregue', c.nome))() !== null) toast('Entrega registrada.', 'ok'); };

/* ---- Prazos ---- */
function pagePrazos(v, all) {
  const open = all.filter(c => !c.entregaEm && c.limite).sort((a, b) => a.limite.localeCompare(b.limite)), w = Store.canWrite;
  const done = all.filter(c => c.entregaEm).sort((a, b) => b.entregaEm.localeCompare(a.entregaEm));
  const late = open.filter(c => c.ent_st === 'Atrasado'), soon = open.filter(c => c.ent_st === 'Vence em breve'), ok = open.filter(c => c.ent_st === 'No prazo');
  const onTime = done.length ? done.filter(c => c.ent_st === 'Entregue').length / done.length : 0;
  const item = c => `<div class="item"><div class="t"><b>${esc(c.nome)}</b>${chip(c.ent_st)}</div><small>${esc(c.servico)} · ${esc(c.cidade)}/${esc(c.uf)}</small><div class="row between" style="flex-wrap:wrap"><small class="num">Limite ${fdate(c.limite)}${c.entregaEm ? ' · entregue ' + fdate(c.entregaEm) : c.dias !== null ? ' · ' + (c.dias < 0 ? Math.abs(c.dias) + ' dia(s) de atraso' : c.dias === 0 ? 'vence hoje' : 'faltam ' + c.dias + ' dia(s)') : ''}</small>${w ? `<span class="row"><button class="btn sm" data-edit="${esc(c.id)}">Editar</button>${c.entregaEm ? '' : `<button class="btn sm primary" data-deliver="${esc(c.id)}">${ic('check', 14)} Entregue</button>`}</span>` : ''}</div></div>`;
  const col = (t, list, cls, empty) => `<section class="card col"><h2>${t}<span class="chip ${cls}">${list.length}</span></h2>${list.slice(0, 40).map(item).join('') || `<p class="muted" style="margin:12px 0 0">${empty}</p>`}${list.length > 40 ? `<p class="muted" style="margin:10px 0 0">Mostrando 40 de ${list.length}.</p>` : ''}</section>`;
  if (!all.length) { v.innerHTML = emptyState(); return; }
  v.innerHTML = `<section class="grid kpis"><div class="card kpi ${late.length ? 'alert' : ''}"><div class="l">Atrasadas</div><div class="v num">${late.length}</div><div class="s">passaram da data limite</div></div><div class="card kpi"><div class="l">Vencem em 7 dias</div><div class="v num">${soon.length}</div><div class="s">exigem atenção</div></div><div class="card kpi"><div class="l">No prazo</div><div class="v num">${ok.length}</div><div class="s">mais de 7 dias de folga</div></div><div class="card kpi"><div class="l">Entregues no prazo</div><div class="v num">${pct(onTime)}</div><div class="s">${done.length} entrega(s) concluída(s)</div></div></section>
  <div class="board" style="margin-top:14px">${col('Atrasadas', late, 'bad', 'Nenhuma entrega atrasada.')}${col('Vencem em 7 dias', soon, 'info', 'Nada vencendo esta semana.')}${col('No prazo', ok, 'mute', 'Nenhuma entrega pendente com folga.')}${col('Entregues recentemente', done.slice(0, 12), 'good', 'Nenhuma entrega registrada ainda.')}</div>`;
}

/* ---- Financeiro ---- */
function pageFinanceiro(v, all) {
  if (!all.length) { v.innerHTML = emptyState(); return; }
  const k = kpi(all), pend = all.filter(c => c.areceber > 0).sort((a, b) => b.areceber - a.areceber), w = Store.canWrite;
  const venc = all.filter(c => c.ctr_st === 'Vence em 30 dias').length;
  v.innerHTML = `<section class="grid kpis"><div class="card kpi"><div class="l">Contratado</div><div class="v num">${money(k.ctr, brl0)}</div><div class="s">${int(k.n)} contrato(s)</div></div><div class="card kpi"><div class="l">Recebido</div><div class="v num">${money(k.rec, brl0)}</div><div class="s">${pct(k.pct)} do contratado</div></div><div class="card kpi ${k.arec ? 'alert' : ''}"><div class="l">A receber</div><div class="v num">${money(k.arec, brl0)}</div><div class="s">${int(k.saldo)} cliente(s) com saldo</div></div><div class="card kpi"><div class="l">Contratos a vencer</div><div class="v num">${venc}</div><div class="s">terminam em até 30 dias</div></div></section>
  <section class="card" style="margin-top:14px"><div class="ch"><h2>Saldos em aberto</h2><span class="hint">do maior para o menor</span></div>${pend.length ? `<div class="tablewrap"><table class="tbl stack"><thead><tr><th>Cliente</th><th>Serviço</th><th class="r">Contrato</th><th class="r">Pago</th><th class="r">A receber</th><th>Situação</th><th></th></tr></thead><tbody>${pend.slice(0, 60).map(c => `<tr><td class="first"><div class="cell-main"><b>${esc(c.nome)}</b><small>${esc(c.pagamento)} · ${esc(c.cidade)}/${esc(c.uf)}</small></div></td><td data-l="Serviço">${esc(c.servico)}</td><td class="r num" data-l="Contrato">${money(c.valor)}</td><td class="r num" data-l="Pago">${money(c.pago)}</td><td class="r num" data-l="A receber"><b>${money(c.areceber)}</b></td><td data-l="Situação">${chip(c.pg_st)}</td><td class="acts-cell">${w ? `<button class="btn sm" data-pay="${esc(c.id)}">${ic('cash', 15)} Registrar pagamento</button>` : ''}</td></tr>`).join('')}</tbody></table></div>${pend.length > 60 ? `<p class="muted" style="margin:10px 0 0">Mostrando 60 de ${pend.length}.</p>` : ''}` : `<div class="empty"><h3>Tudo recebido</h3><p>Nenhum cliente com saldo em aberto.</p></div>`}</section>`;
}
