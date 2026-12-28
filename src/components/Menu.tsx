import {
  IonAvatar,
  IonCard,
  IonContent,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenu,
  IonMenuToggle,
  useIonRouter,
} from '@ionic/react';
import {
  calendarOutline,
  helpCircleOutline,
  informationCircleOutline,
  logOutOutline,
  mapOutline,
  peopleOutline,
  personOutline,
  schoolOutline,
  settingsOutline,
} from 'ionicons/icons';
import React from 'react';
import { useLocation } from 'react-router-dom';

import { useLeaveGuard } from '../data/LeaveGuardContext';
import { connect } from '../data/connect';
import { logout } from '../data/user/user.actions';
import type { Schedule } from '../models/Schedule';
import { avatarUrl } from '../util/avatar';
import { formatDayRange } from '../util/scheduleTime';

import './Menu.css';

interface Page {
  title: string;
  path: string;
  icon: string;
}

// The tab pages, which the pages outside the tabs also need to get back to them
const conferencePages: Page[] = [
  { title: 'Schedule', path: '/tabs/schedule', icon: calendarOutline },
  { title: 'Speakers', path: '/tabs/speakers', icon: peopleOutline },
  { title: 'Map', path: '/tabs/map', icon: mapOutline },
  { title: 'About', path: '/tabs/about', icon: informationCircleOutline },
];

const appPages: Page[] = [
  { title: 'Settings', path: '/settings', icon: settingsOutline },
  { title: 'Support', path: '/support', icon: helpCircleOutline },
];

interface StateProps {
  isAuthenticated: boolean;
  username?: string;
  picture?: string;
  menuEnabled: boolean;
  conferenceDays: string[];
}

interface DispatchProps {
  logout: typeof logout;
}

interface MenuProps extends StateProps, DispatchProps {}

const Menu: React.FC<MenuProps> = ({ isAuthenticated, username, picture, menuEnabled, conferenceDays, logout }) => {
  const location = useLocation();
  const router = useIonRouter();
  const { requestLeave } = useLeaveGuard();
  // The first and last conference days, for example "October 14–16, 2047"
  const conferenceDates = conferenceDays.length
    ? formatDayRange(conferenceDays[0], conferenceDays[conferenceDays.length - 1])
    : '';

  // Log out here and go straight to the schedule. Going through the /logout route would leave the current page
  // showing, since that route has no page for Ionic to transition to.
  const signOut = () => {
    logout();
    router.push('/tabs/schedule', 'none');
  };

  // Let the page that is showing ask before it is left, unless the link opens that same page.
  const open = (path: string) => (e: React.MouseEvent) => {
    if (location.pathname !== path) {
      e.preventDefault();
      requestLeave(() => router.push(path, 'none'));
    }
  };

  const renderItems = (pages: Page[]) =>
    pages.map((p) => (
      <IonMenuToggle key={p.title} autoHide={false}>
        <IonItem
          detail={false}
          routerLink={p.path}
          routerDirection="none"
          onClick={open(p.path)}
          className={location.pathname.startsWith(p.path) ? 'selected' : undefined}
        >
          <IonIcon slot="start" icon={p.icon} aria-hidden="true" />
          <IonLabel>{p.title}</IonLabel>
        </IonItem>
      </IonMenuToggle>
    ));

  return (
    <IonMenu type="overlay" disabled={!menuEnabled} contentId="main">
      <IonContent forceOverscroll={false}>
        {/* A column that keeps Sign Out at the bottom of the drawer and still scrolls on short screens */}
        <div className="menu-layout">
          {/* The conference, like the cover of the event program */}
          <div className="menu-brand">
            <img className="menu-logo" src="/assets/img/ionic-logo-white.svg" alt="" />
            <h2>Ionic Conference</h2>
            <p>{conferenceDates} &middot; Madison, WI</p>
          </div>

          {/* Who is using the app, on a card that sits over the bottom of the conference cover */}
          <IonCard className="menu-account">
            {isAuthenticated && username ? (
              // Like the profile row in a settings app, tapping who is logged in opens their account
              <IonMenuToggle autoHide={false}>
                <IonItem
                  className="menu-profile menu-user"
                  lines="none"
                  routerLink="/account"
                  routerDirection="none"
                  onClick={open('/account')}
                  detail
                >
                  <IonAvatar slot="start">
                    <img src={avatarUrl(username, picture)} alt="" />
                  </IonAvatar>
                  <IonLabel>
                    <h2>{username}</h2>
                    <p>View account</p>
                  </IonLabel>
                </IonItem>
              </IonMenuToggle>
            ) : (
              // The same row as when logged in, so signing in starts where the account will be
              <IonMenuToggle autoHide={false}>
                <IonItem
                  className="menu-profile menu-guest"
                  lines="none"
                  routerLink="/signin"
                  routerDirection="none"
                  onClick={open('/signin')}
                  detail
                >
                  <IonAvatar slot="start" aria-hidden="true">
                    <IonIcon icon={personOutline} />
                  </IonAvatar>
                  <IonLabel>
                    <h2>Sign In</h2>
                    <p>Save your favorites</p>
                  </IonLabel>
                </IonItem>
              </IonMenuToggle>
            )}
          </IonCard>

          <IonList lines="none">
            <IonListHeader>Conference</IonListHeader>
            {renderItems(conferencePages)}
          </IonList>

          <IonList lines="none">
            <IonListHeader>App</IonListHeader>
            {renderItems(appPages)}
            <IonMenuToggle autoHide={false}>
              <IonItem button detail={false} onClick={() => requestLeave(() => router.push('/tutorial'))}>
                <IonIcon slot="start" icon={schoolOutline} aria-hidden="true" />
                <IonLabel>Show Tutorial</IonLabel>
              </IonItem>
            </IonMenuToggle>
          </IonList>

          {isAuthenticated && (
            // Logging out is kept apart from the pages so it is not tapped by mistake
            <IonList className="menu-footer" lines="none">
              <IonMenuToggle autoHide={false}>
                <IonItem className="menu-logout" button detail={false} onClick={() => requestLeave(signOut)}>
                  <IonIcon slot="start" icon={logOutOutline} aria-hidden="true" />
                  <IonLabel>Sign Out</IonLabel>
                </IonItem>
              </IonMenuToggle>
            </IonList>
          )}
        </div>
      </IonContent>
    </IonMenu>
  );
};

export default connect<{}, StateProps, DispatchProps>({
  mapStateToProps: (state) => ({
    isAuthenticated: state.user.isLoggedin,
    username: state.user.username,
    picture: state.user.picture,
    menuEnabled: state.data.menuEnabled,
    conferenceDays: state.data.schedule.map((day: Schedule) => day.date),
  }),
  mapDispatchToProps: {
    logout,
  },
  component: Menu,
});
