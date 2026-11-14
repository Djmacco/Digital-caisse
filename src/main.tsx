import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import MobileViewer from './MobileViewer';
import './styles.css';

const Root=window.location.pathname.startsWith('/mobile')?MobileViewer:App;
createRoot(document.getElementById('root')!).render(<React.StrictMode><Root /></React.StrictMode>);
