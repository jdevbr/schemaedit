import { useEffect, useState } from 'react';
import { Box, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import { schemaRail, schemaRailAncestors, type EditorContext, type SchemaRailNode } from '@schema/shared';

type Props = {
  contexts: EditorContext[];
  selectedId?: string;
  onSelect: (context: EditorContext) => void;
};

export function ContextRail({ contexts, selectedId, onSelect }: Props) {
  const nodes = schemaRail(contexts);
  const byId = new Map(contexts.map((item) => [item.id, item]));
  const signature = contexts.map((item) => item.id).join('|');
  const [open, setOpen] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    if (!selectedId) return;
    const ancestors = schemaRailAncestors(schemaRail(contexts), selectedId);
    setOpen((current) => {
      let changed = false;
      const next = new Set(current);
      for (const id of ancestors) {
        if (!next.has(id)) {
          next.add(id);
          changed = true;
        }
      }
      return changed ? next : current;
    });
  }, [selectedId, signature, contexts]);

  const toggle = (id: string) => setOpen((current) => {
    const next = new Set(current);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });

  return (
    <Stack spacing={0.25} sx={{ px: 1, py: 1, maxHeight: 320, overflow: 'auto' }}>
      <RailNodes nodes={nodes} depth={0} selectedId={selectedId} open={open} byId={byId} onToggle={toggle} onSelect={onSelect} />
    </Stack>
  );
}

function RailNodes({ nodes, depth, selectedId, open, byId, onToggle, onSelect }: {
  nodes: SchemaRailNode[];
  depth: number;
  selectedId?: string;
  open: Set<string>;
  byId: Map<string, EditorContext>;
  onToggle: (id: string) => void;
  onSelect: (context: EditorContext) => void;
}) {
  return <>{nodes.map((node) => {
    const context = node.contextId ? byId.get(node.contextId) : undefined;
    const expanded = open.has(node.id);
    const selected = !!context && context.id === selectedId;
    const tip = context
      ? <Stack spacing={0.25}><Box>{context.label}</Box><Box>{context.path}</Box>{context.hint ? <Box>{`customHandler ${context.hint}`}</Box> : null}</Stack>
      : <Box>{node.note ? `${node.keyLabel} · ${node.note}` : node.keyLabel}</Box>;
    return <Box key={node.id}>
      <Tooltip title={tip} placement="right">
        <Box
          sx={{ display: 'flex', alignItems: 'center', gap: 0.5, borderRadius: 1, cursor: 'pointer', pl: 0.5 + depth * 1.4, minHeight: 36, py: 0.25, bgcolor: selected ? '#e5f0ed' : 'transparent', color: selected ? '#104a50' : 'inherit', '&:hover': { bgcolor: selected ? '#e5f0ed' : '#f1f6f3' } }}
          onClick={() => context ? onSelect(context) : onToggle(node.id)}
        >
          {node.children.length
            ? <IconButton size="small" aria-label={expanded ? 'Recuar' : 'Expandir'} onClick={(event) => { event.stopPropagation(); onToggle(node.id); }}><Box component={expanded ? ExpandMoreRounded : ChevronRightRounded} sx={{ fontSize: 18 }} /></IconButton>
            : <Box width={28} />}
          <Box minWidth={0} flex={1}>
            <Typography variant="body2" className="mono" noWrap>{node.keyLabel}</Typography>
            {node.note && <Typography variant="caption" color="text.secondary" noWrap>{node.note}</Typography>}
          </Box>
        </Box>
      </Tooltip>
      {expanded && node.children.length > 0 && <RailNodes nodes={node.children} depth={depth + 1} selectedId={selectedId} open={open} byId={byId} onToggle={onToggle} onSelect={onSelect} />}
    </Box>;
  })}</>;
}
