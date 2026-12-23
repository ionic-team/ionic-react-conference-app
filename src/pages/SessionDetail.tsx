import {
  IonActionSheet,
  IonHeader,
  IonToolbar,
  IonContent,
  IonPage,
  IonButtons,
  IonBackButton,
  IonButton,
  IonIcon,
  IonList,
  IonListHeader,
  IonItem,
  IonLabel,
  IonAvatar,
  IonChip,
  getMode,
} from '@ionic/react';
import { locationOutline, shareOutline, shareSharp, star, starOutline } from 'ionicons/icons';
import React, { useState } from 'react';
import { useLocation, useParams } from 'react-router-dom';

import { connect } from '../data/connect';
import * as selectors from '../data/selectors';
import { addFavorite, removeFavorite } from '../data/sessions/sessions.actions';
import type { Session } from '../models/Schedule';
import type { Speaker } from '../models/Speaker';
import { categoryColor } from '../util/categoryColor';
import { formatDuration, formatTime, monthDay, weekdayAndDate } from '../util/scheduleTime';
import './SessionDetail.scss';

interface OwnProps {
  id?: string;
}

interface StateProps {
  session?: Session;
  speakers: Speaker[];
  favoriteSessions: number[];
  timeZone: string;
  hour24: boolean;
}

interface DispatchProps {
  addFavorite: typeof addFavorite;
  removeFavorite: typeof removeFavorite;
}

type SessionDetailProps = OwnProps & StateProps & DispatchProps;

const SessionDetail: React.FC<SessionDetailProps> = ({
  session,
  speakers,
  addFavorite,
  removeFavorite,
  favoriteSessions,
  timeZone,
  hour24,
}) => {
  const [showShare, setShowShare] = useState(false);
  const location = useLocation();
  const ios = getMode() === 'ios';

  if (!session) {
    return <div>Session not found</div>;
  }

  const isFavorite = favoriteSessions.indexOf(session.id) > -1;

  const toggleFavorite = () => {
    isFavorite ? removeFavorite(session.id) : addFavorite(session.id);
  };

  // The speakers of the session, in the order the session lists them
  const sessionSpeakers = (session.speakerNames ?? []).flatMap((name) =>
    speakers.filter((speaker) => speaker.name === name),
  );

  // Opens the speaker in the tab the session was opened from, so going back returns to the session.
  const speakerLink = (speaker: Speaker) =>
    location.pathname.startsWith('/tabs/speakers')
      ? `/tabs/speakers/${speaker.id}`
      : `/tabs/schedule/speakers/${speaker.id}`;

  return (
    <IonPage id="session-detail-page">
      <IonHeader translucent={true}>
        <IonToolbar>
          <IonButtons slot="start">
            <IonBackButton defaultHref="/tabs/schedule"></IonBackButton>
          </IonButtons>
          <IonButtons slot="end">
            <IonButton aria-label={isFavorite ? 'Remove favorite' : 'Add favorite'} onClick={() => toggleFavorite()}>
              {isFavorite ? (
                <IonIcon slot="icon-only" icon={star}></IonIcon>
              ) : (
                <IonIcon slot="icon-only" icon={starOutline}></IonIcon>
              )}
            </IonButton>
            <IonButton aria-label="Share" onClick={() => setShowShare(true)}>
              <IonIcon slot="icon-only" ios={shareOutline} md={shareSharp}></IonIcon>
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent fullscreen={true} className="grouped">
        <div className="session-header">
          {session.categories.length > 0 && (
            <div className="category-chips">
              {session.categories.map((category) => (
                <IonChip
                  key={category}
                  className="category-chip"
                  style={{ '--category-color': categoryColor(category) } as React.CSSProperties}
                >
                  {category}
                </IonChip>
              ))}
            </div>
          )}
          {session.categories.length === 0 && session.eventType && (
            <div className="category-chips">
              <IonChip className="event-badge">{session.eventType}</IonChip>
            </div>
          )}
          <h1>{session.name}</h1>
        </div>

        <div className="session-info">
          <div className="session-when">
            <div className="date-tile" aria-hidden="true">
              <span className="date-tile-month">{monthDay(session.timeStart, timeZone).month}</span>
              <span className="date-tile-day">{monthDay(session.timeStart, timeZone).day}</span>
            </div>
            <div>
              <p className="session-date">
                {weekdayAndDate(session.timeStart, timeZone).weekday}
                <span className="session-date-rest">{weekdayAndDate(session.timeStart, timeZone).rest}</span>
              </p>
              <p className="session-time">
                {formatTime(session.timeStart, timeZone, hour24)} &ndash;{' '}
                {formatTime(session.timeEnd, timeZone, hour24)}
              </p>
              <p className="session-duration">{formatDuration(session.timeStart, session.timeEnd)}</p>
            </div>
          </div>
          <p className="session-location">
            <IonIcon icon={locationOutline} aria-hidden="true" />
            {session.location}
          </p>
        </div>

        {session.description && <p className="description">{session.description}</p>}

        {sessionSpeakers.length > 0 && (
          <>
            <IonListHeader className={ios ? 'group-header' : 'category-header'}>Speakers</IonListHeader>
            <IonList inset={ios} lines={ios ? 'full' : 'inset'}>
              {sessionSpeakers.map((speaker) => (
                <IonItem key={speaker.id} routerLink={speakerLink(speaker)} detail={true}>
                  <IonAvatar slot="start">
                    <img src={speaker.profilePic} alt="" />
                  </IonAvatar>
                  <IonLabel>
                    <h3>{speaker.name}</h3>
                    <p>{speaker.title}</p>
                  </IonLabel>
                </IonItem>
              ))}
            </IonList>
          </>
        )}
      </IonContent>
      <IonActionSheet
        isOpen={showShare}
        header={`Share ${session.name}`}
        onDidDismiss={() => setShowShare(false)}
        buttons={[
          {
            text: 'Copy Link',
            handler: () => {
              navigator.clipboard.writeText(window.location.href);
            },
          },
          {
            text: 'Share via ...',
            handler: () => {
              console.log('Share via clicked');
            },
          },
          {
            text: 'Cancel',
            role: 'cancel',
            handler: () => {
              console.log('Cancel clicked');
            },
          },
        ]}
      />
    </IonPage>
  );
};

const SessionDetailConnected = connect<OwnProps, StateProps, DispatchProps>({
  mapStateToProps: (state, ownProps) => ({
    session: selectors.getSession(state, ownProps),
    speakers: selectors.getSpeakers(state),
    favoriteSessions: state.data.favorites,
    timeZone: selectors.getScheduleTimeZone(state),
    hour24: selectors.getHour24(state),
  }),
  mapDispatchToProps: {
    addFavorite,
    removeFavorite,
  },
  component: SessionDetail,
});

const SessionDetailContainer: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  return <SessionDetailConnected id={id} />;
};

export default SessionDetailContainer;
