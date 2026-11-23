# Editor Visual de Schema

Aplicação React + TypeScript + Vite + Material UI + Zustand para edição visual do schema `sqlInstruction.fields` da collection MongoDB `programs`. A API Express é a única parte que se conecta ao MongoDB; a string de conexão fica em `apps/api/.connection.json` e nunca é enviada ao navegador.

## Requisitos

Node.js 20+ e pnpm 10.18.0. Instale as dependências na raiz:

```bash
pnpm install
```

Em desenvolvimento local, abra dois terminais (ou use `pnpm dev`):

```bash
pnpm dev:api
pnpm dev:web
```

A API escuta em `http://localhost:4000`; Vite atende `http://localhost:3000` e encaminha `/api` para a API. `pnpm dev` inicia ambos. Comandos de qualidade: `pnpm check`, `pnpm test` e `pnpm build`.

## Conexão MongoDB

Acesse `/conexao`, informe a URI completa (`mongodb://...` ou `mongodb+srv://...`), o database e a collection (padrão `programs`). Teste a conexão, salve e então entre. A URI persistida não volta para a interface: use “Trocar string” para substituí-la. O arquivo local de configuração é ignorado pelo Git. Não use credenciais em logs ou no frontend.

## Escopo do editor

A edição visual é guiada pelo catálogo de fieldtypes e modos do prompt. `sqlInstruction.fields` é a fonte canônica; campos desconhecidos são preservados, e `actions[].formFields` sincroniza automaticamente na gravação. A aplicação não migra os valores existentes dos programas quando um campo é excluído/recriado. `plan.md` e `TODO.md` guardam as decisões e critérios detalhados.
