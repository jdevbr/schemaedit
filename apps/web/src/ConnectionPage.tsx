import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Avatar,
  Box,
  Button,
  CircularProgress,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import ArrowForwardRounded from '@mui/icons-material/ArrowForwardRounded';
import CheckCircleOutlineRounded from '@mui/icons-material/CheckCircleOutlineRounded';
import SettingsEthernetRounded from '@mui/icons-material/SettingsEthernetRounded';
import {
  mongoParamsReady,
  resolveMongoUri,
  type MongoConnectionParams,
  type MongoProtocol,
} from '@schema/shared';
import { api, pageError } from './api';
import { Shell } from './Shell';
import { useConnectionStore } from './stores/connectionStore';

type ConnectionInputMode = 'uri' | 'params';

const localDevMongoDefaults = (): MongoConnectionParams => ({
  protocol: 'mongodb',
  hostname: 'localhost',
  port: '27017',
  username: 'admin',
  password: '',
  authSource: 'admin',
  retryWrites: true,
});

export function ConnectionPage() {
  const { connection, setConnection, tested, testPrograms, setTest, clearTest } = useConnectionStore();
  const navigate = useNavigate();

  const [inputMode, setInputMode] = useState<ConnectionInputMode>('params');
  const [uri, setUri] = useState('');
  const [params, setParams] = useState<MongoConnectionParams>(localDevMongoDefaults);
  const [database, setDatabase] = useState('productivity_tool');
  const [collection, setCollection] = useState('programs');
  const [operator, setOperator] = useState('Schema Editor');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    api<{ ok: boolean; database: string; collection: string; host: string; operator: string }>('/connection')
      .then(async (state) => {
        setConnection(state);
        if (state.database) setDatabase(state.database);
        if (state.collection) setCollection(state.collection || 'programs');
        if (state.operator) setOperator(state.operator || 'Schema Editor');
        if (state.ok && state.host) {
          setParams((current) => ({
            ...current,
            protocol: state.host.includes('.mongodb.net') ? 'mongodb+srv' : 'mongodb',
            hostname: state.host,
          }));
          try {
            const probe = await api<{ ok: boolean; programs: number }>('/connection/test-saved', {
              method: 'POST',
            });
            setTest(probe.programs);
          } catch {
            clearTest();
          }
        }
      })
      .catch(() => undefined);
  }, [setConnection, setTest, clearTest]);

  const resolvedUri = useMemo(
    () => resolveMongoUri(inputMode, uri, params),
    [inputMode, uri, params],
  );

  const canSubmit =
    !!database.trim() &&
    !!collection.trim() &&
    (inputMode === 'uri' ? !!uri.trim() : mongoParamsReady(params));

  const patchParams = (patch: Partial<MongoConnectionParams>) => {
    setParams((current) => ({ ...current, ...patch }));
    clearTest();
  };

  const test = async () => {
    if (!canSubmit || !resolvedUri) {
      setError(
        inputMode === 'uri'
          ? 'Informe a string de conexão MongoDB.'
          : 'Preencha host, usuário e senha.',
      );
      return;
    }
    setLoading(true);
    setError('');
    setMessage('');
    clearTest();
    try {
      const result = await api<{ ok: boolean; programs: number }>('/connection/test', {
        method: 'POST',
        body: JSON.stringify({ uri: resolvedUri, database, collection }),
      });
      setTest(result.programs);
      setMessage(`Conexão válida · ${result.programs} programa(s) encontrado(s).`);
    } catch (e) {
      setError(pageError(e));
    } finally {
      setLoading(false);
    }
  };

  const save = async () => {
    if (!canSubmit || !resolvedUri) {
      setError(
        inputMode === 'uri'
          ? 'Informe a string de conexão MongoDB.'
          : 'Preencha host, usuário e senha.',
      );
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await api<{ ok: boolean; database: string; collection: string; host: string; operator: string }>(
        '/connection',
        {
          method: 'PUT',
          body: JSON.stringify({ uri: resolvedUri, database, collection, operator }),
        },
      );
      setConnection(result);
      setMessage('Conexão gravada em apps/api/.connection.json (servidor local).');
    } catch (e) {
      setError(pageError(e));
    } finally {
      setLoading(false);
    }
  };

  const enter = () => navigate('/programas');

  return (
    <Shell>
      <Box className="connection-page">
        <Box className="eyebrow">
          <span className="eyebrow-dot" /> CONFIGURAÇÃO INICIAL
        </Box>
        <Typography variant="h4" mt={1.5}>
          Conecte seu banco de dados
        </Typography>
        <Typography color="text.secondary" maxWidth={640} mt={1}>
          Configure MongoDB por parâmetros ou string completa. A configuração é salva apenas no servidor local (
          <code>apps/api/.connection.json</code>).
        </Typography>
        <Paper className="connection-card" elevation={0}>
          <Stack direction="row" spacing={2} alignItems="center" mb={3}>
            <Avatar className="connection-avatar">
              <SettingsEthernetRounded />
            </Avatar>
            <Box>
              <Typography variant="h6">Conexão MongoDB</Typography>
              <Typography variant="body2" color="text.secondary">
                {connection?.ok
                  ? `Ativa: ${connection.database} · ${connection.host} · ${connection.collection}`
                  : 'Nenhuma conexão salva ainda'}
              </Typography>
            </Box>
          </Stack>

          <Stack spacing={2}>
            <Tabs
              value={inputMode}
              onChange={(_, value) => {
                setInputMode(value as ConnectionInputMode);
                clearTest();
              }}
              variant="fullWidth"
              sx={{ borderBottom: 1, borderColor: 'divider', mb: 0.5 }}
            >
              <Tab value="params" label="Parâmetros do cluster" />
              <Tab value="uri" label="String de conexão" />
            </Tabs>

            {inputMode === 'uri' ? (
              <TextField
                fullWidth
                label="String de conexão MongoDB"
                value={uri}
                onChange={(e) => {
                  setUri(e.target.value);
                  clearTest();
                }}
                placeholder="mongodb://admin:admin@localhost:27017/?authSource=admin"
                autoComplete="off"
                spellCheck={false}
                helperText="Database e collection são definidos nos campos abaixo. O texto é enviado exatamente como digitado."
                sx={{ '& input': { fontFamily: 'ui-monospace, monospace', fontSize: '0.875rem' } }}
              />
            ) : (
              <Stack spacing={2}>
                <FormControl fullWidth>
                  <InputLabel id="mongo-protocol-label">Tipo de conexão</InputLabel>
                  <Select
                    labelId="mongo-protocol-label"
                    label="Tipo de conexão"
                    value={params.protocol}
                    onChange={(e) =>
                      patchParams({ protocol: e.target.value as MongoProtocol })
                    }
                  >
                    <MenuItem value="mongodb+srv">mongodb+srv (Atlas / cluster)</MenuItem>
                    <MenuItem value="mongodb">mongodb (host e porta)</MenuItem>
                  </Select>
                </FormControl>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    fullWidth
                    label="Host"
                    value={params.hostname}
                    onChange={(e) => patchParams({ hostname: e.target.value })}
                    placeholder="localhost"
                  />
                  <TextField
                    fullWidth
                    label="Porta"
                    value={params.port}
                    onChange={(e) => patchParams({ port: e.target.value })}
                    placeholder="27017"
                    disabled={params.protocol === 'mongodb+srv'}
                    helperText={
                      params.protocol === 'mongodb+srv' ? 'SRV não usa porta na URI' : undefined
                    }
                  />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    fullWidth
                    label="Usuário"
                    value={params.username}
                    onChange={(e) => patchParams({ username: e.target.value })}
                    autoComplete="username"
                  />
                  <TextField
                    fullWidth
                    label="Senha"
                    type="password"
                    value={params.password}
                    onChange={(e) => patchParams({ password: e.target.value })}
                    autoComplete="new-password"
                  />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
                  <TextField
                    fullWidth
                    label="Auth source"
                    value={params.authSource}
                    onChange={(e) => patchParams({ authSource: e.target.value })}
                    placeholder="admin"
                  />
                  <FormControlLabel
                    control={
                      <Switch
                        checked={params.retryWrites}
                        onChange={(e) => patchParams({ retryWrites: e.target.checked })}
                      />
                    }
                    label="retryWrites"
                  />
                </Stack>
                <FormHelperText sx={{ mt: -1 }}>
                  Local com Docker: host <strong>localhost</strong>, porta <strong>27018</strong> se usar o compose do
                  Admin Plus.
                </FormHelperText>
              </Stack>
            )}

            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="Database"
                value={database}
                onChange={(e) => {
                  setDatabase(e.target.value);
                  clearTest();
                }}
                placeholder="productivity_tool"
              />
              <TextField
                fullWidth
                label="Collection"
                value={collection}
                onChange={(e) => {
                  setCollection(e.target.value);
                  clearTest();
                }}
              />
            </Stack>
            <TextField
              fullWidth
              label="Operador de alteração"
              value={operator}
              onChange={(e) => setOperator(e.target.value)}
              helperText="Registrado no histórico de alterações do documento."
            />
            {error && <Alert severity="error">{error}</Alert>}
            {message && <Alert severity="success">{message}</Alert>}
            {tested && <Alert severity="info">Teste concluído: {testPrograms ?? 0} documentos encontrados.</Alert>}
            <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" gap={1.5} pt={1}>
              <Button variant="outlined" onClick={test} disabled={loading || !canSubmit}>
                {loading ? <CircularProgress size={18} /> : 'Testar conexão'}
              </Button>
              <Stack direction="row" gap={1.25}>
                <Button variant="outlined" onClick={save} disabled={loading || !canSubmit}>
                  Salvar localmente
                </Button>
                <Button
                  variant="contained"
                  endIcon={<ArrowForwardRounded />}
                  onClick={enter}
                  disabled={loading || !tested}
                >
                  Entrar
                </Button>
              </Stack>
            </Stack>
          </Stack>
        </Paper>
        <Box className="connection-footnote">
          <CheckCircleOutlineRounded fontSize="small" />
          <Typography variant="caption">
            Abra em <strong>http://localhost:60207/conexao</strong> — API em 127.0.0.1:4000, arquivo gitignored.
          </Typography>
        </Box>
      </Box>
    </Shell>
  );
}