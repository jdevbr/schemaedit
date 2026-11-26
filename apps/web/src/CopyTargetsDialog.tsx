import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Typography,
} from '@mui/material';
import type { EditorContext, SchemaField } from '@schema/shared';
import { isStructuralFieldChange } from '@schema/shared';

type Props = {
  open: boolean;
  onClose: () => void;
  fieldPath: string;
  field: SchemaField;
  before: SchemaField | null;
  candidates: EditorContext[];
  sourceContextLabel?: string;
  onConfirm: (targetIds: string[], options: { forceReplace: boolean }) => void;
};

export function CopyTargetsDialog({
  open,
  onClose,
  fieldPath,
  field,
  before,
  candidates,
  sourceContextLabel,
  onConfirm,
}: Props) {
  const structural = useMemo(
    () => (before ? isStructuralFieldChange(before, field) : false),
    [before, field],
  );
  const [selected, setSelected] = useState<string[]>([]);
  const [forceReplace, setForceReplace] = useState(structural);

  useEffect(() => {
    if (!open) return;
    setSelected(candidates.map((c) => c.id));
    setForceReplace(structural);
  }, [open, candidates, structural]);

  const empty = !candidates.length;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>{empty ? 'Sem destinos para cópia' : 'Aplicar nas cópias deste campo'}</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Caminho <span className="mono">{fieldPath}</span> · <strong>{field.alias || field.name}</strong>
        </Typography>
        {!empty && structural && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Você alterou <strong>tipo de campo</strong> ou <strong>filhos (subFields)</strong>. O patch leve não
            replica isso — marque substituição completa para copiar o nó inteiro nas listas selecionadas.
          </Alert>
        )}
        {!empty && !structural && (
          <Alert severity="info" sx={{ mb: 2 }}>
            Serão copiadas só propriedades leves (alias, modos, dependsFrom, list, etc.). Tipo e filhos não mudam nas
            cópias.
          </Alert>
        )}
        {!empty && (
          <Typography variant="subtitle2" gutterBottom>
            Listas onde o mesmo caminho já existe
          </Typography>
        )}
        {!empty && candidates.map((ctx) => (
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
        {empty && (
          <Alert severity="warning" sx={{ mt: 0.5 }}>
            <Typography variant="body2" gutterBottom>
              Nenhuma outra lista contém o caminho <span className="mono">{fieldPath}</span>
              {sourceContextLabel ? ` além de “${sourceContextLabel}”` : ''}.
            </Typography>
            <Typography variant="body2" color="text.secondary">
              A cópia só funciona onde a árvore já tem o mesmo caminho relativo. Use <strong>Alinhar com listagem</strong> no
              trilho de contextos ou crie o ramo nas outras listas antes de propagar. Campos com o mesmo <em>name</em> em outro
              caminho não entram nesta lista.
            </Typography>
          </Alert>
        )}
        {!empty && structural && (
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
              disabled={!selected.length}
              onClick={() => onConfirm(selected, { forceReplace: structural && forceReplace })}
            >
              Aplicar em {selected.length} lista(s)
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
    lines.push(`· ${row.contextLabel}`);
  }
  if (report.skipped.length) {
    lines.push(`Ignorado(s): ${report.skipped.length}.`);
    for (const row of report.skipped) {
      lines.push(`· ${row.contextLabel}: ${row.detail ?? row.reason ?? '—'}`);
    }
  }
  return lines.join('\n');
}