/* ===== Minha conta: trocar login/senha, novo código de recuperação, sair ===== */
function pageConta(v) {
  const A = window.__auth, cloud = A && A.mode === 'cloud';
  if (!A) { v.innerHTML = '<section class="card empty"><h3>Sem login neste modo</h3><p>Esta versão não tem tela de acesso.</p></section>'; return; }
  const box = (id, h, p, body) => `<section class="card" id="${id}"><div class="ch"><h2>${h}</h2></div><p class="muted" style="margin:0 0 12px">${p}</p><div class="fgrid">${body}</div><div id="${id}M" role="alert" style="margin-top:10px;min-height:18px"></div></section>`;
  const inp = (l, id, type = 'password', ac = 'off') => fld(l, `<input class="in" id="${id}" type="${type}" autocomplete="${ac}">`, id, 'full');
  v.innerHTML = `<div style="display:grid;gap:14px;max-width:640px">
  <section class="card"><div class="ch"><h2>Acesso atual</h2></div><p style="margin:0">Login: <b id="accLogin">…</b></p><p class="muted" style="margin:6px 0 0">${cloud ? 'Os dados ficam na nuvem (Supabase) e sincronizam entre computador e celular.' : 'Os dados ficam só neste navegador. Faça backup em Administração.'}</p></section>
  ${box('accPw', 'Trocar senha', 'Use pelo menos 8 caracteres.', (cloud ? '' : inp('Senha atual', 'a_old', 'password', 'current-password')) + inp('Nova senha', 'a_new', 'password', 'new-password') + inp('Repita a nova senha', 'a_new2', 'password', 'new-password') + '<div class="full"><button class="btn primary" data-acc="pw">Salvar nova senha</button></div>')}
  ${box('accLg', cloud ? 'Trocar e-mail de login' : 'Trocar login', cloud ? 'Você receberá um e-mail de confirmação no endereço novo.' : 'Informe a senha atual para confirmar.', inp(cloud ? 'Novo e-mail' : 'Novo login', 'l_new', cloud ? 'email' : 'text', 'username') + (cloud ? '' : inp('Senha atual', 'l_pw', 'password', 'current-password')) + '<div class="full"><button class="btn primary" data-acc="lg">Salvar</button></div>')}
  ${cloud ? '' : box('accRc', 'Novo código de recuperação', 'Gera outro código e invalida o anterior. Anote o novo em lugar seguro.', inp('Senha atual', 'r_pw', 'password', 'current-password') + '<div class="full"><button class="btn" data-acc="rc">Gerar novo código</button></div>')}
  <section class="card"><button class="btn" data-logout>${ic('logout', 16)} Sair agora</button></section></div>`;
  Promise.resolve(A.login()).then(l => { const e = document.getElementById('accLogin'); if (e) e.textContent = l || '—'; });
}
HOOK.click.push(t => {
  const b = t.closest('[data-acc]'); if (!b) return false;
  const k = b.dataset.acc, A = window.__auth, val = id => (document.getElementById(id) || {}).value || '';
  const say = (id, msg, ok) => { const m = document.getElementById(id + 'M'); if (m) { m.textContent = msg; m.style.color = ok ? 'var(--ok,#1a9d5c)' : 'var(--bad,#d33)'; } };
  (async () => {
    try {
      if (k === 'pw') { const n = val('a_new'); if (n.length < 8) return say('accPw', 'Use pelo menos 8 caracteres.'); if (n !== val('a_new2')) return say('accPw', 'As senhas não são iguais.'); await A.changePassword(val('a_old'), n); ['a_old', 'a_new', 'a_new2'].forEach(i => { const e = document.getElementById(i); if (e) e.value = ''; }); say('accPw', 'Senha alterada.', true); }
      if (k === 'lg') { const n = val('l_new').trim(); if (n.length < 3) return say('accLg', 'Informe o novo login.'); await A.changeLogin(n, val('l_pw')); say('accLg', A.mode === 'cloud' ? 'Enviamos um e-mail de confirmação. Abra o link para concluir.' : 'Login alterado.', true); const e = document.getElementById('accLogin'); if (e && A.mode !== 'cloud') e.textContent = n; }
      if (k === 'rc') { const c = await A.newCode(val('r_pw')); const m = document.getElementById('accRcM'); m.style.color = 'inherit'; m.innerHTML = 'Novo código (anote agora, não será mostrado de novo):<span class="code" style="display:block;font:600 18px ui-monospace,monospace;margin-top:6px;user-select:all">' + esc(c) + '</span>'; }
    } catch (e) { say({ pw: 'accPw', lg: 'accLg', rc: 'accRc' }[k], e.message || 'Não foi possível concluir.'); }
  })();
  return true;
});
