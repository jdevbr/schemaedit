export type MongoProtocol = 'mongodb' | 'mongodb+srv';

export type MongoConnectionParams = {
  protocol: MongoProtocol;
  hostname: string;
  port: string;
  username: string;
  password: string;
  authSource: string;
  retryWrites: boolean;
};

export const defaultMongoConnectionParams = (): MongoConnectionParams => ({
  protocol: 'mongodb+srv',
  hostname: '',
  port: '27017',
  username: '',
  password: '',
  authSource: 'admin',
  retryWrites: true,
});

export function validMongoUri(uri: unknown): uri is string {
  if (typeof uri !== 'string' || !uri.trim()) return false;
  try {
    const parsed = new URL(uri.trim());
    return ['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) && !!parsed.hostname;
  } catch {
    return false;
  }
}

export function buildMongoUri(params: MongoConnectionParams): string {
  const hostname = params.hostname.trim();
  if (!hostname) throw new Error('Informe o host do cluster.');

  const user = encodeURIComponent(params.username);
  const pass = encodeURIComponent(params.password);
  const authority =
    params.protocol === 'mongodb+srv'
      ? hostname
      : `${hostname}:${params.port.trim() || '27017'}`;

  const qs = new URLSearchParams();
  const authSource = params.authSource.trim();
  if (authSource) qs.set('authSource', authSource);
  if (params.retryWrites) qs.set('retryWrites', 'true');

  const query = qs.toString();
  return `${params.protocol}://${user}:${pass}@${authority}/${query ? `?${query}` : ''}`;
}

export function mongoParamsReady(params: MongoConnectionParams): boolean {
  return (
    !!params.hostname.trim() &&
    !!params.username.trim() &&
    !!params.password &&
    (params.protocol === 'mongodb+srv' || !!params.port.trim() || params.protocol === 'mongodb')
  );
}

export function resolveMongoUri(
  mode: 'uri' | 'params',
  uri: string,
  params: MongoConnectionParams,
): string | null {
  if (mode === 'uri') {
    const trimmed = uri.trim();
    return trimmed ? trimmed : null;
  }
  if (!mongoParamsReady(params)) return null;
  return buildMongoUri(params);
}