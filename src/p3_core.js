/* ===== Núcleo: constantes, utilitários, cálculos, armazenamento ===== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const UFS = ['AC','AL','AM','AP','BA','CE','DF','ES','GO','MA','MG','MS','MT','PA','PB','PE','PI','PR','RJ','RN','RO','RR','RS','SC','SE','SP','TO'];
const UF_NOME = { AC:'Acre',AL:'Alagoas',AM:'Amazonas',AP:'Amapá',BA:'Bahia',CE:'Ceará',DF:'Distrito Federal',ES:'Espírito Santo',GO:'Goiás',MA:'Maranhão',MG:'Minas Gerais',MS:'Mato Grosso do Sul',MT:'Mato Grosso',PA:'Pará',PB:'Paraíba',PE:'Pernambuco',PI:'Piauí',PR:'Paraná',RJ:'Rio de Janeiro',RN:'Rio Grande do Norte',RO:'Rondônia',RR:'Roraima',RS:'Rio Grande do Sul',SC:'Santa Catarina',SE:'Sergipe',SP:'São Paulo',TO:'Tocantins' };
const SERVICOS = ['Criação de Site','Loja Virtual','Landing Page','Hospedagem','Registro de Domínio','Site + Hospedagem','Manutenção Mensal'];
const DOMINIOS = ['Registro.br','GoDaddy','Hostinger','Namecheap','Cloudflare','Cliente já possuía','Não se aplica'];
const HOSPEDAGENS = ['Hostinger','HostGator','Locaweb','UOL Host','Umbler','Cliente já possuía','Sem hospedagem'];
const PLANOS = ['Compartilhada','WordPress Gerenciado','Cloud','VPS','Dedicado','Nenhum'];
const PAGTOS = ['Pix','Boleto','Cartão de crédito','Transferência'];
const MESES = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
const DIAS = ['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const brl = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const brl0 = n => (Number(n) || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const int = n => (Number(n) || 0).toLocaleString('pt-BR');
const pct = n => (Number(n) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + '%';
const compact = n => { n = Number(n) || 0; const a = Math.abs(n); return a >= 1e6 ? (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : a >= 1e3 ? (n / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mil' : String(Math.round(n)); };

/* ---- datas (sempre "yyyy-mm-dd" no armazenamento, interpretadas no horário local) ---- */
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = s => { if (!s) return null; const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return y ? new Date(y, m - 1, d) : null; };
const today = () => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const diffDays = (a, b) => Math.round((a - b) / 864e5);
const fdate = s => { const d = parse(s); return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : '—'; };

/* ---- CPF ---- */
const onlyDigits = s => String(s || '').replace(/\D/g, '');
const cpfOk = s => { const c = onlyDigits(s); if (c.length !== 11 || /^(\d)\1+$/.test(c)) return false; for (let t = 9; t < 11; t++) { let sum = 0; for (let i = 0; i < t; i++) sum += +c[i] * (t + 1 - i); if (((sum * 10) % 11) % 10 !== +c[t]) return false; } return true; };
const cpfFmt = s => { const c = onlyDigits(s).slice(0, 11); return c.replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})\.(\d{3})(\d)/, '$1.$2.$3').replace(/(\d{3})\.(\d{3})\.(\d{3})(\d)/, '$1.$2.$3-$4'); };
const cpfMask = s => { const c = onlyDigits(s); return c.length === 11 ? `${c.slice(0, 3)}.•••.•••-${c.slice(9)}` : '—'; };
const foneFmt = s => { const c = onlyDigits(s).slice(0, 11); return c.length > 10 ? c.replace(/(\d{2})(\d{5})(\d{0,4})/, '($1) $2-$3') : c.replace(/(\d{2})(\d{4})(\d{0,4})/, '($1) $2-$3').replace(/-$/, ''); };
const foneMask = s => { const c = onlyDigits(s); return c.length >= 10 ? `(${c.slice(0, 2)}) •••••-${c.slice(-4)}` : '—'; };
const mailMask = s => { const [u, d] = String(s || '').split('@'); return d ? `${u.slice(0, 1)}•••@${d}` : '—'; };
const parseMoney = s => { s = String(s ?? '').trim(); if (!s) return NaN; s = s.replace(/[^\d,.-]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return Number(s); };

/* ---- cidades com coordenadas (aprox.) ---- */
const CITY_RAW = 'AC|Rio Branco|-9.97|-67.81;AC|Cruzeiro do Sul|-7.63|-72.67;AL|Maceió|-9.67|-35.74;AL|Arapiraca|-9.75|-36.66;AM|Manaus|-3.12|-60.02;AM|Parintins|-2.63|-56.74;AP|Macapá|0.03|-51.07;AP|Santana|-0.06|-51.18;BA|Salvador|-12.97|-38.51;BA|Feira de Santana|-12.27|-38.97;BA|Vitória da Conquista|-14.87|-40.84;BA|Camaçari|-12.70|-38.32;BA|Ilhéus|-14.79|-39.05;BA|Juazeiro|-9.42|-40.50;BA|Itabuna|-14.79|-39.28;BA|Lauro de Freitas|-12.89|-38.33;BA|Barreiras|-12.15|-44.99;BA|Porto Seguro|-16.44|-39.06;CE|Fortaleza|-3.73|-38.53;CE|Juazeiro do Norte|-7.21|-39.32;CE|Sobral|-3.69|-40.35;CE|Caucaia|-3.74|-38.65;CE|Maracanaú|-3.88|-38.63;DF|Brasília|-15.79|-47.88;ES|Vitória|-20.32|-40.34;ES|Vila Velha|-20.33|-40.29;ES|Serra|-20.13|-40.31;ES|Cariacica|-20.26|-40.42;ES|Cachoeiro de Itapemirim|-20.85|-41.11;ES|Linhares|-19.39|-40.07;ES|Colatina|-19.54|-40.63;GO|Goiânia|-16.69|-49.26;GO|Anápolis|-16.33|-48.95;GO|Aparecida de Goiânia|-16.82|-49.25;GO|Rio Verde|-17.80|-50.93;GO|Luziânia|-16.25|-47.95;GO|Catalão|-18.17|-47.94;GO|Jataí|-17.88|-51.72;GO|Itumbiara|-18.41|-49.22;MA|São Luís|-2.53|-44.30;MA|Imperatriz|-5.52|-47.48;MA|Caxias|-4.86|-43.36;MA|Timon|-5.09|-42.84;MA|Codó|-4.46|-43.89;MG|Belo Horizonte|-19.92|-43.94;MG|Uberlândia|-18.92|-48.28;MG|Contagem|-19.93|-44.05;MG|Juiz de Fora|-21.76|-43.35;MG|Betim|-19.97|-44.20;MG|Montes Claros|-16.73|-43.86;MG|Ribeirão das Neves|-19.77|-44.09;MG|Uberaba|-19.75|-47.93;MG|Governador Valadares|-18.85|-41.95;MG|Ipatinga|-19.47|-42.54;MG|Sete Lagoas|-19.47|-44.25;MG|Divinópolis|-20.14|-44.88;MG|Santa Luzia|-19.77|-43.85;MG|Poços de Caldas|-21.79|-46.56;MG|Patos de Minas|-18.58|-46.52;MG|Pouso Alegre|-22.23|-45.94;MG|Varginha|-21.55|-45.43;MG|Lavras|-21.25|-45.00;MG|Teófilo Otoni|-17.86|-41.51;MG|Barbacena|-21.23|-43.77;MS|Campo Grande|-20.47|-54.62;MS|Dourados|-22.22|-54.81;MS|Três Lagoas|-20.75|-51.68;MS|Corumbá|-19.01|-57.65;MS|Ponta Porã|-22.54|-55.73;MT|Cuiabá|-15.60|-56.10;MT|Várzea Grande|-15.65|-56.13;MT|Rondonópolis|-16.47|-54.64;MT|Sinop|-11.86|-55.50;MT|Tangará da Serra|-14.62|-57.49;MT|Cáceres|-16.07|-57.68;MT|Sorriso|-12.54|-55.71;MT|Lucas do Rio Verde|-13.05|-55.91;PA|Belém|-1.46|-48.50;PA|Ananindeua|-1.37|-48.37;PA|Santarém|-2.44|-54.71;PA|Marabá|-5.37|-49.12;PA|Parauapebas|-6.07|-49.90;PA|Castanhal|-1.30|-47.92;PA|Altamira|-3.20|-52.21;PB|João Pessoa|-7.12|-34.86;PB|Campina Grande|-7.23|-35.88;PB|Santa Rita|-7.11|-34.98;PB|Patos|-7.02|-37.28;PE|Recife|-8.05|-34.88;PE|Jaboatão dos Guararapes|-8.11|-35.01;PE|Olinda|-8.01|-34.86;PE|Caruaru|-8.28|-35.97;PE|Petrolina|-9.39|-40.50;PE|Paulista|-7.94|-34.87;PE|Cabo de Santo Agostinho|-8.29|-35.03;PE|Garanhuns|-8.89|-36.49;PI|Teresina|-5.09|-42.80;PI|Parnaíba|-2.90|-41.78;PI|Picos|-7.08|-41.47;PR|Curitiba|-25.43|-49.27;PR|Londrina|-23.31|-51.16;PR|Maringá|-23.42|-51.94;PR|Ponta Grossa|-25.09|-50.16;PR|Cascavel|-24.96|-53.46;PR|São José dos Pinhais|-25.53|-49.21;PR|Foz do Iguaçu|-25.55|-54.59;PR|Colombo|-25.29|-49.22;PR|Guarapuava|-25.39|-51.46;PR|Paranaguá|-25.52|-48.51;PR|Toledo|-24.72|-53.74;PR|Apucarana|-23.55|-51.46;RJ|Rio de Janeiro|-22.91|-43.17;RJ|São Gonçalo|-22.83|-43.05;RJ|Duque de Caxias|-22.79|-43.31;RJ|Nova Iguaçu|-22.76|-43.45;RJ|Niterói|-22.88|-43.10;RJ|Campos dos Goytacazes|-21.75|-41.32;RJ|Belford Roxo|-22.76|-43.40;RJ|São João de Meriti|-22.80|-43.37;RJ|Petrópolis|-22.51|-43.18;RJ|Volta Redonda|-22.52|-44.10;RJ|Macaé|-22.37|-41.79;RJ|Angra dos Reis|-23.01|-44.32;RJ|Cabo Frio|-22.88|-42.02;RJ|Nova Friburgo|-22.28|-42.53;RJ|Resende|-22.47|-44.45;RJ|Teresópolis|-22.41|-42.97;RN|Natal|-5.79|-35.21;RN|Mossoró|-5.19|-37.34;RN|Parnamirim|-5.92|-35.26;RN|Caicó|-6.46|-37.10;RO|Porto Velho|-8.76|-63.90;RO|Ji-Paraná|-10.88|-61.95;RO|Ariquemes|-9.91|-63.04;RO|Vilhena|-12.74|-60.15;RR|Boa Vista|2.82|-60.67;RS|Porto Alegre|-30.03|-51.23;RS|Caxias do Sul|-29.17|-51.18;RS|Pelotas|-31.77|-52.34;RS|Canoas|-29.92|-51.18;RS|Santa Maria|-29.68|-53.81;RS|Gravataí|-29.94|-50.99;RS|Novo Hamburgo|-29.69|-51.13;RS|Viamão|-30.08|-51.02;RS|São Leopoldo|-29.76|-51.15;RS|Passo Fundo|-28.26|-52.41;RS|Rio Grande|-32.03|-52.10;RS|Alvorada|-29.99|-51.08;RS|Santa Cruz do Sul|-29.72|-52.43;RS|Uruguaiana|-29.76|-57.09;RS|Bento Gonçalves|-29.17|-51.52;RS|Erechim|-27.63|-52.27;RS|Bagé|-31.33|-54.10;SC|Florianópolis|-27.60|-48.55;SC|Joinville|-26.30|-48.85;SC|Blumenau|-26.92|-49.07;SC|São José|-27.61|-48.64;SC|Chapecó|-27.10|-52.62;SC|Itajaí|-26.91|-48.66;SC|Criciúma|-28.68|-49.37;SC|Jaraguá do Sul|-26.49|-49.07;SC|Lages|-27.82|-50.33;SC|Palhoça|-27.64|-48.67;SC|Balneário Camboriú|-26.99|-48.63;SC|Brusque|-27.10|-48.92;SC|Tubarão|-28.47|-49.01;SE|Aracaju|-10.91|-37.07;SE|Nossa Senhora do Socorro|-10.85|-37.13;SE|Lagarto|-10.92|-37.65;SE|Itabaiana|-10.69|-37.43;SP|São Paulo|-23.55|-46.63;SP|Guarulhos|-23.46|-46.53;SP|Campinas|-22.91|-47.06;SP|São Bernardo do Campo|-23.69|-46.56;SP|Santo André|-23.66|-46.54;SP|Osasco|-23.53|-46.79;SP|São José dos Campos|-23.22|-45.89;SP|Ribeirão Preto|-21.18|-47.81;SP|Sorocaba|-23.50|-47.46;SP|Mauá|-23.67|-46.46;SP|Santos|-23.96|-46.33;SP|São José do Rio Preto|-20.82|-49.38;SP|Mogi das Cruzes|-23.52|-46.19;SP|Diadema|-23.69|-46.62;SP|Jundiaí|-23.19|-46.88;SP|Piracicaba|-22.73|-47.65;SP|Carapicuíba|-23.52|-46.84;SP|Bauru|-22.31|-49.06;SP|Itaquaquecetuba|-23.49|-46.35;SP|São Vicente|-23.96|-46.39;SP|Franca|-20.54|-47.40;SP|Guarujá|-23.99|-46.26;SP|Taubaté|-23.03|-45.56;SP|Praia Grande|-24.01|-46.41;SP|Limeira|-22.56|-47.40;SP|Suzano|-23.54|-46.31;SP|Taboão da Serra|-23.62|-46.79;SP|Sumaré|-22.82|-47.27;SP|Barueri|-23.51|-46.88;SP|Embu das Artes|-23.65|-46.85;SP|Indaiatuba|-23.09|-47.22;SP|Cotia|-23.60|-46.92;SP|Americana|-22.74|-47.33;SP|Marília|-22.21|-49.95;SP|Presidente Prudente|-22.12|-51.39;SP|Araraquara|-21.79|-48.18;SP|São Carlos|-22.02|-47.89;SP|Rio Claro|-22.41|-47.56;SP|Araçatuba|-21.21|-50.43;SP|Jacareí|-23.31|-45.97;SP|Atibaia|-23.12|-46.55;SP|Botucatu|-22.89|-48.44;SP|Ourinhos|-22.98|-49.87;SP|Bragança Paulista|-22.95|-46.54;TO|Palmas|-10.18|-48.33;TO|Araguaína|-7.19|-48.21;TO|Gurupi|-11.73|-49.07;TO|Porto Nacional|-10.71|-48.41';
const CITIES = CITY_RAW.split(';').map(r => { const [uf, nome, lat, lon] = r.split('|'); return { uf, nome, lat: +lat, lon: +lon }; });
const CITY_BY = new Map(CITIES.map(c => [norm(c.nome) + '|' + c.uf, c]));
const citiesOf = uf => CITIES.filter(c => c.uf === uf).map(c => c.nome);

/* ---- campos derivados de um cliente ---- */
function derive(c) {
  const cad = parse(c.cadastro), lim = cad ? addDays(cad, Number(c.prazoDias) || 0) : null, ent = parse(c.entregaEm), t = today();
  const valor = Number(c.valor) || 0, pago = Number(c.pago) || 0, areceber = Math.max(0, valor - pago);
  let ent_st = '—', dias = null;
  if (lim) {
    if (ent) ent_st = ent > lim ? 'Entregue com atraso' : 'Entregue';
    else { dias = diffDays(lim, t); ent_st = dias < 0 ? 'Atrasado' : dias <= 7 ? 'Vence em breve' : 'No prazo'; }
  }
  const fim = parse(c.termino);
  const ctr_st = !fim ? '—' : fim < t ? 'Encerrado' : diffDays(fim, t) <= 30 ? 'Vence em 30 dias' : 'Vigente';
  const pg_st = areceber <= 0 ? 'Quitado' : pago > 0 ? 'Parcial' : 'Pendente';
  return { ...c, valor, pago, areceber, limite: lim ? iso(lim) : '', dias, ent_st, ctr_st, pg_st, d: cad, ano: cad ? String(cad.getFullYear()) : '', mes: cad ? cad.getMonth() : -1, sem: cad ? (cad.getMonth() < 6 ? 'S1' : 'S2') : '', tri: cad ? 'T' + (Math.floor(cad.getMonth() / 3) + 1) : '', dow: cad ? (cad.getDay() + 6) % 7 : -1 };
}
const chipFor = { 'Atrasado': 'bad', 'Entregue com atraso': 'warn', 'Vence em breve': 'info', 'Entregue': 'good', 'No prazo': 'mute', 'Quitado': 'good', 'Parcial': 'warn', 'Pendente': 'bad', 'Encerrado': 'bad', 'Vence em 30 dias': 'warn', 'Vigente': 'good', '—': 'mute' };
const chip = s => `<span class="chip ${chipFor[s] || 'mute'}">${esc(s)}</span>`;

/* ---- armazenamento (db da página; sem ele a página fica somente leitura) ---- */
const Store = {
  db: null, uid: null, canWrite: false, isAdmin: false, ready: false, error: '', rows: [], orc: [], cob: [], cfg: {}, audit: [], listeners: new Set(), unsub: [],
  on(fn) { this.listeners.add(fn); },
  emit() { this.listeners.forEach(f => { try { f(); } catch (e) { console.error(e); } }); },
  async init() {
    try {
      this.db = await window.claude?.use?.('db');
      const user = await window.claude?.use?.('user');
      this.uid = (await user?.id?.()) ?? null;
      this.isAdmin = (await user?.canEdit?.()) ?? false;
      const cw = await user?.can?.('data.write');
      this.canWrite = !!this.db && (cw === null || cw === undefined ? this.isAdmin : !!cw) && this.isAdmin;
    } catch (e) { this.error = 'Não foi possível iniciar o armazenamento.'; }
    if (!this.db) { this.ready = true; this.error = this.error || 'Entre na sua conta para ver e editar os clientes.'; this.emit(); return; }
    const timer = setTimeout(() => { if (!this.ready) { this.ready = true; this.error = 'Os dados estão demorando para carregar. Verifique sua conexão.'; this.emit(); } }, 10000);
    const fail = e => { clearTimeout(timer); this.ready = true; this.error = e?.code === 'revoked' ? 'O acesso a estes dados foi encerrado.' : 'Não foi possível ler os dados.'; this.emit(); };
    this.unsub.push(this.db.collection('clientes').onSnapshot(s => {
      clearTimeout(timer); this.error = '';
      this.rows = s.docs.map(d => ({ ...d.data(), id: d.id })); this.ready = true; this.emit();
    }, fail));
    const sub = (col, fn) => this.unsub.push(this.db.collection(col).onSnapshot(s => { fn(s.docs.map(d => ({ ...d.data(), id: d.id }))); this.emit(); }, () => {}));
    sub('orcamentos', r => { this.orc = r; }); sub('cobrancas', r => { this.cob = r; }); sub('config', r => { this.cfg = Object.fromEntries(r.map(x => [x.id, x])); });
    this.unsub.push(this.db.collection('auditoria').orderBy('em', 'desc').limit(40).onSnapshot(s => { this.audit = s.docs.map(d => ({ ...d.data(), id: d.id })); this.emit(); }, () => {}));
  },
  all() { return this.rows.map(derive); },
  async log(acao, nome) {
    try { await this.db.collection('auditoria').add({ em: new Date().toISOString(), acao, nome: String(nome || '').slice(0, 80), por: this.uid || 'anônimo' }); } catch (e) { /* o registro é complementar */ }
  },
  clean(c) {
    const o = { nome: String(c.nome || '').trim(), cpf: onlyDigits(c.cpf), email: String(c.email || '').trim(), whatsapp: onlyDigits(c.whatsapp), uf: c.uf, cidade: String(c.cidade || '').trim(), servico: c.servico, dominio: String(c.dominio || '').trim(), dominioMetodo: c.dominioMetodo, hospedagem: c.hospedagem, plano: c.plano, pagamento: c.pagamento, valor: Number(c.valor) || 0, pago: Number(c.pago) || 0, cadastro: c.cadastro, inicio: c.inicio || '', termino: c.termino || '', prazoDias: Number(c.prazoDias) || 0, entregaEm: c.entregaEm || '', obs: String(c.obs || '').trim().slice(0, 500), domVenc: c.domVenc || '', hospVenc: c.hospVenc || '', domRenov: Number(c.domRenov) || 0, hospRenov: Number(c.hospRenov) || 0 };
    if (c.exemplo) o.exemplo = true;
    return o;
  },
  async save(c) {
    const data = this.clean(c), now = new Date().toISOString();
    if (c.id) { await this.db.collection('clientes').doc(c.id).set({ ...data, criadoEm: c.criadoEm || now, atualizadoEm: now }); await this.log('Editou', data.nome); return c.id; }
    const ref = await this.db.collection('clientes').add({ ...data, criadoEm: now, atualizadoEm: now }); await this.log('Cadastrou', data.nome); return ref.id;
  },
  async put(col, o) { const { id, ...rest } = o, now = new Date().toISOString(); if (id) { await this.db.collection(col).doc(id).set({ ...rest, atualizadoEm: now }); return id; } return (await this.db.collection(col).add({ ...rest, criadoEm: now, atualizadoEm: now })).id; },
  async del(col, id) { await this.db.collection(col).doc(id).delete(); },
  async patch(id, fields, acao, nome) { await this.db.collection('clientes').doc(id).update({ ...fields, atualizadoEm: new Date().toISOString() }); await this.log(acao, nome); },
  async remove(c) { await this.db.collection('clientes').doc(c.id).delete(); await this.log('Removeu', c.nome); },
  async bulk(list, acao) { let n = 0; const now = new Date().toISOString(); for (let i = 0; i < list.length; i += 6) { await Promise.all(list.slice(i, i + 6).map(c => this.db.collection('clientes').add({ ...this.clean(c), criadoEm: now, atualizadoEm: now }))); n = Math.min(list.length, i + 6); } await this.log(acao, n + ' cliente(s)'); return n; }
};
