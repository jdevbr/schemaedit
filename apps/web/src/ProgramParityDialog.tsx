import { useMemo, useState } from 'react';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import SyncRounded from '@mui/icons-material/SyncRounded';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import type { ContextDriftSummary } from '@schema/shared';

const KIND_LABEL: Record<ContextDriftSummary['kind'], string> = {
  list: 'Listagem',
  'page-tab': 'Aba de página',
  'action-form': 'Formulário da ação',
  'action-write': 'SQL da ação',
};

type Props = {
  open: boolean;
  onClose: () => void;
  summaries: ContextDriftSummary[];
  onAlignContext: (contextId: string, contextLabel: string) => void;
  onSyncActions: () => void;
  onGoToContext?: (contextId: string) => void;
  actionCount: number;
};

export function ProgramParityDialog({
  open,
  onClose,
  summaries,
  onAlignContext,
  onSyncActions,
  onGoToContext,
  actionCount,
}: Props) {
  const [syncAck, setSyncAck] = useState(false);

  const totalDrift = useMemo(() => summaries.reduce((n, g) => n + g.driftCount, 0), [summaries]);

  const actionGroups = useMemo(
    () => summaries.filter((g) => g.kind === 'action-form' || g.kind === 'action-write'),
    [summaries],
  );
  const actionDriftCount = useMemo(
    () => actionGroups.reduce((n, g) => n + g.driftCount, 0),
    [actionGroups],
  );

  const pageTabGroups = useMemo(() => summaries.filter((g) => g.kind === 'page-tab'), [summaries]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      onTransitionExited={() => setSyncAck(false)}
    >
      <DialogTitle>Paridade listagem × cópias</DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
          Compara a <strong>listagem</strong> (<span className="mono">sqlInstruction.fields</span>) com cada cópia
          (formulários da ação, SQL aninhado, abas de página). Drift <strong>não bloqueia</strong> o Salvar.
          <br />
          <strong>Abas do modal INSERT/UPDATE</strong> não vêm da listagem — use <strong>Organizar entre abas</strong>.
          Diferenças de <span className="mono">lookupQuery</span> só no formulário costumam ser{' '}
          <strong>intencionais</strong> (chip &quot;Esperado&quot;).
          <br />
          <strong>Alinhar este contexto</strong> abre um <strong>segundo diálogo</strong> de confirmação antes de
          aplicar.
        </Alert>

        <Stack direction="row" gap={1} flexWrap="wrap" mb={2}>
          <Chip size="small" label={`${totalDrift} diferença(s)`} color={totalDrift ? 'warning' : 'default'} />
          <Chip size="small" variant="outlined" label={`${summaries.length} contexto(s) com drift`} />
          {pageTabGroups.length > 0 && (
            <Chip size="small" variant="outlined" label={`${pageTabGroups.length} aba(s) de página`} />
          )}
          {actionGroups.length > 0 && (
            <Chip size="small" variant="outlined" label={`${actionGroups.length} contexto(s) de ação`} />
          )}
        </Stack>

        {!summaries.length && (
          <Typography variant="body2" color="text.secondary">
            Nenhuma diferença detectada nos caminhos em comum entre a listagem e as cópias.
          </Typography>
        )}

        {summaries.map((group) => (
          <Accordion
            key={group.contextId}
            disableGutters
            sx={{ mb: 1, '&:before': { display: 'none' } }}
            defaultExpanded={summaries.length <= 3}
          >
            <AccordionSummary expandIcon={<ExpandMoreRounded />}>
              <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap" sx={{ width: '100%', pr: 1 }}>
                <Typography variant="subtitle2" sx={{ flex: 1, minWidth: 120 }}>
                  {group.contextLabel}
                </Typography>
                <Chip size="small" label={KIND_LABEL[group.kind]} variant="outlined" />
                <Chip size="small" color="warning" label={group.driftCount} />
              </Stack>
            </AccordionSummary>
            <AccordionDetails sx={{ pt: 0 }}>
              <List dense disablePadding sx={{ maxHeight: 180, overflow: 'auto', mb: 1 }}>
                {group.items.slice(0, 25).map((item, i) => (
                  <ListItem key={`${item.path}-${i}`} disablePadding sx={{ py: 0.25 }}>
                    <ListItemText
                      primary={
                        <Stack direction="row" gap={0.5} alignItems="center" flexWrap="wrap">
                          <span className="mono">{item.path}</span>
                          {item.category === 'expected' && (
                            <Chip size="small" label="Esperado" color="default" variant="outlined" />
                          )}
                        </Stack>
                      }
                      secondary={item.hint ? `${item.message} — ${item.hint}` : item.message}
                      secondaryTypographyProps={{ variant: 'caption' }}
                    />
                  </ListItem>
                ))}
                {group.items.length > 25 && (
                  <Typography variant="caption" color="text.secondary" sx={{ pl: 2 }}>
                    … e mais {group.items.length - 25} neste contexto
                  </Typography>
                )}
              </List>
              <Stack direction="row" gap={1} flexWrap="wrap">
                <Button size="small" variant="contained" onClick={() => onAlignContext(group.contextId, group.contextLabel)}>
                  Alinhar este contexto
                </Button>
                {onGoToContext && (
                  <Button size="small" variant="outlined" onClick={() => onGoToContext(group.contextId)}>
                    Abrir no editor
                  </Button>
                )}
              </Stack>
            </AccordionDetails>
          </Accordion>
        ))}

        <Divider sx={{ my: 2 }} />
        <Box>
          <Typography variant="subtitle2" gutterBottom>
            Atalho: sincronizar ações
          </Typography>
          <Typography variant="body2" color="text.secondary" paragraph>
            Atualiza <span className="mono">formFields</span> e campos SQL de <strong>todas</strong> as ações pelos{' '}
            <span className="mono">name</span> da listagem. Não altera abas de página. Ações DELETE mantêm só campos já
            existentes. Para remoções controladas e inclusões, prefira <strong>Alinhar</strong> por contexto acima.
          </Typography>
          {actionGroups.length > 0 ? (
            <Alert severity="warning" variant="outlined" sx={{ mb: 1 }}>
              {actionGroups.length} contexto(s) de ação com {actionDriftCount} diferença(s) relatada(s) no drift.
            </Alert>
          ) : (
            <Alert severity="success" variant="outlined" sx={{ mb: 1 }}>
              Nenhum drift reportado em formulários ou SQL de ação (abas de página podem ainda divergir).
            </Alert>
          )}
          {syncAck && actionDriftCount > 0 && (
            <Alert severity="warning" variant="outlined" sx={{ mb: 1 }}>
              Clique novamente em <strong>Confirmar sincronização em massa</strong> para aplicar. Mescla nomes da
              listagem em todos os <span className="mono">formFields</span>; não corrige drifts esperados (ex. combo
              remoto só no form).
            </Alert>
          )}
          <Button
            size="small"
            color="warning"
            variant="outlined"
            startIcon={<SyncRounded />}
            disabled={actionCount === 0}
            onClick={() => {
              if (!syncAck && actionDriftCount > 0) {
                setSyncAck(true);
                return;
              }
              onSyncActions();
            }}
          >
            {!syncAck || actionDriftCount === 0
              ? 'Sincronizar todas as ações'
              : 'Confirmar sincronização em massa'}
          </Button>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}