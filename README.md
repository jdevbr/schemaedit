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

A API escuta em `http://localhost:4000`; Vite atende `http://localhost:60207` e encaminha `/api` para a API. `pnpm dev` inicia ambos. Comandos de qualidade: `pnpm check`, `pnpm test` e `pnpm build`.

## Conexão MongoDB

Acesse `http://localhost:60207/conexao`. Use parâmetros do cluster ou a URI completa, informe database e collection (padrão `programs`). Teste, salve localmente (`apps/api/.connection.json`) e entre. A senha não é devolvida pela API. O arquivo de configuração é ignorado pelo Git.

## Escopo do editor e limites de gravação

A edição visual é guiada pelo catálogo de fieldtypes e modos do prompt. `sqlInstruction.fields` é a fonte canônica. No merge de gravação, chaves desconhecidas do documento original são preservadas somente nos campos existentes que continuam pareados por `name` (inclusive recursivamente em `subFields`). Isso não é preservação universal nem um overwrite cego: somente propriedades da allowlist editável são aceitas do candidato; propriedades não permitidas ou extras enviadas pelo cliente não substituem os valores originais.

A lista editada de campos tem semântica de substituição: um campo original omitido da lista é removido, e campos novos são incluídos. No comportamento interno da função pura `mergeFieldsByName`, para um campo existente a chave `subFields` omitida no candidato mantém o valor original; `subFields: undefined` explicitamente presente o limpa; `subFields: []` o substitui por lista vazia; uma lista não vazia é mesclada recursivamente por `name`, removendo filhos originais que não aparecem nela. Porém, `JSON.stringify` omite propriedades cujo valor é `undefined`, portanto `subFields: undefined` explícito não atravessa o contrato HTTP JSON: no transporte HTTP, `subFields` omitida e `subFields: []` são representáveis, e `[]` limpa os filhos. Outros valores fornecidos para `subFields` são copiados pela allowlist sem normalização — a validação deve rejeitar formato inválido. Essas regras descrevem o merge de campos, não uma garantia de preservação de qualquer outra parte do documento.

Na gravação, `actions[].formFields` e os `sqlInstruction.fields` de blocos aninhados são **mesclados por `name` com o rascunho** (`mergeActionLists` / `mergeFieldsByName`), não re-sincronizados automaticamente com a listagem (`syncActions` existe para ferramentas explícitas, não roda no PUT). Ações DELETE no modelo legado retêm subconjuntos via `restrict` nas ferramentas de alinhamento. Metadados da ação (`tabs`, `labels`, `customHandler`) editados no rascunho passam a ser persistidos quando enviados no candidato.

Propriedades `dependsFrom`, `list`, `mask`, `length`, `numberOfDecimals`, `lookupQuery` e `afterLookup` só são **removidas** quando o candidato envia a chave com valor `null` explícito; omitir a chave **preserva** o valor já gravado. O save bloqueia perda silenciosa de `lookupQuery`, `dependsFrom` ou `list` não vazios em qualquer contexto (listagem ou cópias de ação).

**Alinhar com listagem** atualiza só a interseção de `name`s; campos só na cópia são removidos e campos só na listagem não são adicionados — confirme no diálogo antes de aplicar. Passos SQL usam perfil `sql`; formulários de ação usam perfil `form`.

Referências `dependsFrom` em qualquer cópia são validadas contra os caminhos canônicos antes do `replaceOne`. `plan.md` e `TODO.md` guardam decisões adicionais.

Os testes do pacote compartilhado exercitam essas regras em funções puras. Não há, nesta validação, teste de integração de gravação contra a API/MongoDB; não use MongoDB real como parte dos testes locais.
