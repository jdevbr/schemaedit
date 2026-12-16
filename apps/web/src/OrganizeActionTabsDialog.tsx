import { useCallback, useEffect, useMemo, useState } from 'react';
import { Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material';
import type { SchemaField } from '@schema/shared';
import { fieldIsOnlyOnTab, fieldIsOutsideTabs } from '@schema/shared';
import { ActionFormTabStrip } from './ActionFormTabStrip';
import { FieldTree } from './FieldTree';
import {
  ACTION_TAB_OUTSIDE,
  ACTION_TAB_UNMATCHED,
  type ActionTabCatalogEntry,
  getOrganizePoolFields,
  getVisibleFieldsAtActionTab,
} from './domain/action-form-tabs';

export type OrganizeTabTarget = { kind: 'tab'; code: string; label: string } | { kind: 'outside' };

type Props = {
  open: boolean;
  onClose: () => void;
  fields: SchemaField[];
  tabs: ActionTabCatalogEntry[];
  unmatchedCount?: number;
  initialTabCode?: string;
  onMove: (fieldPath: string, target: OrganizeTabTarget) => void;
};

function destinationLabel(slice: string, tabs: ActionTabCatalogEntry[]): string {
  if (slice === ACTION_TAB_OUTSIDE) return 'Fora das abas';
  if (slice === ACTION_TAB_UNMATCHED) return 'Invisíveis na modal';
  return tabs.find((t) => t.code === slice)?.label ?? slice;
}

const panelBoxSx = {
  flex: 1,
  overflow: 'auto',
  border: 1,
  borderColor: 'divider',
  borderRadius: 1,
  p: 1,
  minHeight: 200,
  maxHeight: 360,
} as const;

export function OrganizeActionTabsDialog({
  open,
  onClose,
  fields,
  tabs,
  unmatchedCount = 0,
  initialTabCode,
  onMove,
}: Props) {
  const [destinationSlice, setDestinationSlice] = useState(ACTION_TAB_OUTSIDE);
  const [poolTreeOpen, setPoolTreeOpen] = useState<Set<string>>(() => new Set());
  const [destTreeOpen, setDestTreeOpen] = useState<Set<string>>(() => new Set());
  const [selectedPoolPath, setSelectedPoolPath] = useState<string | null>(null);
  const [selectedDestPath, setSelectedDestPath] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const tabMatch = initialTabCode && tabs.some((t) => t.code === initialTabCode);
    if (tabMatch && initialTabCode) setDestinationSlice(initialTabCode);
    else if (tabs.length) setDestinationSlice(tabs[0].code);
    else setDestinationSlice(ACTION_TAB_OUTSIDE);
    setSelectedPoolPath(null);
    setSelectedDestPath(null);
  }, [open, tabs, initialTabCode]);

  const fieldsInDestination = useMemo(
    () => getVisibleFieldsAtActionTab(fields, destinationSlice, tabs),
    [fields, destinationSlice, tabs],
  );

  const poolFields = useMemo(
    () => getOrganizePoolFields(fields, destinationSlice, tabs),
    [fields, destinationSlice, tabs],
  );

  const targetForSlice = useMemo((): OrganizeTabTarget | null => {
    if (destinationSlice === ACTION_TAB_UNMATCHED) return null;
    if (destinationSlice === ACTION_TAB_OUTSIDE) return { kind: 'outside' };
    const label = tabs.find((t) => t.code === destinationSlice)?.label ?? destinationSlice;
    return { kind: 'tab', code: destinationSlice, label };
  }, [destinationSlice, tabs]);

  const canAssignToDestination = destinationSlice !== ACTION_TAB_UNMATCHED && !!targetForSlice;

  const moveTooltip = useMemo(() => {
    const dest = destinationLabel(destinationSlice, tabs);
    return `Mover para ${dest} (todas as ações)`;
  }, [destinationSlice, tabs]);

  const moveDisabled = useCallback(
    (path: string, field: SchemaField) => {
      if (path.includes('.')) return true;
      if (!canAssignToDestination || !targetForSlice) return true;
      if (targetForSlice.kind === 'outside') return fieldIsOutsideTabs(field);
      return fieldIsOnlyOnTab(field, targetForSlice.code);
    },
    [canAssignToDestination, targetForSlice],
  );

  const handleMoveToTab = useCallback(
    (path: string, field: SchemaField) => {
      if (!targetForSlice || moveDisabled(path, field)) return;
      onMove(path, targetForSlice);
      setSelectedPoolPath(null);
      setSelectedDestPath(path);
    },
    [targetForSlice, moveDisabled, onMove],
  );

  const handleMoveToOutside = useCallback(
    (path: string) => {
      onMove(path, { kind: 'outside' });
      setSelectedDestPath(null);
      setSelectedPoolPath(path);
    },
    [onMove],
  );

  const showMoveToOutside =
    destinationSlice !== ACTION_TAB_OUTSIDE && destinationSlice !== ACTION_TAB_UNMATCHED;

  const destEmptyMessage =
    destinationSlice === ACTION_TAB_UNMATCHED
      ? 'Campos com código de aba inválido. Corrija no assistente de edição.'
      : destinationSlice === ACTION_TAB_OUTSIDE
        ? 'Nenhum campo fora das abas neste destino.'
        : `Nenhum campo em “${destinationLabel(destinationSlice, tabs)}”. Mova da lista à esquerda.`;

  const poolEmptyMessage =
    destinationSlice === ACTION_TAB_OUTSIDE
      ? poolFields.length === 0
        ? 'Nenhum campo está em uma aba.'
        : 'Nenhum campo disponível.'
      : canAssignToDestination && poolFields.length === 0
        ? 'Não há campos fora das abas para atribuir a esta aba.'
        : 'Nenhum campo disponível para mover.';

  const togglePool = useCallback((path: string) => {
    setPoolTreeOpen((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  const toggleDest = useCallback((path: string) => {
    setDestTreeOpen((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="lg">
      <DialogTitle>
        <Typography variant="h6">Organizar campos entre abas</Typography>
        <Typography variant="body2" color="text.secondary">
          À esquerda, apenas campos <strong>fora das abas</strong> (para atribuir à aba de destino) ou, se o
          destino for &quot;Fora das abas&quot;, campos que já pertencem a alguma aba. Campos já em outra aba só
          mudam depois de voltar para fora (painel direito → Tirar desta aba). Grupos movem os filhos no
          Admin. Alteração em todas as ações.
        </Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' },
            gap: 2,
            minHeight: 400,
          }}
        >
          <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <Typography variant="overline" color="text.secondary" sx={{ mb: 1 }}>
              Disponíveis para mover ({poolFields.length})
            </Typography>
            <Box sx={panelBoxSx}>
              <FieldTree
                fields={poolFields}
                selected={selectedPoolPath}
                onSelect={setSelectedPoolPath}
                expanded={poolTreeOpen}
                onToggle={togglePool}
                onMoveToTab={canAssignToDestination ? handleMoveToTab : undefined}
                moveToTabAtRootOnly
                moveToTabDisabled={moveDisabled}
                moveToTabTooltip={moveTooltip}
                emptyMessage={poolEmptyMessage}
              />
            </Box>
          </Box>
          <Box sx={{ minWidth: 0, display: 'flex', flexDirection: 'column' }}>
            <Typography variant="overline" color="text.secondary" sx={{ mb: 1, display: 'block' }}>
              Aba de destino
            </Typography>
            <ActionFormTabStrip
              catalog={tabs}
              value={destinationSlice}
              onChange={setDestinationSlice}
              unmatchedCount={unmatchedCount}
            />
            <Typography variant="overline" color="text.secondary" sx={{ mt: 2, mb: 1, display: 'block' }}>
              Nesta aba ({fieldsInDestination.length})
            </Typography>
            <Box sx={panelBoxSx}>
              <FieldTree
                fields={fieldsInDestination}
                selected={selectedDestPath}
                onSelect={setSelectedDestPath}
                expanded={destTreeOpen}
                onToggle={toggleDest}
                onMoveToOutside={showMoveToOutside ? handleMoveToOutside : undefined}
                moveToOutsideAtRootOnly
                emptyMessage={destEmptyMessage}
              />
            </Box>
          </Box>
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Fechar</Button>
      </DialogActions>
    </Dialog>
  );
}