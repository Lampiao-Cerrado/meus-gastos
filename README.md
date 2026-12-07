# Meus Gastos

PWA de controle de gastos: orçamento, fixos, cartões, dívidas de outras pessoas e parcelas futuras.
React + TypeScript + Tailwind + Firebase (Auth + Firestore) · publicado na Vercel.

## 1. Primeira vez

```bash
npm install
cp .env.example .env.local     # no Windows: copy .env.example .env.local
```

Abra o `.env.local` e cole os valores do `firebaseConfig`
(Firebase → ⚙️ Configurações do projeto → Seus apps → meus-gastos-web).

## 2. Publicar as regras de segurança (obrigatório)

Firebase → **Firestore Database → Regras** → apague o conteúdo, cole o arquivo
`firestore.rules` inteiro e clique em **Publicar**.
Sem isso o app não consegue ler nem gravar.

## 3. Rodar no computador

```bash
npm run dev
```

Abra o endereço que aparecer (ex.: http://localhost:5173).

## 4. Enviar para o GitHub

```bash
git init
git add .
git commit -m "Projeto base Meus Gastos"
git branch -M main
git remote add origin https://github.com/SEU-USUARIO/meus-gastos.git
git push -u origin main
```

O `.env.local` **não** vai para o GitHub (está no `.gitignore`).

## 5. Publicar na Vercel

1. Vercel → **Add New → Project** → importe `meus-gastos`.
2. Framework: **Vite** (detecta sozinho).
3. Em **Environment Variables**, cadastre as mesmas 6 variáveis do `.env.local`.
4. **Deploy**.
5. Firebase → **Authentication → Configurações → Domínios autorizados** → adicione o domínio da Vercel
   (ex.: `meus-gastos.vercel.app`). Sem isso o login com Google não funciona no site.

## 6. Instalar no celular

Abra o site no celular → menu do navegador → **Adicionar à tela inicial**.

## Estrutura

```text
src/
├── lib/            regras de negócio (calc.ts) e formatação: sem Firebase
├── services/       firebase.ts · auth.ts (login, LGPD) · db.ts (Firestore)
├── context/        sessão (Auth), dados em tempo real (Data), folhas e avisos (UI)
├── components/     peças reutilizáveis (cartão, linhas, barra inferior, ícones)
├── sheets/         folhas que sobem: Novo gasto, Novo cartão, Detalhe
├── pages/          uma tela por arquivo (+ pages/auth para login/cadastro/senha)
└── styles/         mesmo visual do protótipo
```

**Nova tela:** crie `src/pages/NovaTela.tsx` e adicione a rota em `src/App.tsx`.

## Banco de dados

```text
usuarios/{uid}              perfil: nome, sobrenome, orçamento, descrições
usuarios/{uid}/cartoes      cartões (com faturas marcadas como pagas)
usuarios/{uid}/pessoas      pessoas
usuarios/{uid}/gastos       gastos (fixos, parcelados, de terceiros, itens)
```

Cada usuário só acessa `usuarios/{seu uid}` (regra no `firestore.rules`).
O app funciona offline: grava no aparelho e sincroniza quando a internet volta.

## Pendências antes de liberar para outras pessoas

- Revisar a **Política de Privacidade** (`src/pages/Privacidade.tsx`) e trocar `[seu e-mail de contato]`.
- Ativar o **App Check** no Firebase (proteção contra abuso).
