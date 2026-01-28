import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { MantineProvider, createTheme } from '@mantine/core';
import { GoogleOAuthProvider } from '@react-oauth/google';
import '@mantine/core/styles.css';
import { ThemeProvider } from '@mui/material/styles';
import theme from './mui-theme';
import './index.css'
import App from './App.jsx'

const mantineTheme = createTheme({
  /** Put your mantine theme override here */
});

// Replace with your actual Google Client ID
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <MantineProvider theme={mantineTheme}>
        <ThemeProvider theme={theme}>
          <App />
        </ThemeProvider>
      </MantineProvider>
    </GoogleOAuthProvider>
  </StrictMode>,
)
