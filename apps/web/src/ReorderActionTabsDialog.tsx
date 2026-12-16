import { useEffect, useState } from 'react';
import ArrowDownwardRounded from '@mui/icons-material/ArrowDownwardRounded';
import ArrowUpwardRounded from '@mui/icons-material/ArrowUpwardRounded';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';
import type { ActionTabCatalogEntry } from './domain/action-form-tabs';

type Props = {
  open: boolean;
  tabs: ActionTabCatalogEntry[];
  onClose: () => void;
  onApply: (orderedCodes: string[]) => void;
};

export function ReorderActionTabsDialog({ open, tabs, onClose, onApply }: Props) {
  const [order, setOrder] = useState<string[]>([]);

  useEffect(() => {
    if (open) setOrder(tabs.map((t) => t.code));
  }, [open, tabs]);

  const move = (index: number, delta: number) => {
    const next = [...order];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    setOrder(next);
  };

  const labelFor = (code: string) => tabs.find((t) => t.code === code)?.label ?? code;

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle>Ordenar abas do modal</DialogTitle>
      <DialogContent dividers>
        <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
          A ordem aqui é a mesma do Admin Plus (INSERT/UPDATE). Aplica em <strong>todas as ações</strong> do programa.
        </Alert>
        {order.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            Nenhuma aba declarada. Use &quot;Nova aba&quot; primeiro.
          </Typography>
        ) : (
          <List dense disablePadding>
            {order.map((code, index) => (
              <ListItem
                key={code}
                secondaryAction={
                  <Stack direction="row" spacing={0}>
                    <IconButton size="small" disabled={index === 0} onClick={() => move(index, -1)} aria-label="Subir">
                      <ArrowUpwardRounded fontSize="small" />
                    </IconButton>
                    <IconButton
                      size="small"
                      disabled={index === order.length - 1}
                      onClick={() => move(index, 1)}
                      aria-label="Descer"
                    >
                      <ArrowDownwardRounded fontSize="small" />
                    </IconButton>
                  </Stack>
                }
              >
                <ListItemText
                  primary={labelFor(code)}
                  secondary={<span className="mono">{code}</span>}
                />
              </ListItem>
            ))}
          </List>
        )}
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancelar</Button>
        <Button
          variant="contained"
          disabled={order.length === 0}
          onClick={() => {
            onApply(order);
            onClose();
          }}
        >
          Aplicar ordem
        </Button>
      </DialogActions>
    </Dialog>
  );
}