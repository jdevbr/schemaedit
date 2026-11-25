import { Box, Divider, Drawer, List, ListItemButton, ListItemText, Stack, Typography } from '@mui/material';
import { useState } from 'react';
import { DOC_SECTIONS, type DocSection } from './docs-content';

type Props = {
  open: boolean;
  onClose: () => void;
  initialSection?: string;
};

function SectionBody({ section }: { section: DocSection }) {
  return (
    <Box sx={{ whiteSpace: 'pre-wrap' }}>
      {section.body.split('\n').map((line, i) => (
        <Typography key={i} variant="body2" paragraph={!!line} sx={{ mb: line ? 1 : 0 }}>
          {line}
        </Typography>
      ))}
    </Box>
  );
}

export function DocsDrawer({ open, onClose, initialSection }: Props) {
  const [active, setActive] = useState(initialSection ?? 'dependsFrom');
  const section = DOC_SECTIONS.find((s) => s.id === active) ?? DOC_SECTIONS[0];

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 420 }, maxWidth: '100vw' } }}
    >
      <Stack sx={{ height: '100%' }}>
        <Box p={2}>
          <Typography variant="subtitle1" fontWeight={750}>
            Ajuda · condicionais
          </Typography>
          <Typography variant="caption" color="text.secondary">
            Comportamento alinhado ao Admin Plus (dynamic-form).
          </Typography>
        </Box>
        <Divider />
        <Stack direction="row" sx={{ flex: 1, minHeight: 0 }}>
          <List dense sx={{ width: 160, borderRight: 1, borderColor: 'divider', overflow: 'auto' }}>
            {DOC_SECTIONS.map((s) => (
              <ListItemButton key={s.id} selected={s.id === active} onClick={() => setActive(s.id)}>
                <ListItemText primary={s.title} primaryTypographyProps={{ variant: 'body2' }} />
              </ListItemButton>
            ))}
          </List>
          <Box sx={{ flex: 1, overflow: 'auto', p: 2 }}>
            <Typography variant="h6" mb={1.5}>
              {section.title}
            </Typography>
            <SectionBody section={section} />
          </Box>
        </Stack>
      </Stack>
    </Drawer>
  );
}