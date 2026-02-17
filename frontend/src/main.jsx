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

console.log('--- Environment Variables Debug ---');
console.log('VITE_GOOGLE_CLIENT_ID:', GOOGLE_CLIENT_ID);
console.log('VITE_API_BASE_URL:', import.meta.env.VITE_API_BASE_URL);
console.log('MODE:', import.meta.env.MODE);
console.log('-----------------------------------');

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
