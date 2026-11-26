import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Drawer,
  FormControlLabel,
  List,
  ListItem,
  ListItemText,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import ErrorOutlineRounded from '@mui/icons-material/ErrorOutlineRounded';
import InfoOutlined from '@mui/icons-material/InfoOutlined';
import DownloadRounded from '@mui/icons-material/DownloadRounded';
import OpenInNewRounded from '@mui/icons-material/OpenInNewRounded';
import {
  alignContextFieldsFromList,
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
  onApplyItem: (item: RemediationItem) => void;
  onApplyMany?: (items: RemediationItem[]) => void;
  onNavigate: (contextId: string, fieldPath: string, item?: RemediationItem) => void;
  onEditField: (contextId: string, fieldPath: string) => void;
};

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
}: {
  item: RemediationItem;
  appliedAt?: number;
  resolved?: boolean;
  onNavigate: () => void;
  onEditField: () => void;
  onApply?: () => void;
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
        {item.canAutoFix && onApply && (!applied || resolved === false) && (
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
  onApplyItem,
  onApplyMany,
  onNavigate,
  onEditField,
}: Props) {
  const [tab, setTab] = useState(0);
  const [filter, setFilter] = useState('');
  const [autoFixOnly, setAutoFixOnly] = useState(false);
  const [severityScope, setSeverityScope] = useState<RemediationSeverityScope>('all');
  const [bulkOpen, setBulkOpen] = useState<{ contextId: string; label: string; count: number } | null>(null);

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

  const confirmBulk = () => {
    if (!bulkOpen) return;
    const items = plan.filter(
      (x) =>
        x.contextId === bulkOpen.contextId &&
        x.canAutoFix &&
        !appliedByKey.has(remediationItemKey(x)),
    );
    if (onApplyMany) onApplyMany(items);
    else {
      onApplyDoc(bulkApplyRemediation(draft, items, { onlyAutoFix: false }));
      for (const item of items) onApplyItem(item);
    }
    setBulkOpen(null);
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
                        {ctx && ctx.contextId !== 'list' && autoCount > 0 && (
                          <Button
                            size="small"
                            variant="outlined"
                            onClick={() => setBulkOpen({ contextId: ctx.contextId, label, count: autoCount })}
                          >
                            Aplicar {autoCount} sugestão(ões) neste contexto
                          </Button>
                        )}
                        {ctx && ctx.contextId !== 'list' && (
                          <Button size="small" onClick={() => onApplyDoc(alignContextFieldsFromList(draft, ctx.contextId))}>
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
              <Alert severity="info">Drift não bloqueia o save; use para comparar listagem × cópia.</Alert>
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
      <Dialog open={!!bulkOpen} onClose={() => setBulkOpen(null)}>
        <DialogTitle>Aplicar sugestões em massa?</DialogTitle>
        <DialogContent>
          <Typography variant="body2" mb={1}>
            Contexto: <strong>{bulkOpen?.label}</strong>
          </Typography>
          <Typography variant="body2">
            Serão aplicadas <strong>{bulkOpen?.count}</strong> alterações com sugestão automática (alias/modos/dependsFrom
            normalizado). Cada item será marcado como aplicado na sessão.
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setBulkOpen(null)}>Cancelar</Button>
          <Button variant="contained" onClick={confirmBulk}>
            Confirmar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}