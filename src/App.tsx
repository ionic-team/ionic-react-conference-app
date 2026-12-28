/* Core CSS required for Ionic components to work properly */
import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/**
 * Ionic Dark Mode
 * -----------------------------------------------------
 * For more info, please see:
 * https://ionicframework.com/docs/theming/dark-mode
 */

// import '@ionic/react/css/palettes/dark.always.css';
// import '@ionic/react/css/palettes/dark.system.css';
import '@ionic/react/css/palettes/dark.class.css';

/* Theme variables */
import './theme/variables.css';

/* Leaflet CSS */
import 'leaflet/dist/leaflet.css';

/* Global styles */
import './App.scss';

import { IonApp, IonRouterOutlet, IonSplitPane, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import React, { useEffect, useLayoutEffect } from 'react';
import { Navigate, Route } from 'react-router-dom';

import HomeOrTutorial from './components/HomeOrTutorial';
import Menu from './components/Menu';
import RedirectToLogin from './components/RedirectToLogin';
import RequireLogin from './components/RequireLogin';
import { AppContextProvider } from './data/AppContextProvider';
import { LeaveGuardProvider } from './data/LeaveGuardProvider';
import { connect } from './data/connect';
import { loadConfData } from './data/sessions/sessions.actions';
import { loadSettings } from './data/settings/settings.actions';
import type { Appearance } from './data/settings/settings.state';
import { logout, loadUserData } from './data/user/user.actions';
import type { Schedule } from './models/Schedule';
import Account from './pages/Account';
import MainTabs from './pages/MainTabs';
import Settings from './pages/Settings';
import Signin from './pages/Signin';
import Signup from './pages/Signup';
import Support from './pages/Support';
import Tutorial from './pages/Tutorial';
import { revealFocusedField } from './util/revealFocusedField';
import { useSystemDarkMode } from './util/useSystemDarkMode';

setupIonicReact();

const App: React.FC = () => {
  return (
    <AppContextProvider>
      <LeaveGuardProvider>
        <IonicAppConnected />
      </LeaveGuardProvider>
    </AppContextProvider>
  );
};

interface StateProps {
  appearance: Appearance;
  schedule: Schedule[];
}

interface DispatchProps {
  loadConfData: typeof loadConfData;
  loadUserData: typeof loadUserData;
  loadSettings: typeof loadSettings;
  logout: typeof logout;
}

interface IonicAppProps extends StateProps, DispatchProps {}

const IonicApp: React.FC<IonicAppProps> = ({
  appearance,
  schedule,
  logout,
  loadConfData,
  loadUserData,
  loadSettings,
}) => {
  const systemDarkMode = useSystemDarkMode();
  const darkMode = appearance === 'dark' || (appearance === 'system' && systemDarkMode);

  useLayoutEffect(() => {
    document.documentElement.classList.toggle('ion-palette-dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    loadUserData();
    loadSettings();
    loadConfData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // The keyboard opening, or switching to a taller one for a password, resizes the app
  useEffect(() => {
    window.addEventListener('ionKeyboardDidShow', revealFocusedField);
    window.addEventListener('resize', revealFocusedField);
    return () => {
      window.removeEventListener('ionKeyboardDidShow', revealFocusedField);
      window.removeEventListener('resize', revealFocusedField);
    };
  }, []);

  return schedule.length === 0 ? (
    <div></div>
  ) : (
    <IonApp>
      <IonReactRouter>
        <IonSplitPane contentId="main">
          <Menu />
          <IonRouterOutlet id="main">
            {/*
                The /tabs/* route keeps the tabs state intact,
                which makes transitions between tabs and non tab pages smooth
                */}
            <Route path="/tabs/*" element={<MainTabs />} />
            <Route
              path="/account"
              element={
                <RequireLogin>
                  <Account />
                </RequireLogin>
              }
            />
            <Route path="/signin" element={<Signin />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/support" element={<Support />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/tutorial" element={<Tutorial />} />
            <Route path="/logout" element={<RedirectToLogin logout={logout} />} />
            <Route path="/" element={<HomeOrTutorial />} />
            {/* An unknown address opens the schedule instead of an empty page */}
            <Route path="*" element={<Navigate to="/tabs/schedule" replace />} />
          </IonRouterOutlet>
        </IonSplitPane>
      </IonReactRouter>
    </IonApp>
  );
};

export default App;

const IonicAppConnected = connect<{}, StateProps, DispatchProps>({
  mapStateToProps: (state) => ({
    appearance: state.settings.appearance,
    schedule: state.data.schedule,
  }),
  mapDispatchToProps: {
    loadConfData,
    loadUserData,
    loadSettings,
    logout,
  },
  component: IonicApp,
});
