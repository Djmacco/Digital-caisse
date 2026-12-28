import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';
document.body.classList.add('desktop-app');
createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>);
