import { useEffect, useMemo, useState, type Dispatch, type SetStateAction } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import type { AlignDriftPreview, AlignImpact, FieldDriftItem } from '@schema/shared';

export type AlignConfirmPayload = {
  pathsToRemove: string[];
  pathsToInclude: string[];
  subtreeOnly: boolean;
};

type Props = {
  open: boolean;
  contextLabel: string;
  impact: AlignImpact | null;
  driftPreview: AlignDriftPreview | null;
  /** Caminho do campo selecionado no inspetor (P2: alinhar só esta subárvore). */
  focusFieldPath?: string | null;
  onCancel: () => void;
  onConfirm: (payload: AlignConfirmPayload) => void;
  /** Copia lookupQuery da cópia para a listagem no mesmo caminho (P2). */
  onCopyLookupToList?: (fieldPath: string) => void;
};

const profileHint = (profile: AlignDriftPreview['profile']) =>
  profile === 'form'
    ? 'Formulário da ação: copia dados da listagem nos mesmos names; mantém insertmode/editmode já gravados na cópia.'
    : 'Passo SQL: copia name, fieldtype, required, primary e order — não traz lookupQuery nem modos da listagem.';

export function AlignConfirmDialog({
  open,
  contextLabel,
  impact,
  driftPreview,
  focusFieldPath,
  onCancel,
  onConfirm,
  onCopyLookupToList,
}: Props) {
  const removed = impact?.removedPaths ?? [];
  const notAdded = impact?.notAddedPaths ?? [];
  const drift = driftPreview?.actionableDrift ?? driftPreview?.drift ?? [];
  const expectedDrift = driftPreview?.expectedDrift ?? [];
  const effectiveChanges = driftPreview?.effectiveChanges ?? [];
  const unchanged = driftPreview?.unchangedPaths ?? [];
  const destructive = removed.length > 0;

  const [removeChecked, setRemoveChecked] = useState<Set<string>>(() => new Set());
  const [includeChecked, setIncludeChecked] = useState<Set<string>>(() => new Set());
  const [subtreeOnly, setSubtreeOnly] = useState(false);
  const [ackRemovals, setAckRemovals] = useState(false);
  const [showUnchanged, setShowUnchanged] = useState(false);

  const canSubtree = !!(focusFieldPath && focusFieldPath.length > 0);

  useEffect(() => {
    if (!open) return;
    setRemoveChecked(new Set(removed));
    setIncludeChecked(new Set());
    setSubtreeOnly(false);
    setAckRemovals(removed.length === 0);
    setShowUnchanged(false);
  }, [open, removed]);

  const pathsToRemove = useMemo(
    () => removed.filter((path) => removeChecked.has(path)),
    [removed, removeChecked],
  );

  const confirmDisabled = useMemo(() => {
    if (destructive && pathsToRemove.length > 0 && !ackRemovals) return true;
    if (subtreeOnly && !canSubtree) return true;
    return false;
  }, [destructive, pathsToRemove.length, ackRemovals, subtreeOnly, canSubtree]);

  const toggleSet = (setter: Dispatch<SetStateAction<Set<string>>>, path: string, on: boolean) => {
    setter((cur) => {
      const next = new Set(cur);
      if (on) next.add(path);
      else next.delete(path);
      return next;
    });
  };

  const driftByPath = useMemo(() => {
    const map = new Map<string, FieldDriftItem[]>();
    for (const item of drift) {
      const list = map.get(item.path) ?? [];
      list.push(item);
      map.set(item.path, list);
    }
    return map;
  }, [drift]);

  return (
    <Dialog open={open} onClose={onCancel} maxWidth="md" fullWidth>
      <DialogTitle>Alinhar “{contextLabel}” com a listagem</DialogTitle>
      <DialogContent>
        {driftPreview && (
          <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
            {profileHint(driftPreview.profile)}
          </Alert>
        )}
        <Alert severity={destructive ? 'warning' : 'info'} sx={{ mb: 2 }}>
          Campos com o mesmo <span className="mono">name</span> são atualizados a partir da listagem. Campos só nesta
          lista podem ser removidos (confirme abaixo). Campos só na listagem podem ser incluídos antes do alinhamento.
          Remoções confirmadas entram no rascunho e no fluxo de Salvar (guardrails).
        </Alert>
        <Typography variant="body2" color="text.secondary" mb={2}>
          Resumo: <strong>{drift.length}</strong> diferença(s) corrigíveis ·{' '}
          <strong>{expectedDrift.length}</strong> esperada(s) · <strong>{effectiveChanges.length}</strong> mudança(s)
          efetiva(s) no merge · <strong>{pathsToRemove.length}</strong> remoção(ões) ·{' '}
          <strong>{includeChecked.size}</strong> inclusão(ões) · <strong>{unchanged.length}</strong> já iguais
        </Typography>

        {effectiveChanges.length > 0 && (
          <Box mb={2}>
            <Typography variant="subtitle2" gutterBottom>
              Mudanças efetivas após alinhar (simulação)
            </Typography>
            <List dense disablePadding sx={{ maxHeight: 140, overflow: 'auto' }}>
              {effectiveChanges.slice(0, 40).map((row) => (
                <ListItem key={row.path} disablePadding>
                  <ListItemText
                    primary={<span className="mono">{row.path}</span>}
                    secondary={row.message}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {expectedDrift.length > 0 && (
          <Box mb={2}>
            <Typography variant="subtitle2" gutterBottom color="text.secondary">
              Diferenças esperadas (alinhar não remove)
            </Typography>
            <List dense disablePadding sx={{ maxHeight: 120, overflow: 'auto' }}>
              {expectedDrift.slice(0, 20).map((item) => (
                <ListItem key={item.path} disablePadding alignItems="flex-start">
                  <ListItemText
                    primary={<span className="mono">{item.path}</span>}
                    secondary={item.hint ?? item.message}
                    secondaryTypographyProps={{ variant: 'caption' }}
                  />
                  {onCopyLookupToList && item.message.includes('lookupQuery') && (
                    <Button size="small" sx={{ ml: 1, flexShrink: 0 }} onClick={() => onCopyLookupToList(item.path)}>
                      Copiar lookup para listagem
                    </Button>
                  )}
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {canSubtree && (
          <FormControlLabel
            sx={{ mb: 1 }}
            control={
              <Checkbox
                checked={subtreeOnly}
                onChange={(e) => setSubtreeOnly(e.target.checked)}
              />
            }
            label={
              <>
                Alinhar somente o caminho <span className="mono">{focusFieldPath}</span> (subárvore)
              </>
            }
          />
        )}

        {drift.length > 0 && (
          <Box mb={2}>
            <Typography variant="subtitle2" gutterBottom color="primary">
              Serão atualizados ({driftByPath.size} caminho(s))
            </Typography>
            <List dense disablePadding sx={{ maxHeight: 200, overflow: 'auto' }}>
              {[...driftByPath.entries()].slice(0, 50).map(([path, lines]) => (
                <ListItem key={path} disablePadding alignItems="flex-start">
                  <ListItemText
                    primary={<span className="mono">{path}</span>}
                    secondary={lines.map((l) => l.message).join(' · ')}
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {removed.length > 0 && !subtreeOnly && (
          <Box mb={2}>
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2" color="error">
                Remover desta lista (só existem aqui)
              </Typography>
              <Button
                size="small"
                onClick={() =>
                  setRemoveChecked(
                    removeChecked.size === removed.length ? new Set() : new Set(removed),
                  )
                }
              >
                {removeChecked.size === removed.length ? 'Desmarcar todos' : 'Marcar todos'}
              </Button>
            </Stack>
            <List dense disablePadding sx={{ maxHeight: 160, overflow: 'auto' }}>
              {removed.slice(0, 60).map((path) => (
                <ListItem key={path} disablePadding dense>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={removeChecked.has(path)}
                        onChange={(e) => toggleSet(setRemoveChecked, path, e.target.checked)}
                      />
                    }
                    label={<span className="mono">{path}</span>}
                  />
                </ListItem>
              ))}
            </List>
            {pathsToRemove.length > 0 && (
              <FormControlLabel
                sx={{ mt: 1 }}
                control={<Checkbox checked={ackRemovals} onChange={(e) => setAckRemovals(e.target.checked)} />}
                label={`Entendo que ${pathsToRemove.length} caminho(s) serão removidos desta lista no rascunho.`}
              />
            )}
          </Box>
        )}

        {notAdded.length > 0 && !subtreeOnly && (
          <Box mb={2}>
            <Divider sx={{ mb: 1 }} />
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Typography variant="subtitle2">Incluir da listagem (ainda ausentes aqui)</Typography>
              <Button
                size="small"
                onClick={() =>
                  setIncludeChecked(
                    includeChecked.size === notAdded.length ? new Set() : new Set(notAdded),
                  )
                }
              >
                {includeChecked.size === notAdded.length ? 'Desmarcar todos' : 'Marcar todos'}
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
              Só é possível incluir se o grupo pai já existir nesta árvore; caso contrário use Alinhar contexto inteiro
              após criar o ramo ou alinhe pelo trilho.
            </Typography>
            <List dense disablePadding sx={{ maxHeight: 140, overflow: 'auto' }}>
              {notAdded.slice(0, 40).map((path) => (
                <ListItem key={path} disablePadding dense>
                  <FormControlLabel
                    control={
                      <Checkbox
                        size="small"
                        checked={includeChecked.has(path)}
                        onChange={(e) => toggleSet(setIncludeChecked, path, e.target.checked)}
                      />
                    }
                    label={<span className="mono">{path}</span>}
                  />
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {unchanged.length > 0 && (
          <Box>
            <Button size="small" onClick={() => setShowUnchanged((v) => !v)}>
              {showUnchanged ? 'Ocultar' : 'Mostrar'} caminhos já iguais ({unchanged.length})
            </Button>
            <Collapse in={showUnchanged}>
              <List dense disablePadding sx={{ maxHeight: 120, overflow: 'auto', mt: 1 }}>
                {unchanged.slice(0, 80).map((path) => (
                  <ListItem key={path} disablePadding>
                    <ListItemText primary={<span className="mono">{path}</span>} />
                  </ListItem>
                ))}
              </List>
            </Collapse>
          </Box>
        )}

        {!drift.length && !removed.length && !notAdded.length && (
          <Typography variant="body2">Nenhuma diferença detectada nos caminhos em comum.</Typography>
        )}
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap', gap: 1 }}>
        <Button onClick={onCancel}>Cancelar</Button>
        <Button
          variant="contained"
          color={destructive && pathsToRemove.length > 0 ? 'warning' : 'primary'}
          disabled={confirmDisabled}
          onClick={() =>
            onConfirm({
              pathsToRemove: subtreeOnly ? [] : pathsToRemove,
              pathsToInclude: subtreeOnly ? [] : [...includeChecked],
              subtreeOnly,
            })
          }
        >
          {subtreeOnly
            ? 'Alinhar subárvore'
            : pathsToRemove.length > 0
              ? 'Alinhar e remover selecionados'
              : 'Alinhar com a listagem'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}