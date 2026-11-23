# TODO — Editor Visual de Schema

## 1. Conexão segura ao MongoDB

- Tela inicial `/conexao`, antes do editor. Aceitar URI completa (`mongodb://` ou `mongodb+srv://`), Database, Collection (padrão `programs`) e Operador (padrão `Schema Editor`). A URI deve ser campo de senha; após gravar, não mostrar a senha de novo, oferecendo “Trocar string”. Botões “Testar conexão”, “Salvar” e “Entrar”. “Entrar” só habilita após teste bem-sucedido.
- API guarda URI somente em `apps/api/.connection.json`, gitignored; não devolve URI inteira ao web. `POST /connection/test` recebe `{ uri, database, collection }` e responde `{ ok, programs: number }`; `PUT /connection` grava; `GET /connection` responde apenas `{ ok, database, collection, host }` sem usuário/senha. CORS limitado à origem do Vite.

## 2. Navegação e leitura de programas

- `/programas`: cards com `code` e label `916PT-BR`, busca textual e sem criação de programa. API `GET /programs` responde `{ code, label }[]` e `GET /programs/:code` entrega o documento.
- `/programas/:code`: nome do programa somente leitura e operações Salvar, Descartar e Pré-visualizar. `programStore` mantém documento carregado, rascunho, `dirty` e seleção pelo caminho do campo; `connectionStore` mantém somente status sem URI.
- Usar `src/docs/collection-schema-programs.md` (dump `CAD_PROGRAMAS`) como fixture de carga, não como catálogo fechado. Campos novos no banco devem aparecer sem hardcode. Propriedades desconhecidas devem sobreviver a carregar, editar e salvar por merge `name` em cada nível.

## 3. Fidelidade visual ao schema e aos modos

- `apps/web/src/domain/field-catalog.ts` centraliza o catálogo fechado de fieldtypes, controles, valueShape e propriedades editáveis/travadas; UI e Zustand importam o catálogo, sem espalhar códigos `918*`. Tipos criáveis: `918TX`, `918CALC`, `918NR`, `918DT`, `918LKB`, `918CKB`, `918BL`, `918RB`, `918TA`, `918IM`, `918OBJ`, `918ARR_OBJ`. `masked` e `hidden` não podem ser gravados como fieldtype. Modos são apenas `919LE`, `919SL`, `919NE`; não gravar `919FILTER`.
- UI usa controles adequados e ajudas contextuais: nome técnico obrigatório `^[a-zA-Z][a-zA-Z0-9]*$`, único entre irmãos e travado após salvar; alias obrigatório em tipo visível; tipo e nome de campos carregados travados. Ordem definida por arraste; abas por multi-select e ação Nova aba. Dois selects de modo no primeiro nível. Em filhos, mostrar “Igual ao grupo pai”, sem editar; se modo legado existir, preservar e avisar que o Admin ignora o modo do filho.
- Switches de obrigatório, grid, busca e primary; no máximo uma chave primary por nível. Tamanho só em Texto, Texto calculado e Número; casas decimais só Número; máscara selecionável só nos tipos aplicáveis, com personalizada revelada após escolha. Lista/Radio precisam opções válidas; checkbox não aceita lista arbitrária, somente boolean ou formato S/N exato. Preservar lista especial pré-existente até confirmação de normalização.
- Preservar `defaultValue`, `value`, `filterSwitchCase`, `noFilter`, `url`, `customComboCode`, `params`, `afterLookup`, `onError`, `onSuccess`, `hiddenIfOrigins`, `disableIfOrigins` e qualquer chave desconhecida; não oferecer edição leiga de valores iniciais, `fieldGroup`, `parent` ou `child`.
- Dependência escolhida entre caminhos existentes, inclusive `grupo.campo`, sem digitar caminho. O valor da dependência usa controle conforme tipo dependente: checkbox marcado/desmarcado; select/radio uma opção ou não vazio; texto livre com opção pronta não vazio; multi-valores gravam `