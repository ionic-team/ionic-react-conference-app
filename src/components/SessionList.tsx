import type { AlertButton } from '@ionic/react';
import { IonItemDivider, IonItemGroup, IonLabel, IonList, IonListHeader, IonAlert } from '@ionic/react';
import React, { useState, useCallback, useRef, useEffect } from 'react';

import { connect } from '../data/connect';
import * as selectors from '../data/selectors';
import { addFavorite, removeFavorite } from '../data/sessions/sessions.actions';
import type { Schedule, Session } from '../models/Schedule';
import type { Speaker } from '../models/Speaker';
import { formatTime } from '../util/scheduleTime';

import SessionListItem from './SessionListItem';

interface OwnProps {
  schedule: Schedule;
  listType: 'all' | 'favorites';
  hide: boolean;
}

interface StateProps {
  favoriteSessions: number[];
  speakers: Speaker[];
  timeZone: string;
  hour24: boolean;
}

interface DispatchProps {
  addFavorite: typeof addFavorite;
  removeFavorite: typeof removeFavorite;
}

interface SessionListProps extends OwnProps, StateProps, DispatchProps {}

const SessionList: React.FC<SessionListProps> = ({
  addFavorite,
  removeFavorite,
  favoriteSessions,
  speakers,
  timeZone,
  hour24,
  hide,
  schedule,
  listType,
}) => {
  const scheduleListRef = useRef<HTMLIonListElement>(null);
  const [showAlert, setShowAlert] = useState(false);
  const [alertHeader, setAlertHeader] = useState('');
  const [alertMessage, setAlertMessage] = useState('');
  const [alertButtons, setAlertButtons] = useState<(AlertButton | string)[]>([]);

  const handleShowAlert = useCallback((header: string, message: string, buttons: AlertButton[]) => {
    setAlertHeader(header);
    setAlertMessage(message);
    setAlertButtons(buttons);
    setShowAlert(true);
  }, []);

  useEffect(() => {
    if (scheduleListRef.current) {
      scheduleListRef.current.closeSlidingItems();
    }
  }, [hide]);

  // The speakers of a session, in the order the session lists them
  const sessionSpeakers = (session: Session): Speaker[] =>
    (session.speakerNames ?? []).flatMap((name) => speakers.filter((speaker) => speaker.name === name));

  if (schedule.groups.length === 0 && !hide) {
    return (
      <IonList>
        <IonListHeader>No Sessions Found</IonListHeader>
      </IonList>
    );
  }

  return (
    <>
      <IonList ref={scheduleListRef} className="session-list" lines="none" style={hide ? { display: 'none' } : {}}>
        {schedule.groups.map((group, index: number) => (
          <IonItemGroup key={`group-${index}`}>
            <IonItemDivider sticky>
              <IonLabel>{formatTime(group.time, timeZone, hour24)}</IonLabel>
            </IonItemDivider>
            {group.sessions.map((session: Session, sessionIndex: number) => (
              <SessionListItem
                onShowAlert={handleShowAlert}
                isFavorite={favoriteSessions.indexOf(session.id) > -1}
                onAddFavorite={addFavorite}
                onRemoveFavorite={removeFavorite}
                key={`group-${index}-${sessionIndex}`}
                session={session}
                speakers={sessionSpeakers(session)}
                timeZone={timeZone}
                hour24={hour24}
                listType={listType}
              />
            ))}
          </IonItemGroup>
        ))}
      </IonList>
      <IonAlert
        isOpen={showAlert}
        header={alertHeader}
        message={alertMessage}
        buttons={alertButtons}
        onDidDismiss={() => setShowAlert(false)}
      ></IonAlert>
    </>
  );
};

export default connect<OwnProps, StateProps, DispatchProps>({
  mapStateToProps: (state) => ({
    favoriteSessions: state.data.favorites,
    speakers: selectors.getSpeakers(state),
    timeZone: selectors.getScheduleTimeZone(state),
    hour24: selectors.getHour24(state),
  }),
  mapDispatchToProps: {
    addFavorite,
    removeFavorite,
  },
  component: SessionList,
});
