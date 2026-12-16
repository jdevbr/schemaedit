import { Tab, Tabs } from '@mui/material';
import type { ActionTabCatalogEntry } from './domain/action-form-tabs';
import { ACTION_TAB_OUTSIDE, ACTION_TAB_UNMATCHED, actionTabStripValue } from './domain/action-form-tabs';

type Props = {
  catalog: ActionTabCatalogEntry[];
  value: string;
  onChange: (slice: string) => void;
  unmatchedCount?: number;
  className?: string;
  orientation?: 'horizontal' | 'vertical';
};

export function ActionFormTabStrip({
  catalog,
  value,
  onChange,
  unmatchedCount = 0,
  className = 'tab-strip',
  orientation = 'horizontal',
}: Props) {
  if (!catalog.length && unmatchedCount === 0) return null;

  const tabValue = actionTabStripValue(value, catalog);

  return (
    <Tabs
      value={tabValue}
      onChange={(_, next) => onChange(String(next))}
      variant="scrollable"
      scrollButtons="auto"
      className={className}
      orientation={orientation}
      sx={orientation === 'vertical' ? { borderRight: 1, borderColor: 'divider', minWidth: 160 } : undefined}
    >
      {catalog.map((tab) => (
        <Tab key={tab.code} value={tab.code} label={tab.label} />
      ))}
      {(catalog.length > 0 || unmatchedCount > 0) && (
        <Tab value={ACTION_TAB_OUTSIDE} label={catalog.length ? 'Fora das abas' : 'Formulário'} />
      )}
      {unmatchedCount > 0 && <Tab value={ACTION_TAB_UNMATCHED} label="Invisíveis na modal" />}
    </Tabs>
  );
}