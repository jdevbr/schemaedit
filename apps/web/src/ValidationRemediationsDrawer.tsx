import { useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  FormControlLabel,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import DownloadRounded from '@mui/icons-material/DownloadRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import {
  buildRemediationPlan,
  bulkApplyRemediation,
  detectProgramFieldDrift,
  isBlockingValidationIssue,
  remediationItemKey,
  type AppliedRemediationRecord,
  type FieldDriftItem,
  type ProgramDocument,
  type RemediationItem,
  type ValidationIssue,
  type EditorContext,
} from '@schema/shared';

export type RemediationSeverityScope = 'blocking' | 'warning' | 'all';

type Props = {
  open: boolean;
  onClose: () => void;
  initialSeverityScope?: RemediationSeverityScope;
  issues: ValidationIssue[];
  draft: ProgramDocument;
  contexts: EditorContext[];
  appliedRecords: AppliedRemediationRecord[];
  onApplyDoc: (next: ProgramDocument) => void;
  onAlignContext?: (contextId: string, fieldPath: string) => void;
  onApplyItem: (item: RemediationItem) => void;
  onApplyMany?: (items: RemediationItem[]) => void;
  onNavigate: (contextId: string, fieldPath: string, item?: RemediationItem) => void;
  onEditField: (contextId: string, fieldPath: string) => void;
  onOpenParityHub?: () => void;
  /** Registra remoção intencional vs. programa carregado (guardrails de save). */
  onConfirmRemoval?: (contextId: string, fieldPath: string) => void;
};

function formatRemediationValue(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return '(vazio)';
  return JSON.stringify(value);
}

function groupByMessage(items: RemediationItem[]): Map<string, RemediationItem[]> {
  const map = new Map<string, RemediationItem[]>();
  for (const item of items) {
    const list = map.get(item.issue.message) ?? [];
    list.push(item);
    map.set(item.issue.message, list);
  }
  return map;
}

function BulkApplyDetailModal({
  open,
  title,
  items,
  onClose,
  onConfirm,
}: {
  open: boolean;
  title: string;
  items: RemediationItem[];
  onClose: () => void;
  onConfirm: (selected: RemediationItem[]) => void;
}) {
  const [checkedKeys, setCheckedKeys] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (open) setCheckedKeys(new Set(items.map((item) => remediationItemKey(item))));
  }, [open, items]);

  const grouped = useMemo(() => groupByMessage(items), [items]);
  const selectedCount = items.filter((item) => checkedKeys.has(remediationItemKey(item))).length;

  const toggleKey = (key: string, on: boolean) => {
    setCheckedKeys((prev) => {
      const next = new Set(prev);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  };

  const toggleGroup = (groupItems: RemediationItem[], on: boolean) => {
    setCheckedKeys((prev) => {
      const next = new Set(prev);
      for (const item of groupItems) {
        const key = remediationItemKey(item);
        if (on) next.add(key);
        else next.delete(key);
      }
      return next;
    });
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>{title}</DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Revise cada alteração antes de confirmar. Propriedades inválidas serão removidas (valor{' '}
          <span className="mono">null</span>). Campos não serão excluídos.
        </Typography>
        {[...grouped.entries()].map(([message, groupItems]) => {
          const groupKeys = groupItems.map((item) => remediationItemKey(item));
          const allOn = groupKeys.every((k) => checkedKeys.has(k));
          const someOn = groupKeys.some((k) => checkedKeys.has(k));
          return (
            <Accordion key={message} defaultExpanded={grouped.size <= 3} disableGutters sx={{ mb: 1 }}>
              <AccordionSummary expandIcon={<ExpandMoreRounded />}>
                <Checkbox
                  size="small"
                  checked={allOn}
                  indeterminate={someOn && !allOn}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(_, v) => toggleGroup(groupItems, v)}
                />
                <Box ml={0.5}>
                  <Typography variant="subtitle2">{message}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {groupItems.length} alteração(ões)
                  </Typography>
                </Box>
              </AccordionSummary>
              <AccordionDetails sx={{ pt: 0 }}>
                <List dense disablePadding>
                  {groupItems.map((item) => {
                    const key = remediationItemKey(item);
                    return (
                      <ListItem key={key} disablePadding sx={{ borderBottom: '1px solid #eee' }}>
                        <ListItemButton onClick={() => toggleKey(key, !checkedKeys.has(key))} dense>
                          <ListItemIcon sx={{ minWidth: 36 }}>
                            <Checkbox edge="start" size="small" checked={checkedKeys.has(key)} tabIndex={-1} disableRipple />
                          </ListItemIcon>
                          <ListItemText
                            primary={
                              <span className="mono">
                                {item.contextLabel} · {item.fieldPath}.{item.property}
                              </span>
                            }
                            secondary={
                              <Typography variant="caption" component="span" display="block" color="text.secondary">
                                atual: {formatRemediationValue(item.currentValue)} → novo:{' '}
                                {item.suggested === null
                                  ? 'null (removido)'
                                  : formatRemediationValue(item.suggested)}
                              </Typography>
                            }
                          />
                        </ListItemButton>
                      </ListItem>
                    );
                  })}
                </List>
              </AccordionDetails>
            </Accordion>
          );
        })}
        {!items.length && (
          <Alert severity="info">Nenhuma sugestão automática pendente neste lote.</Alert>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="contained"
          disabled={selectedCount === 0}
          onClick={() =>
            onConfirm(items.filter((item) => checkedKeys.has(remediationItemKey(item))))
          }
        >
          Aplicar {selectedCount} selecionada(s)
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function DriftDetailModal({
  open,
  items,
  onClose,
}: {
  open: boolean;
  items: FieldDriftItem[];
  onClose: () => void;
}) {
  const grouped = useMemo(() => {
    const map = new Map<string, FieldDriftItem[]>();
    for (const item of items) {
      const list = map.get(item.contextLabel) ?? [];
      list.push(item);
      map.set(item.contextLabel, list);
    }
    return map;
  }, [items]);

  return (
    <Dialog open={open} onClose={onClose} maxWidth="md" fullWidth>
      <DialogTitle>Diferenças listagem × cópia</DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" sx={{ mb: 2 }}>
          Use <strong>Gerenciar paridade</strong> no centro de correções para alinhar cada contexto com o mesmo fluxo
          do editor (remoções, inclusões, subárvore).
        </Alert>
        {[...grouped.entries()].map(([contextLabel, groupItems]) => (
          <Accordion key={contextLabel} defaultExpanded={grouped.size <= 4} disableGutters sx={{ mb: 1 }}>
            <AccordionSummary expandIcon={<ExpandMoreRounded />}>
              <Typography variant="subtitle2">
                {contextLabel} <Chip size="small" label={groupItems.length} sx={{ ml: 1 }} />
              </Typography>
            </AccordionSummary>
            <AccordionDetails sx={{ pt: 0 }}>
              <List dense disablePadding>
                {groupItems.map((item, i) => (
                  <ListItem key={`${item.path}-${i}`} sx={{ borderBottom: '1px solid #eee', py: 1 }}>
                    <ListItemText
                      primary={<span className="mono">{item.path}</span>}
                      secondary={item.message}
                    />
                  </ListItem>
                ))}
              </List>
            </AccordionDetails>
          </Accordion>
        ))}
        {!items.length && <Alert severity="success">Nenhuma diferença detectada.</Alert>}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}

function groupByContext<T extends { contextLabel: string }>(items: T[]): Map<string, T[]> {
  const map = new Map<string, T[]>();
  for (const item of items) {
    const list = map.get(item.contextLabel) ?? [];
    list.push(item);
    map.set(item.contextLabel, list);
  }
  return map;
}

function RemediationRow({
  item,
  blocksSave,
  appliedAt,
  resolved,
  onNavigate,
  onEditField,
  onApply,
  onConfirmRemoval,
}: {
  item: RemediationItem;
  appliedAt?: number;
  resolved?: boolean;
  onNavigate: () => void;
  onEditField: () => void;
  onApply?: () => void;
  onConfirmRemoval?: () => void;
  blocksSave?: boolean;
}) {
  const applied = appliedAt != null;
  return (
    <ListItem
      sx={{
        flexDirection: 'column',
        alignItems: 'stretch',
        borderBottom: '1px solid #eee',
        py: 1.5,
        opacity: applied && resolved ? 0.92 : 1,
        bgcolor: applied ? 'action.hover' : undefined,
        borderLeft: blocksSave === true ? '3px solid' : blocksSave === false ? '3px solid' : undefined,
        borderLeftColor: blocksSave === true ? 'error.main' : blocksSave === false ? 'info.light' : undefined,
        cursor: item.fieldPath ? 'pointer' : undefined,
      }}
      onClick={
        item.fieldPath
          ? (e) => {
              const t = e.target as HTMLElement;
              if (t.closest('button,a,input,[role="checkbox"]')) return;
              onNavigate();
            }
          : undefined
      }
    >
      <Stack direction="row" gap={1} flexWrap="wrap" mb={0.5} alignItems="center">
        {blocksSave === true && (
          <Chip size="small" color="error" icon={<ErrorOutlineRounded />} label="Bloqueia save" />
        )}
        {blocksSave === false && (
          <Chip size="small" color="info" variant="outlined" icon={<InfoOutlined />} label="Aviso" />
        )}
        {item.fixKind === 'confirm_removal' && (
          <Chip size="small" color="warning" variant="outlined" label="Remoção vs servidor" />
        )}
        {item.property && (
          <Chip
            size="small"
            variant="outlined"
            color={item.property === 'list' ? 'secondary' : 'default'}
            label={
              item.listOptionIndex !== undefined
                ? `Combo · opção #${item.listOptionIndex + 1}${item.listOptionProperty ? ` · ${item.listOptionProperty}` : ''}`
                : item.property === 'list'
                  ? 'Opções do combo (list)'
                  : `Propriedade: ${item.property}`
            }
          />
        )}
        {applied && (
          <Chip
            size="small"
            color={resolved ? 'success' : 'warning'}
            icon={<CheckCircleOutlineRounded />}
            label={
              resolved
                ? `Aplicado ${new Date(appliedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`
                : `Aplicado · ainda pendente na validação`
            }
          />
        )}
      </Stack>
      <ListItemText
        primary={
          <span className="mono">
            {item.fieldPath || item.issue.path}
            {item.listOptionIndex !== undefined
              ? `.list[${item.listOptionIndex}]${item.listOptionProperty ? `.${item.listOptionProperty}` : ''}`
              : item.property
                ? `.${item.property}`
                : ''}
          </span>
        }
        secondary={
          <>
            <Typography variant="body2" component="span" display="block">
              {item.issue.message}
            </Typography>
            <Typography variant="caption" color="text.secondary" component="span" display="block">
              Mongo: <span className="mono">{item.mongoHint}</span>
              {item.currentValue !== undefined && item.currentValue !== ''
                ? ` · atual: ${JSON.stringify(item.currentValue)}`
                : ' · atual: (vazio)'}
              {item.suggested !== undefined
                ? ` · sugestão (${item.suggestedSource ?? '?'}): ${JSON.stringify(item.suggested)}`
                : ''}
            </Typography>
            {!item.canAutoFix &&
              (item.suggested !== undefined || item.listOptionIndex !== undefined) && (
                <Typography variant="caption" color="text.secondary" component="span" display="block">
                  Esta sugestão não resolve este ponto aqui; edite o combo ou ajuste manualmente.
                </Typography>
              )}
          </>
        }
      />
      <Stack direction="row" gap={1} flexWrap="wrap" mt={1}>
        {item.fieldPath && (
          <Button size="small" startIcon={<OpenInNewRounded />} onClick={onNavigate}>
            Ir para o campo
          </Button>
        )}
        {item.fieldPath && (
          <Button size="small" onClick={onEditField}>
            {item.listOptionIndex !== undefined ? 'Editar combo' : 'Editar'}
          </Button>
        )}
        {item.canAutoFix && item.fixKind === 'confirm_removal' && onConfirmRemoval && (
          <Button size="small" variant="contained" color="warning" onClick={onConfirmRemoval}>
            Registrar remoção intencional
          </Button>
        )}
        {item.canAutoFix && item.fixKind !== 'confirm_removal' && onApply && (
          <Button size="small" variant="contained" onClick={onApply}>
            Aplicar sugestão
          </Button>
        )}
      </Stack>
    </ListItem>
  );
}

export function ValidationRemediationsDrawer({
  open,
  onClose,
  initialSeverityScope,
  issues,
  draft,
  contexts,
  appliedRecords,
  onApplyDoc,
  onAlignContext,
  onApplyItem,
  onApplyMany,
  onNavigate,
  onEditField,
  onOpenParityHub,
  onConfirmRemoval,
}: Props) {
  const [tab, setTab] = useState(0);
  const [filter, setFilter] = useState('');
  const [autoFixOnly, setAutoFixOnly] = useState(false);
  const [severityScope, setSeverityScope] = useState<RemediationSeverityScope>('all');
  const [bulkModal, setBulkModal] = useState<{ title: string; items: RemediationItem[] } | null>(null);
  const [driftModalOpen, setDriftModalOpen] = useState(false);

  const plan = useMemo(() => buildRemediationPlan(draft, issues), [draft, issues]);
  const blockingCount = useMemo(() => plan.filter((i) => i.blocksSave).length, [plan]);
  const warningCount = useMemo(() => plan.filter((i) => !i.blocksSave).length, [plan]);

  useEffect(() => {
    if (!open) return;
    setSeverityScope(initialSeverityScope ?? (blockingCount > 0 ? 'blocking' : 'all'));
    setTab(0);
  }, [open, blockingCount, initialSeverityScope]);
  const drift = useMemo(() => detectProgramFieldDrift(draft), [draft]);

  const appliedByKey = useMemo(() => new Map(appliedRecords.map((r) => [r.key, r])), [appliedRecords]);

  const issueOpenKeys = useMemo(() => new Set(plan.map((item) => remediationItemKey(item))), [plan]);

  const filteredPlan = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return plan.filter((item) => {
      if (severityScope === 'blocking' && !item.blocksSave) return false;
      if (severityScope === 'warning' && item.blocksSave) return false;
      if (autoFixOnly && !item.canAutoFix) return false;
      if (!q) return true;
      return (
        item.fieldPath.toLowerCase().includes(q) ||
        item.contextLabel.toLowerCase().includes(q) ||
        item.issue.message.toLowerCase().includes(q) ||
        item.property.toLowerCase().includes(q)
      );
    });
  }, [plan, filter, autoFixOnly, severityScope]);

  const grouped = useMemo(() => groupByContext(filteredPlan), [filteredPlan]);

  const appliedRows = useMemo(() => {
    return appliedRecords
      .slice()
      .sort((a, b) => b.appliedAt - a.appliedAt)
      .map((record) => {
        const stillOpen = issueOpenKeys.has(record.key);
        const ctx = contexts.find((c) => c.id === record.contextId);
        const pseudo: RemediationItem = {
          issue: { path: `${ctx?.label ?? record.contextId}: ${record.fieldPath}.${record.property}`, message: record.message },
          contextId: record.contextId,
          contextLabel: ctx?.label ?? record.contextId,
          mongoHint: ctx?.path ?? 'sqlInstruction.fields',
          fieldPath: record.fieldPath,
          property: record.property,
          currentValue: record.previousValue,
          suggested: record.suggested,
          suggestedSource: record.suggestedSource,
          canAutoFix: false,
          fixKind: 'set_property',
          blocksSave: false,
        };
        return { record, item: pseudo, resolved: !stillOpen };
      });
  }, [appliedRecords, issueOpenKeys, contexts]);

  const applyOne = (item: RemediationItem) => {
    onApplyItem(item);
  };

  const pendingAutoFix = (items: RemediationItem[]) =>
    items.filter((x) => x.canAutoFix && !appliedByKey.has(remediationItemKey(x)));

  const blockingAutoFixPending = useMemo(
    () =>
      plan.filter(
        (x) =>
          x.blocksSave &&
          x.canAutoFix &&
          x.fixKind !== 'confirm_removal' &&
          !appliedByKey.has(remediationItemKey(x)),
      ),
    [plan, appliedByKey],
  );

  const removalGuardrailCount = useMemo(
    () => plan.filter((x) => x.fixKind === 'confirm_removal' && x.blocksSave).length,
    [plan],
  );

  const applyBulkSelection = (selected: RemediationItem[]) => {
    if (!selected.length) return;
    if (onApplyMany) onApplyMany(selected);
    else {
      onApplyDoc(bulkApplyRemediation(draft, selected, { onlyAutoFix: false }));
      for (const item of selected) onApplyItem(item);
    }
    setBulkModal(null);
  };

  const exportJson = () => {
    const payload = {
      issues: plan.map((item) => ({
        path: item.issue.path,
        message: item.issue.message,
        contextId: item.contextId,
        mongoHint: item.mongoHint,
        fieldPath: item.fieldPath,
        property: item.property,
        current: item.currentValue,
        suggested: item.suggested,
        canAutoFix: item.canAutoFix,
        level: item.issue.level ?? 'error',
        blocksSave: item.blocksSave,
        applied: appliedByKey.has(remediationItemKey(item)),
      })),
      summary: { blocking: blockingCount, warnings: warningCount, total: plan.length },
      applied: appliedRecords,
      plannedPatches: plan
        .filter((item) => item.canAutoFix)
        .map((item) => ({
          context: item.contextId,
          fieldPath: item.fieldPath,
          property: item.property,
          from: item.currentValue,
          to: item.suggested,
        })),
      drift,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `schema-remediation-${draft.code}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <Drawer anchor="bottom" open={open} onClose={onClose} PaperProps={{ sx: { maxHeight: 'min(85vh, 720px)' } }}>
        <Box sx={{ p: 2, overflow: 'auto' }}>
          <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1}>
            <Box>
              <Typography variant="h6">Centro de correções</Typography>
              <Typography variant="caption" color="text.secondary">
                Bloqueios ({blockingCount}) · avisos ({warningCount}) · sugestões ({plan.filter((x) => x.canAutoFix).length}) ·
                aplicadas ({appliedRecords.length})
              </Typography>
            </Box>
            <Stack direction="row" gap={1}>
              <Button size="small" startIcon={<DownloadRounded />} onClick={exportJson}>
                Exportar JSON
              </Button>
              <Button size="small" onClick={onClose}>
                Fechar
              </Button>
            </Stack>
          </Stack>
          <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
            <Tab label={`Validação (${plan.length})`} />
            <Tab label={`Aplicadas (${appliedRecords.length})`} />
            <Tab label={`Drift (${drift.length})`} />
          </Tabs>
          {tab === 0 && (
            <Stack spacing={2}>
              <ToggleButtonGroup
                exclusive
                size="small"
                value={severityScope}
                onChange={(_, value: RemediationSeverityScope | null) => value && setSeverityScope(value)}
                sx={{ flexWrap: 'wrap' }}
              >
                <ToggleButton value="blocking">
                  Bloqueios ({blockingCount})
                </ToggleButton>
                <ToggleButton value="warning">
                  Avisos ({warningCount})
                </ToggleButton>
                <ToggleButton value="all">
                  Todos ({plan.length})
                </ToggleButton>
              </ToggleButtonGroup>
              {severityScope === 'blocking' && blockingCount > 0 && (
                <Alert severity="error" variant="outlined">
                  Estes itens impedem o <strong>Salvar</strong> até serem corrigidos (listagem, dependsFrom, estrutura).
                </Alert>
              )}
              {removalGuardrailCount > 0 && (
                <Alert severity="warning" variant="outlined">
                  {removalGuardrailCount} bloqueio(s) são caminhos ausentes em relação ao programa{' '}
                  <strong>carregado do servidor</strong>, não necessariamente erros no rascunho atual. Use{' '}
                  <strong>Registrar remoção intencional</strong> se a cópia já está correta com a listagem.
                  {onOpenParityHub && drift.length === 0 && (
                    <>
                      {' '}
                      <Button size="small" sx={{ ml: 0.5, verticalAlign: 'baseline' }} onClick={onOpenParityHub}>
                        Ver paridade
                      </Button>
                    </>
                  )}
                </Alert>
              )}
              {severityScope === 'warning' && (
                <Alert severity="info" variant="outlined">
                  Avisos de cópia (alias/modos). O save é permitido; alinhe com a listagem quando puder.
                </Alert>
              )}
              <Stack direction={{ xs: 'column', sm: 'row' }} gap={1} alignItems={{ sm: 'center' }}>
                <TextField
                  size="small"
                  fullWidth
                  placeholder="Filtrar por caminho, contexto ou mensagem…"
                  value={filter}
                  onChange={(e) => setFilter(e.target.value)}
                />
                <FormControlLabel
                  control={<Switch checked={autoFixOnly} onChange={(e) => setAutoFixOnly(e.target.checked)} />}
                  label="Só com sugestão"
                />
              </Stack>
              {blockingAutoFixPending.length > 0 && (
                <Button
                  variant="contained"
                  color="error"
                  size="small"
                  sx={{ alignSelf: 'flex-start' }}
                  onClick={() =>
                    setBulkModal({
                      title: 'Corrigir bloqueios com sugestão automática',
                      items: blockingAutoFixPending,
                    })
                  }
                >
                  Corrigir {blockingAutoFixPending.length} bloqueio(s) automático(s) (todos os contextos)
                </Button>
              )}
              {[...grouped.entries()].map(([label, items]) => {
                const ctx = items[0];
                const autoCount = items.filter((x) => x.canAutoFix && !appliedByKey.has(remediationItemKey(x))).length;
                return (
                  <Box key={label}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1} flexWrap="wrap" gap={1}>
                      <Typography variant="subtitle2" sx={{ display: 'flex', flexWrap: 'wrap', gap: 0.5, alignItems: 'center' }}>
                        {label}
                        <Chip size="small" label={items.length} />
                        {items.some((x) => x.blocksSave) && (
                          <Chip size="small" color="error" variant="outlined" label={`${items.filter((x) => x.blocksSave).length} bloqueio(s)`} />
                        )}
                        {items.some((x) => !x.blocksSave) && (
                          <Chip size="small" color="info" variant="outlined" label={`${items.filter((x) => !x.blocksSave).length} aviso(s)`} />
                        )}
                      </Typography>
                      <Stack direction="row" gap={1} flexWrap="wrap">
                        {autoCount > 0 && (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() =>
                              setBulkModal({
                                title: `Sugestões em ${label}`,
                                items: pendingAutoFix(items),
                              })
                            }
                          >
                            Aplicar {autoCount} sugestão(ões) neste contexto
                          </Button>
                        )}
                        {ctx && ctx.contextId !== 'list' && (
                          <Button
                            size="small"
                            onClick={() => onAlignContext?.(ctx.contextId, '')}
                            disabled={!onAlignContext}
                          >
                            Alinhar com listagem
                          </Button>
                        )}
                      </Stack>
                    </Stack>
                    <List dense disablePadding>
                      {items.map((item) => {
                        const key = remediationItemKey(item);
                        const applied = appliedByKey.get(key);
                        const resolved = !issueOpenKeys.has(key);
                        return (
                          <RemediationRow
                            key={key}
                            item={item}
                            blocksSave={item.blocksSave}
                            appliedAt={applied?.appliedAt}
                            resolved={applied ? resolved : undefined}
                            onNavigate={() => {
                              onNavigate(item.contextId, item.fieldPath, item);
                              onClose();
                            }}
                            onEditField={() => onEditField(item.contextId, item.fieldPath)}
                            onApply={() => applyOne(item)}
                            onConfirmRemoval={
                              onConfirmRemoval
                                ? () => onConfirmRemoval(item.contextId, item.fieldPath)
                                : undefined
                            }
                          />
                        );
                      })}
                    </List>
                  </Box>
                );
              })}
              {!filteredPlan.length && (
                <Alert severity="success">
                  {severityScope === 'blocking'
                    ? 'Nenhum bloqueio neste filtro (ou já corrigidos).'
                    : severityScope === 'warning'
                      ? 'Nenhum aviso neste filtro.'
                      : 'Nenhum item neste filtro.'}
                </Alert>
              )}
            </Stack>
          )}
          {tab === 1 && (
            <Stack spacing={1}>
              <Alert severity="info">
                Correções aplicadas nesta sessão permanecem aqui mesmo quando saem da validação. Itens “resolvidos” não
                bloqueiam mais o save.
              </Alert>
              <List dense disablePadding>
                {appliedRows.map(({ record, item, resolved }) => (
                  <RemediationRow
                    key={record.key}
                    item={item}
                    appliedAt={record.appliedAt}
                    resolved={resolved}
                    onNavigate={() => {
                      onNavigate(item.contextId, item.fieldPath, item);
                      onClose();
                    }}
                    onEditField={() => onEditField(item.contextId, item.fieldPath)}
                  />
                ))}
              </List>
              {!appliedRows.length && <Alert severity="success">Nenhuma correção aplicada ainda nesta sessão.</Alert>}
            </Stack>
          )}
          {tab === 2 && (
            <Stack spacing={1}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1}>
                <Alert severity="info" sx={{ flex: 1 }}>
                  Drift não bloqueia o save; use para comparar listagem × cópia.
                </Alert>
                <Stack direction="row" gap={1} flexWrap="wrap">
                  {onOpenParityHub && (
                    <Button size="small" variant="contained" onClick={onOpenParityHub}>
                      Gerenciar paridade
                    </Button>
                  )}
                  {drift.length > 0 && (
                    <Button size="small" variant="outlined" onClick={() => setDriftModalOpen(true)}>
                      Ver detalhes ({drift.length})
                    </Button>
                  )}
                </Stack>
              </Stack>
              {drift.slice(0, 100).map((item: FieldDriftItem, i) => (
                <Typography key={`${item.contextLabel}-${item.path}-${i}`} variant="body2">
                  <span className="mono">
                    {item.contextLabel}: {item.path}
                  </span>{' '}
                  — {item.message}
                </Typography>
              ))}
              {drift.length > 100 && (
                <Typography variant="caption">… e mais {drift.length - 100} (veja export JSON).</Typography>
              )}
            </Stack>
          )}
        </Box>
      </Drawer>
      <BulkApplyDetailModal
        open={!!bulkModal}
        title={bulkModal?.title ?? ''}
        items={bulkModal?.items ?? []}
        onClose={() => setBulkModal(null)}
        onConfirm={applyBulkSelection}
      />
      <DriftDetailModal open={driftModalOpen} items={drift} onClose={() => setDriftModalOpen(false)} />
    </>
  );
}