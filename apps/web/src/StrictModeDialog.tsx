import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Switch,
  Typography,
} from '@mui/material';

type Props = {
  open: boolean;
  onClose: () => void;
  enabled: boolean;
  onEnabledChange: (next: boolean) => void;
  warningCount: number;
  onViewWarnings?: () => void;
};

export function StrictModeDialog({
  open,
  onClose,
  enabled,
  onEnabledChange,
  warningCount,
  onViewWarnings,
}: Props) {
  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <DialogTitle>Modo estrito</DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" paragraph>
          Por padrão, diferenças de <strong>rótulo (alias)</strong> e <strong>modos (insertmode / editmode)</strong> nas
          cópias do programa (formulários de ação, SQL, abas) são apenas <strong>avisos</strong> — o Salvar no MongoDB
          continua liberado, como no PUT da API.
        </Typography>
        <Typography variant="body2" color="text.secondary" paragraph>
          Com o modo estrito <strong>ligado</strong>, esses avisos passam a <strong>bloquear o botão Salvar</strong> até
          você alinhar as cópias com a listagem ou corrigir no centro de correções.
        </Typography>
        <Alert severity="info" variant="outlined" sx={{ mb: 2 }}>
          Não altera: erros reais (dependsFrom inválido, guardrails de remoção), painel de drift informativo nem o
          comportamento do servidor.
        </Alert>
        {enabled && warningCount > 0 && (
          <Alert severity="warning" sx={{ mb: 2 }}>
            Há {warningCount} aviso(s) no rascunho. O Salvar permanece bloqueado enquanto o modo estrito estiver ativo.
          </Alert>
        )}
        <FormControlLabel
          control={<Switch checked={enabled} onChange={(e) => onEnabledChange(e.target.checked)} />}
          label={enabled ? 'Modo estrito ligado' : 'Modo estrito desligado'}
        />
        {warningCount > 0 && onViewWarnings && (
          <Stack direction="row" mt={2}>
            <Button size="small" variant="outlined" onClick={onViewWarnings}>
              Ver avisos ({warningCount})
            </Button>
          </Stack>
        )}
      </DialogContent>
      <DialogActions>
        <Button variant="contained" onClick={onClose}>
          Fechar
        </Button>
      </DialogActions>
    </Dialog>
  );
}