import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { CssBaseline, ThemeProvider, createTheme } from '@mui/material';
import App from './App';
import './styles.css';

const theme = createTheme({
  palette: {
    mode: 'light', primary: { main: '#14525a', dark: '#0d3b41', light: '#d8ece9' },
    secondary: { main: '#d48b45' }, background: { default: '#f4f6f3', paper: '#ffffff' },
    success: { main: '#2e7d63' }, warning: { main: '#a66a16' }, error: { main: '#b5473b' },
  },
  shape: { borderRadius: 12 },
  typography: { fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', h4: { fontWeight: 750, letterSpacing: '-.035em' }, h5: { fontWeight: 720, letterSpacing: '-.025em' }, h6: { fontWeight: 700 }, button: { textTransform: 'none', fontWeight: 650 }, body2: { lineHeight: 1.55 } },
  components: { MuiButton: { defaultProps: { disableElevation: true } }, MuiPaper: { styleOverrides: { root: { backgroundImage: 'none' } } } },
});

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><ThemeProvider theme={theme}><CssBaseline /><BrowserRouter><App /></BrowserRouter></ThemeProvider></React.StrictMode>);
