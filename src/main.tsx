import { SplashScreen } from '@capacitor/splash-screen';
import { defineCustomElements as definePwaElements } from '@ionic/pwa-elements/loader';
import React from 'react';
import ReactDOM from 'react-dom/client';

import App from './App';

// Gives Capacitor Camera a camera view in the browser, where there is no native camera screen
definePwaElements(window);

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
SplashScreen.hide();
