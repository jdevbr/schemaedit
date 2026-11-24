import { useEffect, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Divider, Stack, TextField, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import SettingsEthernetRounded from '@mui/icons-material/SettingsEthernetRounded';
import { FIELD_MODES, FIELD_TYPES, mergeFieldFromJson, type SchemaField, type ValidationIssue } from '@schema/shared';
import { FieldTree } from './FieldTree';

type Props = {
  field: SchemaField;
  path: string;
  issues: ValidationIssue[];
  lockIdentity: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onAddChild: (path: string) => void;
  onSelect: (path: string) => void;
  onEditChild: (path: string) => void;
  onDeleteChild: (path: string, field: SchemaField) => void;
  onApply: (field: SchemaField, removedPaths: string[]) => void;
  onApplyCopies?: () => void;
};

const container = (field: SchemaField) => ['918OBJ', '918ARR_OBJ'].includes(field.fieldtype);

export function FieldInspector({ field, path, issues, lockIdentity, onEdit, onDelete, onAddChild, onSelect, onEditChild, onDeleteChild, onApply, onApplyCopies }: Props) {
  const [text, setText] = useState(() => JSON.stringify(field, null, 2));
  const [dirty, setDirty] = useState(false);
  const [jsonError, setJsonError] = useState('');
  const [pending, setPending] = useState<{ field: SchemaField; removedPaths: string[] } | null>(null);
  const [branchOpen, setBranchOpen] = useState<Set<string>>(() => new Set());
  const toggleBranch = (item: string) => setBranchOpen((current) => { const next = new Set(current); if (next.has(item)) next.delete(item); else next.add(item); return next; });
  useEffect(() => {
    setText(JSON.stringify(field, null, 2));
    setDirty(false);
    setJsonError('');
    setPending(null);
  }, [path]);
  useEffect(() => {
    if (!dirty) setText(JSON.stringify(field, null, 2));
  }, [field, dirty]);
  const localIssues = issues.filter((issue) => {
    const tail = issue.path.startsWith('sqlInstruction.fields.') ? issue.path.slice('sqlInstruction.fields.'.length) : issue.path;
    return tail === path || tail.startsWith(`${path}.`);
  });
  const enabled = container(field) ? (field.subFields ?? []).filter((child) => child.name.toLowerCase().startsWith('enabled')) : [];
  const apply = () => {
    let parsed: unknown;
    try { parsed = JSON.parse(text); } catch { setJsonError('O JSON não pôde ser lido. Confira vírgulas e chaves.'); return; }
    try {
      const result = mergeFieldFromJson(field, parsed, lockIdentity);
      setJsonError('');
      if (result.removedChildPaths.length) setPending({ field: result.field, removedPaths: result.removedChildPaths });
      else { onApply(result.field, []); setDirty(false); }
    } catch (error) {
      setJsonError(error instanceof Error ? error.message : 'O trecho precisa ser um objeto.');
    }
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
      {path.includes('.') && <><br />Este é um filho. O Admin usa o modo do grupo pai.</>}
    </Alert>
    <Box className="property-summary">
      <Typography variant="caption" color="text.secondary">RÓTULO · alias</Typography><Typography>{field.alias || '—'}</Typography>
      <Typography variant="caption" color="text.secondary">OBRIGATÓRIO · required</Typography><Typography>{field.required ? 'Sim' : 'Não'}</Typography>
      <Typography variant="caption" color="text.secondary">ABAS · tabs</Typography><Typography>{field.tabs?.join(', ') || 'Nenhuma'}</Typography>
      <Typography variant="caption" color="text.secondary">MODOS · insertmode / editmode</Typography>
      <Typography>{path.includes('.') ? 'Igual ao grupo pai' : `${FIELD_MODES[field.insertmode as keyof typeof FIELD_MODES] ?? field.insertmode ?? '—'} / ${FIELD_MODES[field.editmode as keyof typeof FIELD_MODES] ?? field.editmode ?? '—'}`}</Typography>
      {field.dependsFrom?.field && <><Typography variant="caption" color="text.secondary">DEPENDE DE</Typography><Typography className="mono">{field.dependsFrom.field}{field.dependsFrom.value ? ` = ${field.dependsFrom.value}` : ''}</Typography></>}
      {field.mask ? <><Typography variant="caption" color="text.secondary">MÁSCARA</Typography><Typography className="mono">{String(field.mask)}</Typography></> : null}
      {field.length != null && <><Typography variant="caption" color="text.secondary">TAMANHO</Typography><Typography>{String(field.length)}</Typography></>}
      {field.numberOfDecimals != null && <><Typography variant="caption" color="text.secondary">CASAS DECIMAIS</Typography><Typography>{String(field.numberOfDecimals)}</Typography></>}
      {!!field.list?.length && <><Typography variant="caption" color="text.secondary">OPÇÕES</Typography><Typography>{field.list.map((option) => `${option.description} (${String(option.id)})`).join(', ')}</Typography></>}
    </Box>
    {!path.includes('.') && <Typography variant="caption" color="text.secondary">Só visualizar aparece na tela. A ação genérica do back só grava Pode editar.</Typography>}
    {enabled.length === 1 && <Alert severity="info">Este grupo usa o interruptor {enabled[0].name}. Desmarcado, o Admin esconde os irmãos.</Alert>}
    {localIssues.length > 0 && <Alert severity="warning">{localIssues.slice(0, 4).map((issue) => <Typography key={issue.path} variant="body2"><span className="mono">{issue.path}</span> — {issue.message}</Typography>)}</Alert>}
    {container(field) && <Box>
      <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
        <Typography variant="subtitle2">Campos filhos · {field.subFields?.length ?? 0}</Typography>
        <Button size="small" startIcon={<AddRounded />} onClick={() => onAddChild(path)}>Adicionar campo filho</Button>
      </Stack>
      {(field.subFields ?? []).length ? <FieldTree fields={field.subFields ?? []} prefix={path} selected={path} onSelect={onSelect} expanded={branchOpen} onToggle={toggleBranch} onEdit={onEditChild} onDelete={onDeleteChild} onAdd={onAddChild} /> : <Typography variant="body2" color="text.secondary">Nenhum campo filho. O grupo só pode ser salvo com ao menos um.</Typography>}
    </Box>}
    <Divider />
    <Box>
      <Typography variant="subtitle2">Trecho JSON do campo</Typography>
      <Typography variant="caption" color="text.secondary" display="block" mb={1}>Este objeto é o campo desta lista. Aplicar grava só aqui. Nome e tipo de um campo já gravado permanecem. Chaves fora do catálogo do editor, como defaultValue, continuam as do Mongo.</Typography>
      <TextField fullWidth multiline minRows={8} maxRows={18} value={text} onChange={(event) => { setText(event.target.value); setDirty(true); setJsonError(''); }} inputProps={{ className: 'mono', spellCheck: false }} />
      {jsonError && <Alert severity="error" sx={{ mt: 1 }}>{jsonError}</Alert>}
      {lockIdentity && dirty && <Typography variant="caption" color="text.secondary" display="block" mt={.5}>Se o texto mudar name ou fieldtype, o valor já gravado é mantido.</Typography>}
      <Stack direction="row" gap={1} mt={1}><Button variant="outlined" onClick={apply} disabled={!dirty}>Aplicar nesta lista</Button>{onApplyCopies && <Button variant="contained" onClick={onApplyCopies}>Aplicar nas cópias deste campo</Button>}</Stack>
    </Box>
    <Dialog open={!!pending} onClose={() => setPending(null)}><DialogTitle>O JSON remove campos filhos</DialogTitle><DialogContent>
      <Alert severity="warning" sx={{ mb: 2 }}>Estes caminhos deixam de existir neste grupo. A exclusão entra no rascunho e só vai ao Mongo no Salvar.</Alert>
      {pending?.removedPaths.map((item) => <Typography key={item} className="mono" variant="body2">{path}.{item}</Typography>)}
    </DialogContent><DialogActions><Button onClick={() => setPending(null)}>Cancelar</Button><Button color="error" variant="contained" onClick={() => { if (!pending) return; onApply(pending.field, pending.removedPaths); setPending(null); setDirty(false); }}>Excluir e aplicar</Button></DialogActions></Dialog>
  </Stack>;
}
