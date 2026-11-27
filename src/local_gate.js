/* ===== Acesso no modo local: escolher login e senha, trocar, recuperar por código ===== */
(function () {
  if (!window.__LOCAL__) return;
  const AK = 'pc.auth.v1', SK = 'pc.auth.session';
  const rd = () => { try { return JSON.parse(localStorage.getItem(AK) || 'null'); } catch (e) { return null; } };
  const wr = o => localStorage.setItem(AK, JSON.stringify(o));
  const hex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  const rnd = n => hex(crypto.getRandomValues(new Uint8Array(n)));
  async function hash(txt, salt) {
    const enc = new TextEncoder().encode(txt);
    if (crypto.subtle) {
      const k = await crypto.subtle.importKey('raw', enc, 'PBKDF2', false, ['deriveBits']);
      return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 150000 }, k, 256));
    }
    let h = 5381; const s = salt + txt; for (let r = 0; r < 20000; r++) for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i) + r) | 0; return 'x' + (h >>> 0).toString(16);
  }
  const mkCode = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', b = crypto.getRandomValues(new Uint8Array(16)); let s = ''; b.forEach((x, i) => { s += a[x % a.length]; if (i % 4 === 3 && i < 15) s += '-'; }); return s; };
  const normCode = c => (c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const G = () => window.__GateUI;
  let release; const unlocked = new Promise(r => release = r);
  const orig = window.claude.use; window.claude.use = async n => { await unlocked; return orig(n); };
  const done = login => { try { sessionStorage.setItem(SK, '1'); } catch (e) { /* ok */ } window.__authLogin = login; G().close(); release(); };

  const codeScreen = (code, next) => {
    const g = G().show(`<div class="box"><h1>Guarde seu código de recuperação</h1><p>Se esquecer a senha, este código é a <b>única</b> forma de criar outra sem perder os dados. Anote em papel ou guarde no gerenciador de senhas. Ele não será mostrado de novo.</p><span class="code">${code}</span><div class="row2"><button type="button" id="cgCopy">Copiar</button><button type="button" id="cgPrint">Imprimir</button></div><label class="chk"><input type="checkbox" id="cgSaved"> Já guardei o código em lugar seguro</label><button class="go" id="cgNext" disabled>Continuar</button></div>`);
    g.querySelector('#cgSaved').onchange = e => g.querySelector('#cgNext').disabled = !e.target.checked;
    g.querySelector('#cgCopy').onclick = () => { navigator.clipboard?.writeText(code).then(() => g.querySelector('#cgCopy').textContent = 'Copiado ✓').catch(() => {}); };
    g.querySelector('#cgPrint').onclick = () => { const w = window.open('', '_blank'); if (w) { w.document.write('<pre style="font:20px monospace;padding:30px">Painel de Clientes\nCódigo de recuperação:\n\n' + code + '</pre>'); w.document.close(); w.print(); } };
    g.querySelector('#cgNext').onclick = next;
  };

  function setup() {
    const g = G().show('<form id="cloudForm" novalidate><h1>Bem-vindo! Crie seu acesso</h1><p>Escolha o login e a senha que serão pedidos sempre que abrir o painel neste aparelho.</p><label for="cgL">Login (nome de usuário ou e-mail)</label><input id="cgL" type="text" autocomplete="username" autocapitalize="none"><label for="cgN">Senha</label><input id="cgN" type="password" autocomplete="new-password"><label for="cgN2">Repita a senha</label><input id="cgN2" type="password" autocomplete="new-password"><small>Mínimo de 8 caracteres.</small><div class="err" id="cgErr" role="alert"></div><button class="go" type="submit">Criar acesso</button></form>');
    const f = g.querySelector('form'); g.querySelector('#cgL').focus();
    f.onsubmit = async e => { e.preventDefault(); const er = g.querySelector('#cgErr'), l = g.querySelector('#cgL').value.trim(), p = g.querySelector('#cgN').value, p2 = g.querySelector('#cgN2').value;
      er.textContent = l.length < 3 ? 'O login precisa ter pelo menos 3 caracteres.' : G().strength(p) || (p !== p2 ? 'As senhas não são iguais.' : ''); if (er.textContent) return;
      f.querySelector('.go').disabled = true; const s = rnd(16), rs = rnd(16), code = mkCode();
      wr({ login: l, salt: s, hash: await hash(p, s), rsalt: rs, rhash: await hash(normCode(code), rs) });
      codeScreen(code, () => done(l)); };
  }
  function login(a) {
    const g = G().show('<form id="cloudForm" novalidate><h1>Painel de Clientes</h1><p>Entre com seu login e senha.</p><label for="cgE">Login</label><input id="cgE" type="text" autocomplete="username" autocapitalize="none"><label for="cgP">Senha</label><input id="cgP" type="password" autocomplete="current-password"><div class="err" id="cgErr" role="alert"></div><button class="go" type="submit">Entrar</button><button class="lnk" type="button" id="cgForgot">Esqueci minha senha</button></form>');
    const f = g.querySelector('form'); g.querySelector('#cgE').value = a.login; g.querySelector('#cgP').focus();
    f.onsubmit = async e => { e.preventDefault(); const b = f.querySelector('.go'), er = g.querySelector('#cgErr'); b.disabled = true; er.textContent = '';
      const okL = g.querySelector('#cgE').value.trim().toLowerCase() === a.login.toLowerCase(), okP = (await hash(g.querySelector('#cgP').value, a.salt)) === a.hash;
      if (!okL || !okP) { er.textContent = 'Login ou senha incorretos.'; b.disabled = false; return; } done(a.login); };
    g.querySelector('#cgForgot').onclick = () => recover(a);
  }
  function recover(a) {
    const g = G().show('<form id="cloudForm" novalidate><h1>Recuperar acesso</h1><p>Digite o código de recuperação que você guardou ao criar o acesso e escolha uma nova senha.</p><label for="cgC">Código de recuperação</label><input id="cgC" type="text" autocomplete="off" autocapitalize="characters" placeholder="XXXX-XXXX-XXXX-XXXX"><label for="cgN">Nova senha</label><input id="cgN" type="password" autocomplete="new-password"><label for="cgN2">Repita a nova senha</label><input id="cgN2" type="password" autocomplete="new-password"><div class="err" id="cgErr" role="alert"></div><button class="go" type="submit">Redefinir senha</button><button class="lnk" type="button" id="cgBack">Voltar</button><br><button class="lnk" type="button" id="cgWipe">Perdi o código também</button></form>');
    const f = g.querySelector('form'); g.querySelector('#cgC').focus(); g.querySelector('#cgBack').onclick = () => login(a);
    g.querySelector('#cgWipe').onclick = () => { const g2 = G().show('<div class="box"><h1>Sem código de recuperação</h1><p>Sem o código não há como provar que você é o dono. A única saída é <b>apagar todos os dados deste navegador</b> e recomeçar. Se você tem um arquivo de backup (.json), poderá restaurá-lo depois em Administração.</p><label class="chk"><input type="checkbox" id="cgSure"> Entendo que isso apaga clientes, orçamentos e cobranças deste navegador</label><button class="go" id="cgDo" disabled>Apagar tudo e recomeçar</button><button class="lnk" id="cgBk">Voltar</button></div>'); g2.querySelector('#cgSure').onchange = e => g2.querySelector('#cgDo').disabled = !e.target.checked; g2.querySelector('#cgBk').onclick = () => recover(a); g2.querySelector('#cgDo').onclick = () => { try { localStorage.removeItem('pc.localdb.v1'); localStorage.removeItem(AK); } catch (e) { /* ok */ } location.reload(); }; };
    f.onsubmit = async e => { e.preventDefault(); const er = g.querySelector('#cgErr'), p = g.querySelector('#cgN').value, p2 = g.querySelector('#cgN2').value;
      if ((await hash(normCode(g.querySelector('#cgC').value), a.rsalt)) !== a.rhash) { er.textContent = 'Código de recuperação incorreto.'; return; }
      er.textContent = G().strength(p) || (p !== p2 ? 'As senhas não são iguais.' : ''); if (er.textContent) return;
      const s = rnd(16), rs = rnd(16), code = mkCode(); const n = { login: a.login, salt: s, hash: await hash(p, s), rsalt: rs, rhash: await hash(normCode(code), rs) }; wr(n);
      codeScreen(code, () => done(n.login)); };
  }

  window.__auth = { mode: 'local',
    login: async () => rd()?.login || '',
    async changePassword(old, nw) { const a = rd(); if ((await hash(old, a.salt)) !== a.hash) throw new Error('A senha atual está incorreta.'); const s = rnd(16); wr(Object.assign(a, { salt: s, hash: await hash(nw, s) })); },
    async changeLogin(novo, senha) { const a = rd(); if ((await hash(senha, a.salt)) !== a.hash) throw new Error('A senha atual está incorreta.'); wr(Object.assign(a, { login: novo })); window.__authLogin = novo; },
    async newCode(senha) { const a = rd(); if ((await hash(senha, a.salt)) !== a.hash) throw new Error('A senha atual está incorreta.'); const rs = rnd(16), code = mkCode(); wr(Object.assign(a, { rsalt: rs, rhash: await hash(normCode(code), rs) })); return code; },
    logout() { try { sessionStorage.removeItem(SK); } catch (e) { /* ok */ } location.reload(); } };
  window.__logout = () => window.__auth.logout();

  const a = rd(); let ses = false; try { ses = sessionStorage.getItem(SK) === '1'; } catch (e) { /* ok */ }
  if (a && ses) { window.__authLogin = a.login; release(); } else if (a) login(a); else setup();
})();
