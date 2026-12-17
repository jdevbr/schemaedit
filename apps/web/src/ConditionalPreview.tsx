import { useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  Box,
  Button,
  Card,
  Checkbox,
  Chip,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  Switch,
  Tab,
  Tabs,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import {
  analyzeVisibility,
  buildFieldPathIndex,
  collectDependencyControls,
  isDisabledByProgramOrigin,
  type DependControlRef,
  type FormMode,
  type SchemaField,
  type SimulatedValues,
  visibilityReasonLabel,
  fieldHasRemoteList,
  isNestedLookupDisplayLabelSibling,
  resolveNestedLookupDisplayLabelSibling,
} from '@schema/shared';

export type PreviewTabOption = { code: string; label: string };

function previewMode(field: SchemaField, formMode: FormMode, parentMode?: string): string {
  if (parentMode) return parentMode;
  return (formMode === 'insert' ? field.insertmode : field.editmode) ?? '919LE';
}

function fieldDisabled(field: SchemaField, mode: string, programOriginCode: string): boolean {
  return mode === '919SL' || isDisabledByProgramOrigin(field, programOriginCode);
}

function PreviewCheckbox({
  label,
  name,
  required,
  disabled,
}: {
  label: string;
  name: string;
  required: boolean;
  disabled: boolean;
}) {
  return (
    <Box className="preview-checkbox-admin">
      <Checkbox size="small" disabled={disabled} checked={false} sx={{ alignSelf: 'flex-start', mt: 0.25 }} />
      <Box minWidth={0}>
        <Typography variant="body2" lineHeight={1.35}>
          {label}
          {required ? ' *' : ''}
        </Typography>
        <Typography variant="caption" color="text.secondary" className="mono" display="block">
          {name}
        </Typography>
      </Box>
    </Box>
  );
}

function PreviewGrid({
  fields,
  formMode,
  parentMode,
  pathPrefix,
  analysis,
  index,
  depth,
  simPaths,
  programOriginCode,
  showHidden,
  arrCounts,
  onArrAdd,
  onArrRemove,
}: {
  fields: SchemaField[];
  formMode: FormMode;
  parentMode?: string;
  pathPrefix?: string;
  analysis: ReturnType<typeof analyzeVisibility>;
  index: ReturnType<typeof buildFieldPathIndex>;
  depth: number;
  simPaths: Set<string>;
  programOriginCode: string;
  showHidden: boolean;
  arrCounts: Record<string, number>;
  onArrAdd: (path: string) => void;
  onArrRemove: (path: string) => void;
}) {
  return (
    <Box className={depth ? 'preview-nested' : undefined}>
      {fields.map((field) => {
        const mode = previewMode(field, formMode, parentMode);
        const path = pathPrefix ? `${pathPrefix}.${field.name}` : field.name;
        if (simPaths.has(path)) return null;

        const disabled = fieldDisabled(field, mode, programOriginCode);
        const label = String(field.alias || field.name);
        const required = !!field.required;
        const full = ['918OBJ', '918ARR_OBJ', '918TA'].includes(field.fieldtype);
        const width = full ? '1 / -1' : undefined;
        const vis = analysis.byPath[path];
        const visible = vis?.visible !== false;
        if (!visible && !showHidden) return null;
        const reason = vis ? visibilityReasonLabel(vis, index) : '';
        const ghost = !visible;

        const wrap = (node: ReactNode) => (
          <Tooltip key={path} title={reason} placement="left">
            <Box
              className={ghost ? 'preview-field-ghost' : undefined}
              sx={{ gridColumn: width }}
            >
              {node}
              {ghost && (
                <Typography variant="caption" color="warning.main" display="block" mt={0.5}>
                  {reason}
                </Typography>
              )}
            </Box>
          </Tooltip>
        );

        if (field.fieldtype === '918CKB' || field.fieldtype === '918BL') {
          return wrap(<PreviewCheckbox label={label} name={field.name} required={required} disabled={disabled} />);
        }
        if (field.fieldtype === '918RB') {
          return wrap(
            <FormControl sx={{ gridColumn: width }} disabled={disabled} className={ghost ? 'preview-field-ghost-inner' : undefined}>
              <Typography variant="body2" fontWeight={600}>
                {label}
                {required ? ' *' : ''}
              </Typography>
              <Typography variant="caption" color="text.secondary" className="mono" display="block" mb={0.5}>
                {field.name}
              </Typography>
              <RadioGroup row>
                {(field.list ?? []).map((option) => (
                  <FormControlLabel
                    key={String(option.id)}
                    value={String(option.id)}
                    control={<Radio size="small" />}
                    label={option.description}
                  />
                ))}
              </RadioGroup>
            </FormControl>,
          );
        }
        if (field.fieldtype === '918OBJ') {
          return (
            <Card
              key={path}
              variant="outlined"
              className={ghost ? 'preview-field-ghost' : undefined}
              sx={{ gridColumn: '1 / -1', p: 1.5, bgcolor: '#fbfcfa' }}
            >
              <Typography variant="subtitle2">{label}</Typography>
              <Typography variant="caption" color="text.secondary" className="mono">
                {field.name} · 918OBJ
              </Typography>
              <PreviewGrid
                fields={field.subFields ?? []}
                depth={depth + 1}
                formMode={formMode}
                parentMode={mode}
                pathPrefix={path}
                analysis={analysis}
                index={index}
                simPaths={simPaths}
                programOriginCode={programOriginCode}
                showHidden={showHidden}
                arrCounts={arrCounts}
                onArrAdd={onArrAdd}
                onArrRemove={onArrRemove}
              />
            </Card>
          );
        }
        if (field.fieldtype === '918ARR_OBJ') {
          const count = arrCounts[path] ?? 1;
          return (
            <Card
              key={path}
              variant="outlined"
              className={ghost ? 'preview-field-ghost' : undefined}
              sx={{ gridColumn: '1 / -1', p: 1.5, bgcolor: '#fbfcfa' }}
            >
              <Stack direction="row" justifyContent="space-between" alignItems="center" mb={1.5} flexWrap="wrap" gap={1}>
                <Box>
                  <Typography variant="subtitle2">{label}</Typography>
                  <Typography variant="caption" color="text.secondary" className="mono">
                    {field.name} · 918ARR_OBJ
                  </Typography>
                </Box>
                <Stack direction="row" gap={0.5}>
                  <Button size="small" startIcon={<AddRounded />} disabled={disabled} onClick={() => onArrAdd(path)}>
                    Adicionar item
                  </Button>
                  {count > 1 && (
                    <Button size="small" color="inherit" startIcon={<DeleteOutlineRounded />} onClick={() => onArrRemove(path)}>
                      Remover último
                    </Button>
                  )}
                </Stack>
              </Stack>
              {!field.subFields?.length ? (
                <Typography variant="caption" color="text.secondary">
                  Nenhum campo filho no schema.
                </Typography>
              ) : (
                Array.from({ length: count }, (_, itemIndex) => (
                  <Card key={`${path}-item-${itemIndex}`} variant="outlined" sx={{ p: 1.25, mb: 1, bgcolor: '#fff' }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" mb={1}>
                      Item #{itemIndex + 1}
                    </Typography>
                    <PreviewGrid
                      fields={field.subFields ?? []}
                      depth={depth + 1}
                      formMode={formMode}
                      parentMode={mode}
                      pathPrefix={path}
                      analysis={analysis}
                      index={index}
                      simPaths={simPaths}
                      programOriginCode={programOriginCode}
                      showHidden={showHidden}
                      arrCounts={arrCounts}
                      onArrAdd={onArrAdd}
                      onArrRemove={onArrRemove}
                    />
                  </Card>
                ))
              )}
            </Card>
          );
        }
        if (field.fieldtype === '918LKB') {
          const remote = fieldHasRemoteList(field);
          const nested = !!pathPrefix;
          const labelSibling = nested
            ? resolveNestedLookupDisplayLabelSibling(field, fields) ??
              fields.find((s) => s.name !== field.name && isNestedLookupDisplayLabelSibling(s))
            : undefined;
          return wrap(
            <FormControl fullWidth required={required} disabled={disabled}>
              <InputLabel>{label}</InputLabel>
              <Select label={label} defaultValue="" displayEmpty>
                <MenuItem value="">
                  <em>{remote ? '(combo remoto — mock)' : '(vazio)'}</em>
                </MenuItem>
                {(field.list ?? []).map((x) => (
                  <MenuItem key={String(x.id)} value={String(x.id)}>
                    {x.description}
                  </MenuItem>
                ))}
              </Select>
              <Stack direction="row" gap={0.5} mt={0.5} flexWrap="wrap">
                <Typography variant="caption" color="text.secondary" className="mono">
                  {field.name}
                </Typography>
                {remote && <Chip size="small" label="lookupQuery" variant="outlined" />}
                {nested && remote && (
                  <Chip size="small" label="persiste só id" color="default" variant="outlined" />
                )}
              </Stack>
              {nested && remote && (
                <FormHelperText>
                  Na gravação aninhada vai só o id. Para a grade do Admin Plus, o rótulo deve estar em um irmão 918TX
                  {labelSibling ? ` (${labelSibling.name})` : ' (irmão 918TX ou displayField)'} já salvo no documento.
                </FormHelperText>
              )}
            </FormControl>,
          );
        }
        if (field.fieldtype === '918IM') {
          return wrap(
            <Box>
              <Typography variant="body2" fontWeight={600}>
                {label}
                {required ? ' *' : ''}
              </Typography>
              <Typography variant="caption" className="mono" color="text.secondary">
                {field.name}
              </Typography>
              <Button size="small" disabled sx={{ mt: 1 }}>
                Enviar imagem (JPEG/JPG/BMP)
              </Button>
            </Box>,
          );
        }
        if (field.fieldtype === '918TA') {
          return wrap(<TextField fullWidth multiline minRows={3} label={label} required={required} disabled={disabled} />);
        }
        if (field.fieldtype === '918CALC') {
          return wrap(
            <TextField
              fullWidth
              label={`${label}${required ? ' *' : ''}`}
              required={required}
              disabled
              helperText={`${field.name} · calculado (somente leitura no Admin)`}
            />,
          );
        }
        const type = field.fieldtype === '918NR' ? 'number' : field.fieldtype === '918DT' ? 'date' : 'text';
        return wrap(
          <TextField
            fullWidth
            type={type}
            label={`${label}${required ? ' *' : ''}`}
            required={required}
            disabled={disabled}
            helperText={field.name !== label ? field.name : undefined}
            FormHelperTextProps={{ className: field.name !== label ? 'mono' : undefined }}
          />,
        );
      })}
    </Box>
  );
}

function SimControl({
  control,
  field,
  value,
  onChange,
}: {
  control: DependControlRef;
  field?: SchemaField;
  value: unknown;
  onChange: (path: string, value: SimulatedValues[string]) => void;
}) {
  const title = control.alias && control.alias !== control.name ? `${control.alias}` : control.name;
  const subtitle = (
    <Typography variant="caption" color="text.secondary" className="mono" display="block">
      {control.name} · {control.path}
    </Typography>
  );

  if (control.fieldtype === '918CKB' || control.fieldtype === '918BL') {
    return (
      <Box>
        <FormControlLabel
          control={
            <Checkbox
              checked={value === true || value === 'S' || value === 'true'}
              onChange={(e) => onChange(control.path, e.target.checked)}
            />
          }
          label={
            <Box>
              <Typography variant="body2">{title}</Typography>
              {subtitle}
            </Box>
          }
        />
      </Box>
    );
  }
  if (control.fieldtype === '918LKB' || control.fieldtype === '918RB') {
    return (
      <Box>
        <FormControl fullWidth size="small">
          <InputLabel>{title}</InputLabel>
          <Select
            label={title}
            value={value != null && value !== '' ? String(value) : ''}
            onChange={(e) => onChange(control.path, e.target.value)}
          >
            <MenuItem value="">(vazio)</MenuItem>
            {(field?.list ?? []).map((opt) => (
              <MenuItem key={String(opt.id)} value={String(opt.id)}>
                {opt.description}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
        {subtitle}
      </Box>
    );
  }
  return (
    <Box>
      <TextField
        size="small"
        fullWidth
        label={title}
        value={value != null ? String(value) : ''}
        onChange={(e) => onChange(control.path, e.target.value)}
      />
      {subtitle}
    </Box>
  );
}

type Props = {
  fields: SchemaField[];
  allFields?: SchemaField[];
  formMode: FormMode;
  tabCatalog?: PreviewTabOption[];
  activeTab?: string;
  onTabChange?: (code: string) => void;
  programCode?: string;
};

export function ConditionalPreview({
  fields,
  allFields,
  formMode,
  tabCatalog,
  activeTab,
  onTabChange,
  programCode,
}: Props) {
  const [simulated, setSimulated] = useState<SimulatedValues>({});
  const [showHidden, setShowHidden] = useState(false);
  const [programOriginCode, setProgramOriginCode] = useState('');
  const [arrCounts, setArrCounts] = useState<Record<string, number>>({});
  const [previewTab, setPreviewTab] = useState(activeTab ?? '__outside');

  useEffect(() => {
    if (activeTab) setPreviewTab(activeTab);
  }, [activeTab]);

  const sourceTree = allFields ?? fields;
  const fieldsForTab = useMemo(() => {
    if (!tabCatalog?.length) return fields;
    const tab = onTabChange ? (activeTab ?? previewTab) : previewTab;
    if (tab === '__outside') return sourceTree.filter((f) => !(f.tabs ?? []).length);
    if (tab === '__unmatched') return sourceTree.filter((f) => (f.tabs ?? []).length > 0 && !(f.tabs ?? []).some((c) => tabCatalog.some((t) => t.code === c)));
    return sourceTree.filter((f) => (f.tabs ?? []).includes(tab));
  }, [fields, sourceTree, tabCatalog, activeTab, previewTab, onTabChange]);

  const analysis = useMemo(
    () =>
      analyzeVisibility(fieldsForTab, {
        formMode,
        simulatedValues: simulated,
        programOriginCode: programOriginCode.trim() || undefined,
      }),
    [fieldsForTab, formMode, simulated, programOriginCode],
  );
  const controls = useMemo(() => collectDependencyControls(fieldsForTab), [fieldsForTab]);
  const simPaths = useMemo(() => new Set(controls.map((c) => c.path)), [controls]);
  const index = useMemo(() => buildFieldPathIndex(fieldsForTab), [fieldsForTab]);

  const groupedControls = useMemo(() => {
    const map = new Map<string, DependControlRef[]>();
    for (const c of controls) {
      const key = c.groupPath || '__root__';
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return [...map.entries()];
  }, [controls]);

  const updateSim = (path: string, value: SimulatedValues[string]) => {
    setSimulated((old) => ({ ...old, [path]: value }));
  };

  const onArrAdd = (path: string) => setArrCounts((old) => ({ ...old, [path]: (old[path] ?? 1) + 1 }));
  const onArrRemove = (path: string) => setArrCounts((old) => ({ ...old, [path]: Math.max(1, (old[path] ?? 1) - 1) }));

  const tabValue = onTabChange ? (activeTab ?? '__outside') : previewTab;
  const handleTab = (_: unknown, code: string) => {
    if (onTabChange) onTabChange(code);
    else setPreviewTab(code);
  };

  return (
    <Stack spacing={2}>
      {tabCatalog && tabCatalog.length > 0 && (
        <Tabs value={tabValue} onChange={handleTab} variant="scrollable" scrollButtons="auto" className="preview-tab-strip">
          {tabCatalog.map((tab) => (
            <Tab key={tab.code} value={tab.code} label={tab.label} />
          ))}
          <Tab value="__outside" label="Fora das abas" />
        </Tabs>
      )}

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }} flexWrap="wrap">
        <TextField
          size="small"
          label="Origem (programOriginCode)"
          placeholder="Simula hiddenIfOrigins / disableIfOrigins"
          value={programOriginCode}
          onChange={(e) => setProgramOriginCode(e.target.value)}
          sx={{ minWidth: 200, flex: 1 }}
        />
        <FormControlLabel
          control={<Switch checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />}
          label="Mostrar campos ocultos"
        />
      </Stack>

      {controls.length > 0 && (
        <Box className="preview-sim-panel" sx={{ p: 1.5, bgcolor: '#f4f6f4', borderRadius: 1 }}>
          <Typography variant="subtitle2" mb={1}>
            Simular condicionais
          </Typography>
          <Stack spacing={2}>
            {groupedControls.map(([key, items]) => (
              <Box key={key}>
                <Typography variant="caption" color="text.secondary" fontWeight={700} textTransform="uppercase" display="block" mb={0.75}>
                  {items[0]?.groupLabel ?? 'Formulário'}
                </Typography>
                <Stack spacing={1.25}>{items.map((c) => (
                    <SimControl
                      key={c.path}
                      control={c}
                      field={index.byPath.get(c.path)}
                      value={simulated[c.path]}
                      onChange={updateSim}
                    />
                  ))}</Stack>
              </Box>
            ))}
          </Stack>
          <FormHelperText sx={{ mt: 1 }}>
            Controles deste painel não repetem na grade abaixo. Ajuste para ver dependsFrom e interruptores enabled*. No Admin
            Plus, valide o mesmo programa{programCode ? ` (${programCode})` : ''} na modal real quando a fidelidade da prévia
            não for suficiente.
          </FormHelperText>
        </Box>
      )}

      <Box className="preview-grid preview-grid--form">
        <PreviewGrid
          fields={fieldsForTab}
          formMode={formMode}
          analysis={analysis}
          index={index}
          depth={0}
          simPaths={simPaths}
          programOriginCode={programOriginCode.trim()}
          showHidden={showHidden}
          arrCounts={arrCounts}
          onArrAdd={onArrAdd}
          onArrRemove={onArrRemove}
        />
      </Box>
    </Stack>
  );
}