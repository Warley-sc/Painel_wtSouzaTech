/* ===== Orçamentos: lista, editor, aprovação ===== */
Object.assign(chipFor, { Rascunho: 'mute', Enviado: 'info', Aprovado: 'good', Recusado: 'bad', Expirado: 'warn' });
const OSTATUS = ['Rascunho', 'Enviado', 'Aprovado', 'Recusado'];
let E = null, EDIRTY = false; S.ofilter = 'Todos'; S.oq = '';
const orcStatus = o => { if ((o.status === 'Rascunho' || o.status === 'Enviado') && o.emissao && numOf(o.validadeDias)) { const v = iso(addDays(parse(o.emissao), numOf(o.validadeDias))); if (v < iso(today())) return 'Expirado'; } return o.status || 'Rascunho'; };
const orcRef = o => { const k = orcCalc(o); return k.opcoes.length ? k.opcoes[0].total : 0; };
const orcRange = o => { const k = orcCalc(o), t = k.opcoes.map(p => p.total); return !t.length ? brl(0) : t.length > 1 && t[0] !== t[1] ? `${brl(Math.min(...t))} a ${brl(Math.max(...t))}` : brl(t[0]); };

function pageOrcamentos(v) {
  const all = Store.orc.slice().sort((a, b) => (b.numero || '').localeCompare(a.numero || '')), st = o => orcStatus(o), tk = tokensOf(S.oq);
  const rows = all.filter(o => (S.ofilter === 'Todos' || st(o) === S.ofilter) && (!tk.length || tk.every(t => norm([o.numero, o.cliente?.nome, o.titulo].join(' ')).includes(t))));
  const cnt = k => all.filter(o => st(o) === k).length, sumOf = k => all.filter(o => st(o) === k).reduce((a, o) => a + orcRef(o), 0);
  const dec = cnt('Aprovado') + cnt('Recusado') + cnt('Expirado'), w = Store.canWrite;
  const kp = (l, val, s, cls = '') => `<div class="card kpi ${cls}"><div class="l">${l}</div><div class="v num">${val}</div><div class="s">${s}</div></div>`;
  v.innerHTML = `<section class="grid kpis">${kp('Em negociação', money(sumOf('Enviado'), brl0), `${cnt('Enviado')} enviado(s)`)}${kp('Aprovados', money(sumOf('Aprovado'), brl0), `${cnt('Aprovado')} orçamento(s)`)}${kp('Taxa de aprovação', dec ? pct(cnt('Aprovado') / dec) : '—', dec ? `${dec} decidido(s)` : 'ainda sem decisões')}${kp('Rascunhos', cnt('Rascunho'), 'ainda não enviados')}</section>
  <section class="card" style="margin-top:14px"><div class="sbar"><div class="field">${ic('search', 18)}<input class="in" id="oq" type="search" placeholder="Pesquisar por número, cliente ou projeto…" value="${esc(S.oq)}" autocomplete="off" aria-label="Pesquisar orçamentos"></div></div>
  <div class="fchips" style="margin-top:12px">${['Todos', ...OSTATUS, 'Expirado'].map(k => `<button class="fchip" data-ofilter="${k}" aria-pressed="${S.ofilter === k}">${k}${k === 'Todos' ? '' : ` · ${cnt(k)}`}</button>`).join('')}</div></section>
  <section class="card" style="margin-top:14px"><div class="ch"><h2>Orçamentos</h2><span class="hint">${int(rows.length)} de ${int(all.length)}</span></div>
  ${!all.length ? `<div class="empty"><h3>Nenhum orçamento ainda</h3><p>Crie uma proposta profissional em PDF para enviar ao seu cliente.</p>${w ? `<button class="btn primary" data-onew>${ic('plus', 16)} Novo orçamento</button>` : ''}</div>` : !rows.length ? `<div class="empty"><h3>Nada encontrado</h3><p>Tente outro filtro ou outra pesquisa.</p></div>` :
    `<div class="tablewrap"><table class="tbl stack"><thead><tr><th>Número</th><th>Cliente</th><th>Emissão</th><th class="r">Valor</th><th>Situação</th><th></th></tr></thead><tbody>${rows.map(o => `<tr><td class="first"><div class="cell-main"><button class="linkbtn" data-oopen="${esc(o.id)}">${esc(o.numero)}</button><small>${esc(o.titulo || 'Sem título')}</small></div></td><td data-l="Cliente">${esc(o.cliente?.nome || '—')}</td><td data-l="Emissão" class="num">${fdate(o.emissao)}</td><td data-l="Valor" class="r num">${money(orcRef(o), brl)}${orcCalc(o).opcoes.length > 1 ? `<br><small class="muted">${esc(orcRange(o))}</small>` : ''}</td><td data-l="Situação">${chip(st(o))}</td>
    <td class="acts-cell"><button class="ibtn" data-oopen="${esc(o.id)}" aria-label="Abrir ${esc(o.numero)}" title="Abrir">${ic(w ? 'edit' : 'doc')}</button><button class="ibtn" data-opdf="${esc(o.id)}" aria-label="Baixar PDF de ${esc(o.numero)}" title="Baixar PDF">${ic('download')}</button>${w ? `<button class="ibtn" data-odup="${esc(o.id)}" aria-label="Duplicar ${esc(o.numero)}" title="Duplicar">${ic('copy')}</button><button class="ibtn del" data-odel="${esc(o.id)}" aria-label="Excluir ${esc(o.numero)}" title="Excluir">${ic('trash')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`}</section>`;
}

/* ---- editor ---- */
const blankOrc = () => { const e = emp(); return { numero: nextNum('ORC', Store.orc), status: 'Rascunho', emissao: iso(today()), validadeDias: e.validadeDias, prazoDias: e.prazoDias, dataEntrada: iso(addDays(today(), 3)), titulo: '', descricao: '', clienteId: '', cliente: { nome: '', doc: '', email: '', whatsapp: '', cidade: '', uf: '', endereco: '' }, itens: [{ desc: '', qtd: '1', unit: '' }], desconto: '', dominio: { on: false, nome: '', provedor: '', plano: '', periodo: 12, valor: '', renov: '' }, hosp: { on: false, provedor: '', plano: '', periodo: 12, valor: '', renov: '' }, modo: 'ambos', entradaPct: e.entradaPct, forma: 'Pix', usarPix: true, incluso: e.incluso, naoIncluso: e.naoIncluso, condicoes: e.condicoes, obs: e.obs }; };
function openOrc(o) {
  if (o) { E = JSON.parse(JSON.stringify(o)); E.itens = (E.itens || []).map(i => ({ desc: i.desc, qtd: String(i.qtd ?? 1).replace('.', ','), unit: i.unit === '' || i.unit == null ? '' : String(i.unit).replace('.', ',') })); if (!E.itens.length) E.itens = [{ desc: '', qtd: '1', unit: '' }];
    ['desconto'].forEach(k => { if (typeof E[k] === 'number') E[k] = E[k] ? String(E[k]).replace('.', ',') : ''; }); ['dominio', 'hosp'].forEach(k => { E[k] = { on: false, nome: '', provedor: '', plano: '', periodo: 12, valor: '', renov: '', ...(E[k] || {}) }; if (typeof E[k].valor === 'number') E[k].valor = String(E[k].valor).replace('.', ','); }); }
  else E = blankOrc();
  EDIRTY = false; go('orcamento');
}
const gp = (o, path) => path.split('.').reduce((t, k) => t == null ? '' : t[k], o);
const setPath = (o, path, val) => { const k = path.split('.'); let t = o; for (let i = 0; i < k.length - 1; i++) t = t[k[i]]; t[k[k.length - 1]] = val; };
const oid = p => 'o_' + p.replace(/\./g, '_');
const oin = (label, p, { type = 'text', ph = '', cls = '', extra = '', ro = false } = {}) => `<div class="fld ${cls}"><label class="lab" for="${oid(p)}">${label}</label><input class="in ${type === 'money' || type === 'number' ? 'num' : ''}" id="${oid(p)}" data-o="${p}" ${type === 'money' ? 'inputmode="decimal"' : ''} type="${type === 'money' ? 'text' : type}" value="${esc(gp(E, p))}" placeholder="${esc(ph)}" ${extra} ${ro ? 'readonly' : ''}><div class="ferr" data-err="${oid(p)}"></div></div>`;
const osel = (label, p, arr, { cls = '', ph = '' } = {}) => `<div class="fld ${cls}"><label class="lab" for="${oid(p)}">${label}</label><select class="in" id="${oid(p)}" data-o="${p}">${ph ? `<option value="">${ph}</option>` : ''}${arr.map(a => { const [val, lab] = Array.isArray(a) ? a : [a, a]; return `<option value="${esc(val)}" ${String(gp(E, p)) === String(val) ? 'selected' : ''}>${esc(lab)}</option>`; }).join('')}</select></div>`;
const otxt = (label, p, rows = 4) => `<div class="fld full"><label class="lab" for="${oid(p)}">${label}</label><textarea class="in" id="${oid(p)}" data-o="${p}" rows="${rows}">${esc(gp(E, p))}</textarea></div>`;
const PERIODOS = [[1, '1 mês'], [3, '3 meses'], [6, '6 meses'], [12, '1 ano'], [24, '2 anos'], [36, '3 anos']];
function dhBlock(key, title, hasName) {
  const on = E[key].on;
  return `<section class="card"><div class="tog"><div><h2 style="margin:0">${title}</h2><span class="muted" style="font-size:13px">Tudo preenchido manualmente</span></div><label class="sw"><input type="checkbox" data-o="${key}.on" data-rerender aria-label="Incluir ${title}" ${on ? 'checked' : ''}><i></i></label></div>
  ${on ? `<div class="fgrid" style="margin-top:14px">${hasName ? oin('Endereço do domínio', key + '.nome', { ph: 'meusite.com.br', cls: 'full' }) : ''}${oin('Provedor', key + '.provedor', { ph: key === 'dominio' ? 'Ex.: Registro.br' : 'Ex.: Hostinger' })}${oin('Plano', key + '.plano', { ph: key === 'dominio' ? 'Opcional' : 'Ex.: Compartilhada' })}${osel('Período', key + '.periodo', PERIODOS)}${oin('Valor (R$)', key + '.valor', { type: 'money', ph: '0,00' })}${oin('Renovação em', key + '.renov', { type: 'date', cls: 'full' })}</div>` : ''}</section>`;
}
function itemRows() {
  return E.itens.map((it, i) => `<div class="irow"><div class="fld d"><label class="lab" for="o_itens_${i}_desc">Descrição</label><input class="in" id="o_itens_${i}_desc" data-o="itens.${i}.desc" value="${esc(it.desc)}" maxlength="200" placeholder="Ex.: Criação do site institucional"></div>
    <div class="fld"><label class="lab" for="o_itens_${i}_qtd">Qtd</label><input class="in num" id="o_itens_${i}_qtd" data-o="itens.${i}.qtd" inputmode="decimal" value="${esc(it.qtd)}"></div>
    <div class="fld"><label class="lab" for="o_itens_${i}_unit">Valor unit. (R$)</label><input class="in num" id="o_itens_${i}_unit" data-o="itens.${i}.unit" inputmode="decimal" placeholder="0,00" value="${esc(it.unit)}"></div>
    <div class="tt num" data-itot="${i}">${brl(orcCalc(E).itens[i]?.total || 0)}</div>
    <button class="ibtn del" type="button" data-oitemdel="${i}" aria-label="Remover item ${i + 1}" ${E.itens.length < 2 ? 'disabled' : ''}>${ic('trash')}</button></div>`).join('');
}
function pageOrcEditor(v) {
  if (!E) { go('orcamentos'); return; }
  const w = Store.canWrite, k = orcCalc(E), clientes = Store.rows.slice().sort((a, b) => a.nome.localeCompare(b.nome)), cl = E.cliente, ro = !w;
  v.innerHTML = `<div class="ogrid"><div class="omain">
  <section class="card"><div class="ch"><h2>Dados do orçamento</h2><span class="chip mute num">${esc(E.numero)}</span></div><div class="fgrid">
    ${oin('Título do projeto', 'titulo', { ph: 'Ex.: Site institucional + agendamento online', cls: 'full', extra: 'maxlength="120"' })}
    ${otxt('Descrição do projeto (opcional)', 'descricao', 3)}
    ${oin('Data de emissão', 'emissao', { type: 'date' })}${oin('Validade da proposta (dias)', 'validadeDias', { type: 'number', extra: 'min="1" max="120"' })}</div></section>
  <section class="card"><div class="ch"><h2>Cliente</h2></div><div class="fgrid">
    <div class="fld full"><label class="lab" for="o_cli_sel">Escolher um cliente já cadastrado</label><select class="in" id="o_cli_sel" data-ocli><option value="">Novo cliente (digitar abaixo)</option>${clientes.map(c => `<option value="${esc(c.id)}" ${E.clienteId === c.id ? 'selected' : ''}>${esc(c.nome)} · ${esc(c.cidade)}/${esc(c.uf)}</option>`).join('')}</select></div>
    ${oin('Nome completo ou razão social', 'cliente.nome', { cls: 'full', extra: 'maxlength="80"' })}${oin('CPF ou CNPJ', 'cliente.doc', { ph: 'Opcional no orçamento', extra: 'inputmode="numeric"' })}${oin('WhatsApp', 'cliente.whatsapp', { extra: 'inputmode="tel"', ph: '(00) 00000-0000' })}
    ${oin('E-mail', 'cliente.email', { type: 'email', cls: 'full', extra: 'maxlength="80"' })}${oin('Cidade', 'cliente.cidade', { extra: 'maxlength="60"' })}${osel('Estado', 'cliente.uf', UFS, { ph: 'Escolha' })}${oin('Endereço (opcional)', 'cliente.endereco', { cls: 'full', extra: 'maxlength="120"' })}</div></section>
  <section class="card"><div class="ch"><h2>Serviços</h2></div><div id="itens">${itemRows()}</div>
    <div class="row" style="justify-content:space-between;flex-wrap:wrap;margin-top:6px"><button class="btn sm" type="button" data-oitemadd ${ro ? 'disabled' : ''}>${ic('plus', 15)} Adicionar item</button>
    <div class="fld" style="width:200px"><label class="lab" for="o_desconto">Desconto (R$)</label><input class="in num" id="o_desconto" data-o="desconto" inputmode="decimal" placeholder="0,00" value="${esc(E.desconto)}"></div></div></section>
  ${dhBlock('dominio', 'Domínio', true)}${dhBlock('hosp', 'Hospedagem', false)}
  <section class="card"><div class="ch"><h2>Pagamento e entrega</h2></div><div class="fgrid">
    ${oin('Entrada (% do valor)', 'entradaPct', { type: 'number', extra: 'min="0" max="100" step="0.5"' })}${oin('Data de pagamento da entrada', 'dataEntrada', { type: 'date' })}
    ${oin('Prazo de entrega (dias após a entrada)', 'prazoDias', { type: 'number', extra: 'min="1" max="60"' })}<div class="fld"><span class="lab">Previsão de entrega</span><div class="in ro" id="oprev" style="display:flex;align-items:center">${k.entrega ? fdate(k.entrega) : '—'}</div></div>
    ${osel('Forma de pagamento', 'forma', PAGTOS)}<div class="fld" style="justify-content:end"><label class="chk"><input type="checkbox" data-o="usarPix" ${E.usarPix !== false ? 'checked' : ''}> Mostrar minha chave Pix no PDF</label></div>
    ${k.hasDH ? osel('O que mostrar ao cliente', 'modo', [['ambos', 'As duas opções: só serviço e com domínio + hospedagem'], ['pacote', 'Somente com domínio e hospedagem'], ['servico', 'Somente o serviço']], { cls: 'full' }) : ''}</div>
    <p class="muted" style="margin:10px 0 0;font-size:13px">O cliente vê apenas a entrada e o saldo a pagar na entrega. O parcelamento, se houver, você combina depois e registra em Cobranças.</p></section>
  <section class="card"><div class="ch"><h2>Textos do documento</h2><span class="hint">uma linha por item</span></div><div class="fgrid">${otxt('O que está incluso', 'incluso', 5)}${otxt('O que não está incluso', 'naoIncluso', 4)}${otxt('Condições', 'condicoes', 4)}${otxt('Observações', 'obs', 3)}</div></section>
  </div><aside class="oside"><section class="card" id="osum"></section></aside></div>`;
  updSummary();
}
function updSummary() {
  const box = $('#osum'); if (!box || !E) return; const k = orcCalc(E), w = Store.canWrite, st = orcStatus(E), approved = E.status === 'Aprovado', e = emp();
  k.itens.forEach((it, i) => { const t = $(`[data-itot="${i}"]`); if (t) t.textContent = brl(it.total); }); const pv = $('#oprev'); if (pv) pv.textContent = k.entrega ? fdate(k.entrega) : '—';
  const opt = p => `<div class="optbox"><div class="lab">${esc(p.titulo)}</div><div class="big num">${brl(p.total)}</div><div class="rw"><span>Entrada (${String(p.pct).replace('.', ',')}%)<small>${E.dataEntrada ? 'até ' + fdate(E.dataEntrada) : ''}</small></span><b class="num">${brl(p.entrada)}</b></div><div class="rw"><span>Saldo na entrega<small>${k.entrega ? fdate(k.entrega) : ''}</small></span><b class="num">${brl(p.saldo)}</b></div></div>`;
  const first = String(E.cliente.nome || '').split(' ')[0], wa = E.cliente.whatsapp ? waLink(E.cliente.whatsapp, `Olá${first ? ', ' + first : ''}! Tudo bem? Segue o orçamento ${E.numero}${E.titulo ? ' do projeto "' + E.titulo + '"' : ''}. Qualquer dúvida, estou à disposição.\n\n${empNome(e)}`) : '';
  box.innerHTML = `<div class="ch"><h2>Resumo</h2>${chip(st)}</div>
  <div class="row between" style="margin-bottom:10px"><span class="muted">Serviços${k.desc > 0 ? ' (com desconto)' : ''}</span><b class="num">${brl(k.serv)}</b></div>${k.hasDH ? `<div class="row between" style="margin-bottom:10px"><span class="muted">Domínio e hospedagem</span><b class="num">${brl(k.dh)}</b></div>` : ''}
  <div style="display:grid;gap:10px">${k.opcoes.map(opt).join('')}</div>
  <div class="fld" style="margin-top:14px"><label class="lab" for="o_status">Situação</label><select class="in" id="o_status" data-o="status" ${approved || !w ? 'disabled' : ''}>${OSTATUS.map(s => `<option ${E.status === s ? 'selected' : ''}>${s}</option>`).join('')}</select></div>
  <div class="acts-col" style="margin-top:14px"><button class="btn primary" type="button" data-osave ${w ? '' : 'disabled'}>${ic('check', 16)} Salvar orçamento</button>
    <button class="btn" type="button" data-odoc="${e.pdfPadrao === 'navegador' ? 'navegador' : 'direto'}">${ic(e.pdfPadrao === 'navegador' ? 'printer' : 'download', 16)} ${e.pdfPadrao === 'navegador' ? 'Imprimir / salvar PDF' : 'Baixar PDF'}</button>
    <button class="btn sm" type="button" data-odoc="${e.pdfPadrao === 'navegador' ? 'direto' : 'navegador'}">${e.pdfPadrao === 'navegador' ? 'Baixar arquivo PDF' : 'Imprimir pelo navegador'}</button>
    ${wa ? `<a class="btn sm" href="${esc(wa)}" target="_blank" rel="noopener">${ic('chat', 15)} Mensagem no WhatsApp</a>` : ''}
    ${w && !approved ? `<button class="btn" type="button" data-oapprove>${ic('check', 16)} Aprovar e gerar cobranças</button>` : ''}${approved ? `<div class="banner" style="margin:0">${ic('check', 16)}<span>Aprovado${E.aprovadoEm ? ' em ' + fdate(E.aprovadoEm) : ''}${E.opcaoAprovada ? ' · ' + (E.opcaoAprovada === 'pacote' ? 'com domínio e hospedagem' : 'somente o serviço') : ''}.</span></div>` : ''}
    <button class="btn sm" type="button" data-oback>Voltar para a lista</button></div>`;
}
function normOrc() {
  const o = JSON.parse(JSON.stringify(E)); o.itens = o.itens.filter(i => (i.desc || '').trim() || numOf(i.unit)).map(i => ({ desc: String(i.desc || '').trim(), qtd: numOf(i.qtd), unit: numOf(i.unit) }));
  o.desconto = numOf(o.desconto); ['dominio', 'hosp'].forEach(k => { o[k].valor = numOf(o[k].valor); o[k].periodo = Number(o[k].periodo) || 12; });
  ['validadeDias', 'prazoDias', 'entradaPct'].forEach(k => o[k] = numOf(o[k])); o.cliente.doc = onlyDigits(o.cliente.doc); o.cliente.whatsapp = onlyDigits(o.cliente.whatsapp); return o;
}
function validateOrc() {
  const e = {}, c = E.cliente, k = orcCalc(E);
  if ((c.nome || '').trim().length < 3) e.o_cliente_nome = 'Informe o nome do cliente.';
  const d = onlyDigits(c.doc); if (d && !(d.length === 11 ? cpfOk(d) : d.length === 14 ? cnpjOk(d) : false)) e.o_cliente_doc = 'CPF ou CNPJ inválido.';
  if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) e.o_cliente_email = 'E-mail inválido.';
  if (!parse(E.emissao)) e.o_emissao = 'Informe a data.'; if (!(numOf(E.validadeDias) >= 1)) e.o_validadeDias = 'Informe a validade.';
  if (!k.itens.some(i => i.desc.trim() && i.total > 0)) e.o_itens_0_desc = 'Inclua ao menos um serviço com valor.';
  if (!(numOf(E.entradaPct) >= 0 && numOf(E.entradaPct) <= 100)) e.o_entradaPct = 'Use de 0 a 100.';
  if (!parse(E.dataEntrada)) e.o_dataEntrada = 'Informe a data da entrada.'; if (!(numOf(E.prazoDias) >= 1 && numOf(E.prazoDias) <= 60)) e.o_prazoDias = 'Prazo de 1 a 60 dias.';
  ['dominio', 'hosp'].forEach(kk => { if (E[kk].on && !(numOf(E[kk].valor) >= 0)) e[`o_${kk}_valor`] = 'Valor inválido.'; });
  return e;
}
function showOrcErrors(er) {
  $$('#view .ferr').forEach(x => x.textContent = ''); $$('#view .in.err').forEach(x => x.classList.remove('err')); const ids = Object.keys(er);
  ids.forEach(id => { const m = $(`[data-err="${id}"]`), i = $('#' + id); if (m) m.textContent = er[id]; if (i) i.classList.add('err'); }); if (ids.length) { const f = $('#' + ids[0]); f?.focus(); f?.scrollIntoView({ block: 'center' }); toast('Confira os campos destacados.', 'err'); }
  return !ids.length;
}
async function saveOrc(silent) {
  if (!showOrcErrors(validateOrc())) return null; const o = normOrc(); if (!o.numero) o.numero = nextNum('ORC', Store.orc);
  const id = await guard(() => Store.put('orcamentos', o))(); if (!id) return null; E.id = id; EDIRTY = false; await Store.log(o.id ? 'Atualizou orçamento' : 'Salvou orçamento', o.numero); if (!silent) toast('Orçamento salvo.', 'ok'); return id;
}
async function askOption(k) {
  return new Promise(res => {
    const m = $('#modal'), sc = $('#scrim'); const ops = k.opcoes;
    m.innerHTML = `<form class="mbox" id="apForm"><h3>Aprovar orçamento</h3><p>Qual opção o cliente escolheu? Serão criadas as cobranças de entrada e de saldo e o cliente entra no seu cadastro.</p>${ops.map((p, i) => `<label class="optbox" style="display:flex;gap:10px;align-items:center;margin:8px 0;cursor:pointer"><input type="radio" name="op" value="${p.key}" ${i === 0 ? 'checked' : ''}><span><b>${esc(p.titulo)}</b><br><span class="num">${brl(p.total)}</span> · entrada ${brl(p.entrada)}</span></label>`).join('')}<div class="row" style="margin-top:12px"><button type="button" class="btn" data-a="n">Cancelar</button><button class="btn primary" type="submit">Aprovar</button></div></form>`;
    m.classList.add('on'); sc.classList.add('on'); sc.style.zIndex = 110;
    const done = v => { m.classList.remove('on'); sc.style.zIndex = ''; if (!$('#drawer').classList.contains('on')) sc.classList.remove('on'); res(v); };
    m.onclick = e => { if (e.target.closest('[data-a=n]') || e.target === m) done(null); }; $('#apForm').onsubmit = e => { e.preventDefault(); done($('input[name=op]:checked', m).value); };
  });
}
async function approveOrc() {
  if (!showOrcErrors(validateOrc())) return; const k = orcCalc(E); if (!k.opcoes.length) return;
  const key = k.opcoes.length > 1 ? await askOption(k) : k.opcoes[0].key; if (!key) return; const op = k.opcoes.find(p => p.key === key), c = E.cliente, d = onlyDigits(c.doc);
  let cli = E.clienteId ? Store.rows.find(r => r.id === E.clienteId) : (d ? Store.rows.find(r => r.cpf === d) : null);
  if (!cli) {
    if (d.length !== 11 || !cpfOk(d)) return toast('Para cadastrar o cliente, informe um CPF válido ou escolha um cliente já cadastrado.', 'err');
    if (!c.uf || !(c.cidade || '').trim()) return toast('Informe cidade e estado do cliente para cadastrá-lo.', 'err');
  } else if (!(await confirmBox({ title: 'Somar ao cliente existente?', text: `${cli.nome} já está cadastrado. O valor de ${brl(op.total)} será somado ao contrato dele e as cobranças serão ligadas a este cadastro.`, ok: 'Aprovar' }))) return;
  const id = await saveOrc(true); if (!id) return; const hostOn = E.hosp.on, domOn = E.dominio.on && key === 'pacote', hostIn = hostOn && key === 'pacote', now = iso(today());
  let cid = cli?.id;
  if (!cli) {
    const prov = E.dominio.provedor, hp = E.hosp.provedor;
    cid = await guard(() => Store.save({ nome: c.nome.trim(), cpf: d, email: c.email, whatsapp: c.whatsapp, uf: c.uf, cidade: c.cidade, servico: hostIn ? 'Site + Hospedagem' : 'Criação de Site', dominio: domOn ? E.dominio.nome : '', dominioMetodo: domOn ? (DOMINIOS.includes(prov) ? prov : 'Cliente já possuía') : 'Não se aplica', hospedagem: hostIn ? (HOSPEDAGENS.includes(hp) ? hp : 'Cliente já possuía') : 'Sem hospedagem', plano: hostIn && PLANOS.includes(E.hosp.plano) ? E.hosp.plano : 'Nenhum', pagamento: PAGTOS.includes(E.forma) ? E.forma : PAGTOS[0], valor: op.total, pago: 0, cadastro: now, prazoDias: numOf(E.prazoDias), inicio: now, termino: iso(addDays(today(), 365)), entregaEm: '', obs: 'Criado pelo orçamento ' + E.numero, domVenc: domOn ? E.dominio.renov : '', hospVenc: hostIn ? E.hosp.renov : '', domRenov: domOn ? numOf(E.dominio.valor) : 0, hospRenov: hostIn ? numOf(E.hosp.valor) : 0 }))();
    if (!cid) return;
  } else { await guard(() => Store.patch(cid, { valor: sum2(cli.valor + op.total), entregaEm: '', prazoDias: numOf(E.prazoDias), ...(domOn ? { domVenc: E.dominio.renov || cli.domVenc || '', domRenov: numOf(E.dominio.valor) } : {}), ...(hostIn ? { hospVenc: E.hosp.renov || cli.hospVenc || '', hospRenov: numOf(E.hosp.valor) } : {}) }, 'Somou orçamento ' + E.numero, cli.nome))(); }
  const mk = (tipo, valor, venc, desc) => ({ clienteId: cid, clienteNome: c.nome.trim(), orcId: id, orcNumero: E.numero, tipo, descricao: desc, valor, venc, pago: false, pagoEm: '', forma: '', reciboNum: '' });
  const rows = []; if (op.entrada > 0) rows.push(mk('Entrada', op.entrada, E.dataEntrada, `Entrada (${String(op.pct).replace('.', ',')}%) · ${E.numero}`)); if (op.saldo > 0) rows.push(mk('Saldo', op.saldo, k.entrega, `Saldo na entrega · ${E.numero}`));
  for (const r of rows) await guard(() => Store.put('cobrancas', r))();
  const now2 = iso(today()); E.status = 'Aprovado'; E.aprovadoEm = now2; E.opcaoAprovada = key; E.clienteId = cid;
  await guard(() => Store.put('orcamentos', { ...normOrc(), id, status: 'Aprovado', aprovadoEm: now2, opcaoAprovada: key, clienteId: cid, totalAprovado: op.total }))(); await Store.log('Aprovou orçamento', E.numero);
  toast('Orçamento aprovado. Cobranças criadas.', 'ok'); render();
}
function docFromEditor(how) { if (!E) return; const er = validateOrc(); if (er.o_cliente_nome || er.o_itens_0_desc) { showOrcErrors(er); return; } docAction(budgetModel(normOrc(), emp()), how); }
async function dupOrc(o) { const c = JSON.parse(JSON.stringify(o)); delete c.id; delete c.aprovadoEm; delete c.opcaoAprovada; delete c.totalAprovado; c.numero = nextNum('ORC', Store.orc); c.status = 'Rascunho'; c.emissao = iso(today()); const id = await guard(() => Store.put('orcamentos', c))(); if (id) { toast('Orçamento duplicado como ' + c.numero + '.', 'ok'); } }
async function delOrc(o) {
  if (!(await confirmBox({ title: 'Excluir orçamento?', text: `${o.numero} será removido. ${o.status === 'Aprovado' ? 'O cliente e as cobranças já criados não são apagados.' : ''}`, ok: 'Excluir', danger: true }))) return;
  if (await guard(() => Store.del('orcamentos', o.id))() !== null) { await Store.log('Excluiu orçamento', o.numero); toast('Orçamento excluído.', 'ok'); }
}
const orcById = id => Store.orc.find(o => o.id === id);
HOOK.click.push(t => {
  const q = s => t.closest(s); let el;
  if (q('[data-onew]')) { if (!Store.canWrite) { toast('Você precisa de permissão de edição.', 'err'); return true; } openOrc(null); return true; }
  if ((el = q('[data-oopen]'))) { const o = orcById(el.dataset.oopen); if (o) openOrc(o); return true; }
  if ((el = q('[data-ofilter]'))) { S.ofilter = el.dataset.ofilter; render(); return true; }
  if ((el = q('[data-opdf]'))) { const o = orcById(el.dataset.opdf); if (o) docAction(budgetModel(o, emp())); return true; }
  if ((el = q('[data-odup]'))) { const o = orcById(el.dataset.odup); if (o) dupOrc(o); return true; }
  if ((el = q('[data-odel]'))) { const o = orcById(el.dataset.odel); if (o) delOrc(o); return true; }
  if (q('[data-oitemadd]')) { E.itens.push({ desc: '', qtd: '1', unit: '' }); EDIRTY = true; render(); setTimeout(() => $(`#o_itens_${E.itens.length - 1}_desc`)?.focus(), 30); return true; }
  if ((el = q('[data-oitemdel]'))) { E.itens.splice(+el.dataset.oitemdel, 1); EDIRTY = true; render(); return true; }
  if (q('[data-osave]')) { saveOrc(); return true; }
  if ((el = q('[data-odoc]'))) { docFromEditor(el.dataset.odoc); return true; }
  if (q('[data-oapprove]')) { approveOrc(); return true; }
  if (q('[data-oback]')) { go('orcamentos'); return true; }
  return false;
});
HOOK.change.push(t => {
  if (t.dataset.ocli !== undefined && E) {
    const c = Store.rows.find(r => r.id === t.value); E.clienteId = c ? c.id : ''; if (c) E.cliente = { nome: c.nome, doc: cpfFmt(c.cpf), email: c.email, whatsapp: foneFmt(c.whatsapp), cidade: c.cidade, uf: c.uf, endereco: E.cliente.endereco || '' }; EDIRTY = true; render(); return true;
  }
  if (t.dataset.o !== undefined && E && S.page === 'orcamento') {
    if (t.type !== 'checkbox' && t.tagName !== 'SELECT' && !t.dataset.rerender) return true; /* o evento input já atualizou; recriar o resumo aqui engoliria o clique do botão */
    const val = t.type === 'checkbox' ? t.checked : t.value; setPath(E, t.dataset.o, val); EDIRTY = true;
    if ('rerender' in t.dataset || t.dataset.o === 'modo') render(); else updSummary(); return true;
  }
  return false;
});
HOOK.input.push(t => {
  if (t.id === 'oq') { S.oq = t.value; render(); return true; }
  if (t.dataset.o !== undefined && E && S.page === 'orcamento' && t.type !== 'checkbox' && t.tagName !== 'SELECT') {
    let v = t.value; const p = t.dataset.o;
    if (p === 'cliente.doc') { const dg = onlyDigits(v); v = dg.length > 11 ? cnpjFmt(dg) : cpfFmt(dg); t.value = v; } else if (p === 'cliente.whatsapp') { v = foneFmt(v); t.value = v; }
    setPath(E, p, v); EDIRTY = true; if (p === 'cliente.nome') E.clienteId = E.clienteId; updSummary(); return true;
  }
  return false;
});
