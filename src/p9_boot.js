/* ===== Roteador, renderização, eventos e inicialização ===== */
const PAGES = {
  painel: { t: 'Visão geral', ico: 'grid', fn: pagePainel }, clientes: { t: 'Clientes', ico: 'users', fn: pageClientes },
  prazos: { t: 'Prazos de entrega', ico: 'clock', fn: pagePrazos }, financeiro: { t: 'Financeiro', ico: 'wallet', fn: pageFinanceiro },
  orcamentos: { t: 'Orçamentos', ico: 'doc', fn: pageOrcamentos }, orcamento: { t: 'Orçamento', ico: 'doc', fn: pageOrcEditor, hidden: true, nav: 'orcamentos' },
  cobrancas: { t: 'Cobranças', ico: 'receipt', fn: pageCobrancas }, renovacoes: { t: 'Renovações', ico: 'refresh', fn: pageRenovacoes },
  empresa: { t: 'Minha empresa', ico: 'building', fn: pageEmpresa }, conta: { t: 'Minha conta', ico: 'shield', fn: pageConta }, admin: { t: 'Administração', ico: 'shield', fn: pageAdmin }
};
const NAVT = { painel: 'Visão geral', clientes: 'Clientes', orcamentos: 'Orçamentos', cobrancas: 'Cobranças', renovacoes: 'Renovações', prazos: 'Prazos', financeiro: 'Financeiro', empresa: 'Minha empresa', conta: 'Minha conta', admin: 'Administração' };
function buildNav() {
  const cur = PAGES[S.page]?.nav || S.page;
  $('#nav').innerHTML = Object.keys(PAGES).filter(k => !PAGES[k].hidden).map(k => { const n = navBadge(k); return `<button data-go="${k}" ${cur === k ? 'aria-current="page"' : ''}>${ic(PAGES[k].ico, 18)}<span>${NAVT[k]}</span>${n ? `<span class="badge">${n}</span>` : ''}</button>`; }).join('')
    + (window.__auth || window.__CLOUD__ ? `<button data-logout>${ic('logout', 18)}<span>Sair</span></button>` : '') + `<div class="ver">Versão ${APP_VERSION}</div>`;
}
function go(p, push = true) {
  if (!PAGES[p]) p = 'painel'; S.page = p; if (S.profileId) { S.profileId = null; $('#drawer').classList.remove('on'); } if (push && location.hash !== '#' + p) history.replaceState(null, '', '#' + p);
  $('#side').classList.remove('on'); if (!$('#drawer').classList.contains('on')) $('#scrim').classList.remove('on'); render(); window.scrollTo(0, 0);
}
let raf = 0; const schedule = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(render); };
function render() {
  try { renderInner(); } catch (err) { reportErr(err); try { $('#view').innerHTML = `<section class="card empty"><h3>Algo deu errado nesta tela</h3><p>${esc(err && err.message || err)}</p><button class="btn" id="retryBtn">Tentar de novo</button></section>`; $('#retryBtn').onclick = () => { S.profileId = null; render(); }; } catch (e2) { /* sem recurso */ } }
}
function renderInner() {
  const v = $('#view'), P = PAGES[S.page], ae = document.activeElement, keep = ae && ae.id && v.contains(ae) ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
  $('#pageTitle').innerHTML = esc(P.t); document.title = P.t + ' · Painel de Clientes';
  $('#pageActs').innerHTML = pageActsHTML();
  $('#whoami').textContent = Store.db ? (Store.canWrite ? 'Acesso de edição' : 'Somente leitura') : 'Sem acesso aos dados';
  $('#privSw').checked = S.hide; document.body.classList.toggle('hide', S.hide);
  buildNav();
  if (!Store.ready) { v.innerHTML = `<div class="grid kpis">${'<div class="card skeleton" style="height:96px"></div>'.repeat(4)}</div><div class="card skeleton" style="margin-top:14px;height:340px"></div>`; return; }
  if (!Store.db) { v.innerHTML = `<section class="card empty"><div class="logo" style="width:54px;height:54px;border-radius:16px">${ic('shield', 26)}</div><h3>Acesso necessário</h3><p>${esc(Store.error || 'Entre na sua conta para ver os clientes.')}</p></section>`; return; }
  const all = Store.all(); P.fn(v, all); if (S.profileId) openProfile(S.profileId);
  if (Store.error) v.insertAdjacentHTML('afterbegin', `<div class="banner warn">${ic('clock', 18)}<span>${esc(Store.error)}</span></div>`);
  if (keep) { const el = document.getElementById(keep.id); if (el) { el.focus(); try { el.setSelectionRange(keep.s, keep.e); } catch (e) { /* campo sem seleção */ } } }
}

/* ---- erros visíveis (nada falha em silêncio) ---- */
let lastErr = 0;
function reportErr(err) { console.error(err); const m = String(err && err.message || err || 'erro'); if (Date.now() - lastErr < 1500) return; lastErr = Date.now(); try { toast('Não foi possível concluir: ' + m.slice(0, 140), 'err'); } catch (e) { /* ok */ } (window.__errs = window.__errs || []).push(new Date().toISOString() + ' ' + m); }
window.addEventListener('error', ev => reportErr(ev.error || ev.message));
window.addEventListener('unhandledrejection', ev => reportErr(ev.reason));
/* ---- eventos ---- */
document.addEventListener('click', e => { Promise.resolve().then(() => onClick(e)).catch(reportErr); });
async function onClick(e) {
  const t = e.target, q = s => t.closest(s);
  let el;
  if (searchClick(t) || HOOK.click.some(f => f(t))) return;
  if ((el = q('[data-go]'))) return go(el.dataset.go);
  if ((el = q('[data-preset]'))) { S.f.preset = el.dataset.preset; return render(); }
  if ((el = q('[data-metric]'))) { S.f.metric = el.dataset.metric; return render(); }
  if (q('[data-clearuf]')) { S.f.uf = null; return render(); }
  if (q('[data-clearall]')) { Object.assign(S.f, { preset: 'all', ano: 'Todos', sem: 'Todos', tri: 'Todos', mes: 'Todos', serv: 'Todos', uf: null }); return render(); }
  if (q('[data-new]')) return openForm(null);
  if ((el = q('[data-edit]'))) { const c = Store.all().find(x => x.id === el.dataset.edit); return c && openForm(Store.rows.find(r => r.id === c.id)); }
  if ((el = q('[data-del]'))) { const c = Store.rows.find(x => x.id === el.dataset.del); return c && removeClient(c); }
  if ((el = q('[data-reveal]'))) { const id = el.dataset.reveal; S.reveal.has(id) ? S.reveal.delete(id) : S.reveal.add(id); return render(); }
  if ((el = q('[data-pg]'))) { S.cli.page += Number(el.dataset.pg); return render(); }
  if ((el = q('[data-sort]'))) { const k = el.dataset.sort; S.cli.dir = S.cli.sort === k && S.cli.dir === 'desc' ? 'asc' : 'desc'; S.cli.sort = k; return render(); }
  if ((el = q('[data-deliver]'))) { const c = Store.all().find(x => x.id === el.dataset.deliver); return c && markDelivered(c); }
  if ((el = q('[data-pay]'))) { const c = Store.all().find(x => x.id === el.dataset.pay); return c && payClient(c); }
  if (q('[data-close]')) return closeDrawer();
  if (q('#saveBtn')) return submitForm();
  if (q('[data-examples]')) { if (!Store.canWrite) return toast('Você precisa de permissão de edição.', 'err'); toast('Carregando exemplos…'); const n = await guard(() => Store.bulk(makeExamples(60), 'Carregou exemplos'))(); return n !== null && toast(`${n} clientes de exemplo carregados.`, 'ok'); }
  if (q('[data-rmexamples]')) { const list = Store.rows.filter(c => c.exemplo); if (!(await confirmBox({ title: 'Remover os exemplos?', text: `${list.length} cliente(s) de exemplo serão apagados. Seus clientes reais não são afetados.`, ok: 'Remover', danger: true }))) return; for (const c of list) await guard(() => Store.db.collection('clientes').doc(c.id).delete())(); await Store.log('Removeu exemplos', list.length + ' cliente(s)'); return toast('Exemplos removidos.', 'ok'); }
  if (q('[data-wipe]')) { const n = Store.rows.length; if (!(await confirmBox({ title: 'Apagar todos os clientes?', text: `${n} cliente(s) serão removidos definitivamente. Exporte uma cópia antes se precisar. Esta ação não pode ser desfeita.`, ok: 'Apagar tudo', danger: true }))) return; for (const c of Store.rows.slice()) await guard(() => Store.db.collection('clientes').doc(c.id).delete())(); await Store.log('Apagou todos', n + ' cliente(s)'); return toast('Base apagada.', 'ok'); }
  if (q('[data-backup]')) return backupData();
  if ((el = q('[data-export]'))) return exportData(el.dataset.export);
  if (q('#menuBtn')) { $('#side').classList.toggle('on'); $('#scrim').classList.toggle('on', $('#side').classList.contains('on')); return; }
  if (t.id === 'scrim') { if ($('#drawer').classList.contains('on')) return closeDrawer(); $('#side').classList.remove('on'); $('#scrim').classList.remove('on'); }
}
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.f) { S.f[t.dataset.f] = t.value; return render(); }
  if (searchChange(t) || HOOK.change.some(f => f(t))) return;
  if (t.dataset.pref) { const k = t.dataset.pref; if (k === 'lock') { S.autolock = t.checked; store.set('lock', t.checked); armIdle(); } else { S[k] = t.checked; store.set(k, t.checked); render(); } return; }
  if (t.id === 'privSw') { S.hide = t.checked; store.set('hide', t.checked); return render(); }
  if (t.id === 'bkFile' && t.files[0]) { const f = t.files[0]; t.value = ''; return restoreData(f); }
  if (t.id === 'impFile' && t.files[0]) { const f = t.files[0]; t.value = ''; return importFile(f); }
  if (t.id === 'f_uf') { $('#citylist').innerHTML = citiesOf(t.value).map(n => `<option value="${esc(n)}">`).join(''); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (searchInput(t) || HOOK.input.some(f => f(t))) return;
  if (t.closest('#cform')) {
    formDirty = true; t.classList.remove('err'); const er = $(`[data-err=${t.id}]`); if (er) er.textContent = '';
    if (t.id === 'f_cpf') t.value = cpfFmt(t.value); if (t.id === 'f_zap') t.value = foneFmt(t.value);
    if (t.id === 'f_cad' || t.id === 'f_prazo') updLim();
  }
});
document.addEventListener('keydown', e => { if (e.key === '/' && S.page === 'clientes' && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && $('#q')) { e.preventDefault(); $('#q').focus(); } if (e.key === 'Escape' && $('#drawer').classList.contains('on') && !$('#modal').classList.contains('on')) closeDrawer(); if (e.key === 'Enter' && e.target.closest?.('#cform') && e.target.tagName !== 'TEXTAREA') { e.preventDefault(); submitForm(); } });
window.addEventListener('hashchange', () => go(location.hash.slice(1), false));

/* ---- bloqueio por inatividade ---- */
let idle = 0;
function armIdle() { clearTimeout(idle); if (S.autolock) idle = setTimeout(lockNow, 3 * 60 * 1000); }
function lockNow() { if (!S.autolock || !Store.db) return; S.priv = true; S.hide = true; S.reveal.clear(); $('#lock').classList.add('on'); render(); }
['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, armIdle, { passive: true }));
$('#unlock').onclick = () => { $('#lock').classList.remove('on'); armIdle(); };
$('#menuBtn').innerHTML = ic('menu', 20);

/* ---- início ---- */
const loadScript = url => new Promise(res => { const s = document.createElement('script'); s.src = url; s.async = false; s.onload = () => res(true); s.onerror = () => { s.remove(); res(false); }; document.head.append(s); });
async function loadLibs() {
  const CF = 'https://cdnjs.cloudflare.com/ajax/libs/';
  if (!window.XLSX) loadScript(CF + 'xlsx/0.18.5/xlsx.full.min.js');
  const okD3 = await loadScript(CF + 'd3/3.5.17/d3.min.js'), okTopo = await loadScript(CF + 'topojson/1.6.27/topojson.min.js');
  if (!okD3 || !okTopo) return;
  for (const u of [CF + 'datamaps/0.5.9/datamaps.bra.min.js', 'https://cdn.jsdelivr.net/npm/datamaps@0.5.9/dist/datamaps.bra.min.js', 'https://unpkg.com/datamaps@0.5.9/dist/datamaps.bra.min.js']) {
    if (await loadScript(u)) { MapMod.init(); if (MapMod.mode === 'real') { MapMod.vb = null; render(); return; } }
  }
}
(async function boot() {
  MapMod.init(); Store.on(schedule); go(location.hash.slice(1) || 'painel', false);
  loadLibs(); await Store.init(); armIdle(); render();
})();
