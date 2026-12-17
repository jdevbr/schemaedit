import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, Navigate, Route, Routes, useNavigate, useParams } from 'react-router-dom';
import { Alert, AppBar, Avatar, Box, Breadcrumbs, Button, Card, CardContent, Checkbox, Chip, CircularProgress, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Drawer, FormControl, FormControlLabel, FormHelperText, IconButton, InputLabel, Link, MenuItem, Paper, Select, Snackbar, Stack, Step, StepLabel, Stepper, Switch, TextField, Toolbar, Tooltip, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import FolderOpenRounded from '@mui/icons-material/FolderOpenRounded';
import SaveRounded from '@mui/icons-material/SaveRounded';
import SearchRounded from '@mui/icons-material/SearchRounded';
import SettingsEthernetRounded from '@mui/icons-material/SettingsEthernetRounded';
import HelpOutlineRounded from '@mui/icons-material/HelpOutlineRounded';
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined';
import { ConditionalPreview } from './ConditionalPreview';
import { ValidationRemediationsDrawer, type RemediationSeverityScope } from './ValidationRemediationsDrawer';
import { ComboConditionalFields, DependsFromEditor } from './DependsFromEditor';
import { DocsDrawer } from './DocsDrawer';
import { FIELD_OPTIONS, FIELD_MODES, MASK_OPTIONS } from './domain/field-catalog';
import { fieldLkbRbListSourceHint, fieldLkbRbListSourceOk } from './domain/field-list-options';
import { ContextRail } from './ContextRail';
import { CopyReportDialog, CopyTargetsDialog, formatCopyReport } from './CopyTargetsDialog';
import { FieldCopyCoverageHint } from './FieldCopyCoverageHint';
import { ActionShellPanel } from './ActionShellPanel';
import { AlignConfirmDialog, type AlignConfirmPayload } from './AlignConfirmDialog';
import { ProgramParityDialog } from './ProgramParityDialog';
import { StrictModeDialog } from './StrictModeDialog';
import { FieldInspector } from './FieldInspector';
import { ListReorderConfirmDialog } from './ListReorderConfirmDialog';
import { SaveImpactDialog } from './SaveImpactDialog';
import { FieldTree } from './FieldTree';
import { ActionFormTabStrip } from './ActionFormTabStrip';
import { ActionFormTabsToolbar } from './ActionFormTabsToolbar';
import { OrganizeActionTabsDialog, type OrganizeTabTarget } from './OrganizeActionTabsDialog';
import { ReorderActionTabsDialog } from './ReorderActionTabsDialog';
import { getUnmatchedActionTabFields, getVisibleFieldsAtActionTab } from './domain/action-form-tabs';
import { useConnectionStore } from './stores/connectionStore';
import { ConnectionBootstrap, HomeRedirect, RequireConnection } from './ConnectionGate';
import { useProgramStore } from './stores/programStore';
import {
  alignContextFieldsFromList,
  copyLookupQueryToListFromContext,
  detectContextFieldDrift,
  applyListMoveWithPropagation,
  assessProgramComplexity,
  computeAlignDriftPreview,
  computeAlignImpact,
  ensureFieldPathsFromList,
  computeListMovePropagationImpact,
  detectSaveImpactSummary,
  removalKeysAfterSubtreeReplace,
  removalKeysForRemovedPaths,
  syncProgramActionsFromList,
  type AlignImpact,
  type PropagationRemovalGroup,
  type SaveImpactItem,
  appliedRecordFromItem,
  appendChildAtPath,
  applyRemediationItem as applyRemediationItemToDoc,
  buildRemediationPlan,
  bulkApplyRemediation,
  collectFieldPaths,
  remediationItemKey,
  summarizeProgramDriftByContext,
  moveFieldInDocument,
  readAtPath,
  removeFieldAtPath,
  buildFieldPathIndex,
  normalizeDependsFromSubtree,
  persistDependsFromField,
  replaceFieldAtPath,
  isBlockingValidationIssue,
  validateProgramContexts,
  validateProgramSaveBlocking,
  validateSaveGuardrails,
  type ProgramDocument,
  type SchemaField,
  type ValidationIssue,
  EDITABLE_FIELD_KEYS,
  actionTabCatalog,
  addActionTabToAllActions,
  reorderActionTabsInAllActions,
  moveRootFieldToActionTab,
  appendFieldToContexts,
  changedFieldKeys,
  computeFieldCopyCoverage,
  copyFieldToContexts,
  detectFieldShapeDrift,
  ensureFieldPathInContext,
  isStructuralFieldChange,
  listCopyTargetContexts,
  renameFieldOnCopies,
  rewriteDependsFrom,
  listContextsWithField,
  listEditorContexts,
  removalKeysForContext,
  removeFieldFromContexts,
  readContextFields,
  resolveExistingFieldPath,
  writeContextFields,
  type AppliedRemediationRecord,
  type EditorContext,
  type FieldRename,
  type RemediationItem,
  fieldHasRemoteList,
  hasNestedLookupDisplayLabelSibling,
  suggestNestedLookupDisplayFieldName,
  NESTED_LKB_GRID_MISLEADING,
  NESTED_LKB_MISSING_LABEL_SIBLING,
  NESTED_TX_WITH_LOOKUP_QUERY,
} from '@schema/shared';

import { api, pageError } from './api';
import { ConnectionPage } from './ConnectionPage';
import { Shell } from './Shell';
const clone = <T,>(value: T): T => structuredClone(value);
const labelFor = (program: ProgramDocument) => program.labels?.find((x) => x.language === '916PT-BR')?.label ?? program.labels?.[0]?.label ?? program.code;
const allFields = (fields: SchemaField[] = [], prefix = ''): Array<{ field: SchemaField; path: string }> => fields.flatMap((field) => {
  const path = prefix ? `${prefix}.${field.name}` : field.name;
  return [{ field, path }, ...allFields(Array.isArray(field.subFields) ? field.subFields : [], path)];
});
function appendChild(doc: ProgramDocument, contextId: string, parentPath: string | null, field: SchemaField): ProgramDocument {
  return writeContextFields(doc, contextId, appendChildAtPath(readContextFields(doc, contextId), parentPath, field));
}
function replaceField(doc: ProgramDocument, contextId: string, path: string, replacement: SchemaField): ProgramDocument {
  return writeContextFields(doc, contextId, replaceFieldAtPath(readContextFields(doc, contextId), path, replacement, clone));
}
function removeField(doc: ProgramDocument, contextId: string, path: string): ProgramDocument {
  return writeContextFields(doc, contextId, removeFieldAtPath(readContextFields(doc, contextId), path));
}
function moveField(doc: ProgramDocument, contextId: string, fromPath: string, toPath: string): ProgramDocument {
  return moveFieldInDocument(doc, contextId, fromPath, toPath);
}
function TogglePreviewMode({ mode, onChange }: { mode: 'insert' | 'edit'; onChange: (mode: 'insert' | 'edit') => void }) {
  return <Stack direction="row" spacing={0.5}><Button size="small" variant={mode === 'insert' ? 'contained' : 'outlined'} onClick={() => onChange('insert')}>Inclusão</Button><Button size="small" variant={mode === 'edit' ? 'contained' : 'outlined'} onClick={() => onChange('edit')}>Edição</Button></Stack>;
}

type ProgramSummary = { code: string; label: string };
function ProgramsPage() {
  const connection = useConnectionStore((s) => s.connection)!;
  const [items, setItems] = useState<ProgramSummary[]>([]); const [search, setSearch] = useState(''); const [busy, setBusy] = useState(true); const [error, setError] = useState('');
  useEffect(() => { api<ProgramSummary[]>('/programs').then(setItems).catch((e) => setError(pageError(e))).finally(() => setBusy(false)); }, []);
  const filtered = items.filter((x) => `${x.code} ${x.label}`.toLowerCase().includes(search.toLowerCase()));
  return <Shell><Box className="list-page"><Breadcrumbs sx={{ mb: 2 }}><Typography color="text.secondary" variant="body2">Início</Typography><Typography color="text.primary" variant="body2">Programas</Typography></Breadcrumbs><Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'end' }} gap={2} mb={3}><Box><Box className="eyebrow">COLEÇÃO · {connection.collection.toUpperCase()}</Box><Typography variant="h4" mt={1}>Programas</Typography><Typography color="text.secondary" mt={.5}>Escolha um programa para editar seus campos visuais.</Typography></Box><TextField size="small" placeholder="Buscar por nome ou código" value={search} onChange={(e) => setSearch(e.target.value)} InputProps={{ startAdornment: <SearchRounded fontSize="small" sx={{ mr: 1, color: 'text.secondary' }} /> }} sx={{ minWidth: { sm: 300 } }} /></Stack>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}<Button component={RouterLink} to="/conexao">Revisar conexão</Button></Alert>}
    {busy ? <Box className="loading-state"><CircularProgress /><Typography color="text.secondary">Carregando programas…</Typography></Box> : filtered.length ? <Box className="program-grid">{filtered.map((program) => <Card key={program.code} component={RouterLink} to={`/programas/${encodeURIComponent(program.code)}`} className="program-card" elevation={0}><CardContent><Stack direction="row" justifyContent="space-between" alignItems="start"><Avatar className="program-icon"><FolderOpenRounded /></Avatar><ChevronRightRounded color="action" /></Stack><Typography variant="h6" mt={3}>{program.label}</Typography><Typography variant="body2" color="text.secondary" mt={.6}>Código <Box component="span" className="mono">{program.code}</Box></Typography><Divider sx={{ my: 2 }} /><Typography variant="caption" color="primary.main" fontWeight={700}>ABRIR EDITOR <ArrowForwardRounded sx={{ fontSize: 14, verticalAlign: 'middle', ml: .4 }} /></Typography></CardContent></Card>)}</Box> : <Paper className="empty-state" elevation={0}><FolderOpenRounded color="disabled" /><Typography variant="h6" mt={1}>Nenhum programa encontrado</Typography><Typography color="text.secondary">{items.length ? 'A busca não encontrou correspondências.' : 'A collection está vazia ou a conexão ainda não está configurada.'}</Typography></Paper>}</Box></Shell>;
}


const WIZARD_FIELD_DEFAULTS = (): SchemaField =>
  ({
    name: '',
    alias: '',
    fieldtype: '918TX',
    required: false,
    order: 1,
    insertmode: '919LE',
    editmode: '919LE',
    grid: false,
    search: false,
    primary: false,
  }) as SchemaField;

type FieldCopyPrompt = {
  path: string;
  field: SchemaField;
  before: SchemaField | null;
  sourceContextId: string;
  renameFrom?: string;
  renameTo?: string;
  pendingBooks?: FieldRename[];
};

function FieldWizard({ open, onClose, initial, existing, childMode, siblings, tabs, allFieldPaths, contextFields, fieldPath, wizardParent, program, contextId, sourceContextLabel, shapeDriftPaths, onAlignContext, onSave }: { open: boolean; onClose: () => void; initial: SchemaField; existing: boolean; childMode: boolean; siblings: SchemaField[]; tabs: string[]; allFieldPaths: Array<{ path: string; field: SchemaField }>; contextFields: SchemaField[]; fieldPath: string; wizardParent: string | null; program?: ProgramDocument; contextId?: string; sourceContextLabel?: string; shapeDriftPaths?: import('@schema/shared').FieldShapeDrift[]; onAlignContext?: (contextId: string, fieldPath: string) => void; onSave: (field: SchemaField, scope: 'list' | 'copies') => void }) {
  const [draft, setDraft] = useState<SchemaField>(clone(initial)); const [step, setStep] = useState(0); const [optionText, setOptionText] = useState(''); const [dragOption, setDragOption] = useState<number | null>(null); const [error, setError] = useState('');
  useEffect(() => { if (open) { setDraft(clone(initial)); setStep(0); setError(''); } }, [open, initial]);
  const copyPath = useMemo(() => {
    if (existing && fieldPath) return fieldPath;
    const name = String(draft.name ?? '').trim();
    if (!name || !/^[a-zA-Z][a-zA-Z0-9]*$/.test(name)) return '';
    return wizardParent ? `${wizardParent}.${name}` : name;
  }, [existing, fieldPath, draft.name, wizardParent]);
  const copyCoverage = useMemo(
    () => (program && contextId && copyPath ? computeFieldCopyCoverage(program, copyPath, contextId) : null),
    [program, contextId, copyPath],
  );
  const isOption = ['918LKB', '918RB'].includes(draft.fieldtype); const isCheck = ['918CKB', '918BL'].includes(draft.fieldtype); const isContainer = ['918OBJ', '918ARR_OBJ'].includes(draft.fieldtype); const hasRemoteList = isOption && fieldHasRemoteList(draft); const specialCheckboxList = isCheck && (draft.list ?? []).some(x => typeof x.id === 'boolean');
  const set = (key: string, value: unknown) => setDraft((old) => ({ ...old, [key]: value }));
  const setMode = (key: 'insertmode' | 'editmode', value: string) => set(key, value);
  const addOption = () => { const parsed = optionText.split('|'); const id = (parsed[0] ?? '').trim(); const description = (parsed[1] ?? '').trim(); if (!id || !description) { setError('Digite Valor | Rótulo para adicionar uma opção.'); return; } set('list', [...(draft.list ?? []), { id, description }]); setOptionText(''); setError(''); };
  const listOk = !isOption || fieldLkbRbListSourceOk(draft); const wizardValid = !!String(draft.name ?? '').trim() && /^[a-zA-Z][a-zA-Z0-9]*$/.test(String(draft.name ?? '')) && !!String(draft.alias ?? '').trim() && !siblings.some(x => x.name === draft.name && x.name !== initial.name) && (isContainer || !(draft.subFields?.length)) && listOk && (!childMode || !String(draft.name ?? '').toLowerCase().startsWith('enabled') || !siblings.some(x => x.name.toLowerCase().startsWith('enabled') && x.name !== draft.name && x.name !== initial.name)) && (draft.length === undefined || Number.isInteger(Number(draft.length)) && Number(draft.length) >= 0) && (draft.numberOfDecimals === undefined || Number.isInteger(Number(draft.numberOfDecimals)) && Number(draft.numberOfDecimals) >= 0);
  const save = (scope: 'list' | 'copies') => { const fieldName = String(draft.name ?? '').trim(); const fieldAlias = String(draft.alias ?? '').trim(); if (!fieldName || !fieldAlias) { setError('Preencha o nome técnico e o rótulo.'); return; } if (!/^[a-zA-Z][a-zA-Z0-9]*$/.test(fieldName)) { setError('O nome técnico deve começar com uma letra e conter somente letras e números.'); return; } if (siblings.some(x => x.name === draft.name && x.name !== initial.name)) { setError('Já existe um campo irmão com este nome.'); return; } if (!isContainer && (draft.subFields?.length ?? 0) > 0) { setError('Este campo tem filhos. O tipo precisa continuar Grupo ou Lista repetível.'); return; } if (isOption && !fieldLkbRbListSourceOk(draft)) { setError(fieldLkbRbListSourceHint(draft)); return; } if (draft.name.toLowerCase().startsWith('enabled') && siblings.some(x => x.name.toLowerCase().startsWith('enabled') && x.name !== draft.name && x.name !== initial.name)) { setError(`Este grupo já tem um interruptor (${siblings.find(x => x.name.toLowerCase().startsWith('enabled') && x.name !== initial.name)?.name}). O Admin só reconhece um.`); return; } if (draft.length !== undefined && draft.length !== null && (!Number.isInteger(Number(draft.length)) || Number(draft.length) < 0 || Number(draft.length) > 100000)) { setError('Tamanho deve ser um inteiro entre zero e 100000.'); return; } if (draft.numberOfDecimals !== undefined && draft.numberOfDecimals !== null && (!Number.isInteger(Number(draft.numberOfDecimals)) || Number(draft.numberOfDecimals) < 0 || Number(draft.numberOfDecimals) > 20)) { setError('Casas decimais devem ser um inteiro entre zero e 20.'); return; } let next: SchemaField = { ...draft, required: !!draft.required }; if (!['918TX', '918CALC', '918NR'].includes(next.fieldtype)) next.length = null; if (next.fieldtype !== '918NR') next.numberOfDecimals = null; if (isCheck) { if (String(draft.checkboxStorage) === 'SN') next.list = [{ id: 'S', description: 'checked' }, { id: 'N', description: 'unchecked' }]; else if (!specialCheckboxList && String(draft.checkboxStorage) === 'BOOLEAN') next.list = null; } if (next.dependsFrom?.field) { const idx = buildFieldPathIndex(contextFields); next.dependsFrom = { ...next.dependsFrom, field: persistDependsFromField(fieldPath, next.dependsFrom.field, idx) }; } next = fieldPath ? normalizeDependsFromSubtree(next, contextFields, fieldPath) : next; delete next.checkboxStorage; delete next.customMask; if (next.mask === 'CUSTOM' || next.mask === 'custom') delete next.mask; onSave(next, scope); };
  return <Dialog open={open} onClose={onClose} fullWidth maxWidth="md"><DialogTitle><Typography variant="h6">{existing ? 'Editar campo' : 'Novo campo'}</Typography><Typography variant="body2" color="text.secondary">Configure visualmente as propriedades do campo.</Typography></DialogTitle><DialogContent dividers>
    <Stepper activeStep={step} alternativeLabel sx={{ mb: 3 }}>{['O que é', 'Onde aparece', 'Detalhes do tipo', 'Regras', 'Condicionais'].map((x) => <Step key={x}><StepLabel>{x}</StepLabel></Step>)}</Stepper>
    {step === 0 && <Stack spacing={2}><FormControl fullWidth><InputLabel>Tipo de campo</InputLabel><Select value={draft.fieldtype} label="Tipo de campo (fieldtype)" onChange={(e) => { const fieldtype = String(e.target.value); setDraft((old) => ({ ...old, fieldtype, ...(!['918TX', '918CALC', '918NR'].includes(fieldtype) ? { length: null } : {}), ...(fieldtype !== '918NR' ? { numberOfDecimals: null } : {}) })); }}>{FIELD_OPTIONS.map(x => <MenuItem key={x.code} value={x.code}>{x.label}<Typography component="span" variant="caption" color="text.secondary" sx={{ ml: 1 }}>· {x.code}</Typography></MenuItem>)}</Select></FormControl><TextField label="Rótulo (alias)" value={draft.alias ?? ''} onChange={(e) => set('alias', e.target.value)} required /><TextField label="Nome técnico (name)" value={draft.name} onChange={(e) => { const name = e.target.value; set('name', name); if (childMode && name.toLowerCase().startsWith('enabled') && !draft.alias?.trim()) set('alias', 'Ativar?') }} required helperText="Comece com letra; use somente letras e números. Este é o identificador gravado no programa." /><Typography variant="caption" color="text.secondary">Código do catálogo: <Box component="span" className="mono">{draft.fieldtype}</Box></Typography></Stack>}
    {step === 1 && <Stack spacing={2}><FormControl fullWidth><InputLabel>Abas</InputLabel><Select multiple value={draft.tabs ?? []} label="Abas (tabs)" onChange={(e) => set('tabs', typeof e.target.value === 'string' ? e.target.value.split(',') : e.target.value as string[])} renderValue={(v) => Array.isArray(v) ? v.join(', ') : String(v)}>{tabs.map((tab) => <MenuItem key={tab} value={tab}><Checkbox checked={(draft.tabs ?? []).includes(tab)} />{tab}</MenuItem>)}</Select><FormHelperText>Sem aba, o campo não aparece nas telas de programas.</FormHelperText></FormControl><Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><FormControl fullWidth><InputLabel>Na inclusão</InputLabel><Select value={draft.insertmode ?? '919LE'} label="Na inclusão (insertmode)" onChange={(e) => setMode('insertmode', String(e.target.value))}>{Object.entries(FIELD_MODES).map(([code, name]) => <MenuItem value={code} key={code}>{String(name)}</MenuItem>)}</Select></FormControl><FormControl fullWidth><InputLabel>Na edição</InputLabel><Select value={draft.editmode ?? '919LE'} label="Na edição (editmode)" onChange={(e) => setMode('editmode', String(e.target.value))}>{Object.entries(FIELD_MODES).map(([code, name]) => <MenuItem value={code} key={code}>{String(name)}</MenuItem>)}</Select></FormControl></Stack>{childMode ? <FormHelperText>No Admin Plus, o filho usa estes modos quando gravados; se omitir no schema, herda o modo do grupo pai. <strong>Não mostrar (919NE)</strong> oculta o campo dentro do grupo.</FormHelperText> : <FormHelperText>Só visualizar aparece na tela. A ação genérica do back só grava Pode editar.</FormHelperText>}<FormControlLabel control={<Switch checked={!!draft.required} onChange={(e) => set('required', e.target.checked)} />} label="Obrigatório (required)" /></Stack>}
    {step === 2 && <Stack spacing={2}>{['918TX', '918CALC', '918NR'].includes(draft.fieldtype) && <TextField type="number" label="Tamanho máximo (length)" value={draft.length ?? ''} onChange={(e) => set('length', e.target.value === '' ? null : Number(e.target.value))} inputProps={{ min: 0, step: 1 }} />}{draft.fieldtype === '918NR' && <TextField type="number" label="Casas decimais (numberOfDecimals)" value={draft.numberOfDecimals ?? ''} onChange={(e) => set('numberOfDecimals', e.target.value === '' ? null : Number(e.target.value))} inputProps={{ min: 0, step: 1 }} />}{['918TX', '918DT'].includes(draft.fieldtype) && <FormControl fullWidth><InputLabel>Máscara</InputLabel><Select value={MASK_OPTIONS.some(x => x.value === draft.mask) ? String(draft.mask ?? '') : ''} label="Máscara (mask)" onChange={(e) => set('mask', e.target.value === '' ? null : String(e.target.value))}>{MASK_OPTIONS.map(x => <MenuItem key={x.value || 'none'} value={x.value}>{x.label}</MenuItem>)}</Select>{typeof draft.mask === 'string' && draft.mask !== '' && !MASK_OPTIONS.some(x => x.value === draft.mask) && <FormHelperText>Máscara já gravada: {String(draft.mask)}. Escolha uma opção do catálogo para substituí-la.</FormHelperText>}</FormControl>}{isOption && <><Typography variant="subtitle2">Opções da lista</Typography><Stack direction="row" spacing={1}><TextField fullWidth size="small" placeholder="valor-id | Rótulo" value={optionText} onChange={(e) => setOptionText(e.target.value)} /><Button onClick={addOption} startIcon={<AddRounded />}>Adicionar</Button></Stack>{(draft.list ?? []).map((opt, i) => <Box className="option-row" key={`${opt.id}-${i}`} draggable onDragStart={(e) => { setDragOption(i); e.dataTransfer.setData('text/plain', String(i)); }} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const from = dragOption ?? Number(e.dataTransfer.getData('text/plain')); if (!Number.isInteger(from) || from === i) return; const next = [...(draft.list ?? [])]; const [moved] = next.splice(from, 1); next.splice(i, 0, moved); set('list', next); setDragOption(null); }} onDragEnd={() => setDragOption(null)}><TextField size="small" label="Valor (list[].id)" value={String(opt.id)} onChange={(e) => set('list', (draft.list ?? []).map((x, j) => j === i ? { ...x, id: e.target.value } : x))} /><TextField size="small" label="Rótulo (alias)" value={opt.description ?? ''} onChange={(e) => set('list', (draft.list ?? []).map((x, j) => j === i ? { ...x, description: e.target.value } : x))} /><IconButton color="error" onClick={() => set('list', (draft.list ?? []).filter((_, j) => j !== i))}><DeleteOutlineRounded /></IconButton></Box>)}{!fieldLkbRbListSourceOk(draft) && <Alert severity={(draft.list?.length ?? 0) > 0 ? 'error' : 'info'}>{fieldLkbRbListSourceHint(draft)}</Alert>}<FormHelperText>Liste opções válidas aqui (valores únicos) <strong>ou</strong> deixe vazio e use combo remoto no passo Condicionais.</FormHelperText></>}{isCheck && (specialCheckboxList ? <Alert severity="info" action={String(draft.checkboxStorage) === 'SN' ? undefined : <Button color="inherit" size="small" onClick={() => set('checkboxStorage', 'SN')}>Normalizar para S/N</Button>}>{String(draft.checkboxStorage) === 'SN' ? 'A lista será gravada como S/N ao salvar este campo.' : `Lista especial já gravada (${String(draft.list?.[0]?.id)}/${String(draft.list?.[1]?.id)}). Ela será preservada até você confirmar a normalização.`}</Alert> : <FormControlLabel control={<Switch checked={String(draft.checkboxStorage) === 'SN' || (draft.list?.[0]?.id === 'S' && draft.list?.[1]?.id === 'N')} onChange={(e) => set('checkboxStorage', e.target.checked ? 'SN' : 'BOOLEAN')} />} label="Guardar como S/N" />)}{draft.fieldtype === '918CALC' && <Alert severity="info">O texto calculado não executa fórmula. Use “Só visualizar” para travar.</Alert>}{draft.fieldtype === '918IM' && <Alert severity="info">Extensões suportadas pelo Admin: JPEG, JPG e BMP.</Alert>}{isContainer && <Alert severity="info">Você pode concluir o grupo agora e adicionar os campos internos pela árvore; o documento só será enviado quando houver ao menos um filho.</Alert>}</Stack>}
        {step === 3 && <Stack spacing={1.5}>{childMode && draft.fieldtype === '918LKB' && fieldHasRemoteList(draft) && !!draft.grid && <Alert severity="info">{NESTED_LKB_GRID_MISLEADING}</Alert>}<FormControlLabel control={<Switch checked={!!draft.grid} onChange={(e) => set('grid', e.target.checked)} />} label="Coluna na grade (grid)" /><FormControlLabel control={<Switch checked={!!draft.search} onChange={(e) => set('search', e.target.checked)} />} label="Entra na busca (search)" /><FormControlLabel control={<Switch checked={!!draft.primary} disabled={!!siblings.find(x => x.primary === true && x.name !== draft.name && x.name !== initial.name)} onChange={(e) => set('primary', e.target.checked)} />} label="Chave do registro (primary)" />{siblings.find(x => x.primary === true && x.name !== draft.name && x.name !== initial.name) && <FormHelperText>Já existe uma chave: {siblings.find(x => x.primary === true && x.name !== draft.name && x.name !== initial.name)?.name}</FormHelperText>}<TextField label="Esconder por origem (hiddenIfOrigins)" value={draft.hiddenIfOrigins ?? ''} onChange={(e) => set('hiddenIfOrigins', e.target.value)} helperText="Códigos separados por vírgula." /><TextField label="Desabilitar por origem (disableIfOrigins)" value={draft.disableIfOrigins ?? ''} onChange={(e) => set('disableIfOrigins', e.target.value)} helperText="O Admin compara a string inteira, não a lista." />{['918DT', '918NR', '918TX'].includes(draft.fieldtype) && <FormControlLabel control={<Switch checked={!!draft.filterBetween} onChange={(e) => set('filterBetween', e.target.checked)} />} label="Filtro de/até (filterBetween)" />}</Stack>}
    {step === 4 && <Stack spacing={2}>{copyCoverage && copyPath && <FieldCopyCoverageHint fieldPath={copyPath} candidateCount={copyCoverage.candidates.length} missing={copyCoverage.missing} sourceContextLabel={sourceContextLabel} shapeDrift={shapeDriftPaths} onAlignContext={onAlignContext} compact />}{existing && isStructuralFieldChange(initial, draft) && <Alert severity="warning">Tipo ou filhos mudaram em relação ao valor carregado. Ao usar <strong>Aplicar nas cópias</strong>, confirme a substituição completa do campo nas listas marcadas.</Alert>}<DependsFromEditor dependsFrom={draft.dependsFrom} contextFields={contextFields} allFieldPaths={allFieldPaths} ownerPath={fieldPath} onChange={(next) => set('dependsFrom', next)} /><ComboConditionalFields draft={draft} set={set} allFieldPaths={allFieldPaths} ownerPath={fieldPath} siblingFields={childMode ? siblings : undefined} />{childMode && draft.fieldtype === '918LKB' && fieldHasRemoteList(draft) && <Alert severity="info">{NESTED_LKB_MISSING_LABEL_SIBLING}</Alert>}{childMode && draft.fieldtype === '918TX' && fieldHasRemoteList(draft) && <Alert severity="warning">{NESTED_TX_WITH_LOOKUP_QUERY}</Alert>}{childMode && draft.fieldtype === '918LKB' && fieldHasRemoteList(draft) && !hasNestedLookupDisplayLabelSibling(draft, siblings) && <Alert severity="warning">Neste grupo ainda não há um irmão 918TX para gravar o rótulo (sugestão: <strong className="mono">{suggestNestedLookupDisplayFieldName(String(draft.name ?? ''))}</strong>). Defina também <strong>displayField</strong> se o nome for outro.</Alert>}{isContainer && <Alert severity="info">Em grupos, prefira um filho enabled* (nome começando com enabled) para esconder irmãos sem dependsFrom em cada campo.</Alert>}{childMode && draft.name.toLowerCase().startsWith('enabled') && <Alert severity="success">Este é um interruptor do grupo. Desmarcado, o Admin esconde os irmãos.</Alert>}</Stack>}
    {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
  </DialogContent><DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}><Button onClick={onClose}>Cancelar</Button>{step > 0 && <Button startIcon={<ArrowBackRounded />} onClick={() => setStep(step - 1)}>Voltar</Button>}{step < 4 && <Button variant="outlined" endIcon={<ArrowForwardRounded />} onClick={() => { setError(''); setStep(step + 1) }}>Continuar</Button>}{step === 4 && <><Button variant="contained" onClick={() => save('list')} disabled={!wizardValid}>Aplicar nesta lista</Button><Button variant="outlined" onClick={() => save('copies')} disabled={!wizardValid || !!(copyCoverage && !copyCoverage.candidates.length && !copyCoverage.missing.length && existing)}>Aplicar nas cópias deste campo</Button></>}</DialogActions></Dialog>;
}

function DeleteDialog({ open, path, field, hasCopies, onClose, onConfirm }: { open: boolean; path: string; field: SchemaField | null; hasCopies: boolean; onClose: () => void; onConfirm: (scope: 'list' | 'copies') => void }) {
  const [typed, setTyped] = useState(''); useEffect(() => { if (open) setTyped('') }, [open]);
  const ready = typed === field?.name;
  return <Dialog open={open} onClose={onClose}><DialogTitle>Excluir campo?</DialogTitle><DialogContent><Typography>Você vai remover <strong>{field?.alias || field?.name}</strong> ({field?.name}){field?.subFields?.length ? ` e ${field.subFields.length} filho(s)` : ''} do schema.</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>Listas são independentes. “Cópia” é o mesmo caminho relativo em outra lista, só onde o campo já existe ({path}). A exclusão remove a configuração da tela.</Typography><Alert severity="warning" sx={{ my: 2 }}>Os dados já gravados nos programas de fidelidade não são migrados nem apagados.</Alert><TextField fullWidth label={`Digite ${field?.name} para confirmar`} value={typed} onChange={(e) => setTyped(e.target.value)} /></DialogContent><DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}><Button onClick={onClose}>Cancelar</Button><Button color="error" variant="outlined" disabled={!ready} onClick={() => onConfirm('list')}>Excluir só desta lista</Button><Button color="error" variant="contained" disabled={!ready || !hasCopies} onClick={() => onConfirm('copies')}>Excluir nas cópias deste campo…</Button></DialogActions></Dialog>;
}

function EditorPage() {
  const { code = '' } = useParams(); const navigate = useNavigate(); const { loaded, draft, selectedPath, dirty, staleDraftDiscarded, confirmedRemovals, renames, setProgram, updateDraft, select, discard, discardDraftForCode, saved, confirmRemoval, confirmRemovals, confirmRenames, clearStaleNotice } = useProgramStore();
  const [busy, setBusy] = useState(true); const [loadAttempt, setLoadAttempt] = useState(0); const [discardReloadOpen, setDiscardReloadOpen] = useState(false); const [saving, setSaving] = useState(false); const [error, setError] = useState(''); const [editorMessage, setEditorMessage] = useState(''); const [issues, setIssues] = useState<ValidationIssue[]>([]); const [notice, setNotice] = useState(''); const [activeTab, setActiveTab] = useState(''); const [wizard, setWizard] = useState<{ open: boolean; path: string | null; parent: string | null }>({ open: false, path: null, parent: null }); const [deleteInfo, setDeleteInfo] = useState<{ path: string; field: SchemaField } | null>(null); const [preview, setPreview] = useState(false); const [previewMode, setPreviewMode] = useState<'insert' | 'edit'>('edit'); const [docsOpen, setDocsOpen] = useState(false); const [parityOpen, setParityOpen] = useState(false); const [remediationsOpen, setRemediationsOpen] = useState(false);
  const [remediationOpenScope, setRemediationOpenScope] = useState<RemediationSeverityScope | undefined>(undefined);
  const openRemediations = (scope?: RemediationSeverityScope) => {
    setRemediationOpenScope(scope);
    setRemediationsOpen(true);
  };
  const [appliedRemediations, setAppliedRemediations] = useState<AppliedRemediationRecord[]>([]);
  const [focusRemediationKey, setFocusRemediationKey] = useState<string | null>(null); const [newTabOpen, setNewTabOpen] = useState(false); const [organizeTabsOpen, setOrganizeTabsOpen] = useState(false); const [reorderTabsOpen, setReorderTabsOpen] = useState(false); const [newTabCode, setNewTabCode] = useState(''); const [newTabTitle, setNewTabTitle] = useState(''); const [tabs, setTabs] = useState<string[]>([]); const [tabTitles, setTabTitles] = useState<Record<string, string>>({}); const [labelOpen, setLabelOpen] = useState(false); const [label, setLabel] = useState(''); const [labelLang, setLabelLang] = useState('916PT-BR'); const [actionsOpen, setActionsOpen] = useState(false); const [treeOpen, setTreeOpen] = useState<Set<string>>(() => new Set()); const [contextId, setContextId] = useState('list'); const [slice, setSlice] = useState('__outside');   const [includePrompt, setIncludePrompt] = useState<{ parent: string | null; field: SchemaField } | null>(null); const [includeIds, setIncludeIds] = useState<string[]>([]);
  const [excludePrompt, setExcludePrompt] = useState<{ path: string; field: SchemaField } | null>(null); const [excludeIds, setExcludeIds] = useState<string[]>([]);
  const [copyPrompt, setCopyPrompt] = useState<FieldCopyPrompt | null>(null);
  const [copyReportOpen, setCopyReportOpen] = useState(false);
  const [copyReportText, setCopyReportText] = useState('');
  const [inspectorJsonDirty, setInspectorJsonDirty] = useState(false);
  const [alignConfirm, setAlignConfirm] = useState<{
    contextId: string;
    label: string;
    impact: AlignImpact;
    focusFieldPath: string | null;
  } | null>(null);
  const [strictModeOpen, setStrictModeOpen] = useState(false);
  const [listMovePending, setListMovePending] = useState<{ from: string; to: string; groups: PropagationRemovalGroup[] } | null>(null);
  const [saveImpactOpen, setSaveImpactOpen] = useState(false);
  const [saveImpactItems, setSaveImpactItems] = useState<SaveImpactItem[]>([]);
  const [removeTabConfirmOpen, setRemoveTabConfirmOpen] = useState(false);
  const [strictWarnings, setStrictWarnings] = useState(
    () => typeof localStorage !== 'undefined' && localStorage.getItem('schema-edit-strict-warnings') === '1',
  );
  const handleInspectorJsonDirty = useCallback((value: boolean) => setInspectorJsonDirty(value), []);
  useEffect(() => {
    setInspectorJsonDirty(false);
  }, [selectedPath, code]);
  useEffect(() => { let alive = true; setBusy(true); setError(''); api<ProgramDocument>(`/programs/${encodeURIComponent(code)}`).then((doc) => { if (!alive) return; if (doc.code !== code) throw new Error(`O servidor retornou ${doc.code}, mas a rota solicita ${code}.`); setProgram(doc); setLabel(labelFor(doc)); const programTabs = Array.isArray(doc.tabs) ? doc.tabs as Array<{ code: string; labels?: Array<{ label?: string; language?: string }> }> : []; const sqlTabs = Array.isArray(doc.sqlInstruction?.tabs) ? doc.sqlInstruction.tabs as Array<{ code: string; labels?: Array<{ label?: string; language?: string }> }> : []; const declared = programTabs.length ? programTabs : sqlTabs; const fieldTabs = [...new Set(allFields(doc.sqlInstruction?.fields ?? []).flatMap(x => x.field.tabs ?? []))]; const found = declared.map(x => x.code).filter(Boolean); const visibleTabs = found.length ? found : fieldTabs; const initial = visibleTabs[0] ?? 'general'; setTabs(visibleTabs.length ? visibleTabs : [initial]); setTabTitles(Object.fromEntries(declared.map(x => [x.code, x.labels?.find(l => l.language === '916PT-BR')?.label ?? x.code]))); setActiveTab(initial); }).catch((e) => { if (alive) setError(pageError(e)); }).finally(() => alive && setBusy(false)); return () => { alive = false } }, [code, setProgram, loadAttempt]);
  useEffect(() => { if (draft) { const active = allFields(draft.sqlInstruction?.fields ?? []).flatMap(x => x.field.tabs ?? []); const programTabs = Array.isArray(draft.tabs) ? draft.tabs.map((x: any) => x.code).filter(Boolean) : []; const sqlTabs = Array.isArray(draft.sqlInstruction?.tabs) ? draft.sqlInstruction.tabs.map((x: any) => x.code).filter(Boolean) : []; const declared = programTabs.length ? programTabs : sqlTabs; setTabs((old) => [...new Set([...declared, ...old, ...active])]); } }, [draft]);
  useEffect(() => { if (staleDraftDiscarded === code) { setNotice('Rascunho local descartado porque o programa mudou no servidor. Carregamos a versão atual.'); clearStaleNotice(); } }, [staleDraftDiscarded, code, clearStaleNotice]);
  useEffect(() => { setAppliedRemediations([]); setFocusRemediationKey(null); }, [code]);
  useEffect(() => { if (!selectedPath) return; setTreeOpen((current) => { const next = new Set(current); const parts = selectedPath.split('.'); let acc = ''; for (let i = 0; i < parts.length - 1; i++) { acc = acc ? `${acc}.${parts[i]}` : parts[i]; next.add(acc); } return next; }); }, [selectedPath]);
  const toggleTree = (path: string) => setTreeOpen((current) => { const next = new Set(current); if (next.has(path)) next.delete(path); else next.add(path); return next; });
  const contexts = draft ? listEditorContexts(draft) : []; const context = contexts.find((item) => item.id === contextId) ?? contexts[0]; const currentFields = draft && context ? readContextFields(draft, context.id) : []; const catalog = draft && context?.kind === 'action-form' && context.actionIndex !== undefined ? actionTabCatalog(draft, context.actionIndex) : []; const unmatchedFields = useMemo(() => getUnmatchedActionTabFields(currentFields, catalog), [currentFields, catalog]); const visibleAtTab = useMemo(() => (context?.kind !== 'action-form' ? currentFields : getVisibleFieldsAtActionTab(currentFields, slice, catalog)), [context?.kind, currentFields, slice, catalog]);  const driftSummaries = useMemo(() => (draft ? summarizeProgramDriftByContext(draft) : []), [draft]);
  const fieldDrift = useMemo(() => driftSummaries.flatMap((g) => g.items), [driftSummaries]);
  const shapeDrift = useMemo(
    () => (draft && selectedPath ? detectFieldShapeDrift(draft, selectedPath) : []),
    [draft, selectedPath],
  );
  const copyCandidates = useMemo(
    () => (draft && copyPrompt ? listCopyTargetContexts(draft, copyPrompt.path, copyPrompt.sourceContextId) : []),
    [draft, copyPrompt],
  );
  const copyMissingCandidates = useMemo(
    () =>
      draft && copyPrompt
        ? computeFieldCopyCoverage(draft, copyPrompt.path, copyPrompt.sourceContextId).missing
        : [],
    [draft, copyPrompt],
  );
  const copyPromptShapeDrift = useMemo(
    () => (draft && copyPrompt ? detectFieldShapeDrift(draft, copyPrompt.path) : []),
    [draft, copyPrompt],
  );
  const fieldCopyCoverage = useMemo(
    () => (draft && selectedPath && context ? computeFieldCopyCoverage(draft, selectedPath, context.id) : null),
    [draft, selectedPath, context],
  );
  const wizardShapeDrift = useMemo(
    () => (draft && wizard.path ? detectFieldShapeDrift(draft, wizard.path) : []),
    [draft, wizard.path],
  );
  const programValidation = useMemo(
    () =>
      draft && loaded
        ? validateProgramContexts(draft, loaded, { prefixNonList: true, includeCopySync: true })
        : ([] as ValidationIssue[]),
    [draft, loaded],
  );
  const alignDriftPreview = useMemo(
    () => (draft && alignConfirm ? computeAlignDriftPreview(draft, alignConfirm.contextId) : null),
    [draft, alignConfirm],
  );
  const requestAlignWithList = (targetContextId: string, targetLabel: string, focusFieldPath: string | null = null) => {
    if (!draft || targetContextId === 'list') return;
    const impact = computeAlignImpact(draft, targetContextId);
    setAlignConfirm({ contextId: targetContextId, label: targetLabel, impact, focusFieldPath });
    setNotice(`Confirme o alinhamento de “${targetLabel}” no diálogo aberto.`);
  };
  const confirmAlignWithList = (payload: AlignConfirmPayload) => {
    if (!draft || !alignConfirm) return;
    let next = draft;
    const { contextId, impact, focusFieldPath } = alignConfirm;
    const fieldsBefore = readContextFields(next, contextId);
    const includeNotes: string[] = [];
    if (payload.pathsToInclude.length) {
      const included = ensureFieldPathsFromList(next, payload.pathsToInclude, 'list', contextId);
      next = included.doc;
      for (const f of included.failed) {
        includeNotes.push(`${f.path}: ${f.reason === 'parent_missing' ? 'pai ausente' : f.reason}`);
      }
    }
    const preservePaths = impact.removedPaths.filter((path) => !payload.pathsToRemove.includes(path));
    const removalKeys = removalKeysForRemovedPaths(contextId, fieldsBefore, payload.pathsToRemove);
    if (removalKeys.length) confirmRemovals(removalKeys);
    next = alignContextFieldsFromList(next, contextId, {
      preservePaths: payload.subtreeOnly ? undefined : preservePaths,
      subtreeRoot: payload.subtreeOnly && focusFieldPath ? focusFieldPath : undefined,
    });
    update(next);
    const canonical = readContextFields(next, 'list');
    const copyAfter = readContextFields(next, contextId);
    const ctx = listEditorContexts(next).find((c) => c.id === contextId);
    const remaining = detectContextFieldDrift(canonical, copyAfter, alignConfirm.label, {
      contextKind: ctx?.kind,
    });
    const expectedLeft = remaining.filter((x) => x.category === 'expected').length;
    const actionableLeft = remaining.filter((x) => x.category !== 'expected').length;
    const msg = payload.subtreeOnly && focusFieldPath
      ? `Subárvore ${focusFieldPath} alinhada em “${alignConfirm.label}”.`
      : `Campos alinhados com a listagem em “${alignConfirm.label}”. dependsFrom foi normalizado.`;
    const driftNote =
      remaining.length > 0
        ? ` Restam ${actionableLeft} diferença(s) corrigível(is) e ${expectedLeft} esperada(s).`
        : ' Nenhuma diferença restante nos caminhos em comum.';
    setNotice(
      (includeNotes.length ? `${msg} Inclusões falharam: ${includeNotes.length}.` : msg) + driftNote,
    );
    setAlignConfirm(null);
    setParityOpen(false);
  };
  const requestListMove = (from: string, to: string) => {
    if (!draft || !context) return;
    if (context.id !== 'list') {
      update(moveField(draft, context.id, from, to));
      return;
    }
    const groups = computeListMovePropagationImpact(draft, from, to);
    if (!groups.some((g) => g.removedPaths.length > 0)) {
      update(applyListMoveWithPropagation(draft, from, to));
      return;
    }
    setListMovePending({ from, to, groups });
  };
  const confirmListMove = () => {
    if (!draft || !listMovePending) return;
    const keys = listMovePending.groups.flatMap((group) =>
      removalKeysForRemovedPaths(group.contextId, readContextFields(draft, group.contextId), group.removedPaths),
    );
    if (keys.length) confirmRemovals(keys);
    update(applyListMoveWithPropagation(draft, listMovePending.from, listMovePending.to));
    setListMovePending(null);
    setNotice('Ordem atualizada na listagem e cópias relacionadas.');
  };
  const programComplexity = useMemo(() => (draft ? assessProgramComplexity(draft) : 'simple'), [draft]);
  const alignWithList = () => {
    if (!context || context.id === 'list') return;
    requestAlignWithList(context.id, context.label, selectedPath);
  };
  const errors = draft && loaded
    ? [...validateSaveGuardrails(draft, loaded, confirmedRemovals, renames), ...programValidation]
    : [];
  const blockingErrors = useMemo(() => errors.filter((issue) => isBlockingValidationIssue(issue)), [errors]);
  const validationWarnings = useMemo(() => errors.filter((issue) => issue.level === 'warning'), [errors]);
  const saveAttemptIssues = issues;
  const remediationIssues = useMemo(() => {
    if (!saveAttemptIssues.length) return errors;
    const keys = new Set(errors.map((issue) => `${issue.path}\0${issue.message}`));
    const extra = saveAttemptIssues.filter((issue) => !keys.has(`${issue.path}\0${issue.message}`));
    return [...errors, ...extra];
  }, [errors, saveAttemptIssues]);
  const displayBlocking = useMemo(() => {
    const keys = new Set(blockingErrors.map((issue) => `${issue.path}\0${issue.message}`));
    const extra = saveAttemptIssues.filter(
      (issue) => isBlockingValidationIssue(issue) && !keys.has(`${issue.path}\0${issue.message}`),
    );
    const strictAsErrors = strictWarnings
      ? validationWarnings.map((issue) => ({ ...issue, level: 'error' as const }))
      : [];
    return [...blockingErrors, ...extra, ...strictAsErrors];
  }, [blockingErrors, saveAttemptIssues, strictWarnings, validationWarnings]);
  const saveDisabledByValidation = displayBlocking.length > 0;
  const saveBlockedHint =
    dirty && saveDisabledByValidation && !editorMessage ? displayBlocking[0]?.message : ''; const selected = selectedPath ? readAtPath(currentFields, selectedPath) : null; const siblings = selectedPath ? selectedPath.includes('.') ? readAtPath(currentFields, selectedPath.slice(0, selectedPath.lastIndexOf('.')))?.subFields ?? [] : currentFields : currentFields;
  const appliedRemediationKeys = useMemo(() => new Set(appliedRemediations.map((r) => r.key)), [appliedRemediations]);
  const fieldRemediationItems = useMemo(() => {
    if (!draft || !context || !selectedPath) return [] as RemediationItem[];
    return buildRemediationPlan(draft, remediationIssues).filter(
      (item) => item.contextId === context.id && item.fieldPath === selectedPath,
    );
  }, [draft, context, selectedPath, remediationIssues]);
  const fieldAppliedRecords = useMemo(
    () =>
      context && selectedPath
        ? appliedRemediations.filter((r) => r.contextId === context.id && r.fieldPath === selectedPath)
        : [],
    [appliedRemediations, context, selectedPath],
  );
  const recordApplied = (item: RemediationItem) => {
    const record = appliedRecordFromItem(item);
    setAppliedRemediations((prev) => [...prev.filter((r) => r.key !== record.key), record]);
    setFocusRemediationKey(record.key);
  };
  const validationIssuesForDoc = useCallback(
    (doc: ProgramDocument) =>
      loaded
        ? [
            ...validateSaveGuardrails(doc, loaded, confirmedRemovals, renames),
            ...validateProgramContexts(doc, loaded, { prefixNonList: true, includeCopySync: true }),
          ]
        : ([] as ValidationIssue[]),
    [loaded, confirmedRemovals, renames],
  );
  const remediationStillOpen = (doc: ProgramDocument, item: RemediationItem) => {
    const key = remediationItemKey(item);
    return buildRemediationPlan(doc, validationIssuesForDoc(doc)).some((p) => remediationItemKey(p) === key);
  };
  const applyRemediationItem = (item: RemediationItem) => {
    if (!draft) return;
    const next = applyRemediationItemToDoc(draft, item);
    if (next === draft) return;
    update(next);
    recordApplied(item);
    setNotice(
      remediationStillOpen(next, item)
        ? 'A sugestão não removeu este bloqueio.'
        : `Correção aplicada em ${item.fieldPath}${item.property ? `.${item.property}` : ''}.`,
    );
  };
  const applyRemediationMany = (items: RemediationItem[]) => {
    if (!draft || !items.length) return;
    let next = draft;
    const changed: RemediationItem[] = [];
    for (const item of items) {
      const prev = next;
      next = applyRemediationItemToDoc(prev, item);
      if (next !== prev) changed.push(item);
    }
    if (next === draft) return;
    update(next);
    const records = changed.map((item) => appliedRecordFromItem(item));
    setAppliedRemediations((prev) => {
      const keys = new Set(records.map((r) => r.key));
      return [...prev.filter((r) => !keys.has(r.key)), ...records];
    });
    const pending = changed.filter((item) => remediationStillOpen(next, item)).length;
    if (changed.length === 1) {
      setNotice(
        pending
          ? 'A sugestão não removeu este bloqueio.'
          : `Correção aplicada em ${changed[0]!.fieldPath}${changed[0]!.property ? `.${changed[0]!.property}` : ''}.`,
      );
    } else {
      setNotice(
        pending === changed.length
          ? `${changed.length} alteração(ões) feitas, mas nenhuma removeu o bloqueio correspondente. Confira se o Salvar persiste (propriedades limpas usam null explícito no merge).`
          : pending > 0
            ? `${changed.length} correção(ões) aplicadas; ${pending} bloqueio(s) ainda na validação.`
            : `${changed.length} correção(ões) aplicadas. Salve para persistir no MongoDB.`,
      );
    }
  };
  const formInitial = useMemo(() => {
    const parent = wizard.parent ? readAtPath(currentFields, wizard.parent) : null;
    const siblingsForNew = parent?.subFields ?? currentFields;
    const tabForNew =
      !wizard.parent && context?.kind === 'action-form' && slice !== '__outside' && slice !== '__unmatched'
        ? [slice]
        : undefined;
    if (wizard.path && context) {
      const found = readAtPath(currentFields, wizard.path);
      if (found) return clone(found);
      const leaf = wizard.path.split('.').pop() ?? '';
      return { ...WIZARD_FIELD_DEFAULTS(), name: leaf, order: siblingsForNew.length + 1 } as SchemaField;
    }
    return {
      ...WIZARD_FIELD_DEFAULTS(),
      order: siblingsForNew.length + 1,
      tabs: tabForNew,
    } as SchemaField;
  }, [wizard, currentFields, context, slice]);
  const update = (next: ProgramDocument) => {
    updateDraft(next);
    setIssues([]);
    setEditorMessage((msg) =>
      msg.includes('bloqueios') || msg.includes('Corrija os itens') || msg.includes('servidor recusou')
        ? ''
        : msg,
    );
  };
  const confirmFieldCopy = (targetIds: string[], missingIds: string[], options: { forceReplace: boolean }) => {
    if (!copyPrompt || !draft) return;
    let next = draft;
    const { path, field, before, sourceContextId, renameFrom, renameTo, pendingBooks = [] } = copyPrompt;
    const contextsById = new Map((draft ? listEditorContexts(draft) : []).map((c) => [c.id, c]));
    const installNotes: string[] = [];
    const installedIds: string[] = [];
    for (const id of missingIds) {
      const installed = ensureFieldPathInContext(next, path, sourceContextId, id);
      next = installed.doc;
      if (installed.ok) installedIds.push(id);
      else if (installed.reason === 'parent_missing') {
        const label = contextsById.get(id)?.label ?? id;
        installNotes.push(`${label}: grupo pai ausente nesta lista — use Alinhar com listagem antes de incluir.`);
      } else if (installed.reason === 'source_missing') {
        installNotes.push('Campo ausente na lista de origem; cópia cancelada para destinos novos.');
      }
    }
    const allTargets = [...new Set([...targetIds, ...installedIds])];
    const books: FieldRename[] = [...pendingBooks];
    if (renameFrom && renameTo && renameFrom !== renameTo) {
      const renamed = renameFieldOnCopies(next, renameFrom, field.name, sourceContextId, allTargets);
      next = renamed.doc;
      for (const id of renamed.contextIds) books.push({ contextId: id, from: renameFrom, to: renameTo });
    }
    const { doc, report } = copyFieldToContexts(next, sourceContextId, path, field, before, allTargets, {
      mode: options.forceReplace ? 'replace' : undefined,
    });
    if (books.length) confirmRenames(books);
    if (loaded && report.applied.length) {
      const removalKeys = [
        ...new Set(
          report.applied.flatMap((entry) =>
            removalKeysAfterSubtreeReplace(loaded, doc, entry.contextId, path),
          ),
        ),
      ];
      if (removalKeys.length) confirmRemovals(removalKeys);
    }
    update(doc);
    setCopyPrompt(null);
    const summary = [formatCopyReport(report), ...installNotes].filter(Boolean).join('\n');
    setCopyReportText(summary);
    setCopyReportOpen(true);
    const appliedCount = report.applied.length;
    setNotice(
      appliedCount > 0
        ? `Cópia concluída: ${appliedCount} lista(s) atualizada(s).${installNotes.length ? ` ${installNotes.length} inclusão(ões) não aplicada(s).` : ''}`
        : installNotes.length
          ? 'Nenhuma lista atualizada. Veja o resultado da cópia.'
          : 'Nenhuma lista foi atualizada.',
    );
  };
  const saveField = (field: SchemaField, scope: 'list' | 'copies' = 'list') => {
    if (!draft || !context) return;
    const normPath = wizard.path ?? (wizard.parent ? `${wizard.parent}.${field.name}` : field.name);
    const nextField: SchemaField =
      wizard.path || wizard.parent
        ? normalizeDependsFromSubtree({ ...field }, currentFields, normPath)
        : { ...field };
    if (!['918TX', '918CALC', '918NR'].includes(nextField.fieldtype)) nextField.length = null;
    if (nextField.fieldtype !== '918NR') nextField.numberOfDecimals = null;
    if (wizard.path) {
      const fromPath = wizard.path;
      const parent = fromPath.includes('.') ? fromPath.slice(0, fromPath.lastIndexOf('.')) : '';
      const toPath = parent ? `${parent}.${nextField.name}` : nextField.name;
      let next = replaceField(draft, context.id, fromPath, nextField);
      const book: FieldRename[] = [];
      if (fromPath !== toPath) {
        next = writeContextFields(
          next,
          context.id,
          rewriteDependsFrom(readContextFields(next, context.id), fromPath, toPath),
        );
        book.push({ contextId: context.id, from: fromPath, to: toPath });
      }
      select(toPath);
      if (book.length) confirmRenames(book);
      update(next);
      if (scope === 'copies') {
        const loadedField =
          loaded && context ? readAtPath(readContextFields(loaded, context.id), fromPath) : null;
        const before = loadedField ?? formInitial;
        const keys = changedFieldKeys(before, nextField, EDITABLE_FIELD_KEYS);
        const structural = isStructuralFieldChange(before, nextField);
        const renamed = fromPath !== toPath;
        if (!keys.length && !renamed && !structural) {
          setNotice('Nenhuma propriedade desta lista difere do que foi carregado.');
        } else {
          const coverage = computeFieldCopyCoverage(next, toPath, context.id);
          if (!coverage.candidates.length && !coverage.missing.length) {
            setNotice(`Alteração aplicada nesta lista. ${noCopyTargetsMessage}`);
          } else {
            setCopyPrompt({
              path: toPath,
              field: nextField,
              before,
              sourceContextId: context.id,
              renameFrom: renamed ? fromPath : undefined,
              renameTo: renamed ? toPath : undefined,
            });
          }
        }
      }
    } else {
      const next = appendChild(draft, context.id, wizard.parent, field);
      select(wizard.parent ? `${wizard.parent}.${field.name}` : field.name);
      update(next);
      if (scope === 'copies') {
        setIncludePrompt({ parent: wizard.parent, field });
        setIncludeIds([]);
      }
    }
    setWizard({ open: false, path: null, parent: null });
  };
  const openNew = (parent: string | null) => { if (parent) { const p = readAtPath(currentFields, parent); if (!p || !['918OBJ', '918ARR_OBJ'].includes(p.fieldtype)) { setEditorMessage('Campos filhos só podem ser criados dentro de Grupo ou Lista repetível.'); return; } } setWizard({ open: true, path: null, parent }); };
  const navigateEditorContext = (contextId: string, fieldPath?: string) => {
    setContextId(contextId);
    const ctx = contexts.find((c) => c.id === contextId);
    if (ctx?.kind === 'action-form' && ctx.actionIndex !== undefined && draft) {
      setSlice(actionTabCatalog(draft, ctx.actionIndex)[0]?.code ?? '__outside');
    } else {
      setSlice('__outside');
    }
    if (fieldPath) select(fieldPath);
  };
  const openEdit = (path: string) => {
    if (!context || !readAtPath(currentFields, path)) {
      setEditorMessage('Campo não encontrado nesta lista. Troque de contexto no trilho lateral ou use “Ir para o campo” no centro de correções.');
      return;
    }
    setWizard({ open: true, path, parent: null });
  };
  const confirmRemovalForContext = (contextId: string, fields: SchemaField[], path: string) => {
    const descendants = collectFieldPaths(fields).filter((item) => item === path || item.startsWith(`${path}.`));
    confirmRemoval(removalKeysForContext(contextId, path), descendants.map((item) => removalKeysForContext(contextId, item)));
  };
  const deleteFromContext = (doc: ProgramDocument, contextId: string, path: string) => writeContextFields(doc, contextId, removeFieldAtPath(readContextFields(doc, contextId), path));
  const finishDelete = (path: string, copyCount: number) => {
    if (selectedPath === path || selectedPath?.startsWith(`${path}.`)) select(null);
    setDeleteInfo(null);
    setExcludePrompt(null);
    setExcludeIds([]);
    setNotice(copyCount > 0 ? `Campo removido desta lista e em ${copyCount} outra(s) marcada(s).` : 'Campo removido desta lista.');
  };
  const performDelete = (path: string, copyTargetIds: string[]) => {
    if (!draft || !context) return;
    const fieldsBefore = readContextFields(draft, context.id);
    let next = deleteFromContext(draft, context.id, path);
    confirmRemovalForContext(context.id, fieldsBefore, path);
    if (copyTargetIds.length) {
      const removed = removeFieldFromContexts(next, path, context.id, copyTargetIds);
      next = removed.doc;
      for (const key of removed.removals) confirmRemoval(key);
    }
    update(next);
    finishDelete(path, copyTargetIds.length);
  };
  const handleDeleteConfirm = (scope: 'list' | 'copies') => {
    if (!deleteInfo || !draft || !context) return;
    if (scope === 'list') {
      performDelete(deleteInfo.path, []);
      return;
    }
    setDeleteInfo(null);
    setExcludePrompt({ path: deleteInfo.path, field: deleteInfo.field });
    setExcludeIds([]);
  };
  const applyFieldJson = (field: SchemaField, removedPaths: string[]) => {
    if (!draft || !selectedPath || !context) return;
    for (const relative of removedPaths) {
      const full = `${selectedPath}.${relative}`;
      const fields = readContextFields(draft, context.id);
      confirmRemovalForContext(context.id, fields, full);
    }
    const normalized = normalizeDependsFromSubtree(field, currentFields, selectedPath);
    update(replaceField(draft, context.id, selectedPath, normalized));
    const listFlags = context.kind === 'list' || context.kind === 'page-tab';
    setNotice(
      listFlags && (field.grid !== undefined || field.search !== undefined || field.primary !== undefined)
        ? 'Propriedades de listagem atualizadas no rascunho. Use Salvar para persistir.'
        : 'Trecho JSON aplicado nesta lista.',
    );
  };
  const deleteCopyCandidates = deleteInfo && draft ? listContextsWithField(draft, deleteInfo.path, context?.id) : excludePrompt && draft ? listContextsWithField(draft, excludePrompt.path, context?.id) : [];
  const noCopyTargetsMessage =
    'Nenhuma outra lista contém este caminho. Use “Alinhar com listagem” no trilho ou crie o ramo nas outras listas antes de “Aplicar nas cópias”.';
  const resolveNavFieldPath = (contextId: string, fieldPath: string) => {
    if (!draft) return fieldPath;
    const fields = readContextFields(draft, contextId);
    return resolveExistingFieldPath(fields, fieldPath) ?? fieldPath;
  };
  const applyCopies = () => {
    if (!draft || !context || !selectedPath || !selected || !loaded) return;
    const pending = renames.find((item) => item.contextId === context.id && item.to === selectedPath);
    const loadedPath = pending?.from ?? selectedPath;
    const before = readAtPath(readContextFields(loaded, context.id), loadedPath);
    if (!before) {
      setNotice('Nenhuma propriedade desta lista difere do que foi carregado.');
      return;
    }
    const keys = changedFieldKeys(before, selected, EDITABLE_FIELD_KEYS);
    const structural = isStructuralFieldChange(before, selected);
    const hasRename = !!(pending && pending.from !== pending.to);
    if (!keys.length && !hasRename && !structural) {
      setNotice('Nenhuma propriedade desta lista difere do que foi carregado.');
      return;
    }
    const coverage = computeFieldCopyCoverage(draft, selectedPath, context.id);
    if (!coverage.candidates.length && !coverage.missing.length) {
      setNotice(noCopyTargetsMessage);
      return;
    }
    setCopyPrompt({
      path: selectedPath,
      field: selected,
      before,
      sourceContextId: context.id,
      renameFrom: hasRename ? pending!.from : undefined,
      renameTo: hasRename ? pending!.to : undefined,
    });
  };
  const executeSaveProgram = async () => {
    if (!draft || !loaded || draft.code !== code || loaded.code !== code) return;
    const { confirmedRemovals, renames, baseChangeDate } = useProgramStore.getState();
    setSaving(true);
    try {
      const body = clone(draft) as ProgramDocument & { schemaEditorMeta?: { confirmedRemovals: string[]; renames: FieldRename[] } };
      body.schemaEditorMeta = { confirmedRemovals: [...confirmedRemovals], renames };
      body.auditory = { ...(body.auditory ?? {}), changeDate: baseChangeDate !== undefined ? baseChangeDate : loaded.auditory?.changeDate };
      await api(`/programs/${encodeURIComponent(code)}`, { method: 'PUT', body: JSON.stringify(body) });
      const reloaded = await api<ProgramDocument>(`/programs/${encodeURIComponent(code)}`);
      if (reloaded.code !== code) throw new Error(`O servidor retornou ${reloaded.code}, mas a rota solicita ${code}.`);
      if (useProgramStore.getState().loaded?.code === code) {
        saved(reloaded);
        setProgram(reloaded);
      }
      setAppliedRemediations([]);
      setFocusRemediationKey(null);
      setEditorMessage('');
      const postSaveBlockers = validateProgramSaveBlocking(reloaded, reloaded);
      if (postSaveBlockers.length) {
        setIssues(postSaveBlockers);
        setNotice(
          'Salvo no MongoDB, mas o programa retornado ainda tem bloqueios de validação. Abra o centro de correções.',
        );
      } else {
        setIssues([]);
        setNotice('Alterações salvas no MongoDB.');
      }
    } catch (e) {
      const err = e as Error & { issues?: ValidationIssue[] };
      if (err.issues) setIssues(err.issues);
      setEditorMessage(pageError(e));
    } finally {
      setSaving(false);
    }
  };
  const saveProgram = async () => {
    if (inspectorJsonDirty) {
      setEditorMessage('Aplique ou descarte o JSON do campo selecionado (Aplicar nesta lista) antes de salvar no MongoDB.');
      return;
    }
    if (!draft || !loaded || draft.code !== code || loaded.code !== code) return;
    const { confirmedRemovals, renames } = useProgramStore.getState();
    const found = [
      ...validateSaveGuardrails(draft, loaded, confirmedRemovals, renames),
      ...validateProgramContexts(draft, loaded, { prefixNonList: true, includeCopySync: true }),
    ];
    setIssues(found);
    setEditorMessage('');
    const saveBlockers = found.filter((issue) => isBlockingValidationIssue(issue));
    const effectiveBlockers = strictWarnings
      ? [...saveBlockers, ...found.filter((issue) => issue.level === 'warning')]
      : saveBlockers;
    if (effectiveBlockers.length) {
      setEditorMessage(strictWarnings ? 'Modo estrito: corrija bloqueios e avisos antes de salvar.' : 'Corrija os bloqueios abaixo antes de salvar.');
      return;
    }
    const impact = detectSaveImpactSummary(loaded, draft);
    if (impact.length > 0) {
      setSaveImpactItems(impact);
      setSaveImpactOpen(true);
      return;
    }
    await executeSaveProgram();
  };
  const addTab = () => {
    if (!draft || context?.kind !== 'action-form' || context.actionIndex === undefined) return;
    const codeValue = newTabCode.trim();
    if (!/^[a-z][a-zA-Z0-9]*$/.test(codeValue)) {
      setEditorMessage('O código da aba deve começar com letra minúscula e conter letras e números.');
      return;
    }
    if (catalog.some((tab) => tab.code === codeValue)) {
      setEditorMessage('Este código de aba já existe nesta ação.');
      return;
    }
    const title = newTabTitle.trim() || codeValue;
    const entry = { code: codeValue, labels: [{ label: title, language: '916PT-BR' }] };
    update(addActionTabToAllActions(clone(draft), entry));
    setSlice(codeValue);
    setNewTabOpen(false);
    setNewTabCode('');
    setNewTabTitle('');
    setEditorMessage('');
    setNotice('Aba criada em todas as ações do programa.');
  };
  const handleOrganizeFieldMove = (fieldPath: string, target: OrganizeTabTarget) => {
    if (!draft) return;
    const moveTarget = target.kind === 'tab' ? { kind: 'tab' as const, code: target.code } : { kind: 'outside' as const };
    update(moveRootFieldToActionTab(draft, fieldPath, moveTarget));
    if (target.kind === 'tab') setSlice(target.code);
  };
  const applyTabOrder = (orderedCodes: string[]) => {
    if (!draft) return;
    update(reorderActionTabsInAllActions(clone(draft), orderedCodes));
    setNotice('Ordem das abas atualizada em todas as ações.');
  };
  const removeTab = () => {
    if (!draft || context?.kind !== 'action-form' || context.actionIndex === undefined || slice === '__outside' || slice === '__unmatched') return;
    if (allFields(currentFields).some((item) => (item.field.tabs ?? []).includes(slice))) {
      setEditorMessage('Mova os campos para outra aba antes de excluir esta aba.');
      return;
    }
    setRemoveTabConfirmOpen(true);
  };
  const confirmRemoveTab = () => {
    if (!draft || context?.kind !== 'action-form' || context.actionIndex === undefined) return;
    const next = clone(draft);
    const action = next.actions?.[context.actionIndex] as Record<string, unknown> | undefined;
    if (!action || !Array.isArray(action.tabs)) return;
    action.tabs = (action.tabs as Array<{ code?: string }>).filter((tab) => tab.code !== slice);
    update(next);
    setSlice('__outside');
    setEditorMessage('');
    setRemoveTabConfirmOpen(false);
  };
  const copyLookupToListFromAlign = (fieldPath: string) => {
    if (!draft || !alignConfirm) return;
    update(copyLookupQueryToListFromContext(draft, fieldPath, alignConfirm.contextId));
    setNotice(`lookupQuery de “${fieldPath}” copiado da cópia para a listagem no rascunho.`);
  };
  const applyActionShell = (next: ProgramDocument) => {
    update(next);
    setNotice('Shell da ação atualizado no rascunho (tabs, labels, confirmationMessage, payload, etc.).');
  };
  const confirmSyncActions = () => {
    if (!draft) return;
    update(syncProgramActionsFromList(draft));
    setParityOpen(false);
    setNotice('formFields e SQL das ações sincronizados com a listagem (perfil DELETE restrito).');
  };
  const openParityFromAlign = (targetContextId: string, targetLabel: string) => {
    setParityOpen(false);
    requestAlignWithList(targetContextId, targetLabel, null);
  };
  const goToEditorContext = (id: string) => {
    setContextId(id);
    const item = contexts.find((c) => c.id === id);
    if (item?.kind === 'action-form' && draft && item.actionIndex !== undefined) {
      setSlice(actionTabCatalog(draft, item.actionIndex)[0]?.code ?? '__outside');
    } else {
      setSlice('__outside');
    }
    select(null);
    setParityOpen(false);
  };
  const saveLabel = () => { if (!draft) return; const next = clone(draft); const labels = next.labels ?? []; const idx = labels.findIndex(x => x.language === labelLang); if (idx >= 0) labels[idx] = { ...labels[idx], label }; else labels.push({ label, language: labelLang }); next.labels = labels; update(next); setLabelOpen(false); setNotice('Rótulo do programa atualizado no rascunho.'); };
  if (busy) return <Shell><Box className="loading-state"><CircularProgress /><Typography>Carregando schema do programa {code}…</Typography></Box></Shell>;
  if (!draft || draft.code !== code || loaded?.code !== code) return <Shell><Box className="list-page"><Alert severity="error">{error || 'O programa carregado não corresponde à rota solicitada.'}</Alert><Typography color="text.secondary" mt={1}>Tentar novamente preserva o rascunho local deste código; não substitui suas alterações pela versão do servidor.</Typography><Stack direction="row" gap={1} mt={2} flexWrap="wrap"><Button variant="contained" onClick={() => { setError(''); setBusy(true); setLoadAttempt(x => x + 1); }}>Tentar novamente (preservar rascunho)</Button><Button color="error" variant="outlined" onClick={() => setDiscardReloadOpen(true)}>Descartar rascunho e recarregar do servidor…</Button><Button component={RouterLink} to="/programas">Voltar à lista</Button></Stack><Dialog open={discardReloadOpen} onClose={() => setDiscardReloadOpen(false)}><DialogTitle>Descartar rascunho de {code}?</DialogTitle><DialogContent><Alert severity="warning" sx={{ mb: 2 }}>Esta ação apagará permanentemente somente o rascunho local do código {code}. Depois, o programa será carregado novamente do servidor. Rascunhos de outros códigos serão preservados.</Alert><Typography>Confirme apenas se deseja perder as alterações locais ainda não salvas deste programa.</Typography></DialogContent><DialogActions><Button onClick={() => setDiscardReloadOpen(false)}>Cancelar</Button><Button color="error" variant="contained" onClick={() => { discardDraftForCode(code); setDiscardReloadOpen(false); setError(''); setBusy(true); setLoadAttempt(x => x + 1); }}>Descartar {code} e recarregar</Button></DialogActions></Dialog></Box></Shell>;
  return <Shell><Box className="editor-page"><Box className="editor-heading"><Box><Breadcrumbs sx={{ mb: 1 }}><Link component={RouterLink} to="/programas" underline="hover" color="inherit" variant="body2">Programas</Link><Typography variant="body2" color="text.primary">{labelFor(draft)}</Typography></Breadcrumbs><Stack direction="row" alignItems="center" gap={1}><Typography variant="h5">{labelFor(draft)}</Typography>{dirty && <Chip size="small" label="Alterações não salvas" color="warning" variant="outlined" />}<Chip size="small" label={programComplexity === 'complex' ? 'Programa complexo' : 'Programa simples'} color={programComplexity === 'complex' ? 'secondary' : 'default'} variant="outlined" />{displayBlocking.length > 0 && <Chip size="small" label={`${displayBlocking.length} bloqueio(s)`} color="error" variant="outlined" />}{validationWarnings.length > 0 && !strictWarnings && <Chip size="small" label={`${validationWarnings.length} aviso(s)`} color="info" variant="outlined" />}</Stack><Typography variant="body2" color="text.secondary" mt={.5}>Código <span className="mono">{draft.code}</span> · origem <span className="mono">{draft.sqlInstruction?.tableName}</span></Typography><Stack direction="row" gap={.5} mt={1} flexWrap="wrap"><Button size="small" onClick={() => setLabelOpen(true)}>Editar rótulo</Button>{context && context.id !== 'list' && <Button size="small" variant="outlined" onClick={alignWithList}>Alinhar com listagem</Button>}{fieldDrift.length > 0 && <Button size="small" color="warning" variant="outlined" onClick={() => setParityOpen(true)}>Drift listagem × cópias ({fieldDrift.length})</Button>}</Stack></Box><Stack direction="row" gap={1} flexWrap="wrap" className="editor-actions"><Button startIcon={<HelpOutlineRounded />} variant="outlined" onClick={() => setDocsOpen(true)}>Ajuda</Button><Button startIcon={<VisibilityOutlined />} variant="outlined" onClick={() => setPreview((x) => !x)}>{preview ? 'Fechar prévia' : 'Pré-visualizar'}</Button><Button variant="outlined" onClick={() => setParityOpen(true)} disabled={!draft}>Paridade / sincronizar</Button><Button variant={strictWarnings ? 'contained' : 'outlined'} color={strictWarnings ? 'warning' : 'inherit'} onClick={() => setStrictModeOpen(true)}>Modo estrito{strictWarnings ? ' (on)' : ''}</Button><Button variant="outlined" onClick={() => { discard(); setAppliedRemediations([]); setFocusRemediationKey(null); setNotice('Rascunho descartado.'); }} disabled={!dirty}>Descartar</Button><Button variant="contained" startIcon={saving ? <CircularProgress size={16} color="inherit" /> : <SaveRounded />} onClick={saveProgram} disabled={saving || !dirty || inspectorJsonDirty || saveDisabledByValidation || draft.code !== code || loaded?.code !== code}>{saving ? 'Salvando…' : 'Salvar'}</Button></Stack></Box>
    {(editorMessage || displayBlocking.length > 0 || !!saveBlockedHint || saveAttemptIssues.length > 0) && <Alert severity={saveBlockedHint && !editorMessage ? 'warning' : 'error'} className="editor-error" onClose={() => { setEditorMessage(''); setIssues([]); }}>{editorMessage || saveBlockedHint || (saveAttemptIssues.length > 0 && displayBlocking.length === 0 ? 'O servidor recusou o save. Veja os detalhes no centro de correções.' : 'Há bloqueios que impedem salvar no MongoDB.')}{displayBlocking.length > 0 && <Stack direction="row" gap={1} flexWrap="wrap" sx={{ mt: 1 }} alignItems="center"><Button size="small" variant="contained" color="inherit" onClick={() => openRemediations('blocking')}>Abrir centro de correções — bloqueios ({displayBlocking.length})</Button><Typography variant="caption" color="text.secondary">Bloqueios exigem correção antes do save. Lista atualizada a cada alteração no rascunho.</Typography></Stack>}{!displayBlocking.length && saveAttemptIssues.length > 0 && <Stack direction="row" gap={1} mt={1}><Button size="small" variant="outlined" onClick={() => openRemediations('blocking')}>Erros da última tentativa ({saveAttemptIssues.length})</Button></Stack>}</Alert>}
    {!editorMessage && validationWarnings.length > 0 && displayBlocking.length === 0 && (
      <Alert severity="warning" className="editor-warnings" onClose={() => setIssues([])}>
        <Typography variant="body2" mb={1}>
          {validationWarnings.length} aviso(s) nas cópias (alias/modos). O <strong>Salvar</strong> está liberado; use o centro de correções para alinhar com a
          listagem.
        </Typography>
        <Button size="small" variant="outlined" onClick={() => openRemediations('warning')}>
          Ver avisos ({validationWarnings.length})
        </Button>
      </Alert>
    )}
    <Box className="workbench"><Paper className="tree-panel" elevation={0}><Stack direction="row" justifyContent="space-between" alignItems="center" p={2}><Box><Typography variant="subtitle1" fontWeight={750}>{context?.label ?? 'Listas'}</Typography><Typography variant="caption" color="text.secondary">{context?.caption}</Typography></Box><Tooltip title="Criar campo"><IconButton color="primary" onClick={() => openNew(null)}><AddRounded /></IconButton></Tooltip></Stack><Divider /><ContextRail contexts={contexts} selectedId={context?.id} onSelect={(item) => { setContextId(item.id); if (item.kind === 'action-form' && draft && item.actionIndex !== undefined) setSlice(actionTabCatalog(draft, item.actionIndex)[0]?.code ?? '__outside'); else setSlice('__outside'); select(null); }} /><Divider />{context?.kind === 'action-form' && <ActionFormTabsToolbar activeSlice={slice} catalog={catalog} onOrganizeFields={() => setOrganizeTabsOpen(true)} onNewTab={() => setNewTabOpen(true)} onReorderTabs={() => setReorderTabsOpen(true)} onDeleteTab={removeTab} />}{context?.kind === 'action-form' && (catalog.length > 0 || unmatchedFields.length > 0) && <ActionFormTabStrip catalog={catalog} value={slice} onChange={setSlice} unmatchedCount={unmatchedFields.length} />}<Box p={1.25}><Stack direction="row" justifyContent="space-between" mb={1}><Typography variant="overline" color="text.secondary">{visibleAtTab.length} campos nesta visualização</Typography></Stack><FieldTree fields={visibleAtTab} selected={selectedPath} onSelect={select} expanded={treeOpen} onToggle={toggleTree} onMove={(from, to) => context && requestListMove(from, to)} showListColumnBadges={context?.kind === "list" || context?.kind === "page-tab"} /></Box><Divider sx={{ mt: 'auto' }} /><Stack direction="row" p={1.5} gap={1}><Button size="small" startIcon={<AddRounded />} onClick={() => openNew(null)}>Adicionar campo</Button>{selected && ['918OBJ', '918ARR_OBJ'].includes(selected.fieldtype) && <Button size="small" onClick={() => openNew(selectedPath)}>Adicionar filho</Button>}</Stack></Paper>
      <Paper className="field-panel" elevation={0} sx={{ overflow: 'auto' }}>{selected && selectedPath ? <FieldInspector field={selected} path={selectedPath} siblingFields={selectedPath.includes('.') ? (readAtPath(currentFields, selectedPath.slice(0, selectedPath.lastIndexOf('.')))?.subFields ?? []) : currentFields} contextId={context?.id} contexts={contexts} issues={errors} shapeDrift={shapeDrift} remediationItems={fieldRemediationItems} appliedRecords={fieldAppliedRecords} appliedRemediationKeys={appliedRemediationKeys} focusRemediationKey={focusRemediationKey} onApplyRemediation={applyRemediationItem} lockIdentity={!!loaded && !!context && (!!readAtPath(readContextFields(loaded, context.id), selectedPath) || renames.some((rename) => rename.contextId === context.id && rename.to === selectedPath))} onEdit={() => openEdit(selectedPath)} onDelete={() => setDeleteInfo({ path: selectedPath, field: selected })} onAddChild={openNew} onSelect={select} onEditChild={openEdit} onDeleteChild={(childPath, child) => setDeleteInfo({ path: childPath, field: child })} onApply={applyFieldJson} onApplyCopies={applyCopies} onJsonDirtyChange={handleInspectorJsonDirty} program={draft} copyCoverage={fieldCopyCoverage} sourceContextLabel={context?.label} onAlignContext={(id, fieldPath) => { const ctx = contexts.find((c) => c.id === id); if (ctx) requestAlignWithList(id, ctx.label, fieldPath || null); }} contextKind={context?.kind} /> : context?.kind === 'action-form' && context.actionIndex !== undefined ? <ActionShellPanel doc={draft} actionIndex={context.actionIndex} onApply={applyActionShell} /> : <Box className="no-selection"><Avatar className="no-selection-icon"><SettingsEthernetRounded /></Avatar><Typography variant="h6" mt={2}>Escolha um campo</Typography><Typography variant="body2" color="text.secondary" maxWidth={280} textAlign="center">Selecione um item na árvore para editar suas propriedades ou crie um novo campo.</Typography><Button startIcon={<AddRounded />} variant="outlined" sx={{ mt: 2 }} onClick={() => openNew(null)}>Criar campo</Button></Box>}</Paper></Box>
    <Drawer
      anchor="right"
      variant="temporary"
      open={preview}
      onClose={() => setPreview(false)}
      PaperProps={{
        className: 'preview-drawer-paper',
        sx: { width: { xs: '100%', sm: 'min(920px, 92vw)' }, maxWidth: '100vw' },
      }}
    >
      <Box sx={{ overflow: 'auto', height: '100%' }}>
        <Stack spacing={1} p={2} className="preview-drawer-head">
          <Stack direction="row" justifyContent="space-between" alignItems="flex-start" gap={1} flexWrap="wrap">
            <Box>
              <Typography variant="subtitle1" fontWeight={750}>
                Prévia da aba
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                Layout aproximado do Admin Plus · condicionais simuladas
              </Typography>
            </Box>
            <Stack direction="row" gap={1} alignItems="center" flexWrap="wrap">
              <TogglePreviewMode mode={previewMode} onChange={setPreviewMode} />
              <Chip size="small" label={context?.label ?? ''} />
            </Stack>
          </Stack>
        </Stack>
        <Divider />
        <Box className="preview-body" sx={{ p: 2.5 }}>
          <ConditionalPreview
            fields={visibleAtTab}
            allFields={currentFields}
            formMode={previewMode}
            tabCatalog={context?.kind === 'action-form' ? catalog : undefined}
            activeTab={slice}
            onTabChange={context?.kind === 'action-form' ? setSlice : undefined}
            programCode={draft.code}
          />
          {!currentFields.length && (
            <Typography variant="body2" color="text.secondary">
              Nenhum campo neste contexto.
            </Typography>
          )}
        </Box>
      </Box>
    </Drawer>
    <Stack direction="row" justifyContent="space-between" alignItems="center" className="readonly-meta"><Typography variant="caption" color="text.secondary">Somente leitura: _id, situationCode, type, process, finished, reviewed, tableName e tableJoins</Typography><Button size="small" component={RouterLink} to="/programas" startIcon={<ArrowBackRounded />}>Programas</Button></Stack>
    <DocsDrawer open={docsOpen} onClose={() => setDocsOpen(false)} />
    <AlignConfirmDialog
      open={!!alignConfirm}
      contextLabel={alignConfirm?.label ?? ''}
      impact={alignConfirm?.impact ?? null}
      driftPreview={alignDriftPreview}
      focusFieldPath={alignConfirm?.focusFieldPath}
      onCancel={() => setAlignConfirm(null)}
      onConfirm={confirmAlignWithList}
      onCopyLookupToList={copyLookupToListFromAlign}
    />
    <StrictModeDialog
      open={strictModeOpen}
      onClose={() => setStrictModeOpen(false)}
      enabled={strictWarnings}
      onEnabledChange={(next) => {
        setStrictWarnings(next);
        localStorage.setItem('schema-edit-strict-warnings', next ? '1' : '0');
      }}
      warningCount={validationWarnings.length}
      onViewWarnings={
        validationWarnings.length
          ? () => {
              setStrictModeOpen(false);
              openRemediations('warning');
            }
          : undefined
      }
    />
    <ListReorderConfirmDialog
      open={!!listMovePending}
      groups={listMovePending?.groups ?? []}
      onCancel={() => setListMovePending(null)}
      onConfirm={confirmListMove}
    />
    <SaveImpactDialog
      open={saveImpactOpen}
      items={saveImpactItems}
      onCancel={() => setSaveImpactOpen(false)}
      onConfirm={() => {
        setSaveImpactOpen(false);
        void executeSaveProgram();
      }}
    />
    <ProgramParityDialog
      open={parityOpen}
      onClose={() => setParityOpen(false)}
      summaries={driftSummaries}
      onAlignContext={openParityFromAlign}
      onSyncActions={confirmSyncActions}
      onGoToContext={goToEditorContext}
      actionCount={(draft?.actions ?? []).length}
    />
    <Dialog open={removeTabConfirmOpen} onClose={() => setRemoveTabConfirmOpen(false)}>
      <DialogTitle>Excluir aba “{slice}”?</DialogTitle>
      <DialogContent>
        <Typography variant="body2">A aba será removida desta ação no rascunho.</Typography>
      </DialogContent>
      <DialogActions>
        <Button onClick={() => setRemoveTabConfirmOpen(false)}>Cancelar</Button>
        <Button color="error" variant="contained" onClick={confirmRemoveTab}>Excluir aba</Button>
      </DialogActions>
    </Dialog>
    <ValidationRemediationsDrawer
      open={remediationsOpen}
      onClose={() => setRemediationsOpen(false)}
      initialSeverityScope={remediationOpenScope}
      issues={remediationIssues}
      draft={draft}
      contexts={contexts}
      appliedRecords={appliedRemediations}
      onApplyDoc={update}
      onAlignContext={(id, fieldPath) => {
        const ctx = contexts.find((c) => c.id === id);
        if (ctx) requestAlignWithList(id, ctx.label, fieldPath || null);
      }}
      onApplyItem={applyRemediationItem}
      onApplyMany={applyRemediationMany}
      onNavigate={(contextId, fieldPath, item) => {
        const resolved = resolveNavFieldPath(contextId, fieldPath);
        if (draft && !readAtPath(readContextFields(draft, contextId), resolved)) {
          setEditorMessage('Campo não encontrado na lista indicada pela correção. Troque de contexto no trilho.');
          return;
        }
        setContextId(contextId);
        const ctx = contexts.find((c) => c.id === contextId);
        if (ctx?.kind === 'action-form' && ctx.actionIndex !== undefined && draft) {
          setSlice(actionTabCatalog(draft, ctx.actionIndex)[0]?.code ?? '__outside');
        } else {
          setSlice('__outside');
        }
        select(resolved);
        if (item?.listOptionIndex !== undefined) {
          setNotice(
            `Campo combo aberto — ajuste a opção #${item.listOptionIndex + 1}${item.listOptionProperty ? ` (${item.listOptionProperty})` : ''} no passo de opções do wizard.`,
          );
        }
        if (item) setFocusRemediationKey(remediationItemKey(item));
        setRemediationsOpen(false);
      }}
      onEditField={(contextId, fieldPath) => {
        if (!draft) return;
        const resolved = resolveNavFieldPath(contextId, fieldPath);
        const fields = readContextFields(draft, contextId);
        if (!readAtPath(fields, resolved)) {
          setEditorMessage('Campo não encontrado na lista indicada pela correção. Use “Ir para o campo” ou troque de contexto.');
          return;
        }
        navigateEditorContext(contextId, resolved);
        setRemediationsOpen(false);
        setWizard({ open: true, path: resolved, parent: null });
      }}
      onOpenParityHub={() => {
        setRemediationsOpen(false);
        setParityOpen(true);
      }}
      onConfirmRemoval={(removalContextId, fieldPath) => {
        if (!draft) return;
        const fields = readContextFields(draft, removalContextId);
        confirmRemovalForContext(removalContextId, fields, fieldPath);
        setIssues([]);
        setEditorMessage('');
        setNotice('Remoção registrada para o fluxo de Salvar. Se o bloqueio persistir, recarregue o centro de correções.');
      }}
    />
    <FieldWizard open={wizard.open} onClose={() => setWizard({ open: false, path: null, parent: null })} initial={formInitial} existing={!!wizard.path && !!context && !!readAtPath(currentFields, wizard.path)} childMode={!!wizard.parent || !!wizard.path?.includes('.')} siblings={wizard.path ? wizard.path.includes('.') ? (readAtPath(currentFields, wizard.path.slice(0, wizard.path.lastIndexOf('.')))?.subFields ?? []) : currentFields : wizard.parent ? (readAtPath(currentFields, wizard.parent)?.subFields ?? []) : currentFields} tabs={catalog.map((tab) => tab.code)} allFieldPaths={allFields(currentFields)} contextFields={currentFields} fieldPath={wizard.path ?? ''} wizardParent={wizard.parent} program={draft} contextId={context?.id} sourceContextLabel={context?.label} shapeDriftPaths={wizard.path ? wizardShapeDrift : []} onAlignContext={(id, fieldPath) => { const ctx = contexts.find((c) => c.id === id); if (ctx) requestAlignWithList(id, ctx.label, fieldPath || null); }} onSave={saveField} />
    <DeleteDialog open={!!deleteInfo} path={deleteInfo?.path ?? ''} field={deleteInfo?.field ?? null} hasCopies={deleteCopyCandidates.length > 0} onClose={() => setDeleteInfo(null)} onConfirm={handleDeleteConfirm} />
    <Dialog open={!!excludePrompt} onClose={() => setExcludePrompt(null)} fullWidth maxWidth="sm"><DialogTitle>Remover este campo em outras listas?</DialogTitle><DialogContent><Typography variant="body2" color="text.secondary" mb={2}>Só aparecem listas que já têm este campo no mesmo caminho ({excludePrompt?.path}). Todas começam desmarcadas.</Typography>{deleteCopyCandidates.map((item) => <FormControlLabel key={item.id} control={<Checkbox checked={excludeIds.includes(item.id)} onChange={(event) => setExcludeIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} />} label={`${item.label} (${item.path})`} />)}</DialogContent><DialogActions><Button onClick={() => setExcludePrompt(null)}>Cancelar</Button><Button onClick={() => excludePrompt && performDelete(excludePrompt.path, [])}>Só nesta lista</Button><Button color="error" variant="contained" disabled={!excludeIds.length || !excludePrompt} onClick={() => excludePrompt && performDelete(excludePrompt.path, excludeIds)}>Remover nas listas marcadas</Button></DialogActions></Dialog>
    <ReorderActionTabsDialog
      open={reorderTabsOpen}
      tabs={catalog}
      onClose={() => setReorderTabsOpen(false)}
      onApply={applyTabOrder}
    />
    <OrganizeActionTabsDialog
      open={organizeTabsOpen}
      onClose={() => setOrganizeTabsOpen(false)}
      fields={currentFields}
      tabs={catalog}
      unmatchedCount={unmatchedFields.length}
      initialTabCode={slice !== '__outside' && slice !== '__unmatched' ? slice : catalog[0]?.code}
      onMove={(fieldPath, target) => {
        handleOrganizeFieldMove(fieldPath, target);
        const label = target.kind === 'tab' ? target.label : 'Fora das abas';
        setNotice(`Campo “${fieldPath}” movido para ${label} em todas as ações.`);
      }}
    />
    <Dialog open={newTabOpen} onClose={() => setNewTabOpen(false)}><DialogTitle>Nova aba</DialogTitle><DialogContent><Stack spacing={2} pt={1}><TextField label="Código" value={newTabCode} onChange={(e) => setNewTabCode(e.target.value)} helperText="Comece com letra minúscula; use letras e números." /><TextField label="Título" value={newTabTitle} onChange={(e) => setNewTabTitle(e.target.value)} /><Alert severity="info" variant="outlined">A nova aba será criada em todas as ações do programa.</Alert></Stack></DialogContent><DialogActions><Button onClick={() => setNewTabOpen(false)}>Cancelar</Button><Button variant="contained" onClick={addTab}>Criar aba</Button></DialogActions></Dialog>
    <Dialog open={labelOpen} onClose={() => setLabelOpen(false)}><DialogTitle>Rótulo do programa</DialogTitle><DialogContent><Stack spacing={2} pt={1}><TextField label="Rótulo (alias)" value={label} onChange={(e) => setLabel(e.target.value)} /><TextField label="Idioma (language)" value={labelLang} onChange={(e) => setLabelLang(e.target.value)} /></Stack></DialogContent><DialogActions><Button onClick={() => setLabelOpen(false)}>Cancelar</Button><Button variant="contained" onClick={saveLabel}>Aplicar</Button></DialogActions></Dialog>
    {copyPrompt && (
      <CopyTargetsDialog
        open
        onClose={() => setCopyPrompt(null)}
        fieldPath={copyPrompt.path}
        field={copyPrompt.field}
        before={copyPrompt.before}
        candidates={copyCandidates}
        missing={copyMissingCandidates}
        shapeDrift={copyPromptShapeDrift}
        sourceContextLabel={contexts.find((c) => c.id === copyPrompt.sourceContextId)?.label}
        onConfirm={confirmFieldCopy}
      />
    )}
    <CopyReportDialog open={copyReportOpen} onClose={() => setCopyReportOpen(false)} summary={copyReportText} />
    <Dialog open={!!includePrompt} onClose={() => setIncludePrompt(null)} fullWidth maxWidth="sm"><DialogTitle>Incluir este campo em outras listas?</DialogTitle><DialogContent><Typography variant="body2" color="text.secondary" mb={2}>O campo já foi criado nesta lista. As listas abaixo começam desmarcadas. Só entra numa lista que ainda não tem esse nome no mesmo grupo.</Typography>{contexts.filter((item) => item.id !== context?.id).map((item) => <FormControlLabel key={item.id} control={<Checkbox checked={includeIds.includes(item.id)} onChange={(event) => setIncludeIds((current) => event.target.checked ? [...current, item.id] : current.filter((id) => id !== item.id))} />} label={`${item.label} (${item.path})`} />)}</DialogContent><DialogActions><Button onClick={() => setIncludePrompt(null)}>Só nesta lista</Button><Button variant="contained" disabled={!includeIds.length || !includePrompt || !draft} onClick={() => { if (!includePrompt || !draft) return; update(appendFieldToContexts(draft, includePrompt.parent, includePrompt.field, includeIds)); setIncludePrompt(null); setNotice('Campo incluído nas listas marcadas.'); }}>Incluir nas listas marcadas</Button></DialogActions></Dialog>
    <Snackbar open={!!notice} autoHideDuration={3500} onClose={() => setNotice('')} message={notice} />
  </Box></Shell>;
}

export default function App() {
  return (
    <ConnectionBootstrap>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/conexao" element={<ConnectionPage />} />
        <Route path="/programas" element={<RequireConnection><ProgramsPage /></RequireConnection>} />
        <Route path="/programas/:code" element={<RequireConnection><EditorPage /></RequireConnection>} />
        <Route path="*" element={<HomeRedirect />} />
      </Routes>
    </ConnectionBootstrap>
  );
}
