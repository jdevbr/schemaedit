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

A API escuta em `http://localhost:4000`; Vite atende `http://localhost:5173` e encaminha `/api` para a API. `pnpm dev` inicia ambos. Comandos de qualidade: `pnpm check`, `pnpm test` e `pnpm build`.

## Conexão MongoDB

Acesse `/conexao`, informe a URI completa (`mongodb://...` ou `mongodb+srv://...`), o database e a collection (padrão `programs`). Teste a conexão, salve e então entre. A URI persistida não volta para a interface: use “Trocar string” para substituí-la. O arquivo local de configuração é ignorado pelo Git. Não use credenciais em logs ou no frontend.

## Escopo do editor e limites de gravação

A edição visual é guiada pelo catálogo de fieldtypes e modos do prompt. `sqlInstruction.fields` é a fonte canônica. No merge de gravação, chaves desconhecidas do documento original são preservadas somente nos campos existentes que continuam pareados por `name` (inclusive recursivamente em `subFields`). Isso não é preservação universal nem um overwrite cego: somente propriedades da allowlist editável são aceitas do candidato; propriedades não permitidas ou extras enviadas pelo cliente não substituem os valores originais.

A lista editada de campos tem semântica de substituição: um campo original omitido da lista é removido, e campos novos são incluídos. No comportamento interno da função pura `mergeFieldsByName`, para um campo existente a chave `subFields` omitida no candidato mantém o valor original; `subFields: undefined` explicitamente presente o limpa; `subFields: []` o substitui por lista vazia; uma lista não vazia é mesclada recursivamente por `name`, removendo filhos originais que não aparecem nela. Porém, `JSON.stringify` omite propriedades cujo valor é `undefined`, portanto `subFields: undefined` explícito não atravessa o contrato HTTP JSON: no transporte HTTP, `subFields` omitida e `subFields: []` são representáveis, e `[]` limpa os filhos. Outros valores fornecidos para `subFields` são copiados pela allowlist sem normalização — a validação deve rejeitar formato inválido. Essas regras descrevem o merge de campos, não uma garantia de preservação de qualquer outra parte do documento.

Na gravação, `actions[].formFields` e os `sqlInstruction.fields` de blocos aninhados em `actions[].actions[]` são derivados a partir dos campos canônicos. Ações não-DELETE recebem os campos canônicos e mantêm, para os mesmos nomes, os modos, `tabs` e metadados específicos da cópia anterior; perfis SQL propagam estrutura (`name`, `fieldtype`, `required`, `primary`, `order`) sem sobrescrever chaves extras já gravadas no banco. Ações DELETE têm comportamento especial: retêm somente o subconjunto de campos que já existia na ação, também recursivamente para filhos; campos canônicos novos não são acrescentados à ação de exclusão. Referências `dependsFrom` em qualquer cópia são validadas contra os caminhos canônicos antes do `replaceOne`. A aplicação não migra os valores existentes dos programas quando um campo é excluído/recriado. `plan.md` e `TODO.md` guardam as decisões e critérios detalhados.

Os testes do pacote compartilhado exercitam essas regras em funções puras. Não há, nesta validação, teste de integração de gravação contra a API/MongoDB; não use MongoDB real como parte dos testes locais.
