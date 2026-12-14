import {
  IonHeader,
  IonToolbar,
  IonContent,
  IonPage,
  IonButtons,
  IonMenuButton,
  IonButton,
  IonIcon,
  IonDatetime,
  IonList,
  IonItem,
  IonLabel,
  IonPopover,
  IonText,
} from '@ionic/react';
import { ellipsisHorizontal, ellipsisVertical } from 'ionicons/icons';
import React, { useState } from 'react';

import AboutPopover from '../components/AboutPopover';
import { connect } from '../data/connect';
import * as selectors from '../data/selectors';
import type { Schedule } from '../models/Schedule';
import { formatDayRange } from '../util/scheduleTime';
import './About.scss';

interface StateProps {
  days: Schedule[];
}

const About: React.FC<StateProps> = ({ days }) => {
  const [showPopover, setShowPopover] = useState(false);
  const [popoverEvent, setPopoverEvent] = useState<MouseEvent>();
  // The conference days (YYYY-MM-DD), from the schedule.
  const conferenceDays = days.map((day) => day.date);
  const conferenceDates = conferenceDays.length
    ? formatDayRange(conferenceDays[0], conferenceDays[conferenceDays.length - 1])
    : '';
  const conferenceYear = conferenceDays[0]?.slice(0, 4) ?? '';

  const presentPopover = (e: React.MouseEvent) => {
    setPopoverEvent(e.nativeEvent);
    setShowPopover(true);
  };

  return (
    <IonPage id="about-page">
      <IonContent>
        <IonHeader className="ion-no-border">
          <IonToolbar>
            <IonButtons slot="start">
              <IonMenuButton></IonMenuButton>
            </IonButtons>
            <IonButtons slot="end">
              <IonButton aria-label="More options" onClick={presentPopover}>
                <IonIcon slot="icon-only" ios={ellipsisHorizontal} md={ellipsisVertical}></IonIcon>
              </IonButton>
            </IonButtons>
          </IonToolbar>
        </IonHeader>

        <div className="about-header"></div>
        <div className="about-info">
          <h3 className="ion-padding-top ion-padding-start">About</h3>

          <p className="ion-padding-start ion-padding-end">
            The Ionic Conference is a three-day event taking place {conferenceDates}, featuring talks from the Ionic
            team. The conference focuses on building applications with Ionic Framework, including topics such as app
            migration to the latest version, React best practices, Webpack, Sass, and other technologies commonly used
            in the Ionic ecosystem. Tickets are completely sold out, and we're expecting over 1,000 developers — making
            this the largest Ionic conference to date!
          </p>

          <h3 className="ion-padding-top ion-padding-start">Details</h3>

          <IonList lines="none">
            <IonItem routerLink="/tabs/map" routerDirection="none">
              <IonLabel>Location</IonLabel>
              <IonText slot="end">Madison, WI</IonText>
            </IonItem>
            <IonItem button={true} id="open-date-input">
              <IonLabel>Dates</IonLabel>
              <IonText slot="end">{conferenceDates}</IonText>
              <IonPopover
                id="date-input-popover"
                trigger="open-date-input"
                showBackdrop={false}
                side="top"
                alignment="end"
              >
                {/* Shows the conference days in a calendar; they come from the schedule, so they cannot be changed here. */}
                <IonDatetime presentation="date" multiple={true} readonly={true} value={conferenceDays}></IonDatetime>
              </IonPopover>
            </IonItem>
          </IonList>

          <h3 className="ion-padding-top ion-padding-start">Internet</h3>

          <IonList lines="none">
            <IonItem>
              <IonLabel>Wifi network</IonLabel>
              <IonLabel className="ion-text-end">ica{conferenceYear}</IonLabel>
            </IonItem>
            <IonItem>
              <IonLabel>Password</IonLabel>
              <IonLabel className="ion-text-end">makegoodthings</IonLabel>
            </IonItem>
          </IonList>
        </div>
      </IonContent>

      <IonPopover isOpen={showPopover} event={popoverEvent} onDidDismiss={() => setShowPopover(false)}>
        <AboutPopover dismiss={() => setShowPopover(false)} />
      </IonPopover>
    </IonPage>
  );
};

export default connect<{}, StateProps, {}>({
  mapStateToProps: (state) => ({
    days: selectors.getScheduleDays(state),
  }),
  component: React.memo(About),
});
