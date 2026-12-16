import { useEffect, useMemo, useState } from 'react';
import { json } from '@codemirror/lang-json';
import CodeMirror from '@uiw/react-codemirror';
import { Alert, Box, Button, Stack, Typography } from '@mui/material';
import type { ProgramDocument } from '@schema/shared';

const extensions = [json()];

type Props = {
  doc: ProgramDocument;
  actionIndex: number;
  onApply: (next: ProgramDocument) => void;
};

export function ActionShellPanel({ doc, actionIndex, onApply }: Props) {
  const action = doc.actions?.[actionIndex] as Record<string, unknown> | undefined;
  const shell = useMemo(() => {
    if (!action) return {};
    const { formFields: _f, actions: _a, ...rest } = action;
    return {
      labels: rest.labels ?? [],
      tabs: rest.tabs ?? [],
      confirmationMessage: rest.confirmationMessage ?? '',
      customHandler: rest.customHandler ?? '',
      preValidations: rest.preValidations ?? [],
      fieldGroups: rest.fieldGroups ?? [],
      payload: rest.payload ?? {},
    };
  }, [action]);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [appliedMsg, setAppliedMsg] = useState('');
  useEffect(() => {
    setText(JSON.stringify(shell, null, 2));
    setError('');
    setAppliedMsg('');
  }, [shell, actionIndex]);

  const apply = () => {
    try {
      const parsed = JSON.parse(text) as Record<string, unknown>;
      if (!action) return;
      const next = structuredClone(doc);
      const row = next.actions?.[actionIndex] as Record<string, unknown>;
      if (!row) return;
      if ('labels' in parsed) row.labels = parsed.labels;
      if ('tabs' in parsed) row.tabs = parsed.tabs;
      if ('confirmationMessage' in parsed) row.confirmationMessage = parsed.confirmationMessage;
      if ('customHandler' in parsed) row.customHandler = parsed.customHandler;
      if ('preValidations' in parsed) row.preValidations = parsed.preValidations;
      if ('fieldGroups' in parsed) row.fieldGroups = parsed.fieldGroups;
      if ('payload' in parsed) row.payload = parsed.payload;
      onApply(next);
      setError('');
      setAppliedMsg('Shell aplicado no rascunho. Use Salvar para persistir no Mongo.');
    } catch {
      setError('JSON inválido.');
    }
  };

  if (!action) return null;

  return (
    <Box p={2}>
      <Typography variant="subtitle2" gutterBottom>
        Shell da ação (payload, validações)
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block" mb={1}>
        Metadados fora de <span className="mono">formFields</span>: abas do modal (<span className="mono">tabs</span>
        ), rótulos da ação, confirmação de exclusão, handlers e payload.
      </Typography>
      {appliedMsg && (
        <Alert severity="success" variant="outlined" sx={{ mb: 1 }}>
          {appliedMsg}
        </Alert>
      )}
      <Box className="schema-json">
        <CodeMirror
          value={text}
          height="240px"
          theme="light"
          extensions={extensions}
          onChange={(v) => {
            setText(v);
            setError('');
          }}
        />
      </Box>
      {error && (
        <Alert severity="error" sx={{ mt: 1 }}>
          {error}
        </Alert>
      )}
      <Stack direction="row" gap={1} mt={1}>
        <Button variant="contained" size="small" onClick={apply}>
          Aplicar shell no rascunho
        </Button>
      </Stack>
    </Box>
  );
}