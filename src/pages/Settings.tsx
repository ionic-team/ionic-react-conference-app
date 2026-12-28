import {
  IonButtons,
  IonContent,
  IonHeader,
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
  useIonActionSheet,
  useIonAlert,
} from '@ionic/react';
import { version as ionicVersion } from '@ionic/react/package.json';
import React from 'react';

import { connect } from '../data/connect';
import { clearFavorites } from '../data/sessions/sessions.actions';
import { setAppearance, setConferenceTimeZone, setTimeFormat } from '../data/settings/settings.actions';
import type { Appearance, TimeFormat } from '../data/settings/settings.state';

import './Settings.scss';

interface Choice<T> {
  value: T;
  label: string;
}

const appearanceChoices = (systemLabel: string): Choice<Appearance>[] => [
  { value: 'system', label: systemLabel },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const timeFormatChoices = (systemLabel: string): Choice<TimeFormat>[] => [
  { value: 'system', label: systemLabel },
  { value: '12h', label: '12-hour' },
  { value: '24h', label: '24-hour' },
];

const labelFor = <T,>(choices: Choice<T>[], value: T): string =>
  choices.find((choice) => choice.value === value)?.label ?? '';

const favoriteSummary = (count: number): string => {
  if (count === 0) {
    return 'No favorite sessions';
  }
  return count === 1 ? '1 favorite session' : `${count} favorite sessions`;
};

const timeZoneNote = "Turn off to show times in this device's time zone.";

const sourceUrl = 'https://github.com/ionic-team/ionic-react-conference-app';
const licenseUrl = `${sourceUrl}/blob/main/LICENSE`;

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
  // Each mode follows its platform's settings screens: iOS 17 grouped lists or Material Design preferences.
  const ios = getMode() === 'ios';
  const [presentAlert] = useIonAlert();
  const [presentActionSheet] = useIonActionSheet();

  const systemLabel = ios ? 'System' : 'System default';
  const appearances = appearanceChoices(systemLabel);
  const timeFormats = timeFormatChoices(systemLabel);

  // Material Design picks one value from a list in a dialog of radio buttons.
  const choose = <T extends string>(header: string, choices: Choice<T>[], current: T, apply: (value: T) => void) => {
    presentAlert({
      header,
      inputs: choices.map((choice) => ({
        type: 'radio' as const,
        label: choice.label,
        value: choice.value,
        checked: choice.value === current,
      })),
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'OK', handler: (value: T) => apply(value) },
      ],
    });
  };

  // iOS confirms a destructive action with an action sheet, Material Design with a dialog.
  const confirmClearFavorites = () => {
    const clear = () => {
      clearFavorites();
    };

    if (ios) {
      presentActionSheet({
        header: `This removes ${favoriteCount === 1 ? 'your favorite session' : `all ${favoriteCount} favorite sessions`}.`,
        buttons: [
          { text: 'Clear Favorites', role: 'destructive', handler: clear },
          { text: 'Cancel', role: 'cancel' },
        ],
      });
      return;
    }

    presentAlert({
      header: 'Clear favorites?',
      message:
        favoriteCount === 1
          ? 'Your favorite session will be removed.'
          : `All ${favoriteCount} favorite sessions will be removed.`,
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        { text: 'Clear', role: 'destructive', handler: clear },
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
      {ios ? (
        // iOS: grouped lists with small titles and notes outside each group, as in the Settings app.
        <IonContent color="light">
          <IonListHeader id="appearance-header" className="group-header">
            Appearance
          </IonListHeader>
          <IonList inset>
            <IonRadioGroup
              aria-labelledby="appearance-header"
              value={appearance}
              onIonChange={(e) => setAppearance(e.detail.value)}
            >
              {appearances.map((choice) => (
                <IonItem key={choice.value}>
                  <IonRadio value={choice.value} justify="space-between">
                    {choice.label}
                  </IonRadio>
                </IonItem>
              ))}
            </IonRadioGroup>
          </IonList>

          <IonListHeader className="group-header">Schedule</IonListHeader>
          <IonList inset>
            <IonItem>
              <IonSelect
                label="Time Format"
                interface="popover"
                value={timeFormat}
                onIonChange={(e) => setTimeFormat(e.detail.value)}
              >
                {timeFormats.map((choice) => (
                  <IonSelectOption key={choice.value} value={choice.value}>
                    {choice.label}
                  </IonSelectOption>
                ))}
              </IonSelect>
            </IonItem>
            <IonItem>
              <IonToggle
                checked={conferenceTimeZone}
                onIonChange={(e) => setConferenceTimeZone(e.detail.checked)}
                justify="space-between"
              >
                Use Conference Time Zone
              </IonToggle>
            </IonItem>
          </IonList>
          <IonNote className="group-footer">{timeZoneNote}</IonNote>

          <IonList inset>
            <IonItem button detail={false} disabled={favoriteCount === 0} onClick={confirmClearFavorites}>
              <IonLabel color="danger">Clear Favorites</IonLabel>
            </IonItem>
          </IonList>

          <IonListHeader className="group-header">About</IonListHeader>
          <IonList inset>
            <IonItem>
              <IonLabel>Ionic Framework</IonLabel>
              <IonNote slot="end">{ionicVersion}</IonNote>
            </IonItem>
            <IonItem href={sourceUrl} target="_blank" rel="noopener">
              <IonLabel>Source Code</IonLabel>
            </IonItem>
            <IonItem href={licenseUrl} target="_blank" rel="noopener">
              <IonLabel>License</IonLabel>
              <IonNote slot="end">MIT</IonNote>
            </IonItem>
          </IonList>
        </IonContent>
      ) : (
        // Material Design: categories with colored titles, and rows that show their current value under the title.
        <IonContent>
          <IonList lines="none">
            <IonListHeader className="category-header">Appearance</IonListHeader>
            <IonItem
              button
              detail={false}
              onClick={() => choose('Theme', appearances, appearance, (value) => setAppearance(value))}
            >
              <IonLabel>
                Theme
                <p>{labelFor(appearances, appearance)}</p>
              </IonLabel>
            </IonItem>
          </IonList>

          <IonList lines="none">
            <IonListHeader className="category-header">Schedule</IonListHeader>
            <IonItem
              button
              detail={false}
              onClick={() => choose('Time format', timeFormats, timeFormat, (value) => setTimeFormat(value))}
            >
              <IonLabel>
                Time format
                <p>{labelFor(timeFormats, timeFormat)}</p>
              </IonLabel>
            </IonItem>
            <IonItem>
              <IonToggle
                checked={conferenceTimeZone}
                onIonChange={(e) => setConferenceTimeZone(e.detail.checked)}
                justify="space-between"
                helperText={timeZoneNote}
              >
                Use conference time zone
              </IonToggle>
            </IonItem>
            <IonItem button detail={false} disabled={favoriteCount === 0} onClick={confirmClearFavorites}>
              <IonLabel>
                Clear favorites
                <p>{favoriteSummary(favoriteCount)}</p>
              </IonLabel>
            </IonItem>
          </IonList>

          <IonList lines="none">
            <IonListHeader className="category-header">About</IonListHeader>
            <IonItem>
              <IonLabel>
                Ionic Framework
                <p>{ionicVersion}</p>
              </IonLabel>
            </IonItem>
            <IonItem href={sourceUrl} target="_blank" rel="noopener">
              <IonLabel>
                Source code
                <p>github.com/ionic-team/ionic-react-conference-app</p>
              </IonLabel>
            </IonItem>
            <IonItem href={licenseUrl} target="_blank" rel="noopener">
              <IonLabel>
                License
                <p>MIT</p>
              </IonLabel>
            </IonItem>
          </IonList>
        </IonContent>
      )}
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
