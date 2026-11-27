/* ===== Administração: segurança, dados (importar/exportar), exemplos, histórico ===== */
const store = { get(k, d) { try { const v = localStorage.getItem('pc.' + k); return v === null ? d : v === '1'; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('pc.' + k, v ? '1' : '0'); } catch (e) { /* sem armazenamento local */ } } };
S.priv = store.get('priv', true); S.hide = store.get('hide', false); S.autolock = store.get('lock', true);

/* ---- exemplos (fictícios, marcados como exemplo) ---- */
function cpfMake(n) { const d = String(n).padStart(9, '0').split('').map(Number); for (let t = 9; t < 11; t++) { let s = 0; for (let i = 0; i < t; i++) s += d[i] * (t + 1 - i); d.push(((s * 10) % 11) % 10); } return d.join(''); }
function makeExamples(count = 60) {
  let a = 20260524; const rnd = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const pick = arr => arr[Math.floor(rnd() * arr.length)], wpick = (arr, w) => { let r = rnd() * w.reduce((x, y) => x + y, 0); for (let i = 0; i < arr.length; i++) { r -= w[i]; if (r < 0) return arr[i]; } return arr[0]; };
  const NOM = ['Ana', 'Bruno', 'Carla', 'Daniel', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Karina', 'Lucas', 'Mariana', 'Nicolas', 'Olívia', 'Paulo', 'Rafaela', 'Samuel', 'Tatiane', 'Victor'], SOB = ['Silva', 'Souza', 'Oliveira', 'Santos', 'Lima', 'Pereira', 'Costa', 'Ribeiro', 'Almeida', 'Carvalho', 'Gomes', 'Martins', 'Rocha', 'Barbosa', 'Moreira', 'Araújo'];
  const peso = { SP: 22, MG: 14, RJ: 9, PR: 7, RS: 6, SC: 6, BA: 5, GO: 5, DF: 4, PE: 3, CE: 3, ES: 2, MT: 2, MS: 1, PA: 1, AM: 1, MA: 1, RN: 1, PB: 1, AL: 1, SE: 1, PI: 1, TO: 1, RO: 1, AC: 1, AP: 1, RR: 1 };
  const faixa = { 'Criação de Site': [1800, 6000], 'Loja Virtual': [4000, 12000], 'Landing Page': [900, 2500], 'Hospedagem': [300, 1500], 'Registro de Domínio': [40, 120], 'Site + Hospedagem': [2500, 7000], 'Manutenção Mensal': [600, 2400] };
  const t = today(), start = new Date(2024, 0, 8), span = diffDays(t, start), ufs = Object.keys(peso), out = [];
  const days = Array.from({ length: count }, () => Math.floor(span * Math.pow(rnd(), 0.8))).sort((x, y) => x - y);
  days.forEach((dd, i) => {
    const cad = addDays(start, dd), uf = wpick(ufs, ufs.map(u => peso[u])), pool = CITIES.filter(c => c.uf === uf), cid = pool.length ? pick(pool).nome : '';
    const nome = `${pick(NOM)} ${pick(SOB)} ${pick(SOB)}`, serv = wpick(SERVICOS, [24, 14, 12, 12, 8, 22, 8]), [lo, hi] = faixa[serv], valor = Math.round((lo + rnd() * (hi - lo)) / 10) * 10;
    const prazo = serv === 'Registro de Domínio' ? 7 : pick([15, 20, 30, 30, 45, 60]), lim = addDays(cad, prazo), meses = pick([6, 12, 12, 24]), idade = diffDays(t, cad);
    let ent = ''; if (lim < addDays(t, -5) && rnd() > 0.04) ent = iso(new Date(Math.max(addDays(cad, 3), addDays(lim, pick([-9, -6, -4, -2, 0, 0, 0, 2, 4, 7])))));
    const pago = idade > 120 ? (rnd() < 0.9 ? valor : valor * pick([0.5, 0.7])) : idade > 45 ? (rnd() < 0.55 ? valor : valor * pick([0.3, 0.5])) : valor * pick([0, 0.3, 0.5, 0.5, 1]);
    const slug = norm(nome.split(' ')[0]), hostOk = serv !== 'Registro de Domínio';
    out.push({ nome, cpf: cpfMake(100 + i), email: `${slug}.${norm(nome.split(' ')[2])}@exemplo.com.br`, whatsapp: `${pick([11, 21, 31, 41, 51, 61, 62, 71, 81, 85])}99999${String(1000 + i).slice(-4)}`, uf, cidade: cid, servico: serv, dominio: `${slug}${norm(nome.split(' ')[1])}.exemplo.com.br`, dominioMetodo: serv === 'Hospedagem' ? pick(DOMINIOS.slice(0, 3)) : pick(DOMINIOS.slice(0, 5)), hospedagem: hostOk ? pick(HOSPEDAGENS.slice(0, 5)) : 'Sem hospedagem', plano: hostOk ? pick(PLANOS.slice(0, 5)) : 'Nenhum', pagamento: pick(PAGTOS), valor, pago: Math.round(pago * 100) / 100, cadastro: iso(cad), inicio: iso(cad), termino: iso(addMonths(cad, meses)), prazoDias: prazo, entregaEm: ent, obs: '', exemplo: true });
  });
  return out;
}
const addMonths = (d, n) => new Date(d.getFullYear(), d.getMonth() + n, Math.min(d.getDate(), 28));

/* ---- importação ---- */
const HDR = { nome: ['nome do cliente', 'nome'], cpf: ['cpf'], email: ['e-mail', 'email'], whatsapp: ['whatsapp', 'telefone', 'celular'], uf: ['uf', 'estado'], cidade: ['cidade'], servico: ['servico contratado', 'servico'], dominio: ['dominio'], dominioMetodo: ['como o dominio foi contratado', 'metodo de dominio'], hospedagem: ['provedor de hospedagem', 'hospedagem'], plano: ['plano de hospedagem', 'plano'], pagamento: ['forma de pagamento', 'pagamento'], valor: ['valor do contrato (r$)', 'valor do contrato', 'valor'], pago: ['valor pago (r$)', 'valor pago', 'pago'], cadastro: ['data de cadastro', 'cadastro'], inicio: ['inicio do contrato', 'inicio'], termino: ['termino do contrato', 'termino'], prazoDias: ['prazo acordado (dias)', 'prazo (dias)', 'prazo'], entregaEm: ['entrega realizada em', 'entregue em'], obs: ['observacoes', 'obs'] };
function toIso(v) {
  if (v instanceof Date && !isNaN(v)) return iso(new Date(v.getFullYear(), v.getMonth(), v.getDate()));
  if (typeof v === 'number' && v > 20000) { const u = new Date(Math.round((v - 25569) * 864e5)); return `${u.getUTCFullYear()}-${pad(u.getUTCMonth() + 1)}-${pad(u.getUTCDate())}`; }
  const s = String(v || '').trim(), m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/); if (m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : '';
}
function parseCSV(text) {
  const rows = []; let row = [], cur = '', q = false; const sep = (text.split('\n')[0].match(/;/g) || []).length > (text.split('\n')[0].match(/,/g) || []).length ? ';' : ',';
  for (let i = 0; i < text.length; i++) { const ch = text[i]; if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { row.push(cur); cur = ''; } else if (ch === '\n') { row.push(cur.replace(/\r$/, '')); rows.push(row); row = []; cur = ''; } else cur += ch; }
  if (cur || row.length) { row.push(cur); rows.push(row); } return rows.filter(r => r.some(x => x.trim()));
}
async function readSheet(file) {
  const name = file.name.toLowerCase();
  if (/\.xlsx?$/.test(name)) {
    if (!window.XLSX) throw new Error('A leitura de Excel não carregou. Salve a planilha como CSV e tente de novo.');
    const wb = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames.find(n => norm(n) === 'clientes') || wb.SheetNames[0]];
    const aoa = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' }); return aoa;
  }
  return parseCSV((await file.text()).replace(/^﻿/, ''));
}
function mapRows(aoa) {
  let hi = aoa.findIndex(r => r.some(c => ['nome do cliente', 'nome'].includes(norm(c)))); if (hi < 0) throw new Error('Não encontrei a coluna "Nome do cliente" na planilha.');
  const head = aoa[hi].map(norm), col = {}; for (const [k, names] of Object.entries(HDR)) { const i = head.findIndex(h => names.includes(h)); if (i >= 0) col[k] = i; }
  const out = [], bad = [];
  aoa.slice(hi + 1).forEach((r, n) => {
    const g = k => col[k] === undefined ? '' : r[col[k]]; if (!String(g('nome')).trim()) return;
    const c = { nome: String(g('nome')).trim(), cpf: onlyDigits(g('cpf')), email: String(g('email')).trim(), whatsapp: onlyDigits(g('whatsapp')), uf: String(g('uf')).trim().toUpperCase(), cidade: String(g('cidade')).trim(), servico: SERVICOS.includes(g('servico')) ? g('servico') : (String(g('servico')).trim() || SERVICOS[0]), dominio: String(g('dominio')).trim(), dominioMetodo: String(g('dominioMetodo')).trim() || DOMINIOS[0], hospedagem: String(g('hospedagem')).trim() || HOSPEDAGENS[0], plano: String(g('plano')).trim() || PLANOS[0], pagamento: String(g('pagamento')).trim() || PAGTOS[0], valor: typeof g('valor') === 'number' ? g('valor') : parseMoney(g('valor')) || 0, pago: typeof g('pago') === 'number' ? g('pago') : parseMoney(g('pago')) || 0, cadastro: toIso(g('cadastro')), inicio: toIso(g('inicio')), termino: toIso(g('termino')), prazoDias: Math.min(60, Math.max(1, Number(g('prazoDias')) || 30)), entregaEm: toIso(g('entregaEm')), obs: String(g('obs')).trim() };
    const why = !UFS.includes(c.uf) ? 'UF inválida' : c.cpf.length !== 11 ? 'CPF sem 11 dígitos' : !c.cadastro ? 'sem data de cadastro' : !c.cidade ? 'sem cidade' : '';
    if (why) bad.push(`Linha ${hi + n + 2}: ${c.nome} (${why})`); else out.push(c);
  });
  return { ok: out, bad };
}
async function importFile(file) {
  let res; try { res = mapRows(await readSheet(file)); } catch (e) { return toast(e.message || 'Não foi possível ler o arquivo.', 'err'); }
  const have = new Set(Store.rows.map(r => r.cpf)), fresh = res.ok.filter(c => !have.has(c.cpf)), dup = res.ok.length - fresh.length;
  if (!fresh.length) return toast(res.bad.length ? `Nenhuma linha válida. ${res.bad[0]}` : 'Todos os CPFs da planilha já estão cadastrados.', 'err');
  const extra = [dup ? `${dup} já cadastrado(s) serão ignorados.` : '', res.bad.length ? `${res.bad.length} linha(s) com problema serão ignoradas (${res.bad.slice(0, 2).join('; ')}${res.bad.length > 2 ? '…' : ''}).` : ''].filter(Boolean).join(' ');
  if (!(await confirmBox({ title: `Importar ${fresh.length} cliente(s)?`, text: extra || 'Os clientes serão adicionados à sua base.', ok: 'Importar' }))) return;
  toast('Importando… aguarde.'); const n = await guard(() => Store.bulk(fresh, 'Importou planilha'))(); if (n !== null) toast(`${n} cliente(s) importado(s).`, 'ok');
}

/* ---- exportação ---- */
const EXP_COLS = [['ID', c => c.id], ['Data de cadastro', c => c.cadastro], ['Nome do cliente', c => c.nome], ['CPF', c => cpfFmt(c.cpf)], ['E-mail', c => c.email], ['WhatsApp', c => foneFmt(c.whatsapp)], ['UF', c => c.uf], ['Cidade', c => c.cidade], ['Serviço contratado', c => c.servico], ['Domínio', c => c.dominio], ['Como o domínio foi contratado', c => c.dominioMetodo], ['Provedor de hospedagem', c => c.hospedagem], ['Plano de hospedagem', c => c.plano], ['Forma de pagamento', c => c.pagamento], ['Valor do contrato (R$)', c => c.valor], ['Valor pago (R$)', c => c.pago], ['Valor a receber (R$)', c => c.areceber], ['Início do contrato', c => c.inicio], ['Término do contrato', c => c.termino], ['Prazo acordado (dias)', c => c.prazoDias], ['Data limite de entrega', c => c.limite], ['Entrega realizada em', c => c.entregaEm], ['Status da entrega', c => c.ent_st], ['Situação do contrato', c => c.ctr_st], ['Situação do pagamento', c => c.pg_st], ['Observações', c => c.obs]];
const EXP_KIND = { 'Data de cadastro': 'd', 'Início do contrato': 'd', 'Término do contrato': 'd', 'Data limite de entrega': 'd', 'Entrega realizada em': 'd', 'Valor do contrato (R$)': 'm', 'Valor pago (R$)': 'm', 'Valor a receber (R$)': 'm', 'Prazo acordado (dias)': 'n' };
async function saveFile(filename, data) {
  const dl = await window.claude?.use?.('downloads'); if (!dl) { toast('O download não está disponível nesta tela.', 'err'); return false; }
  try { await dl.save({ filename, data }); return true; } catch (e) { if (e?.code !== 'declined') toast('Não foi possível gerar o arquivo.', 'err'); return false; }
}
async function exportData(kind, list, nome) {
  const all = list || Store.all(); if (!all.length) return toast('Não há clientes para exportar.', 'err');
  const stamp = iso(today()), base = `${nome || 'clientes'}-${stamp}`;
  let ok;
  if (kind === 'xlsx') {
    const cols = EXP_COLS.map(c => ({ h: c[0], kind: EXP_KIND[c[0]] || 't', w: Math.max(14, Math.min(34, c[0].length + 4)) }));
    ok = await saveFile(base + '.xlsx', MiniXlsx.build('Clientes', cols, all.map(c => EXP_COLS.map(k => k[1](c)))));
  } else {
    const q = v => { const s = String(v ?? ''); return /[";\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
    ok = await saveFile(base + '.csv', '﻿' + [EXP_COLS.map(c => q(c[0])).join(';'), ...all.map(c => EXP_COLS.map(k => q(k[1](c))).join(';'))].join('\r\n'));
  }
  if (ok) toast(`Arquivo pronto (${int(all.length)} cliente(s)).`, 'ok');
}

/* ---- página ---- */
function pageAdmin(v, all) {
  const ex = all.filter(c => c.exemplo).length, w = Store.canWrite, who = Store.isAdmin ? 'Editor' : 'Somente leitura';
  const when = s => { const d = new Date(s); return isNaN(d) ? '' : `${fdate(iso(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  v.innerHTML = `<section class="grid g-2" style="margin-top:0">
  <div class="card"><div class="ch"><h2>Segurança e privacidade</h2><span class="chip ${Store.canWrite ? 'good' : 'warn'}">${esc(who)}</span></div>
    <div class="list">
      <div class="li"><div><b style="font-weight:500">Mascarar CPF e contatos</b><small>CPF, telefone e e-mail aparecem parcialmente. O olho na tabela revela um cliente por vez.</small></div><label class="sw"><input type="checkbox" data-pref="priv" ${S.priv ? 'checked' : ''} aria-label="Mascarar CPF e contatos"><i></i></label></div>
      <div class="li"><div><b style="font-weight:500">Ocultar valores em R$</b><small>Borra todos os valores. Também fica disponível no menu lateral.</small></div><label class="sw"><input type="checkbox" data-pref="hide" ${S.hide ? 'checked' : ''} aria-label="Ocultar valores"><i></i></label></div>
      <div class="li"><div><b style="font-weight:500">Bloqueio automático</b><small>Após 3 minutos sem uso, a tela é coberta e os dados sensíveis são ocultados.</small></div><label class="sw"><input type="checkbox" data-pref="lock" ${S.autolock ? 'checked' : ''} aria-label="Bloqueio automático"><i></i></label></div>
    </div>
    <div class="banner" style="margin:14px 0 0">${ic('shield', 18)}${window.__CLOUD__ ? `<span><b>Dados na nuvem.</b> Os clientes ficam no seu banco Supabase, protegidos por login e enviados por conexão segura (HTTPS). Só entra quem tem o e-mail e a senha da sua conta, e o acesso é bloqueado para qualquer outra pessoa. Use uma senha forte, saia da conta em aparelhos de terceiros e faça backups de vez em quando.</span>` : window.__LOCAL__ ? `<span><b>Modo local.</b> Os clientes ficam guardados <b>somente neste navegador, neste computador</b>; nada é enviado para a internet. Quem abrir este arquivo neste mesmo navegador e perfil verá os dados, então use a conta do Windows protegida por senha. Limpar os dados do navegador apaga tudo: faça um <b>backup</b> com frequência (botão abaixo).</span>` : `<span><b>Como seus dados são protegidos.</b> Os clientes ficam guardados no banco desta página, e só quem tem permissão de <b>Editor</b> consegue ler ou alterar. Esta página é privada: só abre para você, a menos que você a compartilhe. Se compartilhar, dê acesso apenas de visualização a quem não deve ver dados de clientes. O bloqueio e as máscaras protegem contra olhares na tela; quem controla o acesso é o compartilhamento da página.`}</span></div></div>
  <div class="card"><div class="ch"><h2>Dados</h2><span class="hint">${int(all.length)} cliente(s)${ex ? ` · ${ex} de exemplo` : ''}</span></div>
    <div class="list">
      <div class="li"><div><b style="font-weight:500">Importar planilha</b><small>Excel (.xlsx) ou CSV. Aceita o modelo Painel_de_Clientes. CPFs já cadastrados são ignorados.</small></div><label class="btn sm ${w ? '' : 'disabled'}" style="cursor:pointer">${ic('upload', 15)} Escolher arquivo<input type="file" id="impFile" accept=".xlsx,.xls,.csv" hidden ${w ? '' : 'disabled'}></label></div>
      <div class="li"><div><b style="font-weight:500">Exportar</b><small>O arquivo contém CPF e contatos completos. Guarde com cuidado.</small></div><span class="row"><button class="btn sm" data-export="csv">${ic('download', 15)} CSV</button><button class="btn sm" data-export="xlsx">${ic('sheet', 15)} Excel</button></span></div>
      <div class="li"><div><b style="font-weight:500">Backup completo</b><small>Salva todos os clientes em um arquivo .json e restaura depois, inclusive em outro computador.</small></div><span class="row"><button class="btn sm" data-backup>${ic('download', 15)} Salvar backup</button><label class="btn sm ${w ? '' : 'disabled'}" style="cursor:pointer">${ic('upload', 15)} Restaurar<input type="file" id="bkFile" accept=".json" hidden ${w ? '' : 'disabled'}></label></span></div>
      <div class="li"><div><b style="font-weight:500">Clientes de exemplo</b><small>60 clientes fictícios para testar o painel. Podem ser removidos de uma vez.</small></div><span class="row">${w ? `<button class="btn sm" data-examples>Carregar</button>` : ''}${w && ex ? `<button class="btn sm danger" data-rmexamples>Remover (${ex})</button>` : ''}</span></div>
      <div class="li"><div><b style="font-weight:500">Apagar todos os clientes</b><small>Remove tudo e não pode ser desfeito. Exporte antes.</small></div>${w && all.length ? `<button class="btn sm danger" data-wipe>${ic('trash', 15)} Apagar tudo</button>` : ''}</div>
    </div></div></section>
  <section class="grid g-2"><div class="card"><div class="ch"><h2>Histórico de ações</h2><span class="hint">últimas 40</span></div>${Store.audit.length ? `<div class="list">${Store.audit.map(a => `<div class="li"><div><b style="font-weight:500">${esc(a.acao)}</b> <span class="muted">${esc(a.nome)}</span><small>${esc(when(a.em))} · ${a.por === Store.uid ? 'você' : 'outra pessoa'}</small></div></div>`).join('')}</div>` : `<p class="muted" style="margin:0">As ações de cadastro, edição e exclusão aparecem aqui.</p>`}</div>
  <div class="card"><div class="ch"><h2>Sobre o mapa</h2><span class="chip ${MapMod.mode === 'real' ? 'good' : 'warn'}">${MapMod.mode === 'real' ? 'Contornos reais' : 'Mapa de blocos'}</span></div><p class="muted" style="margin:0 0 10px">${MapMod.mode === 'real' ? 'Os estados usam contornos reais e as cidades aparecem como pontos nas coordenadas aproximadas de cada município.' : 'Os contornos reais não carregaram nesta visita, então o mapa mostra cada estado como um bloco. Recarregue a página para tentar de novo.'}</p><p class="muted" style="margin:0">Cidades que não estão na lista interna (cerca de ${CITIES.length} municípios) entram nos números, mas não aparecem como ponto no mapa.</p></div></section>`;
}

/* ---- backup JSON ---- */
async function backupData() {
  if (!Store.rows.length) return toast('Não há clientes para salvar.', 'err');
  const out = { app: 'painel-de-clientes', versao: 1, em: new Date().toISOString(), clientes: Store.rows };
  if (await saveFile(`backup-clientes-${iso(today())}.json`, JSON.stringify(out, null, 1))) toast('Backup salvo. Guarde em local seguro: contém CPFs.', 'ok');
}
async function restoreData(file) {
  let o; try { o = JSON.parse(await file.text()); } catch (e) { return toast('Arquivo de backup inválido.', 'err'); }
  const list = Array.isArray(o?.clientes) ? o.clientes.filter(c => c && c.id && c.nome) : [];
  if (o?.app !== 'painel-de-clientes' || !list.length) return toast('Este arquivo não é um backup deste painel.', 'err');
  if (!(await confirmBox({ title: 'Restaurar backup?', text: `${list.length} cliente(s) serão gravados. Cadastros com o mesmo código serão substituídos.`, ok: 'Restaurar' }))) return;
  let n = 0; for (const c of list) { const { id, ...rest } = c; if (await guard(() => Store.db.collection('clientes').doc(id).set(rest))() !== null) n++; }
  await Store.log('Restaurou backup', n + ' cliente(s)'); toast(`${n} cliente(s) restaurado(s).`, 'ok');
}
