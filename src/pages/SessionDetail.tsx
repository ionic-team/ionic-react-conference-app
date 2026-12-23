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
  IonText,
  IonList,
  IonItem,
  IonLabel,
} from '@ionic/react';
import { starOutline, star, share, cloudDownload } from 'ionicons/icons';
import React, { useState } from 'react';
import { useParams } from 'react-router-dom';

import { connect } from '../data/connect';
import * as selectors from '../data/selectors';
import { addFavorite, removeFavorite } from '../data/sessions/sessions.actions';
import type { Session } from '../models/Schedule';
import { formatDate, formatTime } from '../util/scheduleTime';
import './SessionDetail.scss';

interface OwnProps {
  id?: string;
}

interface StateProps {
  session?: Session;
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
  addFavorite,
  removeFavorite,
  favoriteSessions,
  timeZone,
  hour24,
}) => {
  const [showShare, setShowShare] = useState(false);

  if (!session) {
    return <div>Session not found</div>;
  }

  const isFavorite = favoriteSessions.indexOf(session.id) > -1;

  const toggleFavorite = () => {
    isFavorite ? removeFavorite(session.id) : addFavorite(session.id);
  };
  const sessionClick = (text: string) => {
    console.log(`Clicked ${text}`);
  };

  return (
    <IonPage id="session-detail-page">
      <IonHeader>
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
              <IonIcon slot="icon-only" icon={share}></IonIcon>
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>
      <IonContent>
        <div className="ion-padding">
          <h1>{session.name}</h1>
          {session.tracks.map((track) => (
            <span key={track} className={`session-track-${track.toLowerCase()}`}>
              {track}
            </span>
          ))}
          <p>{session.description}</p>
          <IonText color="medium">
            {formatDate(session.timeStart, timeZone)}
            <br />
            {formatTime(session.timeStart, timeZone, hour24)} &ndash; {formatTime(session.timeEnd, timeZone, hour24)}
            <br />
            {session.location}
          </IonText>
        </div>
        <IonList>
          <IonItem onClick={() => sessionClick('watch')} button>
            <IonLabel color="primary">Watch</IonLabel>
          </IonItem>
          <IonItem onClick={() => sessionClick('add to calendar')} button>
            <IonLabel color="primary">Add to Calendar</IonLabel>
          </IonItem>
          <IonItem onClick={() => sessionClick('mark as unwatched')} button>
            <IonLabel color="primary">Mark as Unwatched</IonLabel>
          </IonItem>
          <IonItem onClick={() => sessionClick('download video')} button>
            <IonLabel color="primary">Download Video</IonLabel>
            <IonIcon slot="end" color="primary" size="small" icon={cloudDownload}></IonIcon>
          </IonItem>
          <IonItem onClick={() => sessionClick('leave feedback')} button>
            <IonLabel color="primary">Leave Feedback</IonLabel>
          </IonItem>
        </IonList>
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
