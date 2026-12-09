import { Alert, Box, Button, Chip, Stack, Typography } from '@mui/material';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import { remediationItemKey, type AppliedRemediationRecord, type RemediationItem } from '@schema/shared';

type Props = {
  items: RemediationItem[];
  appliedRecords?: AppliedRemediationRecord[];
  appliedKeys: Set<string>;
  focusKey?: string | null;
  onApply: (item: RemediationItem) => void;
};

export function FieldRemediationPanel({ items, appliedRecords = [], appliedKeys, focusKey, onApply }: Props) {
  const openKeys = new Set(items.map((item) => remediationItemKey(item)));
  const orphanApplied = appliedRecords.filter((record) => !openKeys.has(record.key));
  if (!items.length && !orphanApplied.length) return null;

  return (
    <Box>
      <Typography variant="subtitle2" gutterBottom>
        Correções sugeridas para este campo
      </Typography>
      <Stack spacing={1.25}>
        {items.map((item) => {
          const key = remediationItemKey(item);
          const applied = appliedKeys.has(key);
          const focused = focusKey === key;
          return (
            <Alert
              key={key}
              severity={applied ? 'success' : 'warning'}
              variant="outlined"
              sx={{
                borderWidth: focused ? 2 : 1,
                borderColor: focused ? 'primary.main' : undefined,
              }}
            >
              <Stack spacing={1}>
                <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
                  <Typography variant="body2" fontWeight={600}>
                    {item.property === 'list' ? 'Opções do combo (list)' : item.property ? `${item.property}` : item.issue.message}
                  </Typography>
                  {item.blocksSave && !applied && (
                    <Chip size="small" color="error" label="Bloqueia save" />
                  )}
                  {applied && (
                    <Chip
                      size="small"
                      color="success"
                      icon={<CheckCircleOutlineRounded />}
                      label="Aplicado nesta sessão"
                    />
                  )}
                </Stack>
                <Typography variant="body2">{item.issue.message}</Typography>
                <Typography variant="caption" color="text.secondary" component="form">
                  {item.currentValue !== undefined && item.currentValue !== ''
                    ? `Atual: ${JSON.stringify(item.currentValue)}`
                    : 'Atual: (vazio)'}
                  {item.suggested !== undefined
                    ? ` · Sugestão (${item.suggestedSource ?? '?'}): ${JSON.stringify(item.suggested)}`
                    : ''}
                </Typography>
                {!item.canAutoFix &&
                  (item.suggested !== undefined || item.listOptionIndex !== undefined) && (
                    <Typography variant="caption" color="text.secondary">
                      Esta sugestão não altera o valor neste contexto; use Editar combo ou ajuste manual.
                    </Typography>
                  )}
                {item.canAutoFix && (
                  <Box>
                    <Button size="small" variant="contained" onClick={() => onApply(item)}>
                      Aplicar sugestão
                    </Button>
                  </Box>
                )}
                {applied && (
                  <Typography variant="caption" color="text.secondary">
                    Aplicado nesta sessão · o bloqueio ainda aparece na validação até o valor ser corrigido.
                  </Typography>
                )}
              </Stack>
            </Alert>
          );
        })}
        {orphanApplied.map((record) => {
          const focused = focusKey === record.key;
          return (
            <Alert
              key={record.key}
              severity="success"
              variant="outlined"
              sx={{ borderWidth: focused ? 2 : 1, borderColor: focused ? 'primary.main' : undefined }}
            >
              <Stack spacing={0.5}>
                <Stack direction="row" gap={1} flexWrap="wrap" alignItems="center">
                  <Typography variant="body2" fontWeight={600}>
                    {record.property || 'correção'}
                  </Typography>
                  <Chip
                    size="small"
                    color="success"
                    icon={<CheckCircleOutlineRounded />}
                    label={`Aplicado · ${new Date(record.appliedAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}`}
                  />
                </Stack>
                <Typography variant="body2">{record.message}</Typography>
                <Typography variant="caption" color="text.secondary">
                  Era: {record.previousValue !== undefined ? JSON.stringify(record.previousValue) : '(vazio)'} →{' '}
                  {record.suggested !== undefined ? JSON.stringify(record.suggested) : '—'}
                </Typography>
              </Stack>
            </Alert>
          );
        })}
      </Stack>
    </Box>
  );
}