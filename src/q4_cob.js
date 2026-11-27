/* ===== Cobranças, recibos e renovações ===== */
Object.assign(chipFor, { Pago: 'good', Vencida: 'bad', 'A vencer': 'mute', Vencido: 'bad', 'Vence em 60 dias': 'info', 'Em dia': 'good' });
S.cfilter = 'Em aberto'; S.cq = ''; S.rfilter = 'Todos';
const fmtMoneyIn = n => n === '' || n == null || isNaN(n) ? '' : String(Number(n).toFixed(2)).replace('.', ',');

/* ---- janela de formulário reutilizável ---- */
function formModal({ title, text = '', fields, ok = 'Salvar' }) {
  return new Promise(res => {
    const m = $('#modal'), sc = $('#scrim');
    const inp = f => f.type === 'select' ? `<select class="in" id="fm_${f.id}">${f.options.map(o => { const [v, l] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(f.value) === String(v) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}</select>` : f.type === 'checkbox' ? `<label class="chk"><input type="checkbox" id="fm_${f.id}" ${f.value ? 'checked' : ''}> ${esc(f.label)}</label>` : `<input class="in ${f.type === 'money' || f.type === 'number' ? 'num' : ''}" id="fm_${f.id}" type="${f.type === 'money' ? 'text' : f.type || 'text'}" ${f.type === 'money' ? 'inputmode="decimal"' : ''} value="${esc(f.value ?? '')}" placeholder="${esc(f.ph || '')}" ${f.min != null ? `min="${f.min}"` : ''} ${f.max != null ? `max="${f.max}"` : ''}>`;
    m.innerHTML = `<form class="mbox" id="fmForm" novalidate style="text-align:left"><h3>${esc(title)}</h3>${text ? `<p>${text}</p>` : ''}<div style="display:grid;gap:10px;margin:10px 0 6px">${fields.map(f => f.type === 'checkbox' ? inp(f) : `<div class="fld"><label class="lab" for="fm_${f.id}">${esc(f.label)}</label>${inp(f)}</div>`).join('')}</div><div class="ferr" id="fmErr" style="margin-bottom:10px"></div><div class="row"><button type="button" class="btn" data-a="n">Cancelar</button><button class="btn primary" type="submit">${esc(ok)}</button></div></form>`;
    m.classList.add('on'); sc.classList.add('on'); sc.style.zIndex = 110; setTimeout(() => $('#fmForm input,#fmForm select')?.focus(), 40);
    const done = v => { m.classList.remove('on'); sc.style.zIndex = ''; if (!$('#drawer').classList.contains('on')) sc.classList.remove('on'); res(v); };
    m.onclick = e => { if (e.target.closest('[data-a=n]') || e.target === m) done(null); };
    $('#fmForm').onsubmit = e => {
      e.preventDefault(); const out = {};
      for (const f of fields) { const el = $('#fm_' + f.id); let v = f.type === 'checkbox' ? el.checked : el.value.trim(); if (f.type === 'money') v = v === '' ? NaN : parseMoney(v); if (f.type === 'number') v = Number(v);
        const msg = f.check ? f.check(v, out) : ''; if (msg) { $('#fmErr').textContent = msg; el.focus(); return; } out[f.id] = v; }
      done(out);
    };
  });
}

/* ---- cobranças ---- */
const cobSt = c => c.pago ? 'Pago' : !c.venc ? 'A vencer' : c.venc < iso(today()) ? 'Vencida' : c.venc <= iso(addDays(today(), 7)) ? 'Vence em breve' : 'A vencer';
const cliOf = c => Store.rows.find(r => r.id === c.clienteId);
const cobNome = c => cliOf(c)?.nome || c.clienteNome || 'Cliente';
function pageCobrancas(v) {
  const all = Store.cob.slice(), w = Store.canWrite, tk = tokensOf(S.cq), t0 = iso(today()), mes = t0.slice(0, 7);
  const open = all.filter(c => !c.pago), late = open.filter(c => cobSt(c) === 'Vencida'), soon = open.filter(c => c.venc >= t0 && c.venc <= iso(addDays(today(), 7))), rec = all.filter(c => c.pago && (c.pagoEm || '').startsWith(mes));
  const S$ = l => l.reduce((a, c) => a + (Number(c.valor) || 0), 0);
  const rows = all.filter(c => (S.cfilter === 'Todas' || (S.cfilter === 'Em aberto' && !c.pago) || (S.cfilter === 'Vencidas' && cobSt(c) === 'Vencida') || (S.cfilter === 'Pagas' && c.pago)) && (!tk.length || tk.every(t => norm(cobNome(c) + ' ' + c.descricao).includes(t))))
    .sort((a, b) => c_sort(a, b));
  function c_sort(a, b) { return S.cfilter === 'Pagas' ? (b.pagoEm || '').localeCompare(a.pagoEm || '') : (a.venc || '9').localeCompare(b.venc || '9'); }
  const kp = (l, val, s, cls = '') => `<div class="card kpi ${cls}"><div class="l">${l}</div><div class="v num">${val}</div><div class="s">${s}</div></div>`;
  v.innerHTML = `<section class="grid kpis">${kp('Em aberto', money(S$(open), brl0), `${open.length} cobrança(s)`)}${kp('Vencidas', money(S$(late), brl0), `${late.length} cobrança(s)`, late.length ? 'alert' : '')}${kp('Vencem em 7 dias', money(S$(soon), brl0), `${soon.length} cobrança(s)`)}${kp('Recebido no mês', money(S$(rec), brl0), `${rec.length} pagamento(s)`)}</section>
  <section class="card" style="margin-top:14px"><div class="sbar"><div class="field">${ic('search', 18)}<input class="in" id="cq" type="search" placeholder="Pesquisar por cliente ou descrição…" value="${esc(S.cq)}" autocomplete="off" aria-label="Pesquisar cobranças"></div></div>
  <div class="fchips" style="margin-top:12px">${['Em aberto', 'Vencidas', 'Pagas', 'Todas'].map(k => `<button class="fchip" data-cfilter="${k}" aria-pressed="${S.cfilter === k}">${k}</button>`).join('')}</div></section>
  <section class="card" style="margin-top:14px"><div class="ch"><h2>Cobranças</h2><span class="hint">${int(rows.length)} item(ns)</span></div>
  ${!all.length ? `<div class="empty"><h3>Nenhuma cobrança</h3><p>Ao aprovar um orçamento, a entrada e o saldo aparecem aqui. Você também pode criar uma cobrança manualmente.</p>${w ? `<button class="btn primary" data-cnew>${ic('plus', 16)} Nova cobrança</button>` : ''}</div>` : !rows.length ? `<div class="empty"><h3>Nada por aqui</h3><p>Nenhuma cobrança neste filtro.</p></div>` :
    `<div class="tablewrap"><table class="tbl stack"><thead><tr><th>Cliente</th><th>Vencimento</th><th class="r">Valor</th><th>Situação</th><th></th></tr></thead><tbody>${rows.slice(0, 200).map(c => { const st = cobSt(c), cl = cliOf(c); return `<tr><td class="first"><div class="cell-main"><b>${esc(cobNome(c))}</b><small>${esc(c.descricao || c.tipo)}</small></div></td><td data-l="Vencimento" class="num">${c.pago ? `<span class="muted">pago em</span> ${fdate(c.pagoEm)}` : fdate(c.venc)}</td><td data-l="Valor" class="r num"><b>${money(c.valor, brl)}</b></td><td data-l="Situação">${chip(st)}${c.reciboNum ? `<br><small class="muted num">${esc(c.reciboNum)}</small>` : ''}</td>
    <td class="acts-cell">${c.pago ? `<button class="ibtn" data-crec="${esc(c.id)}" aria-label="Recibo de ${esc(cobNome(c))}" title="Recibo em PDF">${ic('receipt')}</button>` : `${w ? `<button class="ibtn" data-cpay="${esc(c.id)}" aria-label="Registrar pagamento de ${esc(cobNome(c))}" title="Registrar pagamento">${ic('cash')}</button>` : ''}${cl?.whatsapp ? `<a class="ibtn wa" href="${esc(cobWa(c, cl))}" target="_blank" rel="noopener" aria-label="Cobrar ${esc(cobNome(c))} no WhatsApp" title="Cobrar no WhatsApp">${ic('chat')}</a>` : ''}${w ? `<button class="ibtn" data-csplit="${esc(c.id)}" aria-label="Parcelar" title="Parcelar esta cobrança">${ic('refresh')}</button>` : ''}`}${w && !c.pago ? `<button class="ibtn" data-cedit="${esc(c.id)}" aria-label="Editar cobrança" title="Editar">${ic('edit')}</button>` : ''}${w ? `<button class="ibtn del" data-cdel="${esc(c.id)}" aria-label="Excluir cobrança" title="Excluir">${ic('trash')}</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`}</section>`;
}
function cobWa(c, cl) {
  const e = emp(), nome = (cl.nome || '').split(' ')[0], atraso = cobSt(c) === 'Vencida', pix = e.pix ? `\nChave Pix: ${e.pix}${e.pixTitular ? ' (' + e.pixTitular + ')' : ''}` : '';
  return waLink(cl.whatsapp, atraso ? `Olá, ${nome}! Tudo bem? Passando para lembrar que a cobrança "${c.descricao || c.tipo}" no valor de ${brl(c.valor)} venceu em ${fdate(c.venc)}. Pode me confirmar o pagamento?${pix}\n\n${empNome(e)}` : `Olá, ${nome}! Tudo bem? Um lembrete: a cobrança "${c.descricao || c.tipo}" no valor de ${brl(c.valor)} vence em ${fdate(c.venc)}.${pix}\n\n${empNome(e)}`);
}
function receiptOf(c, valor) {
  const cl = cliOf(c), cliente = cl ? { nome: cl.nome, doc: cl.cpf, email: cl.email, whatsapp: cl.whatsapp, cidade: cl.cidade, uf: cl.uf } : { nome: c.clienteNome };
  return { numero: c.reciboNum, data: c.pagoEm, valor: valor ?? c.valor, ref: (c.descricao || c.tipo) + (c.orcNumero && !(c.descricao || '').includes(c.orcNumero) ? ' · ' + c.orcNumero : ''), forma: c.forma, orc: c.orcNumero || '', contrato: cl?.valor || 0, pagoAte: cl?.pago || 0, saldo: cl ? sum2(cl.valor - cl.pago) : 0, cliente };
}
async function payCob(c) {
  const cl = cliOf(c), r = await formModal({ title: 'Registrar pagamento', text: `${esc(cobNome(c))} · ${esc(c.descricao || c.tipo)}`, ok: 'Registrar', fields: [
    { id: 'valor', label: 'Valor recebido (R$)', type: 'money', value: fmtMoneyIn(c.valor), check: v => !(v > 0) ? 'Informe um valor maior que zero.' : v > c.valor + 0.001 ? 'O valor passa do que está cobrado.' : '' },
    { id: 'data', label: 'Data do pagamento', type: 'date', value: iso(today()), check: v => !parse(v) ? 'Informe a data.' : '' },
    { id: 'forma', label: 'Forma de pagamento', type: 'select', options: PAGTOS, value: c.forma || cl?.pagamento || PAGTOS[0] }] });
  if (!r) return; const num = nextNum('REC', Store.cob, 'reciboNum'), resto = sum2(c.valor - r.valor);
  const { id, ...rest } = c; if (await guard(() => Store.put('cobrancas', { ...rest, id, valor: r.valor, pago: true, pagoEm: r.data, forma: r.forma, reciboNum: num }))() === null) return;
  if (resto > 0.004) await guard(() => Store.put('cobrancas', { ...rest, valor: resto, descricao: `Restante · ${c.descricao || c.tipo}`, pago: false, pagoEm: '', forma: '', reciboNum: '' }))();
  if (cl) await guard(() => Store.patch(cl.id, { pago: Math.min(cl.valor, sum2(cl.pago + r.valor)), pagamento: r.forma }, 'Registrou pagamento', cl.nome))();
  await Store.log('Recebeu ' + brl(r.valor), cobNome(c));
  if (await confirmBox({ title: 'Pagamento registrado', text: `Recibo ${num} pronto. Deseja gerar o PDF agora?`, ok: 'Gerar recibo' })) {
    const fresh = { ...c, valor: r.valor, pago: true, pagoEm: r.data, forma: r.forma, reciboNum: num }, rr = receiptOf(fresh, r.valor); if (cl) { rr.pagoAte = Math.min(cl.valor, sum2(cl.pago + r.valor)); rr.saldo = sum2(cl.valor - rr.pagoAte); } docAction(receiptModel(rr, emp()));
  }
}
async function splitCob(c) {
  const r = await formModal({ title: 'Parcelar cobrança', text: `${esc(cobNome(c))} · ${brl(c.valor)}<br><small class="muted">O parcelamento fica só aqui, no controle interno. Ele não aparece no orçamento do cliente.</small>`, ok: 'Parcelar', fields: [
    { id: 'n', label: 'Número de parcelas', type: 'number', value: 2, min: 2, max: 24, check: v => !(v >= 2 && v <= 24) ? 'Use de 2 a 24 parcelas.' : '' },
    { id: 'primeira', label: 'Vencimento da primeira parcela', type: 'date', value: c.venc || iso(today()), check: v => !parse(v) ? 'Informe a data.' : '' },
    { id: 'dias', label: 'Intervalo entre parcelas (dias)', type: 'number', value: 30, min: 1, max: 90, check: v => !(v >= 1 && v <= 90) ? 'Use de 1 a 90 dias.' : '' }] });
  if (!r) return; const n = Math.round(r.n), base = Math.floor(c.valor * 100 / n) / 100, { id, ...rest } = c; let acc = 0;
  for (let i = 0; i < n; i++) { const val = i === n - 1 ? sum2(c.valor - acc) : base; acc = sum2(acc + val); await guard(() => Store.put('cobrancas', { ...rest, tipo: 'Parcela', descricao: `Parcela ${i + 1}/${n} · ${c.descricao || c.tipo}`, valor: val, venc: iso(addDays(parse(r.primeira), i * r.dias)) }))(); }
  await guard(() => Store.del('cobrancas', id))(); await Store.log('Parcelou cobrança em ' + n + 'x', cobNome(c)); toast(`Cobrança dividida em ${n} parcelas.`, 'ok');
}
async function editCob(c) {
  const r = await formModal({ title: 'Editar cobrança', text: esc(cobNome(c)), fields: [{ id: 'descricao', label: 'Descrição', value: c.descricao || '', check: v => !v ? 'Informe uma descrição.' : '' }, { id: 'valor', label: 'Valor (R$)', type: 'money', value: fmtMoneyIn(c.valor), check: v => !(v > 0) ? 'Informe o valor.' : '' }, { id: 'venc', label: 'Vencimento', type: 'date', value: c.venc, check: v => !parse(v) ? 'Informe a data.' : '' }] });
  if (!r) return; const { id, ...rest } = c; if (await guard(() => Store.put('cobrancas', { ...rest, id, ...r }))() !== null) toast('Cobrança atualizada.', 'ok');
}
async function newCob() {
  if (!Store.rows.length) return toast('Cadastre um cliente antes de criar uma cobrança.', 'err');
  const r = await formModal({ title: 'Nova cobrança', ok: 'Criar', fields: [{ id: 'cid', label: 'Cliente', type: 'select', options: Store.rows.slice().sort((a, b) => a.nome.localeCompare(b.nome)).map(c => [c.id, c.nome]), value: Store.rows[0].id }, { id: 'descricao', label: 'Descrição', value: '', ph: 'Ex.: Manutenção de dezembro', check: v => !v ? 'Informe uma descrição.' : '' }, { id: 'valor', label: 'Valor (R$)', type: 'money', value: '', check: v => !(v > 0) ? 'Informe o valor.' : '' }, { id: 'venc', label: 'Vencimento', type: 'date', value: iso(addDays(today(), 7)), check: v => !parse(v) ? 'Informe a data.' : '' }] });
  if (!r) return; const cl = Store.rows.find(x => x.id === r.cid); if (await guard(() => Store.put('cobrancas', { clienteId: r.cid, clienteNome: cl.nome, orcId: '', orcNumero: '', tipo: 'Avulsa', descricao: r.descricao, valor: r.valor, venc: r.venc, pago: false, pagoEm: '', forma: '', reciboNum: '' }))() !== null) toast('Cobrança criada.', 'ok');
}
/* pagamento feito pela tela de Clientes também gera cobrança paga + recibo */
async function payClient(c) {
  const v = await askAmount(c); if (v === null) return; const num = nextNum('REC', Store.cob, 'reciboNum'), cli = Store.rows.find(r => r.id === c.id) || c;
  const ok = await guard(() => Store.put('cobrancas', { clienteId: c.id, clienteNome: c.nome, orcId: '', orcNumero: '', tipo: 'Pagamento', descricao: 'Pagamento recebido', valor: v, venc: iso(today()), pago: true, pagoEm: iso(today()), forma: c.pagamento || '', reciboNum: num }))();
  if (ok === null) return; if (await guard(() => Store.patch(c.id, { pago: Math.min(c.valor, sum2(c.pago + v)) }, 'Registrou pagamento', c.nome))() !== null) toast(`Pagamento registrado. Recibo ${num} disponível em Cobranças.`, 'ok'); void cli;
}

/* ---- renovações ---- */
function renovItems() {
  const t = today(), out = [];
  Store.all().forEach(c => {
    if (c.domVenc) out.push({ c, tipo: 'Domínio', prov: c.dominioMetodo, det: c.dominio, venc: c.domVenc, valor: c.domRenov, campo: 'domVenc' });
    if (c.hospVenc) out.push({ c, tipo: 'Hospedagem', prov: c.hospedagem, det: c.plano, venc: c.hospVenc, valor: c.hospRenov, campo: 'hospVenc' });
  });
  out.forEach(r => { r.dias = diffDays(parse(r.venc), t); r.st = r.dias < 0 ? 'Vencido' : r.dias <= 30 ? 'Vence em 30 dias' : r.dias <= 60 ? 'Vence em 60 dias' : 'Em dia'; });
  return out.sort((a, b) => a.venc.localeCompare(b.venc));
}
function renovWa(r) {
  const e = emp(), nome = (r.c.nome || '').split(' ')[0], o = r.det ? ` (${r.det})` : '';
  return waLink(r.c.whatsapp, r.dias < 0 ? `Olá, ${nome}! Tudo bem? O ${r.tipo.toLowerCase()}${o} venceu em ${fdate(r.venc)}. Para evitar que o site saia do ar, posso fazer a renovação agora?${r.valor ? ' Valor: ' + brl(r.valor) + '.' : ''}\n\n${empNome(e)}` : `Olá, ${nome}! Tudo bem? Passando para avisar que o ${r.tipo.toLowerCase()}${o} vence em ${fdate(r.venc)}. Posso fazer a renovação para manter tudo no ar?${r.valor ? ' Valor: ' + brl(r.valor) + '.' : ''}\n\n${empNome(e)}`);
}
function pageRenovacoes(v) {
  const all = renovItems(), w = Store.canWrite, F = S.rfilter, rows = all.filter(r => F === 'Todos' || (F === 'Vencidos' && r.st === 'Vencido') || (F === '30 dias' && (r.st === 'Vencido' || r.st === 'Vence em 30 dias')) || (F === '60 dias' && r.dias <= 60));
  const n = f => all.filter(f).length, soon = all.filter(r => r.dias <= 60 && r.dias >= 0);
  const kp = (l, val, s, cls = '') => `<div class="card kpi ${cls}"><div class="l">${l}</div><div class="v num">${val}</div><div class="s">${s}</div></div>`;
  v.innerHTML = `<section class="grid kpis">${kp('Vencidos', n(r => r.dias < 0), 'precisam de ação', n(r => r.dias < 0) ? 'alert' : '')}${kp('Vencem em 30 dias', n(r => r.dias >= 0 && r.dias <= 30), 'avise os clientes')}${kp('Vencem em 60 dias', n(r => r.dias > 30 && r.dias <= 60), 'planeje a renovação')}${kp('A renovar (60 dias)', money(soon.reduce((a, r) => a + (r.valor || 0), 0), brl0), `${soon.length} item(ns)`)}</section>
  <section class="card" style="margin-top:14px"><div class="fchips">${['Todos', 'Vencidos', '30 dias', '60 dias'].map(k => `<button class="fchip" data-rfilter="${k}" aria-pressed="${F === k}">${k}</button>`).join('')}</div></section>
  <section class="card" style="margin-top:14px"><div class="ch"><h2>Renovações de domínio e hospedagem</h2><span class="hint">${int(rows.length)} item(ns)</span></div>
  ${!all.length ? `<div class="empty"><h3>Nenhum vencimento cadastrado</h3><p>Informe a data de vencimento do domínio e da hospedagem no cadastro do cliente ou no orçamento, e os avisos aparecem aqui.</p></div>` : !rows.length ? `<div class="empty"><h3>Nada neste filtro</h3></div>` :
    `<div class="tablewrap"><table class="tbl stack"><thead><tr><th>Cliente</th><th>Item</th><th>Vence em</th><th class="r">Renovação</th><th>Situação</th><th></th></tr></thead><tbody>${rows.map(r => `<tr><td class="first"><div class="cell-main"><b>${esc(r.c.nome)}</b><small>${esc(r.c.cidade)}/${esc(r.c.uf)}</small></div></td><td data-l="Item"><div class="cv"><b style="font-weight:500">${esc(r.tipo)}</b><br><small class="muted">${esc([r.prov, r.det].filter(Boolean).join(' · '))}</small></div></td><td data-l="Vence em" class="num">${fdate(r.venc)}<br><small class="muted">${r.dias < 0 ? Math.abs(r.dias) + ' dia(s) atrás' : r.dias === 0 ? 'hoje' : 'em ' + r.dias + ' dia(s)'}</small></td><td data-l="Renovação" class="r num">${r.valor ? money(r.valor, brl) : '—'}</td><td data-l="Situação">${chip(r.st)}</td>
    <td class="acts-cell">${r.c.whatsapp ? `<a class="ibtn wa" href="${esc(renovWa(r))}" target="_blank" rel="noopener" aria-label="Avisar ${esc(r.c.nome)} no WhatsApp" title="Avisar no WhatsApp">${ic('chat')}</a>` : ''}${w ? `<button class="ibtn" data-renov="${esc(r.c.id)}|${r.campo}" aria-label="Marcar como renovado" title="Marcar como renovado">${ic('refresh')}</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`}</section>`;
}
async function renovar(cid, campo) {
  const it = renovItems().find(r => r.c.id === cid && r.campo === campo); if (!it) return; const base = parse(it.venc) < today() ? today() : parse(it.venc), nv = new Date(base); nv.setFullYear(nv.getFullYear() + 1);
  const r = await formModal({ title: `Renovar ${it.tipo.toLowerCase()}`, text: esc(it.c.nome), ok: 'Confirmar', fields: [{ id: 'venc', label: 'Novo vencimento', type: 'date', value: iso(nv), check: v => !parse(v) ? 'Informe a data.' : '' }, { id: 'valor', label: 'Valor da renovação (R$)', type: 'money', value: fmtMoneyIn(it.valor), check: v => v !== '' && !isNaN(v) && v < 0 ? 'Valor inválido.' : '' }, { id: 'cobrar', label: 'Criar uma cobrança para a renovação', type: 'checkbox', value: !!it.valor }, { id: 'cvenc', label: 'Vencimento da cobrança', type: 'date', value: iso(addDays(today(), 7)) }] });
  if (!r) return; const val = isNaN(r.valor) ? 0 : r.valor; const f = campo === 'domVenc' ? { domVenc: r.venc, domRenov: val } : { hospVenc: r.venc, hospRenov: val };
  if (await guard(() => Store.patch(cid, f, 'Renovou ' + it.tipo.toLowerCase(), it.c.nome))() === null) return;
  if (r.cobrar && val > 0) await guard(() => Store.put('cobrancas', { clienteId: cid, clienteNome: it.c.nome, orcId: '', orcNumero: '', tipo: 'Renovação', descricao: `Renovação de ${it.tipo.toLowerCase()}${it.det ? ' · ' + it.det : ''}`, valor: val, venc: r.cvenc || iso(addDays(today(), 7)), pago: false, pagoEm: '', forma: '', reciboNum: '' }))();
  toast('Renovação registrada.', 'ok');
}

/* ---- ações do topo e selos do menu ---- */
function pageActsHTML() {
  const w = Store.canWrite; if (!w) return '';
  if (S.page === 'painel' || S.page === 'clientes') return `<button class="btn primary" data-new>${ic('plus', 16)} Novo cliente</button>`;
  if (S.page === 'orcamentos') return `<button class="btn primary" data-onew>${ic('plus', 16)} Novo orçamento</button>`;
  if (S.page === 'cobrancas') return `<button class="btn primary" data-cnew>${ic('plus', 16)} Nova cobrança</button>`;
  return '';
}
function navBadge(k) {
  if (!Store.ready) return 0;
  if (k === 'prazos') return Store.all().filter(c => c.ent_st === 'Atrasado').length;
  if (k === 'cobrancas') return Store.cob.filter(c => !c.pago && cobSt(c) === 'Vencida').length;
  if (k === 'renovacoes') return renovItems().filter(r => r.dias <= 30).length;
  return 0;
}
HOOK.click.push(t => {
  const q = s => t.closest(s); let el; const byId = id => Store.cob.find(c => c.id === id);
  if ((el = q('[data-cfilter]'))) { S.cfilter = el.dataset.cfilter; render(); return true; }
  if ((el = q('[data-rfilter]'))) { S.rfilter = el.dataset.rfilter; render(); return true; }
  if (q('[data-cnew]')) { newCob(); return true; }
  if ((el = q('[data-cpay]'))) { const c = byId(el.dataset.cpay); c && payCob(c); return true; }
  if ((el = q('[data-csplit]'))) { const c = byId(el.dataset.csplit); c && splitCob(c); return true; }
  if ((el = q('[data-cedit]'))) { const c = byId(el.dataset.cedit); c && editCob(c); return true; }
  if ((el = q('[data-cdel]'))) { const c = byId(el.dataset.cdel); if (c) confirmBox({ title: 'Excluir cobrança?', text: `${cobNome(c)} · ${brl(c.valor)}${c.pago ? '. O recibo também deixa de existir, e o valor pago do cliente não é alterado.' : ''}`, ok: 'Excluir', danger: true }).then(async ok => { if (ok && await guard(() => Store.del('cobrancas', c.id))() !== null) toast('Cobrança excluída.', 'ok'); }); return true; }
  if ((el = q('[data-crec]'))) { const c = byId(el.dataset.crec); if (c) docAction(receiptModel(receiptOf(c), emp())); return true; }
  if ((el = q('[data-renov]'))) { const [id, campo] = el.dataset.renov.split('|'); renovar(id, campo); return true; }
  return false;
});
HOOK.input.push(t => { if (t.id === 'cq') { S.cq = t.value; render(); return true; } return false; });
