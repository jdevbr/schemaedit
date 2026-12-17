import { useMemo } from 'react';
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Checkbox,
  FormControl,
  InputLabel,
  ListItemText,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  buildFieldPathIndex,
  parentFieldPath,
  persistDependsFromField,
  preferredDependFieldRef,
  resolveDependTarget,
  validateDependsFromFieldScope,
  fieldHasRemoteList,
  suggestNestedLookupDisplayFieldName,
  type SchemaField,
} from '@schema/shared';
import { FIELD_TYPES } from './domain/field-catalog';

type PathRef = { path: string; field: SchemaField };

type DepPathOption = {
  path: string;
  title: string;
  subtitle: string;
  search: string;
  group: 'sibling' | 'other';
};

const NOT_NULL = 'NOT NULL';

/** Lista manual no schema ou combo remoto (lookupQuery / customComboCode / url). */
function selectDependsHasListSource(field: SchemaField): boolean {
  return (field.list?.length ?? 0) > 0 || fieldHasRemoteList(field);
}

function defaultDependsValue(fieldtype?: string): string {
  if (fieldtype === '918CKB' || fieldtype === '918BL') return 'true';
  return '';
}

function parseMultiValue(raw?: string): string[] {
  if (!raw) return [];
  if (raw === NOT_NULL) return [NOT_NULL];
  return [...new Set(raw.split(',').map((x) => x.trim()).filter(Boolean))];
}

function normalizeSelectArray(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === 'string') return value.split(',').map((x) => x.trim()).filter(Boolean);
  return [];
}

const dialogPopper = { popper: { sx: { zIndex: 1400 } } };
const listboxSizing = { style: { maxHeight: 280 } };

type Props = {
  dependsFrom: SchemaField['dependsFrom'];
  contextFields: SchemaField[];
  allFieldPaths: PathRef[];
  ownerPath: string;
  onChange: (next: SchemaField['dependsFrom'] | null) => void;
};

export function DependsFromEditor({ dependsFrom, contextFields, allFieldPaths, ownerPath, onChange }: Props) {
  const index = buildFieldPathIndex(contextFields);
  const resolvedTarget = dependsFrom?.field
    ? resolveDependTarget(dependsFrom.field, index, ownerPath || undefined)
    : null;
  const dependencySource = resolvedTarget ? index.byPath.get(resolvedTarget) : undefined;
  const selectedPath = resolvedTarget ?? dependsFrom?.field ?? '';

  const scopeIssue = useMemo(() => {
    if (!dependsFrom?.field || !ownerPath) return null;
    return validateDependsFromFieldScope(ownerPath, dependsFrom.field, index);
  }, [dependsFrom?.field, ownerPath, index]);

  const pathOptions = useMemo<DepPathOption[]>(() => {
    const ownerParent = parentFieldPath(ownerPath);
    return allFieldPaths
      .filter((x) => x.path !== ownerPath && !ownerPath.startsWith(`${x.path}.`))
      .map((x) => {
        const typeInfo = FIELD_TYPES[x.field.fieldtype as keyof typeof FIELD_TYPES];
        const typeLabel = typeInfo?.label ?? x.field.fieldtype;
        const title = x.field.alias?.trim() || x.field.name;
        const sibling = parentFieldPath(x.path) === ownerParent;
        return {
          path: x.path,
          title,
          subtitle: sibling
            ? `${typeLabel} · irmão · grava “${x.field.name}”`
            : `${typeLabel} · ${x.path}`,
          search: `${title} ${x.field.name} ${x.path} ${typeLabel} ${x.field.fieldtype}`.toLowerCase(),
          group: (sibling ? 'sibling' : 'other') as DepPathOption['group'],
        };
      })
      .sort((a, b) => {
        if (a.group !== b.group) return a.group === 'sibling' ? -1 : 1;
        return a.path.localeCompare(b.path);
      });
  }, [allFieldPaths, ownerPath]);

  const selectedPathOption = pathOptions.find((o) => o.path === selectedPath) ?? null;

  const setField = (canonicalPath: string) => {
    if (!canonicalPath) {
      onChange(null);
      return;
    }
    const target = index.byPath.get(canonicalPath);
    const fieldtype = target?.fieldtype;
    const fieldChanged = resolvedTarget !== canonicalPath;
    let value = dependsFrom?.value ?? '';
    if (fieldChanged) {
      value = defaultDependsValue(fieldtype);
    } else if (['918LKB', '918RB'].includes(fieldtype ?? '') && (value === 'true' || value === 'false')) {
      value = '';
    }
    const stored = ownerPath
      ? persistDependsFromField(ownerPath, canonicalPath, index)
      : canonicalPath;
    onChange({ ...(dependsFrom ?? {}), field: stored, value });
  };

  const setValue = (value: string) => {
    if (!dependsFrom?.field) return;
    onChange({ ...dependsFrom, value });
  };

  const listOptions = dependencySource?.list ?? [];
  const hasListOptions = listOptions.length > 0;
  const dependencyHasListSource = dependencySource ? selectDependsHasListSource(dependencySource) : false;
  const multiSelected = parseMultiValue(dependsFrom?.value);
  const isNotNullOnly = dependsFrom?.value === NOT_NULL;
  const manualValue = isNotNullOnly ? '' : dependsFrom?.value ?? '';

  const optionLabel = (id: string) => {
    if (id === NOT_NULL) return 'Não vazio';
    const hit = listOptions.find((x) => String(x.id) === id);
    return hit ? `${hit.description} (${id})` : id;
  };

  return (
    <Stack spacing={2}>
      <Typography variant="subtitle2">Dependência (dependsFrom)</Typography>
      <Typography variant="caption" color="text.secondary">
        O campo só aparece no Admin quando a condição for satisfeita. Valores múltiplos: ids separados por vírgula (ex.: loyalty,external).
        Dentro de listas (918ARR_OBJ), prefira irmãos no mesmo grupo (ex.: type).
      </Typography>
      <Autocomplete
        options={pathOptions}
        value={selectedPathOption}
        onChange={(_, option) => setField(option?.path ?? '')}
        groupBy={(o) => (o.group === 'sibling' ? 'Irmãos no mesmo grupo (recomendado)' : 'Outros caminhos')}
        getOptionLabel={(o) => o.title}
        isOptionEqualToValue={(a, b) => a.path === b.path}
        filterOptions={(options, state) => {
          const q = state.inputValue.trim().toLowerCase();
          if (!q) return options;
          return options.filter((o) => o.search.includes(q));
        }}
        renderOption={(props, option) => (
          <li {...props} key={option.path}>
            <ListItemText
              primary={option.title}
              secondary={<span className="mono">{option.subtitle}</span>}
              primaryTypographyProps={{ variant: 'body2', fontWeight: 600 }}
              secondaryTypographyProps={{ variant: 'caption' }}
            />
          </li>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label="Depende de (dependsFrom.field)"
            placeholder="Buscar por rótulo, nome ou caminho…"
          />
        )}
        slotProps={{ popper: dialogPopper.popper }}
        ListboxProps={listboxSizing}
        noOptionsText="Nenhum campo nesta lista"
      />
      {dependsFrom?.field && !resolvedTarget && (
        <Alert severity="warning">
          O alvo “{dependsFrom.field}” não foi resolvido nesta lista. Escolha um item acima ou ajuste via JSON.
        </Alert>
      )}
      {dependsFrom?.field && resolvedTarget && resolvedTarget !== dependsFrom.field && (
        <Alert severity="info">
          Caminho canônico: <span className="mono">{resolvedTarget}</span>
        </Alert>
      )}
      {scopeIssue && resolvedTarget && ownerPath && (
        <Alert
          severity="warning"
          action={
            <Button
              color="inherit"
              size="small"
              onClick={() =>
                onChange({
                  field: preferredDependFieldRef(ownerPath, resolvedTarget),
                  value: dependsFrom?.value ?? '',
                })
              }
            >
              Usar “{preferredDependFieldRef(ownerPath, resolvedTarget)}”
            </Button>
          }
        >
          {scopeIssue.message}
        </Alert>
      )}
      {dependsFrom?.field && dependencySource && ['918CKB', '918BL'].includes(dependencySource.fieldtype) && (
        <FormControl fullWidth>
          <InputLabel>Valor da dependência</InputLabel>
          <Select value={dependsFrom.value ?? ''} label="Valor (dependsFrom.value)" onChange={(e) => setValue(String(e.target.value))}>
            <MenuItem value="true">Marcado</MenuItem>
            <MenuItem value="false">Desmarcado</MenuItem>
            <MenuItem value={NOT_NULL}>Não vazio</MenuItem>
          </Select>
        </FormControl>
      )}
      {dependsFrom?.field && dependencySource && ['918LKB', '918RB'].includes(dependencySource.fieldtype) && (
        <Stack spacing={1.5}>
          {(dependsFrom.value === 'true' || dependsFrom.value === 'false') && (
            <Alert
              severity="warning"
              action={
                <Button color="inherit" size="small" onClick={() => setValue('')}>
                  Limpar
                </Button>
              }
            >
              O valor “{dependsFrom.value}” é de checkbox. Para select/radio use ids (ex.: loyalty).
            </Alert>
          )}
          {hasListOptions ? (
            <FormControl fullWidth>
              <InputLabel>Opções (ids)</InputLabel>
              <Select
                multiple
                value={multiSelected}
                label="Opções (ids)"
                renderValue={(selected) => (selected as string[]).map(optionLabel).join(', ')}
                onChange={(e) => {
                  const next = normalizeSelectArray(e.target.value);
                  if (next.includes(NOT_NULL)) {
                    setValue(NOT_NULL);
                    return;
                  }
                  const ids = next.filter((x) => x !== NOT_NULL);
                  setValue(ids.join(','));
                }}
                MenuProps={{ PaperProps: { sx: { maxHeight: 320 } }, disablePortal: true }}
              >
                <MenuItem value={NOT_NULL}>
                  <Checkbox checked={multiSelected.includes(NOT_NULL)} />
                  <ListItemText primary="Não vazio" />
                </MenuItem>
                {listOptions.map((option) => {
                  const id = String(option.id);
                  return (
                    <MenuItem key={id} value={id}>
                      <Checkbox checked={multiSelected.includes(id)} />
                      <ListItemText primary={option.description} secondary={`id: ${id}`} />
                    </MenuItem>
                  );
                })}
              </Select>
            </FormControl>
          ) : (
            <Alert severity="info">
              {dependencyHasListSource
                ? 'Este select usa combo remoto nesta cópia (lookupQuery, customComboCode ou url). As opções vêm em runtime — informe os ids manualmente abaixo.'
                : 'Este select não tem lista manual nem combo remoto nesta cópia do schema. Informe os ids manualmente abaixo.'}
            </Alert>
          )}
          <TextField
            fullWidth
            label="Valor gravado (dependsFrom.value)"
            value={manualValue}
            onChange={(e) => setValue(e.target.value)}
            placeholder="ex.: loyalty ou loyalty,external"
            helperText={
              hasListOptions
                ? 'Edite aqui ou marque opções acima. Use NOT NULL no select ou digite ids separados por vírgula.'
                : 'Ids separados por vírgula, como no Admin. Não use true/false salvo para checkbox.'
            }
          />
        </Stack>
      )}
      {dependsFrom?.field && (!dependencySource || !['918CKB', '918BL', '918LKB', '918RB'].includes(dependencySource.fieldtype)) && (
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
          <TextField
            fullWidth
            label="Valor (dependsFrom.value)"
            value={dependsFrom.value === NOT_NULL ? '' : dependsFrom.value ?? ''}
            onChange={(e) => setValue(e.target.value)}
            helperText="Texto livre, ids separados por vírgula ou NOT_NULL."
          />
          <TextField
            select
            label="Atalho"
            value={dependsFrom.value === NOT_NULL ? NOT_NULL : ''}
            onChange={(e) => {
              if (e.target.value === NOT_NULL) setValue(NOT_NULL);
            }}
            sx={{ minWidth: 140 }}
          >
            <MenuItem value="">—</MenuItem>
            <MenuItem value={NOT_NULL}>Não vazio</MenuItem>
          </TextField>
        </Stack>
      )}
    </Stack>
  );
}

type FilterParentOption = { name: string; label: string; paths: string[] };

type ComboAdvancedProps = {
  draft: SchemaField;
  set: (key: string, value: unknown) => void;
  allFieldPaths: PathRef[];
  ownerPath: string;
  /** Irmãos no mesmo grupo (918OBJ / 918ARR_OBJ) para displayField. */
  siblingFields?: SchemaField[];
};

export function ComboConditionalFields({ draft, set, allFieldPaths, ownerPath, siblingFields = [] }: ComboAdvancedProps) {
  if (draft.fieldtype !== '918LKB') return null;
  const nested = ownerPath.includes('.');
  const filters: string[] = (draft as SchemaField & { afterLookup?: { filters?: string[] } }).afterLookup?.filters ?? [];
  const labelSiblingOptions = siblingFields.filter(
    (s) => s.name !== draft.name && s.fieldtype === '918TX',
  );

  const parentOptions = useMemo<FilterParentOption[]>(() => {
    const byName = new Map<string, { name: string; paths: string[]; alias: string }>();
    for (const x of allFieldPaths) {
      if (x.path === ownerPath) continue;
      const entry = byName.get(x.field.name);
      if (!entry) {
        byName.set(x.field.name, { name: x.field.name, paths: [x.path], alias: x.field.alias?.trim() || x.field.name });
      } else {
        entry.paths.push(x.path);
      }
    }
    return [...byName.values()]
      .map((x) => ({
        name: x.name,
        paths: x.paths,
        label:
          x.paths.length === 1
            ? `${x.alias} (${x.name}) · ${x.paths[0]}`
            : `${x.alias} (${x.name}) · ${x.paths.length} caminhos`,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [allFieldPaths, ownerPath]);

  const selectedParents = parentOptions.filter((o) => filters.includes(o.name));

  return (
    <Stack spacing={2}>
      <Typography variant="subtitle2">Combo dinâmico</Typography>
      <TextField
        fullWidth
        label="lookupQuery"
        value={(draft as SchemaField & { lookupQuery?: string }).lookupQuery ?? ''}
        onChange={(e) => set('lookupQuery', e.target.value.trim() || undefined)}
        helperText="SELECT com 1ª coluna = id e 2ª = rótulo. Lista vazia na carga; o back preenche ao abrir a ação."
        multiline
        minRows={2}
      />
      {nested && fieldHasRemoteList(draft) && (
        <Autocomplete
          freeSolo
          options={labelSiblingOptions.map((s) => s.name)}
          value={(draft as SchemaField & { displayField?: string }).displayField ?? ''}
          onChange={(_, value) => set('displayField', typeof value === 'string' && value.trim() ? value.trim() : undefined)}
          onInputChange={(_, value) => {
            if (value === '') set('displayField', undefined);
          }}
          renderInput={(params) => (
            <TextField
              {...params}
              label="displayField (rótulo na grade)"
              helperText={`Irmão 918TX que o Admin grava com o texto do combo. Sugestão: ${suggestNestedLookupDisplayFieldName(String(draft.name ?? ''))}`}
            />
          )}
          slotProps={{ popper: dialogPopper.popper }}
        />
      )}
      <Autocomplete
        multiple
        options={parentOptions}
        value={selectedParents}
        disableCloseOnSelect
        onChange={(_, value) => {
          if (!value.length) set('afterLookup', undefined);
          else set('afterLookup', { filters: value.map((x) => x.name) });
        }}
        getOptionLabel={(o) => o.label}
        isOptionEqualToValue={(a, b) => a.name === b.name}
        filterSelectedOptions
        limitTags={3}
        renderOption={(props, option, { selected }) => (
          <li {...props} key={option.name}>
            <Checkbox checked={selected} sx={{ mr: 1 }} />
            <ListItemText
              primary={`${option.name}`}
              secondary={option.paths.join(' · ')}
              primaryTypographyProps={{ className: 'mono', variant: 'body2' }}
              secondaryTypographyProps={{ variant: 'caption' }}
            />
          </li>
        )}
        renderInput={(params) => (
          <TextField
            {...params}
            label="afterLookup.filters"
            placeholder="Buscar campo pai por nome ou caminho…"
            helperText="Grava o name do campo (ex.: program). O Admin usa o nome, não o caminho completo."
          />
        )}
        slotProps={{ popper: dialogPopper.popper }}
        ListboxProps={listboxSizing}
        noOptionsText="Nenhum campo nesta lista"
      />
      {selectedParents.length > 0 && (
        <Box>
          <Typography variant="caption" color="text.secondary">
            Caminhos dos pais selecionados:
          </Typography>
          {selectedParents.map((p) => (
            <Typography key={p.name} variant="caption" display="block" className="mono">
              {p.name}: {p.paths.join('; ')}
            </Typography>
          ))}
        </Box>
      )}
    </Stack>
  );
}