import FormatListNumberedRounded from '@mui/icons-material/FormatListNumberedRounded';
import MoveUpRounded from '@mui/icons-material/MoveUpRounded';
import TabRounded from '@mui/icons-material/TabRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import { Alert, Button, Stack, Typography } from '@mui/material';
import { ACTION_TAB_OUTSIDE, ACTION_TAB_UNMATCHED, type ActionTabCatalogEntry } from './domain/action-form-tabs';

type Props = {
  activeSlice: string;
  catalog: ActionTabCatalogEntry[];
  onOrganizeFields: () => void;
  onNewTab: () => void;
  onReorderTabs: () => void;
  onDeleteTab: () => void;
};

export function ActionFormTabsToolbar({
  activeSlice,
  catalog,
  onOrganizeFields,
  onNewTab,
  onReorderTabs,
  onDeleteTab,
}: Props) {
  const canDeleteTab =
    catalog.length > 0 && activeSlice !== ACTION_TAB_OUTSIDE && activeSlice !== ACTION_TAB_UNMATCHED;

  return (
    <Stack spacing={1.25} sx={{ px: 1.25, pt: 1, pb: 0.5 }}>
      <Typography variant="overline" color="text.secondary">
        Abas do modal (formulário)
      </Typography>
      <Alert severity="info" variant="outlined" sx={{ py: 0.25, '& .MuiAlert-message': { fontSize: '0.75rem' } }}>
        Passos do INSERT/UPDATE no Admin Plus — independentes das abas da listagem e do rail de contexto.
      </Alert>
      <Stack direction="column" spacing={0.75}>
        <Button size="small" variant="outlined" startIcon={<MoveUpRounded />} onClick={onOrganizeFields} fullWidth sx={{ justifyContent: 'flex-start' }}>
          Organizar campos entre abas…
        </Button>
        <Button size="small" variant="outlined" startIcon={<TabRounded />} onClick={onNewTab} fullWidth sx={{ justifyContent: 'flex-start' }}>
          Nova aba…
        </Button>
        <Button
          size="small"
          variant="outlined"
          startIcon={<FormatListNumberedRounded />}
          onClick={onReorderTabs}
          disabled={catalog.length < 2}
          fullWidth
          sx={{ justifyContent: 'flex-start' }}
        >
          Ordenar abas…
        </Button>
        <Button
          size="small"
          variant="outlined"
          color="error"
          startIcon={<DeleteOutlineRounded />}
          onClick={onDeleteTab}
          disabled={!canDeleteTab}
          fullWidth
          sx={{ justifyContent: 'flex-start' }}
        >
          Excluir aba atual…
        </Button>
      </Stack>
    </Stack>
  );
}