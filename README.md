# Painel de Clientes

Clientes, orçamentos em PDF, cobranças, recibos e renovações de domínio e hospedagem, com mapa do Brasil.
Funciona no computador e no celular, com os dados sincronizados, e pode ser instalado como aplicativo.

**Como funciona:** o GitHub guarda o código e o histórico de versões e publica o app (GitHub Pages).
O Supabase guarda os dados (clientes, orçamentos, logomarca…) com login. Código e dados ficam separados:
atualizar o app nunca apaga seus clientes. Os dois serviços têm plano gratuito.

---

## Colocando no ar (cerca de 15 minutos)

Os nomes dos menus dos sites podem mudar um pouco com o tempo; o caminho geral é este.

### 1. Banco de dados (Supabase)
1. Crie uma conta em **supabase.com** e clique em **New project**. Escolha um nome, uma senha do banco (guarde) e a região **South America (São Paulo)**.
2. Quando o projeto ficar pronto, abra **SQL Editor**, cole o conteúdo do arquivo `supabase/schema.sql` e clique em **Run**.
3. Abra **Authentication → Users → Add user → Create new user**. Informe o **seu e-mail e uma senha forte** e marque a opção de confirmar o e-mail automaticamente. Esse será o seu login no app.
4. **Importante:** em **Authentication** (configurações de *Sign In / Providers*), **desligue o cadastro de novos usuários** ("Allow new users to sign up"). Assim ninguém além de você consegue criar conta.
5. Abra **Project Settings → API** e copie o **Project URL** e a chave **anon public**.

### 2. Configuração
Abra o arquivo `config.js` e substitua os dois textos pelos valores copiados:

```js
window.APP_CONFIG = {
  SUPABASE_URL: 'https://xxxxxxxx.supabase.co',
  SUPABASE_ANON_KEY: 'eyJ...'
};
```
A chave **anon public** pode aparecer no código: ela é pública por padrão e o banco só libera os dados para quem fez login.
**Nunca** cole a chave `service_role` em nenhum arquivo.

### 3. Publicar (GitHub Pages)
1. Crie uma conta em **github.com** e um repositório novo (por exemplo `painel-clientes`). Para usar o Pages de graça, o repositório precisa ser **público**. Isso expõe só o código do app, nunca os dados dos clientes.
2. Envie todos os arquivos desta pasta para o repositório (**Add file → Upload files**, arrastando tudo, inclusive as pastas `icons`, `src` e `supabase`).
3. Vá em **Settings → Pages**, em *Build and deployment* escolha **Deploy from a branch**, branch **main**, pasta **/ (root)**, e salve.
4. Em 1 a 2 minutos o endereço aparece, algo como `https://seu-usuario.github.io/painel-clientes/`. Abra, entre com o e-mail e a senha criados no passo 1.

### 4. Instalar como aplicativo
- **Android (Chrome):** abra o endereço, toque nos três pontos e em **Instalar app** (ou **Adicionar à tela inicial**).
- **iPhone (Safari):** abra o endereço, toque em **Compartilhar** e em **Adicionar à Tela de Início**. Precisa ser pelo Safari.
- **Computador (Chrome ou Edge):** clique no ícone de instalar na barra de endereço.

O app abre em tela cheia, com ícone próprio. Sem internet ele abre, mas só sincroniza e grava quando houver conexão.

### 5. Primeiro uso
1. Abra **Minha empresa** e preencha o que quiser (nada é obrigatório): nome, CPF (ou CNPJ depois), contatos, Pix e a logomarca. Fica salvo.
2. Já usou a versão de arquivo local? Em **Administração → Salvar backup** (na versão antiga) e **Restaurar** (na nova) você leva os clientes.
3. Crie um orçamento em **Orçamentos → Novo orçamento**.

---

## Login, senha e recuperação

**Versão local (`painel-local.html`)**: na primeira vez que abrir, o painel pede para você **escolher o login e a senha**. Em seguida mostra um **código de recuperação** (16 letras e números). Guarde-o em papel ou no gerenciador de senhas: se esquecer a senha, clique em *Esqueci minha senha*, digite o código e crie outra, sem perder dados. Perdeu senha e código? A única saída é apagar os dados do navegador e restaurar um backup `.json`. Por isso faça backup em *Administração*. Observação: no modo local os dados ficam no navegador deste computador; a senha protege o acesso ao painel, mas não criptografa o arquivo guardado.

**Versão na nuvem (`index.html`)**: o login é o e-mail do usuário criado no Supabase. Para a recuperação por e-mail funcionar:
1. No Supabase, vá em *Authentication → URL Configuration*.
2. Em **Site URL** e em **Redirect URLs**, coloque o endereço do seu painel (ex.: `https://SEU-USUARIO.github.io/painel-clientes/`).
3. Em *Authentication → Providers → Email*, mantenha o cadastro público desativado.
O link de recuperação chega por e-mail, abre o painel e pede a nova senha. O envio padrão do Supabase tem limite de poucos e-mails por hora, o que é suficiente para uso pessoal.

Em ambas as versões, a página **Minha conta** (menu) permite trocar a senha e o login.

## Como funciona o fluxo comercial
- **Orçamento:** serviços, domínio e hospedagem (valores separados, com e sem), entrada em % definida por você, prazo e previsão de entrega. O PDF mostra só a entrada e o saldo na entrega.
- **Aprovar:** cria o cliente (ou soma a um existente) e as cobranças de entrada e saldo.
- **Cobranças:** registre pagamentos (total ou parcial), gere o **recibo em PDF** e cobre pelo WhatsApp. O **parcelamento** é opcional, interno e nunca aparece no PDF do cliente.
- **Renovações:** avisos de domínio e hospedagem a vencer, com mensagem pronta de WhatsApp.
- **PDF:** em cada documento há duas formas: **baixar o arquivo PDF** (funciona sem internet) ou **imprimir / salvar pelo navegador**. A padrão é escolhida em *Minha empresa*.

O PDF do orçamento **não é nota fiscal**. Ele diz isso no rodapé. Nota fiscal de verdade é emitida pela prefeitura ou pela Receita.

---

## Versões e alterações

O número da versão fica no arquivo `VERSION` e aparece no menu do app.

**Para mudar o app** (por exemplo, com o Claude Code):
1. Baixe o repositório (`git clone`) e peça a alteração. O código fica em `src/`.
2. Rode `python3 build.py` para gerar o novo `index.html`.
3. Aumente o número em `VERSION` (1.0.0 → 1.1.0), anote em `CHANGELOG.md` e faça o commit e o push.
4. Em 1 a 2 minutos o app é atualizado no computador e no celular (feche e abra o aplicativo).

**Para marcar uma versão:** no GitHub, **Releases → Create a new release**, crie a tag `v1.1.0`.
**Para voltar atrás:** em **Commits**, abra o commit bom e use **Revert** no commit problemático. Os dados não são afetados.

`python3 build.py local` gera `painel-local.html`, um arquivo único que roda no computador sem internet, guardando os dados só naquele navegador.

---

## Segurança e privacidade (LGPD)
- Só quem tem o e-mail e a senha entra. O banco bloqueia qualquer acesso sem login.
- A conexão é segura (HTTPS). O app guarda **CPF, telefone e e-mail** de clientes: use senha forte e **saia da conta** em aparelhos de outras pessoas.
- Os dados não ficam no repositório do GitHub, só no Supabase.
- Faça **backup** de vez em quando (Administração → Salvar backup). O arquivo contém CPFs, então guarde com cuidado.
- No plano gratuito, o Supabase pode **pausar** um projeto sem uso por cerca de uma semana. Basta reativar no painel do Supabase. Abrir o app com frequência evita isso.
