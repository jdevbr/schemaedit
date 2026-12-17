import { useEffect, useMemo, useState } from 'react';
import { json } from '@codemirror/lang-json';
import CodeMirror from '@uiw/react-codemirror';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from '@mui/material';
import ViewColumnRounded from '@mui/icons-material/ViewColumnRounded';
import AddRounded from '@mui/icons-material/AddRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import SettingsEthernetRounded from '@mui/icons-material/SettingsEthernetRounded';
import {
  FIELD_MODES,
  FIELD_TYPES,
  issueRelatesToFieldPath,
  JSON_CLEARABLE_FIELD_KEYS,
  isContainerFieldType,
  mergeFieldFromJsonResult,
  type AppliedRemediationRecord,
  type EditorContext,
  type FieldCopyCoverage,
  type FieldShapeDrift,
  type RemediationItem,
  type SchemaField,
  type ValidationIssue,
  fieldHasRemoteList,
  fieldParityAcrossContexts,
  hasNestedLookupDisplayLabelSibling,
  isNestedLookupDisplayLabelSibling,
  resolveNestedLookupDisplayLabelSibling,
  NESTED_LKB_MISSING_LABEL_SIBLING,
  NESTED_LKB_GRID_MISLEADING,
  type ProgramDocument,
} from '@schema/shared';
import { FieldCopyCoverageHint } from './FieldCopyCoverageHint';
import { FieldRemediationPanel } from './FieldRemediationPanel';
import { FieldTree } from './FieldTree';

type Props = {
  field: SchemaField;
  path: string;
  siblingFields?: SchemaField[];
  contextId?: string;
  contexts?: EditorContext[];
  shapeDrift?: FieldShapeDrift[];
  issues: ValidationIssue[];
  remediationItems?: RemediationItem[];
  appliedRecords?: AppliedRemediationRecord[];
  appliedRemediationKeys?: Set<string>;
  focusRemediationKey?: string | null;
  onApplyRemediation?: (item: RemediationItem) => void;
  lockIdentity: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAddChild: (path: string) => void;
  onSelect: (path: string) => void;
  onEditChild: (path: string) => void;
  onDeleteChild: (path: string, field: SchemaField) => void;
  onApply: (field: SchemaField, removedPaths: string[]) => void;
  onApplyCopies?: () => void;
  onJsonDirtyChange?: (dirty: boolean) => void;
  program?: ProgramDocument;
  copyCoverage?: FieldCopyCoverage | null;
  sourceContextLabel?: string;
  onAlignContext?: (contextId: string, fieldPath: string) => void;
  /** Listagem / aba de página: toggles rápidos para grade e busca (Admin Plus GET /list). */
  contextKind?: EditorContext['kind'];
};

const container = (field: SchemaField) => ['918OBJ', '918ARR_OBJ'].includes(field.fieldtype);
const jsonExtensions = [json()];

export function FieldInspector({
  field,
  siblingFields = [],
  path,
  contextId,
  contexts = [],
  shapeDrift = [],
  issues,
  remediationItems = [],
  appliedRecords = [],
  appliedRemediationKeys,
  focusRemediationKey,
  onApplyRemediation,
  lockIdentity,
  onEdit,
  onDelete,
  onAddChild,
  onSelect,
  onEditChild,
  onDeleteChild,
  onApply,
  onApplyCopies,
  onJsonDirtyChange,
  program,
  copyCoverage,
  sourceContextLabel,
  onAlignContext,
  contextKind,
}: Props) {
  const listDisplayContext = contextKind === 'list' || contextKind === 'page-tab';
  const patchField = (patch: Partial<SchemaField>) => onApply({ ...field, ...patch }, []);
  const editorExtensions = useMemo(() => jsonExtensions, []);
  const [text, setText] = useState(() => JSON.stringify(field, null, 2));
  const [dirty, setDirty] = useState(false);
  const [jsonError, setJsonError] = useState('');
  const [pending, setPending] = useState<{ field: SchemaField; removedPaths: string[]; mode: 'patch' | 'structural' } | null>(null);
  const [branchOpen, setBranchOpen] = useState<Set<string>>(() => new Set());
  const toggleBranch = (item: string) => setBranchOpen((current) => { const next = new Set(current); if (next.has(item)) next.delete(item); else next.add(item); return next; });
  useEffect(() => {
    setText(JSON.stringify(field, null, 2));
    setDirty(false);
    setJsonError('');
    setPending(null);
    onJsonDirtyChange?.(false);
  }, [path, onJsonDirtyChange]);
  useEffect(() => {
    if (!dirty) setText(JSON.stringify(field, null, 2));
  }, [field, dirty]);
  useEffect(() => {
    onJsonDirtyChange?.(dirty);
  }, [dirty, onJsonDirtyChange]);
  const localIssues = issues.filter((issue) => {
    if (contextId && contexts.length) {
      return issueRelatesToFieldPath(issue.path, contextId, contexts, path);
    }
    const tail = issue.path.startsWith('sqlInstruction.fields.')
      ? issue.path.slice('sqlInstruction.fields.'.length)
      : issue.path;
    return tail === path || tail.startsWith(`${path}.`);
  });
  const appliedKeys = appliedRemediationKeys ?? new Set<string>();
  const enabled = container(field) ? (field.subFields ?? []).filter((child) => child.name.toLowerCase().startsWith('enabled')) : [];
  const parityRows = useMemo(
    () => (program ? fieldParityAcrossContexts(program, path) : []),
    [program, path],
  );
  const jsonMergePreview = useMemo(() => {
    if (!dirty) {
      return {
        parseError: '',
        patch: null as ReturnType<typeof mergeFieldFromJsonResult> | null,
        structural: null as ReturnType<typeof mergeFieldFromJsonResult> | null,
      };
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return { parseError: 'JSON inválido', patch: null, structural: null };
    }
    const patch = mergeFieldFromJsonResult(field, parsed, { lockIdentity, mode: 'patch' });
    const structural =
      lockIdentity ? mergeFieldFromJsonResult(field, parsed, { lockIdentity: true, mode: 'structural' }) : null;
    return { parseError: '', patch, structural };
  }, [dirty, text, field, lockIdentity]);

  const jsonApplyWarnings = useMemo(() => {
    if (!dirty || jsonMergePreview.parseError) return [] as string[];
    const warnings: string[] = [];
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      for (const key of JSON_CLEARABLE_FIELD_KEYS) {
        if (key in parsed && parsed[key] === null) warnings.push(`${key} será removido (null explícito).`);
      }
      if (
        lockIdentity &&
        typeof parsed.fieldtype === 'string' &&
        parsed.fieldtype !== field.fieldtype &&
        jsonMergePreview.patch && !jsonMergePreview.patch.ok
      ) {
        warnings.push(`fieldtype gravado permanece ${field.fieldtype}; o JSON pede ${parsed.fieldtype}.`);
      }
      if (
        lockIdentity &&
        typeof parsed.name === 'string' &&
        parsed.name !== field.name
      ) {
        warnings.push(`name gravado permanece ${field.name}; renomear exige Editar, não este JSON.`);
      }
      if (
        lockIdentity &&
        'subFields' in parsed &&
        !isContainerFieldType(field.fieldtype)
      ) {
        warnings.push('subFields no JSON não será aplicado com Aplicar nesta lista enquanto o tipo não for grupo ou lista repetível.');
      }
      const previewOk =
        jsonMergePreview.structural?.ok ? jsonMergePreview.structural : jsonMergePreview.patch?.ok ? jsonMergePreview.patch : null;
      if (previewOk?.ok && previewOk.removedChildPaths.length) {
        warnings.push(`Campos filhos removidos: ${previewOk.removedChildPaths.map((p) => `${path}.${p}`).join(', ')}`);
      }
    } catch {
      return warnings;
    }
    return warnings;
  }, [dirty, text, field, lockIdentity, path, jsonMergePreview]);

  const patchBlocked = !!(jsonMergePreview.patch && !jsonMergePreview.patch.ok);
  const structuralReady = !!(
    lockIdentity &&
    dirty &&
    !jsonMergePreview.parseError &&
    jsonMergePreview.patch &&
    !jsonMergePreview.patch.ok &&
    jsonMergePreview.structural?.ok
  );

  const commitMerge = (result: { field: SchemaField; removedChildPaths: string[] }, mode: 'patch' | 'structural') => {
    setJsonError('');
    if (result.removedChildPaths.length) setPending({ field: result.field, removedPaths: result.removedChildPaths, mode });
    else {
      onApply(result.field, []);
      setDirty(false);
    }
  };

  const apply = () => {
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { setJsonError('O JSON não pôde ser lido. Confira vírgulas e chaves.'); return; }
    const result = mergeFieldFromJsonResult(field, parsed, { lockIdentity, mode: 'patch' });
    if (!result.ok) {
      setJsonError(result.message);
      return;
    }
    commitMerge(result, 'patch');
  };

  const applyStructural = () => {
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { setJsonError('O JSON não pôde ser lido. Confira vírgulas e chaves.'); return; }
    const result = mergeFieldFromJsonResult(field, parsed, { lockIdentity: true, mode: 'structural' });
    if (!result.ok) {
      setJsonError(result.message);
      return;
    }
    commitMerge(result, 'structural');
  };
  return <Stack spacing={2} p={2.25}>
    <Stack direction="row" justifyContent="space-between" alignItems="start" gap={1}>
      <Box minWidth={0}>
        <Typography variant="overline" color="text.secondary">CAMPO SELECIONADO</Typography>
        <Typography variant="h6" noWrap>{field.alias || field.name}</Typography>
        <Typography variant="caption" color="text.secondary">Nome no schema: <Box component="span" className="mono schema-name">{field.name}</Box></Typography>
        <Typography variant="caption" color="text.secondary" display="block" className="mono">{path}</Typography>
      </Box>
      <Stack direction="row" gap={1} flexWrap="wrap" justifyContent="flex-end">
        <Button size="small" variant="outlined" startIcon={<SettingsEthernetRounded />} onClick={onEdit}>Editar</Button>
        <Button size="small" color="error" variant="outlined" startIcon={<DeleteOutlineRounded />} onClick={onDelete}>Excluir campo</Button>
      </Stack>
    </Stack>
    <Alert severity="info" variant="outlined">
      {FIELD_TYPES[field.fieldtype]?.label ?? 'Tipo desconhecido'} · <span className="mono">{field.fieldtype}</span>
      {path.includes('.') && <><br />Campo filho — modos próprios valem no Admin Plus; sem insertmode/editmode gravados, herda o grupo pai.</>}
    </Alert>
    {listDisplayContext && (
      <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1.5 }}>
        <Stack direction="row" alignItems="center" gap={0.75} mb={1}>
          <ViewColumnRounded fontSize="small" color="action" />
          <Typography variant="subtitle2">Listagem (GET /list · ngx-table)</Typography>
        </Stack>
        <Typography variant="caption" color="text.secondary" display="block" mb={1.5}>
          Só altera colunas e filtros da grade; não muda o formulário INSERT/UPDATE.
        </Typography>
        <Stack spacing={0.75}>
          <FormControlLabel
            sx={{
              ml: 0,
              mr: 0,
              width: '100%',
              alignItems: 'flex-start',
              '& .MuiFormControlLabel-label': { lineHeight: 1.45, pt: '9px' },
            }}
            control={
              <Switch
                checked={!!field.grid}
                onChange={(e) => patchField({ grid: e.target.checked })}
              />
            }
            label="Exibir coluna na grade (grid)"
          />
          <FormControlLabel
            sx={{
              ml: 0,
              mr: 0,
              width: '100%',
              alignItems: 'flex-start',
              '& .MuiFormControlLabel-label': { lineHeight: 1.45, pt: '9px' },
            }}
            control={
              <Switch
                checked={!!field.search}
                onChange={(e) => patchField({ search: e.target.checked })}
              />
            }
            label="Entra no filtro avançado (search)"
          />
          <FormControlLabel
            sx={{
              ml: 0,
              mr: 0,
              width: '100%',
              alignItems: 'flex-start',
              '& .MuiFormControlLabel-label': { lineHeight: 1.45, pt: '9px' },
            }}
            control={
              <Switch
                checked={!!field.primary}
                disabled={!!siblingFields.find((x) => x.primary === true && x.name !== field.name)}
                onChange={(e) => patchField({ primary: e.target.checked })}
              />
            }
            label="Chave do registro (primary)"
          />
        </Stack>
        {path.includes('.') && field.fieldtype === '918LKB' && fieldHasRemoteList(field) && !!field.grid && (
          <Alert severity="info" sx={{ mt: 1.5 }}>
            {NESTED_LKB_GRID_MISLEADING}
          </Alert>
        )}
      </Box>
    )}
    {parityRows.length > 1 && (
      <Alert severity="info" variant="outlined">
        <Typography variant="subtitle2" gutterBottom>Paridade entre listas (mesmo caminho)</Typography>
        {parityRows.map((row) => (
          <Typography key={row.contextId} variant="body2">
            {row.contextLabel}: <span className="mono">{row.fieldtype}</span>
            {row.alias ? ` · ${row.alias}` : ''}
            {row.hasLookup ? ' · lookupQuery' : ''}
          </Typography>
        ))}
      </Alert>
    )}
    {shapeDrift.length > 0 && (
      <Alert severity="warning">
        <Typography variant="subtitle2" gutterBottom>
          Formato diferente da listagem (mesmo caminho)
        </Typography>
        {shapeDrift.map((row) => (
          <Typography key={row.contextId} variant="body2">
            {row.contextLabel}: listagem <span className="mono">{row.listFieldtype}</span> · cópia{' '}
            <span className="mono">{row.copyFieldtype}</span>
          </Typography>
        ))}
        <Typography variant="caption" display="block" mt={1}>
          Use substituição completa em Aplicar nas cópias ou Alinhar com listagem no contexto.
        </Typography>
      </Alert>
    )}
    <Box className="property-summary">
      <Typography variant="caption" color="text.secondary">RÓTULO · alias</Typography><Typography>{field.alias || '—'}</Typography>
      <Typography variant="caption" color="text.secondary">OBRIGATÓRIO · required</Typography><Typography>{field.required ? 'Sim' : 'Não'}</Typography>
      {listDisplayContext && (
        <>
          <Typography variant="caption" color="text.secondary">GRADE · grid</Typography>
          <Typography>{field.grid ? 'Sim (coluna)' : 'Não'}</Typography>
          <Typography variant="caption" color="text.secondary">BUSCA · search</Typography>
          <Typography>{field.search ? 'Sim' : 'Não'}</Typography>
        </>
      )}
      <Typography variant="caption" color="text.secondary">ABAS · tabs</Typography><Typography>{field.tabs?.join(', ') || 'Nenhuma'}</Typography>
      <Typography variant="caption" color="text.secondary">MODOS · insertmode / editmode</Typography>
      <Typography>
        {`${FIELD_MODES[field.insertmode as keyof typeof FIELD_MODES] ?? field.insertmode ?? (path.includes('.') ? 'Herda do pai' : '—')} / ${FIELD_MODES[field.editmode as keyof typeof FIELD_MODES] ?? field.editmode ?? (path.includes('.') ? 'Herda do pai' : '—')}`}
      </Typography>
      {field.dependsFrom?.field && (
        <>
          <Typography variant="caption" color="text.secondary">DEPENDE DE</Typography>
          <Typography className="mono">
            {field.dependsFrom.field}
            {field.dependsFrom.value ? ` = ${field.dependsFrom.value}` : ''}
          </Typography>
          <Typography variant="caption" color="text.secondary" display="block">
            Dentro de listas (918ARR_OBJ), grave o name do irmão (ex.: type), não o caminho da árvore.
          </Typography>
        </>
      )}
      {(field as SchemaField & { lookupQuery?: string }).lookupQuery && <><Typography variant="caption" color="text.secondary">LOOKUP</Typography><Typography className="mono" sx={{ fontSize: '0.75rem' }}>{(field as SchemaField & { lookupQuery?: string }).lookupQuery}</Typography></>}
      {path.includes('.') && field.fieldtype === '918LKB' && fieldHasRemoteList(field) && (
        <Alert severity={hasNestedLookupDisplayLabelSibling(field, siblingFields) ? 'info' : 'warning'} sx={{ mt: 1 }}>
          {hasNestedLookupDisplayLabelSibling(field, siblingFields) ? (
            <>
              Este LKB grava só o id no documento. A grade usa o irmão TX:{' '}
              <Box component="span" className="mono">
                {resolveNestedLookupDisplayLabelSibling(field, siblingFields)?.name ??
                  siblingFields
                    .filter((s) => s.name !== field.name && isNestedLookupDisplayLabelSibling(s))
                    .map((s) => s.name)
                    .join(', ')}
              </Box>
              .
            </>
          ) : (
            NESTED_LKB_MISSING_LABEL_SIBLING
          )}
        </Alert>
      )}
      {(field as SchemaField & { afterLookup?: { filters?: string[] } }).afterLookup?.filters?.length ? <><Typography variant="caption" color="text.secondary">AFTER LOOKUP</Typography><Typography className="mono">{(field as SchemaField & { afterLookup?: { filters?: string[] } }).afterLookup!.filters!.join(', ')}</Typography></> : null}
      {field.mask ? <><Typography variant="caption" color="text.secondary">MÁSCARA</Typography><Typography className="mono">{String(field.mask)}</Typography></> : null}
      {field.length != null && <><Typography variant="caption" color="text.secondary">TAMANHO</Typography><Typography>{String(field.length)}</Typography></>}
      {field.numberOfDecimals != null && <><Typography variant="caption" color="text.secondary">CASAS DECIMAIS</Typography><Typography>{String(field.numberOfDecimals)}</Typography></>}
      {!!field.list?.length && <><Typography variant="caption" color="text.secondary">OPÇÕES</Typography><Typography>{field.list.map((option) => `${option.description} (${String(option.id)})`).join(', ')}</Typography></>}
    </Box>
    {!path.includes('.') && <Typography variant="caption" color="text.secondary">Só visualizar aparece na tela. A ação genérica do back só grava Pode editar.</Typography>}
    {enabled.length === 1 && <Alert severity="info">Este grupo usa o interruptor {enabled[0].name}. Desmarcado, o Admin esconde os irmãos.</Alert>}
  {onApplyRemediation && (
    <FieldRemediationPanel
      items={remediationItems}
      appliedRecords={appliedRecords}
      appliedKeys={appliedKeys}
      focusKey={focusRemediationKey}
      onApply={onApplyRemediation}
    />
  )}
    {localIssues.length > 0 && remediationItems.length === 0 && (
      <Alert severity="warning">
        {localIssues.slice(0, 4).map((issue) => (
          <Typography key={issue.path} variant="body2">
            <span className="mono">{issue.path}</span> — {issue.message}
          </Typography>
        ))}
      </Alert>
    )}
    {container(field) && <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography variant="subtitle2">Campos filhos · {field.subFields?.length ?? 0}</Typography>
        <Button size="small" startIcon={<AddRounded />} onClick={() => onAddChild(path)}>Adicionar campo filho</Button>
      </Stack>
      {(field.subFields ?? []).length ? <FieldTree fields={field.subFields ?? []} prefix={path} selected={path} onSelect={onSelect} expanded={branchOpen} onToggle={toggleBranch} onEdit={onEditChild} onDelete={onDeleteChild} onAdd={onAddChild} /> : <Typography variant="body2" color="text.secondary">Nenhum campo filho. O grupo só pode ser salvo com ao menos um.</Typography>}
    </Box>}
    <Divider />
    <Box>
      {copyCoverage && onApplyCopies && (
        <FieldCopyCoverageHint
          fieldPath={copyCoverage.fieldPath}
          candidateCount={copyCoverage.candidates.length}
          missing={copyCoverage.missing}
          sourceContextLabel={sourceContextLabel}
          shapeDrift={shapeDrift}
          onAlignContext={onAlignContext}
        />
      )}
      <Typography variant="subtitle2">Trecho JSON do campo</Typography>
      <Typography variant="caption" color="text.secondary" display="block" mb={1}>Este objeto é o campo desta lista. Use <strong>Aplicar nesta lista</strong> para propriedades (alias, dependsFrom, list…). Mudança de <span className="mono">fieldtype</span> ou <span className="mono">subFields</span> em campo já gravado exige <strong>Substituir estrutura</strong> (mesmo name). Omitir chaves preserva valores; <span className="mono">null</span> explícito limpa dependsFrom, list, lookupQuery, etc.</Typography>
      <Box className="schema-json"><CodeMirror value={text} height="322px" theme="light" extensions={editorExtensions} basicSetup={{ lineNumbers: true, foldGutter: true, highlightActiveLine: true, bracketMatching: true }} onChange={(value) => { setText(value); setDirty(true); setJsonError(''); }} /></Box>
      {jsonApplyWarnings.length > 0 && (
        <Alert severity="warning" sx={{ mt: 1 }}>
          <Typography variant="subtitle2" gutterBottom>Ao aplicar este JSON</Typography>
          {jsonApplyWarnings.map((line) => (
            <Typography key={line} variant="body2">{line}</Typography>
          ))}
        </Alert>
      )}
      {patchBlocked && jsonMergePreview.patch && !jsonMergePreview.patch.ok && (
        <Alert severity="error" sx={{ mt: 1 }}>{jsonMergePreview.patch.message}</Alert>
      )}
      {jsonError && <Alert severity="error" sx={{ mt: 1 }}>{jsonError}</Alert>}
      <Stack direction="row" gap={1} mt={1} flexWrap="wrap">
        <Button variant="contained" onClick={apply} disabled={!dirty || patchBlocked}>Aplicar nesta lista</Button>
        {structuralReady && (
          <Button variant="contained" color="warning" onClick={applyStructural}>
            Substituir estrutura (mesmo name)
          </Button>
        )}
        {lockIdentity && dirty && !structuralReady && (
          <Button size="small" variant="text" onClick={onEdit}>Abrir edição guiada</Button>
        )}
        {onApplyCopies && (
          <Button
            variant="outlined"
            onClick={() => {
              if (dirty) {
                setJsonError('Aplique o JSON nesta lista antes de copiar para as outras listas.');
                return;
              }
              onApplyCopies();
            }}
            disabled={
              !!copyCoverage &&
              copyCoverage.candidates.length === 0 &&
              copyCoverage.missing.length === 0
            }
          >
            Aplicar nas cópias deste campo
          </Button>
        )}
      </Stack>
    </Box>
    <Dialog open={!!pending} onClose={() => setPending(null)}><DialogTitle>{pending?.mode === 'structural' ? 'Substituir estrutura do campo' : 'O JSON remove campos filhos'}</DialogTitle><DialogContent>
      <Alert severity="warning" sx={{ mb: 2 }}>
        {pending?.mode === 'structural'
          ? 'O tipo e os filhos deste campo serão substituídos conforme o JSON (name permanece o mesmo). Filhos listados abaixo serão removidos do rascunho.'
          : 'Estes caminhos deixam de existir neste grupo. A exclusão entra no rascunho e só vai ao Mongo no Salvar.'}
      </Alert>
      {pending?.removedPaths.map((item) => <Typography key={item} className="mono" variant="body2">{path}.{item}</Typography>)}
    </DialogContent><DialogActions><Button onClick={() => setPending(null)}>Cancelar</Button><Button color="error" variant="contained" onClick={() => { if (!pending) return; onApply(pending.field, pending.removedPaths); setPending(null); setDirty(false); }}>Confirmar e aplicar</Button></DialogActions></Dialog>
  </Stack>;
}
