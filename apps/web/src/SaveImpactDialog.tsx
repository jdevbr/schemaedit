import {
  Alert,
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
import type { SaveImpactItem } from '@schema/shared';

type Props = {
  open: boolean;
  items: SaveImpactItem[];
  onCancel: () => void;
  onConfirm: () => void;
};

export function SaveImpactDialog({ open, items, onCancel, onConfirm }: Props) {
  const critical = items.filter((x) =>
    ['lookupQuery', 'dependsFrom', 'list', 'fieldtype', 'path'].includes(x.property),
  );

  return (
    <Dialog open={open} onClose={onCancel} maxWidth="md" fullWidth>
      <DialogTitle>Revisar impacto antes de salvar</DialogTitle>
      <DialogContent>
        <Alert severity="warning" sx={{ mb: 2 }}>
          Alterações sensíveis em relação à versão carregada do MongoDB. Confirme apenas se for intencional.
        </Alert>
        {critical.length === 0 ? (
          <Typography variant="body2">Nenhuma mudança crítica detectada.</Typography>
        ) : (
          <List dense>
            {critical.slice(0, 40).map((item, i) => (
              <ListItem key={`${item.contextLabel}-${item.path}-${item.property}-${i}`} disablePadding>
                <ListItemText
                  primary={
                    <span className="mono">
                      {item.contextLabel}: {item.path}
                    </span>
                  }
                  secondary={`${item.property} — ${item.message}`}
                />
              </ListItem>
            ))}
          </List>
        )}
        {critical.length > 40 && (
          <Typography variant="caption" color="text.secondary">
            … e mais {critical.length - 40} item(ns).
          </Typography>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onCancel}>Voltar</Button>
        <Button color="warning" variant="contained" onClick={onConfirm}>
          Salvar mesmo assim
        </Button>
      </DialogActions>
    </Dialog>
  );
}