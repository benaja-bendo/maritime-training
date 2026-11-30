import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { initBranding } from '@/lib/branding';
import './index.css';

// Logo et icône d'onglet choisis dans l'admin (lus une fois par visite).
initBranding();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
