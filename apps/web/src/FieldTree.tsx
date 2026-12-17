import { useState } from 'react';
import { Avatar, Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import AddRounded from '@mui/icons-material/AddRounded';
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded';
import DeleteOutlineRounded from '@mui/icons-material/DeleteOutlineRounded';
import ExpandMoreRounded from '@mui/icons-material/ExpandMoreRounded';
import SettingsEthernetRounded from '@mui/icons-material/SettingsEthernetRounded';
import SwapHorizRounded from '@mui/icons-material/SwapHorizRounded';
import UndoRounded from '@mui/icons-material/UndoRounded';
import type { SchemaField } from '@schema/shared';
import { TYPE_ICONS } from './domain/field-catalog';

type Props = {
  fields: SchemaField[];
  prefix?: string;
  selected: string | null;
  onSelect: (path: string) => void;
  expanded: Set<string>;
  onToggle: (path: string) => void;
  depth?: number;
  onMove?: (from: string, to: string) => void;
  onEdit?: (path: string) => void;
  onDelete?: (path: string, field: SchemaField) => void;
  onAdd?: (path: string) => void;
  onMoveToTab?: (path: string, field: SchemaField) => void;
  moveToTabAtRootOnly?: boolean;
  moveToTabDisabled?: (path: string, field: SchemaField) => boolean;
  moveToTabTooltip?: string;
  onMoveToOutside?: (path: string, field: SchemaField) => void;
  moveToOutsideAtRootOnly?: boolean;
  moveToOutsideTooltip?: string;
  emptyMessage?: string;
  /** Chip “Grade” quando grid=true (contexto listagem). */
  showListColumnBadges?: boolean;
};

export function FieldTree({
  fields,
  prefix = '',
  selected,
  onSelect,
  expanded,
  onToggle,
  depth = 0,
  onMove,
  onEdit,
  onDelete,
  onAdd,
  onMoveToTab,
  moveToTabAtRootOnly = true,
  moveToTabDisabled,
  moveToTabTooltip = 'Mover para a aba selecionada',
  onMoveToOutside,
  moveToOutsideAtRootOnly = true,
  moveToOutsideTooltip = 'Voltar para Fora das abas',
  emptyMessage = 'Ainda não há campos nesta aba.',
  showListColumnBadges = false,
}: Props) {
  const [dragPath, setDragPath] = useState<string | null>(null);
  return <Stack spacing={.5}>{fields.map((field) => {
    const path = prefix ? `${prefix}.${field.name}` : field.name;
    const isContainer = ['918OBJ', '918ARR_OBJ'].includes(field.fieldtype);
    const open = expanded.has(path);
    const hasEnabled = field.fieldtype === '918OBJ' && field.subFields?.some((child) => child.name.toLowerCase().startsWith('enabled'));
    return <Box key={path}>
      <Box className={`tree-row ${selected === path ? 'selected' : ''}`} sx={{ pl: 1.15 + depth * 1.25 }} draggable={!!onMove} onDragStart={onMove ? (event) => { event.dataTransfer.effectAllowed = 'move'; setDragPath(path); event.dataTransfer.setData('text/plain', path); } : undefined} onDragEnd={() => setDragPath(null)} onDragOver={onMove ? (event) => { if (dragPath && dragPath !== path) { event.preventDefault(); event.dataTransfer.dropEffect = 'move'; } } : undefined} onDrop={onMove ? (event) => { event.preventDefault(); const source = event.dataTransfer.getData('text/plain') || dragPath; if (source && source !== path) onMove(source, path); setDragPath(null); } : undefined} onClick={() => onSelect(path)}>
        {isContainer ? <IconButton size="small" aria-label={open ? 'Recuar' : 'Expandir'} onClick={(event) => { event.stopPropagation(); onToggle(path); }}><Box component={open ? ExpandMoreRounded : ChevronRightRounded} sx={{ fontSize: 18 }} /></IconButton> : <Box width={28} />}
        <Avatar variant="rounded" className="type-mini">{TYPE_ICONS[field.fieldtype] ?? '?'}</Avatar>
        <Box minWidth={0} flex={1}><Typography variant="body2" fontWeight={650} noWrap>{field.alias || field.name}</Typography><Typography variant="caption" color="text.secondary" className="mono" noWrap>{field.name}</Typography></Box>
        {showListColumnBadges && !!field.grid && (
          <Tooltip title="Coluna na grade do Admin Plus (grid)">
            <Chip size="small" color="primary" variant="outlined" label="Grade" className="count-chip" />
          </Tooltip>
        )}
        {hasEnabled && <Tooltip title="Este grupo usa um interruptor enabled"><Chip size="small" label="Ativo" className="count-chip" /></Tooltip>}
        {isContainer && <Chip size="small" variant="outlined" label={field.subFields?.length ?? 0} className="count-chip" />}
        {onMoveToTab && (!moveToTabAtRootOnly || depth === 0) && (
          <Tooltip title={moveToTabTooltip}>
            <span>
              <IconButton
                size="small"
                color="primary"
                disabled={moveToTabDisabled?.(path, field) ?? false}
                onClick={(event) => {
                  event.stopPropagation();
                  onMoveToTab(path, field);
                }}
              >
                <SwapHorizRounded fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        )}
        {onMoveToOutside && (!moveToOutsideAtRootOnly || depth === 0) && (
          <Tooltip title={moveToOutsideTooltip}>
            <span>
              <IconButton
                size="small"
                color="secondary"
                onClick={(event) => {
                  event.stopPropagation();
                  onMoveToOutside(path, field);
                }}
              >
                <UndoRounded fontSize="small" />
              </IconButton>
            </span>
          </Tooltip>
        )}
        {onEdit && <Tooltip title="Editar"><IconButton size="small" onClick={(event) => { event.stopPropagation(); onEdit(path); }}><SettingsEthernetRounded fontSize="small" /></IconButton></Tooltip>}
        {onAdd && isContainer && <Tooltip title="Adicionar filho"><IconButton size="small" onClick={(event) => { event.stopPropagation(); onAdd(path); }}><AddRounded fontSize="small" /></IconButton></Tooltip>}
        {onDelete && <Tooltip title="Excluir"><IconButton size="small" color="error" onClick={(event) => { event.stopPropagation(); onDelete(path, field); }}><DeleteOutlineRounded fontSize="small" /></IconButton></Tooltip>}
      </Box>
      {isContainer && open && <Box className="tree-children">{field.subFields?.length ? <FieldTree fields={field.subFields} prefix={path} selected={selected} onSelect={onSelect} expanded={expanded} onToggle={onToggle} depth={depth + 1} onMove={onMove} onEdit={onEdit} onDelete={onDelete} onAdd={onAdd} onMoveToTab={onMoveToTab} moveToTabAtRootOnly={moveToTabAtRootOnly} moveToTabDisabled={moveToTabDisabled} moveToTabTooltip={moveToTabTooltip} onMoveToOutside={onMoveToOutside} moveToOutsideAtRootOnly={moveToOutsideAtRootOnly} moveToOutsideTooltip={moveToOutsideTooltip} emptyMessage={emptyMessage} showListColumnBadges={showListColumnBadges} /> : <Typography variant="caption" color="text.secondary" sx={{ pl: 3, py: 1, display: 'block' }}>Sem campos filhos</Typography>}</Box>}
    </Box>;
  })}{depth === 0 && !fields.length && <Typography variant="body2" color="text.secondary" p={2}>{emptyMessage}</Typography>}</Stack>;
}
