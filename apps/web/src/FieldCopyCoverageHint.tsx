import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import type { EditorContext, FieldShapeDrift } from '@schema/shared';

type Props = {
  fieldPath: string;
  candidateCount: number;
  missing: EditorContext[];
  sourceContextLabel?: string;
  shapeDrift?: FieldShapeDrift[];
  onAlignContext?: (contextId: string, fieldPath: string) => void;
  /** Esconde parágrafos longos no wizard. */
  compact?: boolean;
};

export function FieldCopyCoverageHint({
  fieldPath,
  candidateCount,
  missing,
  sourceContextLabel,
  shapeDrift = [],
  onAlignContext,
  compact,
}: Props) {
  const totalOther = candidateCount + missing.length;
  if (totalOther === 0) return null;

  const lowCoverage = candidateCount < totalOther;
  const severity = shapeDrift.length > 0 ? 'warning' : lowCoverage ? 'info' : 'info';

  return (
    <Alert severity={severity} variant="outlined" sx={{ mt: 1 }}>
      <Typography variant="subtitle2" gutterBottom>
        Cópia entre listas · <span className="mono">{fieldPath}</span>
      </Typography>
      <Typography variant="body2">
        {candidateCount} de {totalOther} contexto(s) do programa {lowCoverage ? 'já têm' : 'têm'} este caminho
        {sourceContextLabel ? ` (origem: ${sourceContextLabel})` : ''}.
      </Typography>
      {shapeDrift.length > 0 && (
        <Typography variant="body2" sx={{ mt: 0.5 }}>
          Formato diferente da listagem em {shapeDrift.length} cópia(s) — use substituição completa na modal de cópia.
        </Typography>
      )}
      {!compact && lowCoverage && missing.length > 0 && (
        <>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            Sem o caminho (não entram em “Aplicar nas cópias” até alinhar ou incluir na modal):
          </Typography>
          <Stack spacing={0.25} sx={{ mt: 0.5, maxHeight: 140, overflow: 'auto' }}>
            {missing.slice(0, 12).map((ctx) => (
              <Box key={ctx.id} display="flex" alignItems="center" justifyContent="space-between" gap={1}>
                <Typography variant="caption" className="mono">
                  {ctx.label}
                </Typography>
                {onAlignContext && (
                  <Button size="small" onClick={() => onAlignContext(ctx.id, fieldPath)}>
                    Alinhar
                  </Button>
                )}
              </Box>
            ))}
            {missing.length > 12 && (
              <Typography variant="caption" color="text.secondary">
                + {missing.length - 12} contexto(s)
              </Typography>
            )}
          </Stack>
        </>
      )}
      {compact && lowCoverage && (
        <Typography variant="caption" display="block" color="text.secondary" sx={{ mt: 0.5 }}>
          {missing.length} contexto(s) sem este caminho — a modal permite incluir o ramo onde o pai já existir.
        </Typography>
      )}
    </Alert>
  );
}