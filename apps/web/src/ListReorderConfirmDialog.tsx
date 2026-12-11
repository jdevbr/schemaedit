import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemText,
  Typography,
} from '@mui/material';
import type { PropagationRemovalGroup } from '@schema/shared';

type Props = {
  open: boolean;
  groups: PropagationRemovalGroup[];
  onCancel: () => void;
  onConfirm: () => void;
};

export function ListReorderConfirmDialog({ open, groups, onCancel, onConfirm }: Props) {
  const total = groups.reduce((sum, g) => sum + g.removedPaths.length, 0);

  return (
    <Dialog open={open} onClose={onCancel} maxWidth="sm" fullWidth>
      <DialogTitle>Reordenar listagem afeta as cópias</DialogTitle>
      <DialogContent>
        <Alert severity={total > 0 ? 'warning' : 'info'} sx={{ mb: 2 }}>
          A ordem na listagem propaga para formulários de ação e passos SQL. Campos que existem só nas cópias podem ser
          removidos.
        </Alert>
        {groups.map((group) => (
          <Box key={group.contextId} mb={2}>
            <Typography variant="subtitle2">{group.label}</Typography>
            {group.removedPaths.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                Nenhuma remoção prevista.
              </Typography>
            ) : (
              <List dense disablePadding>
                {group.removedPaths.slice(0, 15).map((path) => (
                  <ListItem key={path} disablePadding>
                    <ListItemText primary={<span className="mono">{path}</span>} />
                  </ListItem>
                ))}
              </List>
            )}
          </Box>
        ))}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancelar</Button>
        <Button color={total > 0 ? 'warning' : 'primary'} variant="contained" onClick={onConfirm}>
          Confirmar reordenação
        </Button>
      </DialogActions>
    </Dialog>
  );
}