/* ===== Base do módulo comercial: utilidades, “Minha empresa”, logomarca, numeração ===== */
const APP_VERSION = '1.0.0';
const HOOK = { click: [], change: [], input: [] };
Object.assign(ICON, {
  doc: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h6"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.9-3M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.9 3M20 20v-4h-4"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  printer: '<path d="M7 9V3h10v6"/><rect x="4" y="9" width="16" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  building: '<path d="M4 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/><path d="M16 9h2a2 2 0 0 1 2 2v10M2 21h20M8 7h4M8 11h4M8 15h4"/>',
  send: '<path d="M22 2 11 13"/><path d="M22 2l-7 20-4-9-9-4z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>'
});
const sum2 = n => Math.round((Number(n) || 0) * 100) / 100;
const NBSP = ' ';
const cnpjFmt = s => { const c = onlyDigits(s).slice(0, 14); return c.replace(/(\d{2})(\d)/, '$1.$2').replace(/(\d{2})\.(\d{3})(\d)/, '$1.$2.$3').replace(/(\d{2})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3/$4').replace(/(\d{4})(\d)/, '$1-$2'); };
const cnpjOk = s => { s = onlyDigits(s); if (s.length !== 14 || /^(\d)\1+$/.test(s)) return false; const dv = n => { let t = 0, p = n - 7; for (let i = 0; i < n; i++) { t += Number(s[i]) * p--; if (p < 2) p = 9; } const r = t % 11; return r < 2 ? 0 : 11 - r; }; return dv(12) === Number(s[12]) && dv(13) === Number(s[13]); };
const waLink = (fone, text) => { let d = onlyDigits(fone); if (d.length <= 11) d = '55' + d; return `https://wa.me/${d}?text=${encodeURIComponent(text)}`; };
function extenso(v) {
  v = Math.round((Number(v) || 0) * 100) / 100; const reais = Math.floor(v), cents = Math.round((v - reais) * 100);
  const U = ['zero', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove', 'dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
  const D = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'], C = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];
  const ate999 = n => { if (n === 100) return 'cem'; const c = Math.floor(n / 100), r = n % 100, p = []; if (c) p.push(C[c]); if (r) { if (r < 20) p.push(U[r]); else { const u = r % 10; p.push(D[Math.floor(r / 10)] + (u ? ' e ' + U[u] : '')); } } return p.join(' e '); };
  const num = n => {
    if (n === 0) return 'zero'; const parts = [], mi = Math.floor(n / 1e6), mil = Math.floor(n % 1e6 / 1e3), r = n % 1e3;
    if (mi) parts.push(ate999(mi) + (mi === 1 ? ' milhão' : ' milhões')); if (mil) parts.push(mil === 1 ? 'mil' : ate999(mil) + ' mil'); if (r) parts.push(ate999(r));
    return parts.reduce((a, p, i) => i === 0 ? p : a + ((i === parts.length - 1 && (r ? (r < 100 || r % 100 === 0) : true)) ? ' e ' : ' ') + p, '');
  };
  const out = []; if (reais) out.push(num(reais) + (reais % 1e6 === 0 ? ' de reais' : reais === 1 ? ' real' : ' reais')); if (cents) out.push(num(cents) + (cents === 1 ? ' centavo' : ' centavos')); return out.length ? out.join(' e ') : 'zero real';
}

/* ---- configuração da empresa ---- */
const EMP_TEXTS = {
  incluso: 'Desenvolvimento conforme o escopo descrito neste orçamento\nLayout responsivo (celular, tablet e computador)\nConfiguração inicial de domínio e hospedagem, quando contratados\nUma rodada de ajustes após a primeira entrega\nSuporte para dúvidas durante 30 dias após a entrega',
  naoIncluso: 'Criação de textos, fotos e vídeos (fornecidos pelo cliente)\nTaxas de plataformas, plugins ou licenças de terceiros\nManutenção mensal e novas funcionalidades fora do escopo\nCampanhas de anúncios e gestão de redes sociais',
  condicoes: 'A entrada confirma a contratação e inicia o prazo de entrega\nO saldo é pago na entrega do projeto\nO prazo de entrega depende do envio do conteúdo pelo cliente\nAlterações fora do escopo serão orçadas à parte',
  obs: ''
};
const EMP_DEFAULT = { nome: '', marca: '', cpf: '', cnpj: '', razao: '', email: '', whatsapp: '', site: '', cep: '', rua: '', numero: '', bairro: '', cidade: '', uf: '', redes: '', pix: '', pixTitular: '', cor: '#1B5FD0', pdfPadrao: 'direto', validadeDias: 15, entradaPct: 50, prazoDias: 30, logo: '', ...EMP_TEXTS };
const emp = () => ({ ...EMP_DEFAULT, ...(Store.cfg.empresa || {}) });
const empNome = (e = emp()) => e.marca || e.nome || 'Seu nome ou marca';
function empLines(e = emp()) {
  const L = [], nome = e.razao || e.nome; if (nome) L.push(nome); if (e.marca && e.marca !== nome) L.push(e.marca);
  if (e.cnpj) L.push('CNPJ ' + cnpjFmt(e.cnpj)); else if (e.cpf) L.push('CPF ' + cpfFmt(e.cpf));
  if (e.cnpj && e.cpf && !e.razao && e.nome) L.push('Responsável: ' + e.nome);
  const end = [e.rua && (e.rua + (e.numero ? ', ' + e.numero : '')), e.bairro, e.cidade && (e.cidade + (e.uf ? '/' + e.uf : '')), e.cep && 'CEP ' + e.cep].filter(Boolean).join(' · '); if (end) L.push(end);
  if (e.whatsapp) L.push('WhatsApp ' + foneFmt(e.whatsapp)); if (e.email) L.push(e.email); if (e.site) L.push(e.site); if (e.redes) L.push(e.redes);
  return L;
}
function nextNum(prefix, list, field = 'numero') {
  const y = new Date().getFullYear(), re = new RegExp(`^${prefix}-${y}-(\\d+)$`); let max = 0;
  list.forEach(o => { const m = re.exec(o[field] || ''); if (m) max = Math.max(max, Number(m[1])); });
  return `${prefix}-${y}-${String(max + 1).padStart(4, '0')}`;
}
/* reduz a logomarca antes de guardar (cabe no banco e no PDF) */
function readLogo(file) {
  return new Promise((res, rej) => {
    if (!/^image\//.test(file.type)) return rej(new Error('Escolha uma imagem (PNG, JPG ou SVG).'));
    if (file.size > 5e6) return rej(new Error('A imagem é grande demais (máximo 5 MB).'));
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, 520 / img.width, 260 / img.height), w = Math.max(1, Math.round((img.width || 300) * k)), h = Math.max(1, Math.round((img.height || 150) * k)), cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      const cx = cv.getContext('2d'); cx.drawImage(img, 0, 0, w, h); URL.revokeObjectURL(url);
      let out = cv.toDataURL('image/png'); if (out.length > 260000) { cx.globalCompositeOperation = 'destination-over'; cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); out = cv.toDataURL('image/jpeg', .88); }
      res(out);
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('Não consegui ler essa imagem.')); }; img.src = url;
  });
}

/* ---- página “Minha empresa” ---- */
let empLogo = null;
function pageEmpresa(v) {
  const e = emp(), w = Store.canWrite; if (empLogo === null) empLogo = e.logo || '';
  const f = (l, id, val, extra = '', cls = '') => fld(l, `<input class="in" id="${id}" value="${esc(val)}" ${extra}>`, id, cls);
  v.innerHTML = `<form class="grid g-2" id="empForm" novalidate autocomplete="off" style="align-items:start">
  <div style="display:grid;gap:14px;min-width:0">
    <section class="card"><div class="ch"><h2>Identificação</h2><span class="hint">nada é obrigatório</span></div><div class="fgrid">
      ${f('Seu nome completo', 'e_nome', e.nome, 'maxlength="80"', 'full')}
      ${f('Nome profissional ou marca', 'e_marca', e.marca, 'maxlength="60" placeholder="Como você quer aparecer no orçamento"', 'full')}
      ${f('CPF', 'e_cpf', cpfFmt(e.cpf), 'inputmode="numeric" placeholder="000.000.000-00"')}${f('CNPJ (quando tiver)', 'e_cnpj', cnpjFmt(e.cnpj), 'inputmode="numeric" placeholder="00.000.000/0000-00"')}
      ${f('Razão social (quando tiver CNPJ)', 'e_razao', e.razao, 'maxlength="80"', 'full')}</div>
      <p class="muted" style="margin:10px 0 0;font-size:13px">Se o CNPJ estiver preenchido, ele aparece nos documentos no lugar do CPF.</p></section>
    <section class="card"><div class="ch"><h2>Contato e endereço</h2></div><div class="fgrid">
      ${f('WhatsApp', 'e_zap', foneFmt(e.whatsapp), 'inputmode="tel" placeholder="(00) 00000-0000"')}${f('E-mail', 'e_email', e.email, 'type="email" maxlength="80"')}
      ${f('Site', 'e_site', e.site, 'maxlength="80" placeholder="www.seusite.com.br"')}${f('Redes sociais', 'e_redes', e.redes, 'maxlength="80" placeholder="@seuperfil"')}
      ${f('Rua', 'e_rua', e.rua, 'maxlength="80"', 'full')}${f('Número', 'e_num', e.numero, 'maxlength="12"')}${f('Bairro', 'e_bairro', e.bairro, 'maxlength="50"')}
      ${f('Cidade', 'e_cidade', e.cidade, 'maxlength="60"')}${fld('Estado', sel('e_uf', UFS, e.uf, 'Escolha'), 'e_uf')}${f('CEP', 'e_cep', e.cep, 'maxlength="9" inputmode="numeric" placeholder="00000-000"')}</div></section>
    <section class="card"><div class="ch"><h2>Recebimento</h2></div><div class="fgrid">
      ${f('Chave Pix', 'e_pix', e.pix, 'maxlength="80"')}${f('Nome do titular do Pix', 'e_pixt', e.pixTitular, 'maxlength="60"')}</div></section>
  </div>
  <div style="display:grid;gap:14px;min-width:0">
    <section class="card"><div class="ch"><h2>Logomarca</h2></div>
      <div class="logobox" id="logoBox">${logoBoxHTML()}</div>
      <div class="row" style="margin-top:12px;flex-wrap:wrap"><label class="btn ${w ? '' : 'disabled'}" style="cursor:pointer">${ic('image', 16)} Escolher imagem<input type="file" id="e_logo" accept="image/*" hidden ${w ? '' : 'disabled'}></label><button class="btn" type="button" data-logo-clear ${empLogo ? '' : 'hidden'}>Remover</button></div>
      <p class="muted" style="margin:10px 0 0;font-size:13px">PNG com fundo transparente fica melhor. A imagem é reduzida automaticamente.</p></section>
    <section class="card"><div class="ch"><h2>Padrões dos orçamentos</h2></div><div class="fgrid">
      ${f('Validade da proposta (dias)', 'e_val', e.validadeDias, 'type="number" min="1" max="120"')}${f('Prazo de entrega (dias)', 'e_prazo', e.prazoDias, 'type="number" min="1" max="60"')}
      ${f('Entrada sugerida (%)', 'e_pct', e.entradaPct, 'type="number" min="0" max="100"')}
      ${fld('Cor dos documentos', `<input class="in" id="e_cor" type="color" value="${esc(e.cor)}" style="padding:4px;height:42px">`, 'e_cor')}
      ${fld('PDF padrão', `<select class="in" id="e_pdf"><option value="direto" ${e.pdfPadrao === 'direto' ? 'selected' : ''}>Baixar arquivo PDF</option><option value="navegador" ${e.pdfPadrao === 'navegador' ? 'selected' : ''}>Imprimir ou salvar pelo navegador</option></select>`, 'e_pdf', 'full')}</div></section>
    <section class="card"><div class="ch"><h2>Textos padrão</h2><span class="hint">uma linha por item</span></div><div class="fgrid">
      ${fld('O que está incluso', `<textarea class="in" id="e_inc" rows="5">${esc(e.incluso)}</textarea>`, 'e_inc', 'full')}${fld('O que não está incluso', `<textarea class="in" id="e_ninc" rows="4">${esc(e.naoIncluso)}</textarea>`, 'e_ninc', 'full')}
      ${fld('Condições', `<textarea class="in" id="e_cond" rows="4">${esc(e.condicoes)}</textarea>`, 'e_cond', 'full')}${fld('Observações padrão', `<textarea class="in" id="e_obs" rows="2">${esc(e.obs)}</textarea>`, 'e_obs', 'full')}</div></section>
    <div class="row" style="justify-content:flex-end"><button class="btn primary" type="button" data-emp-save ${w ? '' : 'disabled'}>${ic('check', 16)} Salvar dados da empresa</button></div>
  </div></form>`;
}
function logoBoxHTML() { return empLogo ? `<img src="${esc(empLogo)}" alt="Logomarca">` : `<div class="muted" style="text-align:center">${ic('image', 28)}<div style="margin-top:6px">Nenhuma logomarca enviada</div></div>`; }
async function saveEmpresa() {
  const g = id => $('#' + id).value.trim(), er = {};
  const cpf = onlyDigits(g('e_cpf')), cnpj = onlyDigits(g('e_cnpj'));
  if (cpf && !cpfOk(cpf)) er.e_cpf = 'CPF inválido.'; if (cnpj && !cnpjOk(cnpj)) er.e_cnpj = 'CNPJ inválido.';
  if (g('e_email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g('e_email'))) er.e_email = 'E-mail inválido.';
  $$('#empForm .ferr').forEach(x => x.textContent = ''); $$('#empForm .in.err').forEach(x => x.classList.remove('err'));
  const ids = Object.keys(er); if (ids.length) { ids.forEach(k => { $(`[data-err=${k}]`).textContent = er[k]; $('#' + k).classList.add('err'); }); $('#' + ids[0]).focus(); return; }
  const num = (id, d, lo, hi) => { const n = Number(g(id)); return isFinite(n) && g(id) !== '' ? Math.min(hi, Math.max(lo, n)) : d; };
  const o = { id: 'empresa', nome: g('e_nome'), marca: g('e_marca'), cpf, cnpj, razao: g('e_razao'), whatsapp: onlyDigits(g('e_zap')), email: g('e_email'), site: g('e_site'), redes: g('e_redes'), rua: g('e_rua'), numero: g('e_num'), bairro: g('e_bairro'), cidade: g('e_cidade'), uf: $('#e_uf').value, cep: g('e_cep'), pix: g('e_pix'), pixTitular: g('e_pixt'), validadeDias: num('e_val', 15, 1, 120), prazoDias: num('e_prazo', 30, 1, 60), entradaPct: num('e_pct', 50, 0, 100), cor: $('#e_cor').value, pdfPadrao: $('#e_pdf').value, incluso: $('#e_inc').value, naoIncluso: $('#e_ninc').value, condicoes: $('#e_cond').value, obs: $('#e_obs').value, logo: empLogo || '' };
  if (await guard(() => Store.put('config', o))() !== null) { await Store.log('Atualizou dados da empresa', o.marca || o.nome); toast('Dados da empresa salvos.', 'ok'); }
}
HOOK.click.push(t => {
  if (t.closest('[data-logout]')) { window.__logout?.(); return true; }
  if (t.closest('[data-emp-save]')) { saveEmpresa(); return true; }
  if (t.closest('[data-logo-clear]')) { empLogo = ''; $('#logoBox').innerHTML = logoBoxHTML(); t.closest('[data-logo-clear]').hidden = true; return true; }
  return false;
});
HOOK.change.push(t => {
  if (t.id === 'e_logo' && t.files[0]) { const f = t.files[0]; t.value = ''; readLogo(f).then(u => { empLogo = u; $('#logoBox').innerHTML = logoBoxHTML(); const b = $('[data-logo-clear]'); if (b) b.hidden = false; }).catch(e => toast(e.message, 'err')); return true; }
  return false;
});
HOOK.input.push(t => {
  if (t.id === 'e_cpf') { t.value = cpfFmt(t.value); return true; } if (t.id === 'e_cnpj') { t.value = cnpjFmt(t.value); return true; } if (t.id === 'e_zap') { t.value = foneFmt(t.value); return true; }
  return false;
});
