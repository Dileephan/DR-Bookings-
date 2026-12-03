import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './styles/index.css';

// Google Maps Platform runtime quota & auth-failure defense
window.gm_authFailure = () => {
  window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { reason: 'gm_authFailure' } }));
};

const origConsoleError = console.error.bind(console);
console.error = (...args) => {
  const joined = args.map((a) => String(a ?? '')).join(' ');
  if (
    joined.includes('OverQuotaMapError') ||
    joined.includes('QuotaExceededError') ||
    joined.includes('OVER_QUERY_LIMIT') ||
    joined.includes('RESOURCE_EXHAUSTED')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: { reason: joined } }));
  }
  origConsoleError(...args);
};

createRoot(document.getElementById('root')).render(<App />);
