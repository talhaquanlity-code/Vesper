import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { RadarProvider } from './store/radarContext.jsx';
import { CurrencyProvider } from './store/currencyContext.jsx';

import './styles/tokens.css';
import './styles/base.css';
import './styles/type.css';
import './styles/layout.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <CurrencyProvider>
      <RadarProvider>
        <App />
      </RadarProvider>
    </CurrencyProvider>
  </React.StrictMode>
);
