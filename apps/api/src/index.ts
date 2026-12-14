import express from 'express';
import cors from 'cors';
import { MongoClient, type Db, type Document } from 'mongodb';
import { randomUUID } from 'node:crypto';
import { chmod, mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { buildProgramForSave, isRecord, parseFieldRenames, validateDependsFromAcrossCopies, validateProgramSaveBlocking, type ProgramDocument, type SchemaField } from '@schema/shared';

const app = express();
const port = Number(process.env.PORT ?? 4000);
const webOrigin = process.env.WEB_ORIGIN ?? 'http://localhost:60207';
const connectionPath = resolve(process.env.CONNECTION_FILE ?? new URL('../.connection.json', import.meta.url).pathname);
app.use(cors({ origin: webOrigin, credentials: false }));
app.use(express.json({ limit: '5mb' }));
app.get('/api/health', (_req, res) => res.json({ ok: true }));
app.get('/health', (_req, res) => res.json({ ok: true }));

type ConnectionConfig = { uri: string; database: string; collection: string; operator: string };
type PublicConnection = { ok: boolean; database: string; collection: string; host: string; operator: string };
let cached: { key: string; client: MongoClient; db: Db } | null = null;
const maskError = (error: unknown) => {
  const msg = error instanceof Error ? error.message : 'Falha na operação com o MongoDB.';
  return msg.replace(/mongodb(?:\+srv)?:\/\/[^\s"']+/gi, 'connection string').replace(/(password|passwd|pwd)=([^&\s]+)/gi, '$1=***').slice(0, 280);
};
function validMongoUri(uri: unknown): uri is string {
  if (typeof uri !== 'string' || !uri.trim()) return false;
  try { const parsed = new URL(uri.trim()); return ['mongodb:', 'mongodb+srv:'].includes(parsed.protocol) && !!parsed.hostname; } catch { return false; }
}
function hostFor(uri: string): string {
  try { return new URL(uri).hostname; } catch { return ''; }
}
async function readConfig(): Promise<ConnectionConfig | null> {
  try {
    const value = JSON.parse(await readFile(connectionPath, 'utf8')) as ConnectionConfig;
    if (!validMongoUri(value.uri)) return null;
    if (typeof value.database !== 'string' || !value.database.trim()) return null;
    if (typeof value.collection !== 'string' || !value.collection.trim()) return null;
    return value;
  } catch { return null; }
}
function publicState(value: ConnectionConfig | null): PublicConnection {
  return { ok: !!value, database: value?.database ?? '', collection: value?.collection ?? 'programs', host: value ? hostFor(value.uri) : '', operator: value?.operator ?? 'Schema Editor' };
}
async function connect(uri: string, database: string) {
  const key = `${uri}\n${database}`;
  if (cached?.key === key) return cached.db;
  if (cached) await cached.client.close().catch(() => undefined);
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 9000, connectTimeoutMS: 9000, appName: 'AdminPlusSchemaEditor' });
  await client.connect();
  const db = client.db(database);
  cached = { key, client, db };
  return db;
}
async function activeDb(): Promise<{ db: Db; config: ConnectionConfig }> {
  const config = await readConfig();
  if (!config) throw new Error('Configure uma conexão MongoDB antes de continuar.');
  return { db: await connect(config.uri, config.database), config };
}
function fail(res: express.Response, error: unknown, status = 400) {
  res.status(status).json({ error: maskError(error) });
}

app.post('/api/connection/test', async (req, res) => {
  const { uri, database, collection } = req.body ?? {};
  if (!validMongoUri(uri) || typeof database !== 'string' || !database.trim() || typeof collection !== 'string' || !collection.trim()) {
    res.status(400).json({ ok: false, error: 'Informe uma URI MongoDB, database e collection válidos.' }); return;
  }
  let client: MongoClient | undefined;
  try {
    client = new MongoClient(uri.trim(), { serverSelectionTimeoutMS: 9000, connectTimeoutMS: 9000, appName: 'AdminPlusSchemaEditor' });
    await client.connect();
    const programs = await client.db(database.trim()).collection(collection.trim()).countDocuments({});
    res.json({ ok: true, programs });
  } catch (error) { fail(res, error); }
  finally { await client?.close().catch(() => undefined); }
});

app.get('/api/connection', async (_req, res) => res.json(publicState(await readConfig())));
app.post('/api/connection/test-saved', async (_req, res) => {
  try { const { db, config } = await activeDb(); const programs = await db.collection(config.collection).countDocuments({}); res.json({ ok: true, programs }); }
  catch (error) { fail(res, error, 503); }
});
app.put('/api/connection', async (req, res) => {
  const { uri, database, collection = 'programs', operator = 'Schema Editor' } = req.body ?? {};
  if (!validMongoUri(uri) || typeof database !== 'string' || !database.trim() || typeof collection !== 'string' || !collection.trim()) {
    res.status(400).json({ error: 'Informe a connection string MongoDB, o database e a collection.' }); return;
  }
  const target = resolve(connectionPath);
  const temp = `${target}.${randomUUID()}.tmp`;
  try {
    await mkdir(dirname(target), { recursive: true });
    await writeFile(temp, JSON.stringify({ uri: uri.trim(), database: database.trim(), collection: collection.trim(), operator: String(operator || 'Schema Editor').trim() || 'Schema Editor' }), { mode: 0o600 });
    await chmod(temp, 0o600).catch(() => undefined);
    await rename(temp, target);
    if (cached) { await cached.client.close().catch(() => undefined); cached = null; }
    res.json(publicState(await readConfig()));
  } catch (error) { fail(res, error, 500); }
});

app.get('/api/programs', async (_req, res) => {
  try {
    const { db, config } = await activeDb();
    const docs = await db.collection(config.collection).find({}, { projection: { code: 1, labels: 1 } }).sort({ code: 1 }).toArray();
    res.json(docs.map((doc) => ({ code: String(doc.code ?? ''), label: Array.isArray(doc.labels) ? (doc.labels.find((x) => x.language === '916PT-BR')?.label ?? doc.labels[0]?.label ?? String(doc.code ?? '')) : String(doc.code ?? '') })));
  } catch (error) { fail(res, error, 503); }
});

app.get('/api/programs/:code', async (req, res) => {
  try {
    const { db, config } = await activeDb();
    const doc = await db.collection(config.collection).findOne({ code: req.params.code });
    if (!doc) { res.status(404).json({ error: 'Programa não encontrado.' }); return; }
    res.json(doc);
  } catch (error) { fail(res, error, 503); }
});

app.put('/api/programs/:code', async (req, res) => {
  try {
    const { db, config } = await activeDb();
    const collection = db.collection(config.collection);
    const original = await collection.findOne({ code: req.params.code });
    if (!original) { res.status(404).json({ error: 'Programa não encontrado.' }); return; }
    if (!isRecord(req.body) || req.body.code !== req.params.code) {
      res.status(400).json({ errors: [{ path: 'code', message: 'O código da URL e do documento precisam ser iguais.' }] }); return;
    }
    const { schemaEditorMeta, ...bodyRest } = req.body as ProgramDocument & { schemaEditorMeta?: { confirmedRemovals?: string[]; renames?: unknown } };
    const candidate = bodyRest as ProgramDocument;
    const originalDoc = original as unknown as ProgramDocument;
    const confirmedRemovals = new Set(Array.isArray(schemaEditorMeta?.confirmedRemovals) ? schemaEditorMeta!.confirmedRemovals.map(String) : []);
    const renames = parseFieldRenames(schemaEditorMeta?.renames);
    const issues = validateProgramSaveBlocking(candidate, originalDoc, confirmedRemovals, renames);
    if (issues.length) { res.status(400).json({ errors: issues }); return; }
    const expectedChangeDate = candidate.auditory?.changeDate;
    if (expectedChangeDate !== undefined && original.auditory?.changeDate !== undefined) {
      const expected = new Date(expectedChangeDate).getTime();
      const current = new Date(original.auditory.changeDate).getTime();
      if (!Number.isNaN(expected) && !Number.isNaN(current) && expected !== current) {
        res.status(409).json({ error: 'O documento mudou durante a edição; recarregue e tente novamente.' });
        return;
      }
    }
    const merged = buildProgramForSave(originalDoc, candidate, config.operator, renames) as Document;
    const mergedProgram = merged as unknown as ProgramDocument;
    const postMergeIssues = validateProgramSaveBlocking(mergedProgram, originalDoc, confirmedRemovals, renames);
    if (postMergeIssues.length) {
      res.status(400).json({
        errors: postMergeIssues,
        message: 'O documento mesclado para gravação ainda contém bloqueios de validação.',
      });
      return;
    }
    const canonical = (mergedProgram.sqlInstruction?.fields ?? []) as SchemaField[];
    const copyIssues = validateDependsFromAcrossCopies(canonical, mergedProgram.actions);
    if (copyIssues.length) { res.status(400).json({ errors: copyIssues }); return; }
    const replaceFilter: Record<string, unknown> = { _id: original._id };
    const originalChangeDate = original.auditory?.changeDate;
    if (
      originalChangeDate instanceof Date
      || (typeof originalChangeDate === 'string' && !Number.isNaN(Date.parse(originalChangeDate)))
    ) {
      replaceFilter['auditory.changeDate'] = originalChangeDate;
    }
    const result = await collection.replaceOne(replaceFilter, merged);
    if (!result.matchedCount) { res.status(409).json({ error: 'O documento mudou durante a edição; recarregue e tente novamente.' }); return; }
    res.json({ ok: true, code: req.params.code });
  } catch (error) { fail(res, error, 500); }
});

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  fail(res, error, 400);
});
app.listen(port, process.env.API_HOST ?? '127.0.0.1', () => console.log(`Schema API pronta na porta ${port}`));
