export type DocSection = { id: string; title: string; body: string };

export const DOC_SECTIONS: DocSection[] = [
  {
    id: 'start',
    title: 'Começar',
    body: `O Schema Editor altera o documento programs no Mongo. O Admin Plus renderiza o mesmo schema em formulários dinâmicos.

Cada lista (listagem, formFields de ação, etc.) é independente — copiar um campo não copia automaticamente os alvos de dependsFrom em outra lista.`,
  },
  {
    id: 'modes',
    title: 'Modos 919*',
    body: `919LE — pode editar · 919SL — só visualizar · 919NE — não mostra na tela (insert ou edit).

Filhos de 918OBJ/918ARR_OBJ: o Admin ignora insertmode/editmode do filho e usa o modo do grupo pai.`,
  },
  {
    id: 'enabled',
    title: 'Interruptor enabled*',
    body: `Um único filho cujo name começa com enabled por grupo 918OBJ.

Quando desmarcado, o Admin esconde os irmãos do mesmo grupo (sem precisar dependsFrom em cada um).

Nome sugerido: enabled + sufixo do grupo (ex.: enabledAllowTargeting). Rótulo comum: "Ativar?".`,
  },
  {
    id: 'dependsFrom',
    title: 'dependsFrom',
    body: `Formato: { "field": "caminho.ou.nome", "value": "..." }.

O campo some quando a condição NÃO é satisfeita; o Admin limpa o valor e remove required temporário.

Valores comuns em value:
· true / false — checkbox marcado ou desmarcado (também S/N)
· NOT NULL — exige valor preenchido no campo alvo
· id ou id1,id2 — para 918LKB/918RB (compara o id da opção; vírgula = lista de ids aceitos)

Irmãos no mesmo grupo: use só o name (ex.: type), não o caminho completo — obrigatório dentro de 918ARR_OBJ.

Entre cards/abas: caminho com ponto (ex.: allowTargeting.enabledAllowTargeting).

Exemplo segmentações (benefits dentro de listas):
· type (918LKB) com id loyalty
· loyaltyMultiplierCount com { "field": "type", "value": "loyalty" }

Se o Admin não achar o controle (getControlByPath), a dependência é ignorada e o campo fica sempre visível.

O back resolve alias enabled quando há um único interruptor no grupo.`,
  },
  {
    id: 'lookup',
    title: 'lookupQuery e afterLookup',
    body: `918LKB com list: [] e lookupQuery: o back executa a consulta ao abrir a ação e devolve list[] com { id, description }. A 1ª coluna do SELECT vira id, a 2ª vira rótulo.

afterLookup.filters: [ "program" ] — quando o campo program muda, o Admin recarrega este combo com filtro (loadAfterCombo). Não substitui dependsFrom (não esconde; filtra opções).

Combos remotos (url, customComboCode, params) continuam editáveis via JSON no inspetor.`,
  },
  {
    id: 'origins',
    title: 'Origens do programa',
    body: `hiddenIfOrigins — códigos separados por vírgula; oculta se programOriginCode estiver na lista.

disableIfOrigins — o Admin compara a string inteira com programOriginCode (não é lista CSV).`,
  },
  {
    id: 'editor',
    title: 'Fluxos do editor',
    body: `· Aplicar nesta lista / Aplicar nas cópias — escolha as listas (checkboxes). Por padrão copia propriedades leves (alias, modos, dependsFrom, list…). Mudança de tipo ou filhos exige substituição completa do nó.
· Relatório após copiar — mostra listas atualizadas e ignoradas (caminho ausente, nada a propagar).
· Alinhar com listagem — no contexto de uma ação/aba, copia a árvore canônica (mesmos names) e normaliza dependsFrom.
· Drift listagem × cópias — relatório informativo (alias, modos, dependsFrom); não bloqueia salvar.
· Renomear reescreve dependsFrom nesta lista (rewriteDependsFrom).
· Validação: listagem rigorosa; ações/abas relaxam alias/modos só na raiz (legado).
· Prévia da aba — drawer largo, abas da ação, simulador agrupado (name + caminho), origem programOriginCode, campos ocultos em fantasma; combos remotos só mock. Valide no Admin Plus quando necessário.`,
  },
];