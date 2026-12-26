import React from 'react';
import ReactDOM from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import App from './App.jsx';
import { RadarProvider } from './store/radarContext.jsx';
import { AuthProvider } from './store/authContext.jsx';
import { NotificationProvider } from './store/notificationContext.jsx';
import { CurrencyProvider } from './store/currencyContext.jsx';
import { ThemeProvider } from './utils/theme.jsx';
import { applyPerfClass, isLiteMode, subscribeLongFrames } from './lib/perf.js';

import './styles/tokens.css';
import './styles/base.css';
import './styles/type.css';
import './styles/layout.css';

applyPerfClass();
subscribeLongFrames();

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <MotionConfig reducedMotion={isLiteMode() ? 'always' : 'user'}>
      <ThemeProvider>
        <AuthProvider>
          <CurrencyProvider>
            <NotificationProvider>
              <RadarProvider>
                <App />
              </RadarProvider>
            </NotificationProvider>
          </CurrencyProvider>
        </AuthProvider>
      </ThemeProvider>
    </MotionConfig>
  </React.StrictMode>
);
