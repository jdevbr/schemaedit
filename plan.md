# Plano — Editor Visual de Schema

## Objetivo e escopo

Construir um editor visual em português para `sqlInstruction.fields` dos documentos da collection MongoDB `programs`, com conexão configurável, navegação por programas, edição guiada, preservação de propriedades desconhecidas, prévia de formulário e gravação validada via API. Stack obrigatória: React, TypeScript, Vite, Material UI e Zustand; API Node/Express separada. A tela `/conexao` aceitará a connection string/URI completa do MongoDB (por exemplo `mongodb://...` ou `mongodb+srv://...`), além de database e collection; terá ações explícitas para testar a conexão, salvar a configuração e entrar no editor. O campo será do tipo senha, a URI será mantida exclusivamente em `apps/api/.connection.json`, fora do bundle e ignorada pelo Git, e nunca será devolvida à web. Depois de salva, a senha não será reapresentada; haverá ação para trocar a string. Não haverá CRUD de programas, edição de SQL/tableJoins/permissões, nem migração dos dados de programas de fidelidade.

## Abordagem de implementação

A API Express será a única camada que usa o driver MongoDB. Implementará teste e persistência da conexão, leitura de programas e documento por `code`, e substituição integral do documento com validação antes do `PUT`. A resposta de conexão exporá somente estado sem credenciais (`ok`, database, collection e host). CORS ficará limitado à origem do Vite. A sincronização de `actions[].formFields` será derivada dos campos canônicos: mesclar por `name`, preservar modos específicos já existentes em actions, incluir novos campos em INSERT/UPDATE e não adicionar campos a DELETE.

O frontend será uma aplicação de páginas com rotas `/conexao`, `/programas` e `/programas/:code`. O catálogo fechado de tipos e modos ficará centralizado em `field-catalog.ts`; os formulários não distribuirão códigos `918*` pela UI. O documento carregado e o rascunho, estado `dirty` e seleção por caminho ficarão em `programStore`; conexão sem segredo, em `connectionStore`. O merge por `name` e a edição imutável preservarão propriedades desconhecidas em todos os níveis. A validação em português será reutilizada na UI e na API, cobrindo os caminhos aninhados, unicidade por irmãos, modos, tipos, dependências, abas, interruptores `enabled*`, chaves `primary`, options e imutabilidade de `name`/`fieldtype` existentes.

O editor terá ciclo completo de criação, edição, ordenação e exclusão de campos. A partir da árvore será possível adicionar campos de primeiro nível e filhos dentro de qualquer grupo ou lista repetível, abrir e alterar campos existentes pelo wizard, mover a ordem entre irmãos por arraste e remover um campo ou subcampo. Isso valerá em profundidade recursiva, não só para os campos da raiz. O usuário poderá criar e editar labels e abas, associar uma ou mais abas a cada campo e pré-visualizar as alterações antes de salvar; não poderá criar/excluir programas nem editar manualmente as cópias de `actions[].formFields`, que serão apenas consultáveis e sincronizadas na gravação. Nomes técnicos e tipos de campos já carregados ficarão travados; para trocar um tipo, o fluxo será excluir e criar novamente, com confirmação pelo nome e aviso de que os dados existentes não migram. A exclusão também exigirá digitar o `name` e confirmará o impacto nos dados. Descartar reverte todo o rascunho ao documento carregado; salvar valida antes de enviar e mostra os erros da API sem ocultá-los.

A árvore será ordenável por aba, o wizard Material UI terá quatro etapas e a edição de labels/abas ocorrerá em telas simples. A prévia será somente leitura e aproximará os controles MUI com suporte a objetos/listas recursivos, abas, required e modos. Serão fornecidos testes Vitest para validação e preservação de dados; o fixture será uma amostra reduzida derivada do documento anexado, nunca a lista fechada de campos.

## Estrutura prevista

- `apps/web/`: React + TypeScript + Vite; `src/domain/field-catalog.ts`, validação, stores Zustand, componentes do wizard/árvore/prévia e páginas/rotas.
- `apps/api/`: Express e MongoDB; rotas HTTP, serviço de conexão local ignorada pelo Git, validação compartilhada/compatível e sincronização de actions.
- `packages/shared/`: tipos e validações reutilizados por web/API, evitando divergência entre validação local e remota.
- `src/docs/` ou `docs/`: documentação de execução, catálogo recebido e notas do schema; `fixtures/`: fixture reduzido de `CAD_PROGRAMAS` sem credenciais.
- Raiz: workspace pnpm, comandos para iniciar web e API juntos, README, `plan.md`, `TODO.md` e `/manus-routes.json` para as rotas suportadas.

## Fluxo de build e execução

Usar workspace pnpm com versões e scripts declarados. `npm run dev` iniciará Vite e Express em conjunto; o frontend usará API relativa/configurável em desenvolvimento, com o proxy do Vite direcionando `/api` para `localhost:4000`, e a origem permitida pela API será somente a origem do Vite. O listener do Preview servirá a aplicação web na porta configurada do projeto; a API será executada como segundo processo declarado no runtime. Testes e typecheck estarão expostos na raiz. README documentará instalação, configuração local e os dois comandos/serviços. Não haverá conexão Mongo durante build nem segredo embutido no cliente.

## Direção visual

Três direções consideradas: **Estúdio editorial de schema** (probabilidade 0,08), **Console neon de engenharia** (0,06) e **Administração em papel técnico** (0,04). Escolha: Estúdio editorial de schema.

- **Movimento:** ferramenta administrativa contemporânea com hierarquia editorial, inspirada em consoles de produto bem acabados, não em um formulário CRUD genérico.
- **Princípios:** clareza para pessoas não técnicas; densidade controlada para estruturas complexas; estados e restrições sempre explicados; consistência entre árvore, wizard e prévia.
- **Cor:** base marfim fria e superfícies brancas para leitura prolongada; azul-petróleo como cor de ação e seleção; verde/âmbar/vermelho reservados para estado, alerta e erro.
- **Layout:** cabeçalho compacto e três zonas de trabalho com proporções assimétricas: navegação hierárquica à esquerda, edição central e prévia à direita, recolhíveis em telas menores.
- **Elementos de assinatura:** trilha de caminho para campos aninhados; marcador visual de tipo junto ao campo; cartões de seção com números de contagem e estados de alteração.
- **Interação:** ações destrutivas sempre nomeiam o campo e pedem confirmação; controles inválidos explicam a causa no próprio contexto; autosseleção e foco facilitam a criação sem esconder as regras.
- **Animação:** transições curtas (120–180 ms) em expansão de grupos, troca de etapa e feedback de salvamento; sem movimento contínuo ou essencial para compreensão.
- **Tipografia:** Inter (ou sans-serif equivalente disponível) para interface; escala enxuta com títulos de página 24–28 px, seção 16–18 px e campos 14 px.
- **Essência da marca:** editor de schema que transforma configuração técnica de Admin Plus em uma tarefa visual compreensível; personalidade precisa, acolhedora e confiável.
- **Voz:** frases diretas, explicando consequência sem jargão desnecessário. Exemplos: “Este nome é a chave gravada no programa; renomear quebra os dados.” e “O Admin só reconhece um interruptor neste grupo.”
- **Marca/logotipo:** wordmark tipográfico “Schema / Editor” acompanhado por três nós conectados em uma árvore, construído em SVG/CSS sem depender de imagem decorativa.
- **Cor de assinatura:** azul-petróleo profundo.

## Restrições e decisões

O dump real é uma fixture de carga, não uma definição completa nem fonte para hardcode da lista de campos. Tipos e modos são os conjuntos fechados descritos no material fornecido. `masked` e `hidden` não serão valores de `fieldtype`, e `919FILTER` não será gravado. O valor da URI nunca retornará pela API após salvar. Campos que o editor não entende serão mantidos durante edição e round-trip. O servidor Mongo depende da conexão configurada pelo operador; a implementação não presumirá uma instância remota pré-configurada.
