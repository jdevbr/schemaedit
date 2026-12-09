# Catálogo de campos do formulário dinâmico

Documento para quem constrói o editor visual de schema e para agents que comparam uma definição nova com o que a aplicação renderiza.

A aplicação não tem uma tabela de tipos. O tipo é o código em `fieldtype`. O componente `app-dynamic-form-field` escolhe o controle com `ngSwitch`. Código ausente desse catálogo não desenha controle: a tela mostra o rótulo e nada mais.

Compare com o dump real em `src/docs/collection-schema-programs.md` (collection `programs`, programa `CAD_PROGRAMAS`). O detalhe de `enabled` e `dependsFrom` também está em `src/docs/dynamic-form-field.md`.

## Onde isso vive

| Peça | Arquivo |
|---|---|
| Controle na tela | `src/app/routes/components/form/dynamic-form-field/dynamic-form-field.component.html` |
| Visibilidade, modo, máscara, combo | `.../dynamic-form-field.component.ts` |
| Montagem do `FormGroup` e validadores | `src/app/routes/components/form/field-control.service.ts` |
| Modelo do campo | `src/app/routes/components/form/field-base.ts` |
| CRUD genérico (insert/edit/filtro) | `src/app/routes/components/form/dynamic-form/` |
| Programas (abas) | `src/app/routes/pages/custom-pages/cad-programas/` |
| Tipo TypeScript do campo de programa | `cad-programas.model.ts` → `ProgramField` |

Dois fluxos usam o mesmo componente de campo:

- **dynamic-form:** CRUD genérico. `method === 'I'` usa `insertmode`; qualquer outro método usa `editmode`.
- **cad-programas:** um `FormGroup` com todos os campos. Cada aba filtra `field.tabs` e esconde `919NE`. O controle continua no formulário mesmo oculto.

## Objeto de campo

Chaves que a aplicação lê. Grave todas as que o caso usar. Não invente código de tipo.

| Chave | Uso |
|---|---|
| `name` | Chave do `FormControl` e do payload. Obrigatória. Não traduzir. |
| `alias` | Rótulo. `label` existe no modelo e não é usado. |
| `fieldtype` | Código deste catálogo. |
| `required` | `Validators.required` e asterisco no rótulo. Removido quando o campo é ocultado por dependência, origem ou modo. |
| `order` | Ordem na tela e na grade. Não desenha o controle. |
| `length` | `maxlength` em `918TX`, `918CALC` e `918NR`. |
| `editmode` | Comportamento na edição. Ver modos. |
| `insertmode` | Comportamento na inclusão. Ver modos. |
| `tabs` | Lista de códigos de aba. Sem `tabs`, o campo fica fora da faixa de abas. |
| `list` | Opções `{ id, description }`. Obrigatório em `918LKB` e `918RB`. Opcional em `918CKB` / `918BL`. |
| `subFields` | Filhos de `918OBJ` e `918ARR_OBJ`. Mesmo formato, conjunto de chaves menor. |
| `dependsFrom` | `{ field, value }`. Ver dependência. |
| `mask` | Troca o controle para máscara. Ver `masked`. |
| `numberOfDecimals` | Validador de `918NR`. Não aparece no input. |
| `hidden` | Esconde o campo. |
| `hideLabel` | Esconde o rótulo externo. |
| `primary` | Chave de busca do registro. Não altera o controle. |
| `search` / `fieldSearch` | Entra no filtro avançado. Não altera insert/edit. |
| `grid` | Coluna da grade. Não altera o formulário. |
| `filterBetween` | Dois controles `nome-filterbetween-1` e `nome-filterbetween-2`; no envio vira `valor1\|valor2`. |
| `url` / `customComboCode` / `params` | Combo `918LKB` recarregado pelo valor do campo pai. |
| `afterLookup` | Depois de um `918LKB`, recarrega combos dependentes. |
| `disableIfOrigins` | Desabilita se `programOriginCode` estiver contido na string (não é lista separada por vírgula). |
| `hiddenIfOrigins` | Esconde se o código estiver na lista separada por vírgula. Também tira `required`. |
| `fieldGroup` | Campo desenhado dentro de um grupo, não solto no formulário. |
| `parent` / `child` | Agrupamento do CRUD genérico. `parent` com `fields` é achatado no mesmo `FormGroup`. |
| `defaultValue` | Presente no schema de programas (32 vezes). **O formulário dinâmico não lê.** |
| `value` | Valor inicial em alguns fluxos de carga. Não substitui `defaultValue`. |
| `filterSwitchCase` / `noFilter` | Metadado do admin. O renderer do campo ignora. |

`id` do HTML não é propriedade do schema. O front monta `controlPath.name` (`allowTargeting.enabled`, `segmentations.0.code`) para dois campos com o mesmo `name` não dividirem o mesmo checkbox. `formControlName` continua sendo `name`.

## Tipos de campo

Códigos que o template trata:

| Código | Controle | Valor no formulário | No dump de programas |
|---|---|---|---|
| `918TX` | `<input type="text">` | string | 240 |
| `918CALC` | `<input type="text">`, igual a `918TX` | string | 0 |
| `918NR` | `<input type="number">` | string/número do input | 34 |
| `918DT` | `<input type="date">` | `YYYY-MM-DD` | 22 |
| `918LKB` | `<select>` | objeto `{ id, description }` na tela; `id` no envio | 25 |
| `918CKB` | checkbox customizado | boolean | 107 |
| `918BL` | checkbox, igual a `918CKB` | boolean | 0 |
| `918RB` | radio | string (`id` da opção) | 0 |
| `918TA` | `<textarea rows="5" cols="30">` | string | 20 |
| `918IM` | upload de imagem | `File` ou blob; `undefined` ao remover | 0 |
| `918OBJ` | card com filhos | `FormGroup` | 59 |
| `918ARR_OBJ` | card com adicionar/remover | `FormArray` de `FormGroup` | 57 |
| `hidden` | `<input type="hidden">` | string | 0 como tipo; `hidden: true` aparece 1 vez |
| `masked` | input com máscara (ngx-mask) | string | 0; a tela troca o tipo quando há `mask` |

Profundidade máxima de `subFields` no dump: 3 (`segmentations` → `subcategories` → `benefits` ou `rules`).

### `918TX` — texto

Input de texto. `length` vira `maxlength`. Sem `length`, o navegador não limita.

### `918CALC` — texto calculado

O mesmo input de `918TX`. Não há fórmula no front. O nome só documenta a intenção do schema. Para travar a edição, use `919SL`.

### `918NR` — número

Input `type="number"`. `length` também vai para `maxlength` (limite de caracteres, não de valor). `numberOfDecimals` adiciona o validador `maxDecimalPlaces`. O erro aparece debaixo do campo: "Casas decimais permitidas: N".

O serviço não converte para número na montagem. O valor segue o que o input emite.

### `918DT` — data

Input `type="date"`. Na carga, valor ISO é cortado para `YYYY-MM-DD`.

Se o campo tem `mask` e não está em modo só leitura, o tipo na tela vira `masked`. Em só leitura, vira `918TX` com a data formatada `dd/mm/aaaa` ou `dd/mm/aaaa hh:mm:ss`.

No filtro com `filterBetween`, o primeiro dos dois campos mostra o texto "até".

### `masked` — máscara

Não grave este código no banco. A tela atribui quando o campo tem `mask` e está editável.

| `mask` no schema | Máscara aplicada | Validador |
|---|---|---|
| `CPF` | `000.000.000-00` | CPF |
| `CNPJ` | `AA.AAA.AAA/AAAA-AA` | CNPJ |
| só caracteres `0`, `1`, `-`, `.`, `/`, `:`, espaço, `(`, `)` | cada `1` vira `0` (exigência do ngx-mask) | nenhum extra |
| outro texto | usado como está | nenhum extra |

O dump de programas não tem `mask`. O suporte existe para outros programas.

### `918LKB` — lista / select

`<select>`. Cada item de `list` é `{ id, description }`. A opção vazia é a primeira. A descrição passa pelo pipe `selectFormatter`.

O controle guarda o objeto inteiro. No envio, o CRUD genérico manda só `id` (`null` se vazio).

Carga: se o valor é um id solto, o serviço procura em `list` e troca pelo objeto. Se não achar, monta `{ id, description }` com o mesmo texto.

Combo remoto: `url` ou `customComboCode`, com `params[0].id` igual ao `name` do campo pai. Quando o pai muda, o filho é limpo e a lista é recarregada por `LoadComboInfo`. A mudança também emite `onSelectChange` para `afterLookup`.

### `918CKB` — checkbox

Checkbox visual (o input real fica invisível; o clique cai no rótulo). O rótulo externo some. O texto visível é `alias` dentro do checkbox.

O `FormControl` é boolean.

Sem `list`, é `true` para `true`, `'true'`, `'S'`, `1`, `'1'`. Qualquer outro valor inicial vira `false`.

Com `list`, o serviço procura `description === 'checked'` e `description === 'unchecked'`. O `id` desses itens é o valor marcado/desmarcado. Se não achar, usa `'S'` e `'N'`. Exemplo real no dump:

```text
list: [
  { id: true, description: 'checked' },
  { id: false, description: 'unchecked' }
]
```

Na carga, `id: true` marca o checkbox. O controle continua boolean.

No envio do CRUD genérico, se existe `list`, o código indexa `possibleValues[item.id] = item.description` e depois lê `possibleValues.checked`. Com o exemplo acima a chave gravada é `"true"`, não `"checked"`, então a leitura de `.checked` não acha o item. No aninhado (`918OBJ` / `918ARR_OBJ`) o fallback é `'S'` / `'N'`. No campo de primeiro nível o valor pode sair `undefined`.

O editor deve gravar `list` nesse formato quando o checkbox não for só boolean. Não conte com o payload de primeiro nível devolver `id: true`.

`defaultValue` e `value: true` no schema de `campaignActive` não são aplicados por `toFormGroup`. Sem valor vindo do registro, o checkbox nasce `false`.

### `918BL` — checkbox booleano

Mesmo HTML e a mesma coerção de `918CKB`. O envio do CRUD genérico não tem ramo para `918BL`: o boolean segue cru, a menos que outro formatador rode. Não há ocorrência no dump de programas.

### `918RB` — radio

Um radio por item de `list`. `value` do input é `radio.id` (string). `radio.description` é o texto. Todos os radios do campo compartilham o mesmo `name` HTML (`controlId`) e o mesmo `formControlName` (`field.name`). Não há coerção especial na montagem do form.

### `918TA` — textarea

`rows="5"`, `cols="30"`. Ocupa a linha inteira no CRUD genérico e nas abas de programas. `length` não é aplicado no textarea.

### `918IM` — imagem

`app-image-uploader`. Extensões fixas no template: `jpeg`, `jpg`, `bmp`. Não vêm do schema. O `name` do campo é a chave do controle e também o `tipo_imagem` enviado em `filterKeys`. Valor: arquivo escolhido, blob carregado, ou `undefined` ao remover. O modal de CRUD tira a imagem do payload e envia à parte.

### `918OBJ` — objeto aninhado

Card com o `alias`. Cada item de `subFields` é outro `app-dynamic-form-field` no `FormGroup` deste campo.

Largura interna: `918TA`, `918OBJ` e `918ARR_OBJ` em `col-md-12`; o resto em `col-md-6`.

Filhos usam `insertmode` / `editmode` próprios quando gravados (`childFieldMode` no Admin Plus); omitidos, herdam o `fieldmode` do grupo pai. `919NE` no filho oculta só aquele campo dentro do card.

O envio percorre `subFields` e formata checkbox com `list` e `918LKB`.

### `918ARR_OBJ` — lista de objetos

Card com "Adicionar Item" e "Remover". Cada item é um `FormGroup` com os `subFields`. Lista vazia mostra "Nenhum item cadastrado". O `id` HTML do filho inclui o índice (`segmentations.0.code`).

### `hidden`

Input oculto. Também é forçado quando o modo efetivo é `919NE`. Não mostra erro de obrigatório. `onlyViewMode` esconde até o input hidden.

## Modos `919*`

Sempre grave `insertmode` e `editmode`. São independentes.

| Código | Tela | Edição | Controle no form |
|---|---|---|---|
| `919LE` | visível | editável | sim |
| `919SL` | visível | travado (`readonly` / clique bloqueado) | sim; o valor entra no payload (`getRawValue` em programas) |
| `919NE` | oculto | — | ver abaixo |

Quem escolhe o código:

- CRUD genérico: inclusão usa `insertmode`; edição usa `editmode`.
- Abas de programas: `formMode === 'edit'` usa `editmode`; senão `insertmode`. Campo `919NE` sai da lista visível e permanece no `FormGroup`.
- Grupo de campos do CRUD: `values` vazio usa `insertmode`; registro carregado usa `editmode`.

Inclusão no CRUD genérico: só entram no form campos com `919LE` ou `919SL` (ou campo com `parent`). `919NE` não ganha controle.

Edição no CRUD genérico: todos os campos ganham controle. `editmode === '919NE'` marca `hidden` e o template não monta o componente.

`919FILTER` não é schema. Os modais de filtro e relatório atribuem esse código na hora. No campo, ele não é `919NE` nem `919SL`, então o controle fica editável. Não grave `919FILTER` no banco.

Código `919*` desconhecido se comporta como editável, mas na inclusão do CRUD genérico fica de fora porque o filtro só aceita `919LE` e `919SL`.

`onlyViewMode` trava tudo e esconde o botão salvar, independente do modo.

## Dependência e interruptor `enabled`

`dependsFrom`:

```json
{ "field": "allowTargeting.enabledAllowTargeting", "value": "true" }
```

`field` é o `name` ou um caminho com ponto (`grupo.campo`). A busca é no form local e depois no form raiz. Maiúsculas não importam.

Se o segmento começa com `enabled` e o grupo tem um único controle cujo nome começa com `enabled`, esse controle é usado. Assim `allowTargeting.enabled` e `allowTargeting.enabledAllowTargeting` apontam para o mesmo checkbox. Dois `enabled*` no mesmo grupo não são adivinhados: só o nome exato vale.

`value`:

| Valor | Esconde quando |
|---|---|
| `true`, `'true'`, `'S'` | o controle não está marcado (`true`, `'true'`, `'S'`, `1`) |
| `false`, `'false'`, `'N'` | o controle está marcado |
| `'NOT NULL'` | o controle está vazio |
| outro texto | lista separada por vírgula; esconde se o valor atual não está na lista |
| lookup | compara `currentValue.id` |

Ao esconder, o front limpa o controle (`undefined`, `reset` do grupo ou `clear` da lista) e tira `required`.

Interruptor local: se o `FormGroup` atual tem um único campo `enabled*`, os outros campos desse grupo somem enquanto ele estiver desmarcado. O próprio interruptor continua. Isso vale para `enabled` e para `enabledAllowTargeting`. Não precisa repetir `dependsFrom` nos irmãos.

Campo de outra aba, como `segmentations`, não é irmão desse grupo. Ele precisa do `dependsFrom` com o caminho completo.

### `dependsFrom` dentro de listas (`918ARR_OBJ`)

Cada item de uma lista repetível é um `FormGroup` próprio. O Admin procura `dependsFrom.field` primeiro no grupo local e depois no formulário raiz.

| Situação | `dependsFrom.field` | Exemplo |
|---|---|---|
| Irmão no mesmo objeto/lista | só o `name` | `{ "field": "type", "value": "loyalty" }` em `loyaltyMultiplierCount` ao lado de `type` em `benefits` |
| Outro card / grupo na raiz | caminho com ponto | `allowTargeting.enabledAllowTargeting` |
| Interruptor local `enabled*` | nome do irmão ou alias `enabled` | `enabledSettings` ou `enabled` se houver um único `enabled*` no grupo |

Evite caminho completo para irmão dentro de `918ARR_OBJ` (ex.: `segmentations.subcategories.benefits.type`): o `getControlByPath` no form local costuma não resolver e a dependência é **ignorada** — o campo permanece visível.

Em `value`, vírgula separa **ids aceitos** (lookup), não dois valores literais concatenados (`loyalty`, não `"true,loyalty"` como um id único).

## Abas, largura e grade

**Abas.** No CRUD, campo sem `tabs` fica na faixa de cima. Campo com `tabs` só aparece na aba cujo `code` está na lista. Em programas, `fieldsFor` exige `tabs` contendo o código da aba; campo sem aba não aparece em aba nenhuma, mas continua no form.

**Largura no CRUD.** `918TA`, `918OBJ` e `918ARR_OBJ` ocupam `col-md-12`. Os outros usam `col-md-12`, `col-md-6` ou `col-md-4` conforme a quantidade de campos visíveis. Se os dois modos são `919NE`, a classe de coluna fica vazia.

**Largura nas abas de programas.** Os três tipos acima em `col-md-12`; o resto em `col-md-6`.

**Grade.** `grid: true` cria coluna, ordenada por `order`. `primary` monta a chave do registro. Nenhum dos dois muda o input.

## Carga e envio

Montagem (`toFormGroup`):

- Sem valor: string vazia, exceto checkbox (boolean) e objeto/lista (grupo ou array).
- `918OBJ`: objeto aninhado. Valor que não é objeto vira `{}`.
- `918ARR_OBJ`: array de objetos. Valor que não é array vira lista vazia.
- Chave do valor pode estar em outro caso (`name`, `NAME`, `name` minúsculo).

Envio do CRUD (`formatFieldsToSend`):

| Tipo | Sai no payload |
|---|---|
| `918LKB` | `id` |
| `918CKB` com `list` | ver a ressalva do checkbox |
| `918CKB` sem `list` | boolean |
| `918OBJ` / `918ARR_OBJ` | objeto/array; filhos checkbox e lookup formatados |
| `filterBetween` | `valor1\|valor2` |
| demais | valor cru do form |

Programas usam `formatCadProgramasPayload` em cima de `getRawValue()`, com a mesma ideia para checkbox, lookup, objeto e lista.

## O que o dump tem e a tela ignora

- `defaultValue` (32 campos). O checkbox não nasce marcado por causa dessa chave.
- `editmode` / `insertmode` dentro de `subFields` só entram em efeito se gravados; senão herdam o pai.
- `filterSwitchCase`, `noFilter`, `search`, `grid`, `primary`, `order` no desenho do input.
- `list` do `918CKB` não muda o widget: continua um checkbox, não um grupo de opções.

## O que a tela trata e o dump de programas não usa

`918CALC`, `918BL`, `918RB`, `918IM`, `masked`, `hidden` como `fieldtype`, `mask`, `url`, `customComboCode`, `params`, `disableIfOrigins`.

Podem ser oferecidos no editor. Para o programa `CAD_PROGRAMAS` atual, não aparecem.

## Regras para gerar um campo válido

1. `name`, `fieldtype` e `required` sempre.
2. `alias` em tudo que o usuário vê. Sem `alias`, o rótulo fica vazio (checkbox incluso).
3. `insertmode` e `editmode` na raiz são obrigatórios no editor. Em `subFields`, configure no wizard para controlar visibilidade do filho no Admin Plus.
4. `918LKB` e `918RB` exigem `list` com `id` e `description`.
5. `918OBJ` e `918ARR_OBJ` exigem `subFields`.
6. Um único campo `enabled*` por objeto, se a ideia é esconder o resto do card.
7. Dependência entre cards usa `dependsFrom.field` com caminho (`allowTargeting.enabledAllowTargeting`).
8. Campo de aba de programas precisa de `tabs` com o código da aba (`general`, `segmentacao`, …).
9. Não grave `masked` nem `919FILTER`.
10. Não renomeie `name` para resolver `id` duplicado. O front já separa o `id` HTML.
