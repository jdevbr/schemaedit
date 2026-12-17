import { useEffect, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Box, CircularProgress, Typography } from '@mui/material';
import { Shell } from './Shell';
import { useConnectionStore } from './stores/connectionStore';

const LAST_PATH_KEY = 'schemaedit:lastPath';

function rememberPath(pathname: string, search: string) {
  if (pathname === '/conexao') return;
  try {
    sessionStorage.setItem(LAST_PATH_KEY, pathname + search);
  } catch {
    /* ignore */
  }
}

export function ConnectionBootSplash() {
  return (
    <Shell>
      <Box className="loading-state">
        <CircularProgress />
        <Typography color="text.secondary">Verificando conexão MongoDB…</Typography>
      </Box>
    </Shell>
  );
}

/** Aguarda GET /api/connection antes de decidir rota (evita falso negativo no reload). */
export function RequireConnection({ children }: { children: ReactNode }) {
  const checked = useConnectionStore((s) => s.checked);
  const connection = useConnectionStore((s) => s.connection);
  const location = useLocation();
  useEffect(() => {
    if (checked && connection?.ok) rememberPath(location.pathname, location.search);
  }, [checked, connection?.ok, location.pathname, location.search]);
  if (!checked) return <ConnectionBootSplash />;
  if (!connection?.ok) return <Navigate to="/conexao" replace />;
  return <>{children}</>;
}

export function HomeRedirect() {
  const checked = useConnectionStore((s) => s.checked);
  const connection = useConnectionStore((s) => s.connection);
  if (!checked) return <ConnectionBootSplash />;
  return <Navigate to={connection?.ok ? '/programas' : '/conexao'} replace />;
}

/** Dispara refresh da conexão uma vez no bootstrap do app. */
export function ConnectionBootstrap({ children }: { children: ReactNode }) {
  const checked = useConnectionStore((s) => s.checked);
  useEffect(() => {
    if (!checked) void useConnectionStore.getState().refresh();
  }, [checked]);
  return <>{children}</>;
}