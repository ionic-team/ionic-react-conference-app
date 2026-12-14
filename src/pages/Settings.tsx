import {
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonListHeader,
  IonMenuButton,
  IonNote,
  IonPage,
  IonRadio,
  IonRadioGroup,
  IonSelect,
  IonSelectOption,
  IonTitle,
  IonToggle,
  IonToolbar,
  getMode,
  useIonAlert,
} from '@ionic/react';
import { version as ionicVersion } from '@ionic/react/package.json';
import {
  contrastOutline,
  documentTextOutline,
  globeOutline,
  logoGithub,
  logoIonic,
  moonOutline,
  sunnyOutline,
  timeOutline,
  trashOutline,
} from 'ionicons/icons';
import React from 'react';

import { connect } from '../data/connect';
import { clearFavorites } from '../data/sessions/sessions.actions';
import { setAppearance, setConferenceTimeZone, setTimeFormat } from '../data/settings/settings.actions';
import type { Appearance, TimeFormat } from '../data/settings/settings.state';

const appearances: { value: Appearance; label: string; icon: string }[] = [
  { value: 'system', label: 'System', icon: contrastOutline },
  { value: 'light', label: 'Light', icon: sunnyOutline },
  { value: 'dark', label: 'Dark', icon: moonOutline },
];

const timeFormats: { value: TimeFormat; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: '12h', label: '12-hour' },
  { value: '24h', label: '24-hour' },
];

const sourceUrl = 'https://github.com/ionic-team/ionic-react-conference-app';

interface StateProps {
  appearance: Appearance;
  conferenceTimeZone: boolean;
  timeFormat: TimeFormat;
  favoriteCount: number;
}

interface DispatchProps {
  setAppearance: typeof setAppearance;
  setConferenceTimeZone: typeof setConferenceTimeZone;
  setTimeFormat: typeof setTimeFormat;
  clearFavorites: typeof clearFavorites;
}

interface SettingsProps extends StateProps, DispatchProps {}

const Settings: React.FC<SettingsProps> = ({
  appearance,
  conferenceTimeZone,
  timeFormat,
  favoriteCount,
  setAppearance,
  setConferenceTimeZone,
  setTimeFormat,
  clearFavorites,
}) => {
  // iOS groups settings in inset lists on a gray background, like the Settings app.
  const ios = getMode() === 'ios';
  const [presentAlert] = useIonAlert();

  const confirmClearFavorites = () => {
    presentAlert({
      header: 'Clear Favorites',
      message: `Remove ${favoriteCount === 1 ? 'your favorite session' : `all ${favoriteCount} favorite sessions`}?`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Clear', role: 'destructive', handler: () => clearFavorites() },
      ],
    });
  };

  return (
    <IonPage id="settings-page">
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton />
          </IonButtons>
          <IonTitle>Settings</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent color={ios ? 'light' : undefined}>
        <IonList inset={ios}>
          <IonListHeader id="appearance-header">Appearance</IonListHeader>
          <IonRadioGroup
            aria-labelledby="appearance-header"
            value={appearance}
            onIonChange={(e) => setAppearance(e.detail.value)}
          >
            {appearances.map((choice) => (
              <IonItem key={choice.value}>
                <IonIcon slot="start" icon={choice.icon} aria-hidden="true" />
                <IonRadio value={choice.value} justify="space-between">
                  {choice.label}
                </IonRadio>
              </IonItem>
            ))}
          </IonRadioGroup>
        </IonList>

        <IonList inset={ios}>
          <IonListHeader>Schedule</IonListHeader>
          <IonItem>
            <IonIcon slot="start" icon={timeOutline} aria-hidden="true" />
            <IonSelect label="Time Format" value={timeFormat} onIonChange={(e) => setTimeFormat(e.detail.value)}>
              {timeFormats.map((choice) => (
                <IonSelectOption key={choice.value} value={choice.value}>
                  {choice.label}
                </IonSelectOption>
              ))}
            </IonSelect>
          </IonItem>
          <IonItem lines="none">
            <IonIcon slot="start" icon={globeOutline} aria-hidden="true" />
            <IonToggle
              checked={conferenceTimeZone}
              onIonChange={(e) => setConferenceTimeZone(e.detail.checked)}
              justify="space-between"
              helperText="Turn off to show times in this device's time zone."
            >
              Use conference time zone
            </IonToggle>
          </IonItem>
        </IonList>

        <IonList inset={ios}>
          <IonItem button detail={false} disabled={favoriteCount === 0} onClick={confirmClearFavorites} lines="none">
            <IonIcon slot="start" icon={trashOutline} color="danger" aria-hidden="true" />
            <IonLabel color="danger">Clear Favorites</IonLabel>
          </IonItem>
        </IonList>

        <IonList inset={ios}>
          <IonListHeader>About</IonListHeader>
          <IonItem>
            <IonIcon slot="start" icon={logoIonic} aria-hidden="true" />
            <IonLabel>Ionic Framework</IonLabel>
            <IonNote slot="end">{ionicVersion}</IonNote>
          </IonItem>
          <IonItem href={sourceUrl} target="_blank" rel="noopener">
            <IonIcon slot="start" icon={logoGithub} aria-hidden="true" />
            <IonLabel>Source Code</IonLabel>
          </IonItem>
          <IonItem href={`${sourceUrl}/blob/main/LICENSE`} target="_blank" rel="noopener" lines="none">
            <IonIcon slot="start" icon={documentTextOutline} aria-hidden="true" />
            <IonLabel>License</IonLabel>
            <IonNote slot="end">MIT</IonNote>
          </IonItem>
        </IonList>
      </IonContent>
    </IonPage>
  );
};

export default connect<{}, StateProps, DispatchProps>({
  mapStateToProps: (state) => ({
    appearance: state.settings.appearance,
    conferenceTimeZone: state.settings.conferenceTimeZone,
    timeFormat: state.settings.timeFormat,
    favoriteCount: state.data.favorites.length,
  }),
  mapDispatchToProps: {
    setAppearance,
    setConferenceTimeZone,
    setTimeFormat,
    clearFavorites,
  },
  component: Settings,
});
