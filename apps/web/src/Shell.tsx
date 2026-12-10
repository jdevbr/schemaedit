import { Link as RouterLink } from 'react-router-dom';
import SettingsEthernetRounded from '@mui/icons-material/SettingsEthernetRounded';
import { AppBar, Box, Chip, Link, Toolbar, Typography } from '@mui/material';
import { useConnectionStore } from './stores/connectionStore';

export function Shell({ children }: { children: React.ReactNode }) {
  const connection = useConnectionStore((s) => s.connection);
  return (
    <Box minHeight="100vh" bgcolor="background.default">
      <AppBar position="sticky" elevation={0} color="inherit" className="topbar">
        <Toolbar className="toolbar">
          <Link
            component={RouterLink}
            to={connection?.ok ? '/programas' : '/conexao'}
            underline="none"
            color="inherit"
            className="brand"
          >
            <Box className="brand-mark">
              <span />
              <span />
              <span />
            </Box>
            <Box>
              <Typography fontWeight={760} lineHeight={1.1}>
                Schema <Box component="span" color="primary.main">/</Box> Editor
              </Typography>
              <Typography variant="caption" color="text.secondary">
                ADMIN PLUS · CONFIGURAÇÃO VISUAL
              </Typography>
            </Box>
          </Link>
          <Box flex={1} />
          <Chip
            size="small"
            icon={<SettingsEthernetRounded />}
            label={
              connection?.ok
                ? `${connection.database} · ${connection.host}`
                : 'MongoDB não conectado'
            }
            variant="outlined"
            className="connection-chip"
          />
        </Toolbar>
      </AppBar>
      {children}
    </Box>
  );
}