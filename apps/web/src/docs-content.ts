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

Filhos de 918OBJ/918ARR_OBJ: no Admin Plus, insertmode/editmode do filho valem quando gravados; omitidos, herdam o modo do grupo pai (919NE oculta o filho no grupo).`,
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

Dentro de 918OBJ ou 918ARR_OBJ o Admin grava só o id do LKB. A grade da listagem não resolve lookup no aninhado — use um par como em campaigns: campaignid (918LKB com lookupQuery) e campaignname (918TX sem lookupQuery) para persistir o nome exibido.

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
· Arrastar na árvore — reordena irmãos no contexto aberto. Na listagem (canônica), a mesma ordem propaga para formFields das ações, sqlInstruction dos passos e abas de página (só campos que já existem em cada cópia; propriedades específicas da cópia são preservadas).
· Alinhar com listagem — diálogo com o que será atualizado (drift), remoções opcionais (desmarque para preservar campos só na cópia), inclusões da listagem quando o pai já existir, e opção de alinhar só a subárvore do campo selecionado. Remoções confirmadas entram nos guardrails do Salvar. Passos SQL usam perfil de gravação.
· Trecho JSON — omitir uma chave preserva o valor gravado; use null explícito para limpar dependsFrom, list, lookupQuery, etc.
· Paridade / sincronizar — hub único com drift agrupado por contexto, Alinhar por lista e atalho para sincronizar todas as ações (não altera abas de página).
· Drift listagem × cópias — mesmo hub (chip no título quando há diferenças); não bloqueia salvar.
· Modo estrito — botão no topo abre explicação; com o switch ligado, avisos de cópia (alias/modos) bloqueiam o Salvar até corrigir ou alinhar.
· Reordenar na listagem — pode remover campos só nas cópias; confirme no diálogo.
· Salvar — revisão de impacto quando lookup/depends/list/tipo mudam.
· Renomear reescreve dependsFrom nesta lista (rewriteDependsFrom).
· Validação: listagem rigorosa; ações/abas relaxam alias/modos só na raiz (legado).
· Prévia da aba — drawer largo, abas da ação, simulador agrupado (name + caminho), origem programOriginCode, campos ocultos em fantasma; combos remotos só mock. Valide no Admin Plus quando necessário.`,
  },
];