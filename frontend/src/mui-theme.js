import { createTheme } from '@mui/material/styles';

const theme = createTheme({
  palette: {
    primary: {
      main: '#3b82f6',
      dark: '#2563eb',
      light: '#60a5fa',
    },
    secondary: {
      main: '#64748b',
      dark: '#475569',
      light: '#94a3b8',
    },
    success: {
      main: '#10b981',
      dark: '#059669',
      light: '#34d399',
    },
    warning: {
      main: '#f59e0b',
      dark: '#d97706',
      light: '#fbbf24',
    },
    error: {
      main: '#ef4444',
      dark: '#dc2626',
      light: '#f87171',
    },
    info: {
      main: '#06b6d4',
      dark: '#0891b2',
      light: '#22d3ee',
    },
    text: {
      primary: '#111827',
      secondary: '#4b5563',
      disabled: '#6b7280',
    },
    background: {
      default: '#ffffff',
      paper: '#f3f4f6',
    },
  },
  typography: {
    fontFamily: '' // You can define your font family here if you have one
  },
  spacing: 8, // Default spacing unit (e.g., 8px)
  // You can also define component specific overrides here
  components: {
    // Example: MuiButton: {
    //   styleOverrides: {
    //     root: {
    //       borderRadius: '8px',
    //     },
    //   },
    // },
  },
});

export default theme;
