import React from 'react';
import { createRoot } from 'react-dom/client';
import App from '@digi-caisse/App';
import '@digi-caisse/styles.css';
import './web.css';

document.body.classList.add('pwa-app', 'desktop-app');
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/sw.js').catch(() => undefined); }, { once: true });
}
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
