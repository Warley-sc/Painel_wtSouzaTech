/* ===== Modo nuvem: dados no Supabase, com login por e-mail e senha ===== */
(function () {
  if (window.claude && window.claude.use) return;
  window.__CLOUD__ = true;
  const cfg = window.APP_CONFIG || {}, T = 'docs';
  const LIBS = ['https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js', 'https://unpkg.com/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'];
  const gate = html => __GateUI.show(html), closeGate = () => __GateUI.close();
  const loadLib = () => new Promise((res, rej) => { if (window.supabase) return res(); let i = 0; const next = () => { if (i >= LIBS.length) return rej(new Error('lib')); const s = document.createElement('script'); s.src = LIBS[i++]; s.onload = () => window.supabase ? res() : next(); s.onerror = next; document.head.append(s); }; next(); });
  let sb = null, session = null, readyP = null;
  const ensure = () => readyP || (readyP = (async () => {
    if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY || /COLE_AQUI|SEU-PROJETO/i.test(cfg.SUPABASE_URL + cfg.SUPABASE_ANON_KEY)) { gate('<div class="box"><h1>Falta configurar</h1><p>Abra o arquivo <code>config.js</code> e cole o endereço e a chave pública do seu projeto Supabase. O passo a passo está no README.</p></div>'); return new Promise(() => {}); }
    try { await loadLib(); } catch (e) { gate('<div class="box"><h1>Sem conexão</h1><p>Não consegui carregar o sistema de login. Verifique sua internet e atualize a página.</p><button onclick="location.reload()">Tentar de novo</button></div>'); return new Promise(() => {}); }
    const wantsRecovery = /type=recovery/.test(location.hash + location.search);
    sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    sb.auth.onAuthStateChange((ev) => { if (ev === 'SIGNED_OUT' && session) location.reload(); });
    const { data } = await sb.auth.getSession(); session = data?.session || null;
    const clearHash = () => { try { history.replaceState(null, '', location.pathname + location.search.replace(/[?&]?(code|type)=[^&]*/g, '')); } catch (e) { /* ok */ } };
    const setPwForm = (titulo, texto) => new Promise(res => {
      const g = gate(`<form id="cloudForm" novalidate><h1>${titulo}</h1><p>${texto}</p><label for="cgN">Nova senha</label><input id="cgN" type="password" autocomplete="new-password"><label for="cgN2">Repita a nova senha</label><input id="cgN2" type="password" autocomplete="new-password"><small>Mínimo de 8 caracteres.</small><div class="err" id="cgErr" role="alert"></div><button class="go" type="submit">Salvar nova senha</button></form>`);
      const f = g.querySelector('form'); g.querySelector('#cgN').focus();
      f.onsubmit = async e => { e.preventDefault(); const er = g.querySelector('#cgErr'), p1 = g.querySelector('#cgN').value, p2 = g.querySelector('#cgN2').value; er.textContent = __GateUI.strength(p1) || (p1 !== p2 ? 'As senhas não são iguais.' : ''); if (er.textContent) return;
        const b = f.querySelector('button'); b.disabled = true; const { error } = await sb.auth.updateUser({ password: p1 }); if (error) { er.textContent = 'Não foi possível salvar: ' + (error.message || 'tente novamente.'); b.disabled = false; return; } res(true); };
    });
    if (wantsRecovery && session) { await setPwForm('Criar nova senha', 'Escolha a nova senha de acesso.'); clearHash(); closeGate(); }
    if (!session) {
      const login = () => new Promise(res => {
        const g = gate('<form id="cloudForm" novalidate><h1>Painel de Clientes</h1><p>Entre com o e-mail e a senha da sua conta.</p><label for="cgE">E-mail</label><input id="cgE" type="email" autocomplete="username" required><label for="cgP">Senha</label><input id="cgP" type="password" autocomplete="current-password" required><div class="err" id="cgErr" role="alert"></div><button class="go" type="submit">Entrar</button><button class="lnk" type="button" id="cgForgot">Esqueci minha senha</button></form>');
        const f = g.querySelector('form'); g.querySelector('#cgE').focus();
        f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('.go'), er = g.querySelector('#cgErr'); er.textContent = ''; b.disabled = true; b.textContent = 'Entrando…';
          try {
            const mail = g.querySelector('#cgE').value.trim(), pw = g.querySelector('#cgP').value; if (!mail || !pw) throw { soft: 'Preencha o e-mail e a senha.' };
            const r = await Promise.race([sb.auth.signInWithPassword({ email: mail, password: pw }), new Promise((_, rej) => setTimeout(() => rej({ soft: 'Sem resposta do servidor. Verifique a internet e o config.js.' }), 15000))]);
            if (r.error || !r.data?.session) throw { soft: /fetch|network/i.test(r.error?.message || '') ? 'Sem conexão com o servidor.' : 'E-mail ou senha incorretos.' };
            closeGate(); res(r.data.session);
          } catch (x) { er.textContent = x.soft || 'Não foi possível entrar: ' + (x.message || x); b.disabled = false; b.textContent = 'Entrar'; } };
        g.querySelector('#cgForgot').onclick = () => { const mail = g.querySelector('#cgE').value.trim(); forgot(mail).then(() => res(login())); };
      });
      const forgot = pre => new Promise(back => {
        const g = gate(`<form id="cloudForm" novalidate><h1>Recuperar senha</h1><p>Informe o e-mail da sua conta. Enviaremos um link para você criar uma nova senha.</p><label for="cgE">E-mail</label><input id="cgE" type="email" autocomplete="username" value="${(pre || '').replace(/"/g, '&quot;')}"><div class="err" id="cgErr" role="alert"></div><button class="go" type="submit">Enviar link</button><button class="lnk" type="button" id="cgBack">Voltar para o login</button></form>`);
        const f = g.querySelector('form'); g.querySelector('#cgE').focus(); g.querySelector('#cgBack').onclick = () => back();
        f.onsubmit = async e => { e.preventDefault(); const mail = g.querySelector('#cgE').value.trim(), er = g.querySelector('#cgErr'); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { er.textContent = 'Informe um e-mail válido.'; return; }
          const b = f.querySelector('.go'); b.disabled = true; b.textContent = 'Enviando…';
          const { error } = await sb.auth.resetPasswordForEmail(mail, { redirectTo: location.origin + location.pathname }); b.textContent = 'Enviar link';
          if (error) { er.textContent = /rate|seconds|limit/i.test(error.message || '') ? 'Aguarde um minuto antes de pedir outro link.' : 'Não foi possível enviar agora. Tente de novo em instantes.'; b.disabled = false; return; }
          er.className = 'ok'; er.textContent = 'Se este e-mail tiver conta, o link chegou na caixa de entrada (veja também o spam). Abra o link neste mesmo aparelho.'; };
      });
      session = await login();
    }
    window.__auth = { mode: 'cloud', login: async () => session?.user?.email || '',
      async changePassword(_old, nw) { const { error } = await sb.auth.updateUser({ password: nw }); if (error) throw new Error(error.message || 'Não foi possível alterar a senha.'); },
      async changeLogin(email) { const { error } = await sb.auth.updateUser({ email }); if (error) throw new Error(error.message || 'Não foi possível alterar o e-mail.'); },
      logout: () => window.__logout() };
    return true;
  })());
  const mkErr = e => { const er = new Error(e?.message || 'Erro'); er.code = e?.code === '42501' || e?.status === 401 || e?.status === 403 ? 'permission_denied' : /fetch|network/i.test(e?.message || '') ? 'unavailable' : e?.code; return er; };
  const regs = new Map(); /* col -> Set(refresh) */
  const bump = col => (regs.get(col) || []).forEach(f => f());
  async function fetchAll(col) { const out = []; for (let from = 0; ; from += 1000) { const { data, error } = await sb.from(T).select('id,data').eq('col', col).range(from, from + 999); if (error) throw mkErr(error); out.push(...data); if (data.length < 1000) break; } return out; }
  const query = (col, ord, lim) => ({
    orderBy: (f, d) => query(col, { f, d }, lim), limit: n => query(col, ord, n),
    onSnapshot(ok, fail) {
      let dead = false, busy = false, again = false;
      const run = async () => { if (busy) { again = true; return; } busy = true; try { let rows = (await fetchAll(col)).map(r => ({ id: r.id, data: () => JSON.parse(JSON.stringify(r.data)) })); if (ord) rows.sort((a, b) => { const x = a.data()[ord.f], y = b.data()[ord.f]; return (x > y ? 1 : x < y ? -1 : 0) * (ord.d === 'desc' ? -1 : 1); }); if (lim) rows = rows.slice(0, lim); if (!dead) ok({ docs: rows, size: rows.length }); } catch (e) { if (!dead && fail) fail(e); } busy = false; if (again) { again = false; run(); } };
      let timer = null; const soon = () => { clearTimeout(timer); timer = setTimeout(run, 200); };
      if (!regs.has(col)) regs.set(col, new Set()); regs.get(col).add(run);
      const ch = sb.channel('rt-' + col + '-' + Math.random().toString(36).slice(2, 7)).on('postgres_changes', { event: '*', schema: 'public', table: T, filter: `col=eq.${col}` }, soon).subscribe();
      const vis = () => { if (document.visibilityState === 'visible') run(); }; document.addEventListener('visibilitychange', vis); window.addEventListener('online', run);
      run(); return () => { dead = true; regs.get(col)?.delete(run); document.removeEventListener('visibilitychange', vis); window.removeEventListener('online', run); try { sb.removeChannel(ch); } catch (e) { /* ok */ } };
    }
  });
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'id' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
  const up = async (col, id, v) => { const { error } = await sb.from(T).upsert({ col, id, data: JSON.parse(JSON.stringify(v)), updated_at: new Date().toISOString() }, { onConflict: 'col,id' }); if (error) throw mkErr(error); bump(col); };
  const db = {
    collection(col) {
      return Object.assign({}, query(col), {
        doc: id => ({ id, set: v => up(col, id, v),
          async update(v) { const { data, error } = await sb.from(T).select('data').eq('col', col).eq('id', id).maybeSingle(); if (error) throw mkErr(error); if (!data) throw Object.assign(new Error('not found'), { code: 'not_found' }); await up(col, id, { ...data.data, ...v }); },
          async delete() { const { error } = await sb.from(T).delete().eq('col', col).eq('id', id); if (error) throw mkErr(error); bump(col); },
          async get() { const { data, error } = await sb.from(T).select('data').eq('col', col).eq('id', id).maybeSingle(); if (error) throw mkErr(error); return { exists: !!data, id, data: () => data && data.data }; } }),
        async add(v) { const id = uuid(); await up(col, id, v); return { id }; }
      });
    }
  };
  const user = { id: async () => session?.user?.id || null, canEdit: async () => !!session, can: async () => !!session, email: async () => session?.user?.email || '' };
  const downloads = { async save({ filename, data: d }) { const blob = d instanceof Blob ? d : new Blob([d], { type: /\.xlsx$/.test(filename) ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : /\.json$/.test(filename) ? 'application/json' : /\.pdf$/.test(filename) ? 'application/pdf' : 'text/csv;charset=utf-8' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); } };
  window.__logout = async () => { try { await sb.auth.signOut(); } catch (e) { /* ok */ } location.reload(); };
  window.claude = { use: async n => { if (n === 'downloads') return downloads; await ensure(); return { db, user }[n] || null; } };
})();
