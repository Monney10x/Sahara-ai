import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Silence benign WebSocket connection errors and third-party extension injection errors
if (typeof window !== 'undefined') {
  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const message = (typeof reason === 'object' && reason !== null) ? (reason.message || '') : String(reason || '');
    const stack = (typeof reason === 'object' && reason !== null) ? (reason.stack || '') : '';
    if (
      message.includes('WebSocket') || 
      message.includes('websocket') || 
      message.includes('redefine property: ethereum') ||
      message.includes('Cannot redefine property') ||
      message.includes('Failed to fetch') ||
      stack.includes('chrome-extension://') ||
      stack.includes('moz-extension://')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      console.warn('Silenced benign extension / network error:', message);
    }
  });

  window.addEventListener('error', (event) => {
    const message = event.message || '';
    const filename = event.filename || '';
    if (
      message.includes('WebSocket') || 
      message.includes('websocket') ||
      message.includes('redefine property: ethereum') ||
      message.includes('Cannot redefine property') ||
      message.includes('Failed to fetch') ||
      filename.includes('chrome-extension://') ||
      filename.includes('moz-extension://')
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      console.warn('Silenced benign extension / network error:', message);
    }
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
