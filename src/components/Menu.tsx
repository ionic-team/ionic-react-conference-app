import {
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenu,
  IonMenuToggle,
  IonRadio,
  IonRadioGroup,
  useIonRouter,
} from '@ionic/react';
import {
  calendarOutline,
  contrastOutline,
  hammer,
  help,
  informationCircleOutline,
  logIn,
  logOut,
  mapOutline,
  moonOutline,
  peopleOutline,
  person,
  personAdd,
  sunnyOutline,
} from 'ionicons/icons';
import React from 'react';
import { useLocation } from 'react-router-dom';

import { useLeaveGuard } from '../data/LeaveGuardContext';
import { connect } from '../data/connect';
import { setAppearance, setIsLoggedIn, setUsername } from '../data/user/user.actions';
import type { Appearance } from '../data/user/user.state';

import './Menu.css';

const routes = {
  appPages: [
    { title: 'Schedule', path: '/tabs/schedule', icon: calendarOutline },
    { title: 'Speakers', path: '/tabs/speakers', icon: peopleOutline },
    { title: 'Map', path: '/tabs/map', icon: mapOutline },
    { title: 'About', path: '/tabs/about', icon: informationCircleOutline },
  ],
  loggedInPages: [
    { title: 'Account', path: '/account', icon: person },
    { title: 'Support', path: '/support', icon: help },
    { title: 'Logout', path: '/logout', icon: logOut },
  ],
  loggedOutPages: [
    { title: 'Login', path: '/login', icon: logIn },
    { title: 'Support', path: '/support', icon: help },
    { title: 'Signup', path: '/signup', icon: personAdd },
  ],
};

const appearances: { value: Appearance; label: string; icon: string }[] = [
  { value: 'system', label: 'System', icon: contrastOutline },
  { value: 'light', label: 'Light', icon: sunnyOutline },
  { value: 'dark', label: 'Dark', icon: moonOutline },
];

interface Pages {
  title: string;
  path: string;
  icon: string;
  routerDirection?: string;
}
interface StateProps {
  appearance: Appearance;
  isAuthenticated: boolean;
  menuEnabled: boolean;
}

interface DispatchProps {
  setAppearance: typeof setAppearance;
  setIsLoggedIn: typeof setIsLoggedIn;
  setUsername: typeof setUsername;
}

interface MenuProps extends StateProps, DispatchProps {}

const Menu: React.FC<MenuProps> = ({
  appearance,
  isAuthenticated,
  setAppearance,
  setIsLoggedIn,
  setUsername,
  menuEnabled,
}) => {
  const location = useLocation();
  const router = useIonRouter();
  const { requestLeave } = useLeaveGuard();

  // Log out here and go straight to the schedule. Going through the /logout route would leave the current page
  // showing, since that route has no page for Ionic to transition to.
  const logout = () => {
    setIsLoggedIn(false);
    setUsername(undefined);
    router.push('/tabs/schedule', 'none');
  };

  function renderlistItems(list: Pages[]) {
    return list
      .filter((route) => !!route.path)
      .map((p) => (
        <IonMenuToggle key={p.title} auto-hide="false">
          <IonItem
            detail={false}
            routerLink={p.path}
            routerDirection="none"
            onClick={(e) => {
              // Let the page that is showing ask before it is left, unless this item opens that same page.
              if (location.pathname !== p.path) {
                e.preventDefault();
                requestLeave(() => (p.path === '/logout' ? logout() : router.push(p.path, 'none')));
              }
            }}
            className={location.pathname.startsWith(p.path) ? 'selected' : undefined}
          >
            <IonIcon slot="start" icon={p.icon} />
            <IonLabel>{p.title}</IonLabel>
          </IonItem>
        </IonMenuToggle>
      ));
  }

  return (
    <IonMenu type="overlay" disabled={!menuEnabled} contentId="main">
      <IonContent forceOverscroll={false}>
        <IonList lines="none">
          <IonListHeader>Conference</IonListHeader>
          {renderlistItems(routes.appPages)}
        </IonList>
        <IonList lines="none">
          <IonListHeader>Account</IonListHeader>
          {isAuthenticated ? renderlistItems(routes.loggedInPages) : renderlistItems(routes.loggedOutPages)}
        </IonList>
        <IonList className="appearance-list" lines="none">
          <IonListHeader id="appearance-header">Appearance</IonListHeader>
          <IonRadioGroup
            aria-labelledby="appearance-header"
            value={appearance}
            onIonChange={(e) => setAppearance(e.detail.value)}
          >
            {appearances.map((choice) => (
              <IonItem key={choice.value}>
                <IonIcon slot="start" icon={choice.icon} aria-hidden="true" />
                <IonRadio value={choice.value} justify="space-between" mode="ios">
                  {choice.label}
                </IonRadio>
              </IonItem>
            ))}
          </IonRadioGroup>
        </IonList>
        <IonList lines="none">
          <IonListHeader>Tutorial</IonListHeader>
          <IonItem
            button
            detail={false}
            onClick={() => {
              requestLeave(() => router.push('/tutorial'));
            }}
          >
            <IonIcon slot="start" icon={hammer} />
            <IonLabel>Show Tutorial</IonLabel>
          </IonItem>
        </IonList>
      </IonContent>
    </IonMenu>
  );
};

export default connect<{}, StateProps, {}>({
  mapStateToProps: (state) => ({
    appearance: state.user.appearance,
    isAuthenticated: state.user.isLoggedin,
    menuEnabled: state.data.menuEnabled,
  }),
  mapDispatchToProps: {
    setAppearance,
    setIsLoggedIn,
    setUsername,
  },
  component: Menu,
});
