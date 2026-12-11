import { Alert, Box, Dialog, DialogActions, DialogContent, DialogTitle, List, ListItem, ListItemText, Typography, Button } from '@mui/material';
import type { AlignImpact } from '@schema/shared';

type Props = {
  open: boolean;
  contextLabel: string;
  impact: AlignImpact | null;
  onCancel: () => void;
  onConfirm: () => void;
};

export function AlignConfirmDialog({ open, contextLabel, impact, onCancel, onConfirm }: Props) {
  const removed = impact?.removedPaths ?? [];
  const notAdded = impact?.notAddedPaths ?? [];
  const destructive = removed.length > 0;

  return (
    <Dialog open={open} onClose={onCancel} maxWidth="sm" fullWidth>
      <DialogTitle>Alinhar “{contextLabel}” com a listagem?</DialogTitle>
      <DialogContent>
        <Alert severity={destructive ? 'warning' : 'info'} sx={{ mb: 2 }}>
          Só campos com o mesmo <span className="mono">name</span> na listagem e neste contexto são atualizados. Campos só
          neste contexto são removidos; campos só na listagem não são adicionados automaticamente.
        </Alert>
        {removed.length > 0 && (
          <Box mb={2}>
            <Typography variant="subtitle2" color="error">
              Serão removidos ({removed.length})
            </Typography>
            <List dense disablePadding>
              {removed.slice(0, 40).map((path) => (
                <ListItem key={path} disablePadding>
                  <ListItemText primary={<span className="mono">{path}</span>} />
                </ListItem>
              ))}
            </List>
            {removed.length > 40 && (
              <Typography variant="caption" color="text.secondary">
                … e mais {removed.length - 40}
              </Typography>
            )}
          </Box>
        )}
        {notAdded.length > 0 && (
          <Box>
            <Typography variant="subtitle2">Não serão adicionados da listagem ({notAdded.length})</Typography>
            <List dense disablePadding>
              {notAdded.slice(0, 20).map((path) => (
                <ListItem key={path} disablePadding>
                  <ListItemText primary={<span className="mono">{path}</span>} />
                </ListItem>
              ))}
            </List>
          </Box>
        )}
        {!removed.length && !notAdded.length && (
          <Typography variant="body2">Metadados serão atualizados nos caminhos em comum.</Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Cancelar</Button>
        <Button color={destructive ? 'warning' : 'primary'} variant="contained" onClick={onConfirm}>
          Confirmar alinhamento
        </Button>
      </DialogActions>
    </Dialog>
  );
}