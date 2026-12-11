import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Stack,
  Typography,
} from '@mui/material';
import type { EditorContext, FieldShapeDrift, SchemaField } from '@schema/shared';
import { isStructuralFieldChange } from '@schema/shared';

type Props = {
  open: boolean;
  onClose: () => void;
  fieldPath: string;
  field: SchemaField;
  before: SchemaField | null;
  candidates: EditorContext[];
  missing?: EditorContext[];
  shapeDrift?: FieldShapeDrift[];
  sourceContextLabel?: string;
  onConfirm: (
    targetIds: string[],
    missingIds: string[],
    options: { forceReplace: boolean },
  ) => void;
};

export function CopyTargetsDialog({
  open,
  onClose,
  fieldPath,
  field,
  before,
  candidates,
  missing = [],
  shapeDrift = [],
  sourceContextLabel,
  onConfirm,
}: Props) {
  const structural = useMemo(
    () => (before ? isStructuralFieldChange(before, field) : false),
    [before, field],
  );
  const driftOnTargets = shapeDrift.length > 0;
  const replaceRecommended = structural || driftOnTargets;

  const [selected, setSelected] = useState<string[]>([]);
  const [selectedMissing, setSelectedMissing] = useState<string[]>([]);
  const [forceReplace, setForceReplace] = useState(replaceRecommended);

  useEffect(() => {
    if (!open) return;
    setSelected(candidates.map((c) => c.id));
    setSelectedMissing([]);
    setForceReplace(replaceRecommended);
  }, [open, candidates, replaceRecommended]);

  const totalSelected = selected.length + selectedMissing.length;
  const empty = candidates.length === 0 && missing.length === 0;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{empty ? 'Sem destinos para cópia' : 'Aplicar nas cópias deste campo'}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Caminho <span className="mono">{fieldPath}</span> · <strong>{field.alias || field.name}</strong>
        </Typography>
        <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
          {candidates.length} lista(s) com o caminho · {missing.length} contexto(s) sem o caminho
          {sourceContextLabel ? ` · origem: ${sourceContextLabel}` : ''}.
        </Alert>
        {replaceRecommended && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            {structural && (
              <>
                Você alterou <strong>tipo de campo</strong> ou <strong>filhos (subFields)</strong>. O patch leve não
                replica isso.
              </>
            )}
            {structural && driftOnTargets && ' '}
            {driftOnTargets && (
              <>
                Há cópias com <strong>fieldtype</strong> diferente da listagem no mesmo caminho.
              </>
            )}
            {' '}
            Use <strong>substituição completa</strong> para copiar o nó inteiro.
          </Alert>
        )}
        {!replaceRecommended && candidates.length > 0 && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Serão copiadas só propriedades leves (alias, modos, dependsFrom, list, etc.). O tipo nas cópias só muda se
            diferir do valor aplicado (substituição automática por destino).
          </Alert>
        )}
        {candidates.length > 0 && (
          <Typography variant="subtitle2" gutterBottom>
            Mesmo caminho (atualizar)
          </Typography>
        )}
        {candidates.map((ctx) => (
          <FormControlLabel
            key={ctx.id}
            control={
              <Checkbox
                checked={selected.includes(ctx.id)}
                onChange={(e) =>
                  setSelected((cur) =>
                    e.target.checked ? [...cur, ctx.id] : cur.filter((id) => id !== ctx.id),
                  )
                }
              />
            }
            label={`${ctx.label} (${ctx.path})`}
          />
        ))}
        {missing.length > 0 && (
          <>
            <Divider sx={{ my: 2 }} />
            <Typography variant="subtitle2" gutterBottom>
              Sem este caminho (incluir ramo + aplicar)
            </Typography>
            <Typography variant="caption" color="text.secondary" display="block" mb={1}>
              Só é possível incluir se o <strong>grupo pai</strong> já existir na árvore. Caso contrário, use{' '}
              <strong>Alinhar com listagem</strong> no trilho lateral.
            </Typography>
            {missing.map((ctx) => (
              <FormControlLabel
                key={ctx.id}
                control={
                  <Checkbox
                    checked={selectedMissing.includes(ctx.id)}
                    onChange={(e) =>
                      setSelectedMissing((cur) =>
                        e.target.checked ? [...cur, ctx.id] : cur.filter((id) => id !== ctx.id),
                      )
                    }
                  />
                }
                label={`${ctx.label} (${ctx.path})`}
              />
            ))}
          </>
        )}
        {candidates.length === 0 && missing.length === 0 && (
          <Alert severity="warning" sx={{ mt: 0.5 }}>
            <Typography variant="body2" gutterBottom>
              Nenhum outro contexto no programa além de “{sourceContextLabel ?? 'origem'}”.
            </Typography>
          </Alert>
        )}
        {candidates.length === 0 && missing.length > 0 && (
          <Alert severity="warning" sx={{ mt: 1 }}>
            Nenhuma lista já contém <span className="mono">{fieldPath}</span>. Marque contextos abaixo para criar o
            campo a partir desta origem (onde o pai existir).
          </Alert>
        )}
        {(replaceRecommended || driftOnTargets) && (candidates.length > 0 || selectedMissing.length > 0) && (
          <FormControlLabel
            sx={{ mt: 1 }}
            control={
              <Checkbox checked={forceReplace} onChange={(e) => setForceReplace(e.target.checked)} />
            }
            label="Substituir campo inteiro nas cópias (tipo + filhos)"
          />
        )}
      </DialogContent>
      <DialogActions>
        {empty ? (
          <Button variant="contained" onClick={onClose}>
            Fechar
          </Button>
        ) : (
          <>
            <Button onClick={onClose}>Cancelar</Button>
            <Button
              variant="contained"
              disabled={!totalSelected}
              onClick={() =>
                onConfirm(selected, selectedMissing, {
                  forceReplace: replaceRecommended ? forceReplace : false,
                })
              }
            >
              Aplicar em {totalSelected} lista(s)
            </Button>
          </>
        )}
      </DialogActions>
    </Dialog>
  );
}

export function CopyReportDialog({
  open,
  onClose,
  summary,
}: {
  open: boolean;
  onClose: () => void;
  summary: string;
}) {
  return (
    <Dialog open={open} onClose={onClose}>
      <DialogTitle>Resultado da cópia</DialogTitle>
      <DialogContent>
        <Stack spacing={1}>
          {summary.split('\n').map((line) => (
            <Typography key={line} variant="body2">
              {line}
            </Typography>
          ))}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}

export function formatCopyReport(report: import('@schema/shared').CopyFieldReport): string {
  const lines: string[] = [];
  lines.push(
    `Modo: ${report.modeUsed === 'replace' ? 'substituição completa' : 'propriedades leves'}${report.structuralSource ? ' (mudança estrutural na origem)' : ''}.`,
  );
  lines.push(`Aplicado em ${report.applied.length} lista(s).`);
  for (const row of report.applied) {
    lines.push(`· ${row.contextLabel}${row.mode === 'replace' ? ' (substituição)' : ''}`);
  }
  if (report.skipped.length) {
    lines.push(`Ignorado(s): ${report.skipped.length}.`);
    for (const row of report.skipped) {
      lines.push(`· ${row.contextLabel}: ${row.detail ?? row.reason ?? '—'}`);
    }
  }
  return lines.join('\n');
}