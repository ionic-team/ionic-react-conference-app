import type { AlertButton } from '@ionic/react';
import { IonIcon, IonItemSliding, IonItem, IonLabel, IonItemOptions, IonItemOption, useIonToast } from '@ionic/react';
import { star } from 'ionicons/icons';
import React, { useRef } from 'react';

import type { Session } from '../models/Schedule';
import { formatTime } from '../util/scheduleTime';

interface SessionListItemProps {
  session: Session;
  timeZone: string;
  hour24: boolean;
  listType: 'all' | 'favorites';
  onAddFavorite: (id: number) => void;
  onRemoveFavorite: (id: number) => void;
  onShowAlert: (header: string, message: string, buttons: AlertButton[]) => void;
  isFavorite: boolean;
}

const SessionListItem: React.FC<SessionListItemProps> = ({
  isFavorite,
  onAddFavorite,
  onRemoveFavorite,
  onShowAlert,
  session,
  timeZone,
  hour24,
  listType,
}) => {
  const [presentToast] = useIonToast();
  const ionItemSlidingRef = useRef<HTMLIonItemSlidingElement>(null);

  const dismissAlert = () => {
    ionItemSlidingRef.current && ionItemSlidingRef.current.close();
  };

  const removeFavoriteSession = (title: string) => {
    onShowAlert(title, 'Would you like to remove this session from your favorites?', [
      {
        text: 'Cancel',
        handler: dismissAlert,
      },
      {
        text: 'Remove',
        handler: () => {
          onRemoveFavorite(session.id);
          dismissAlert();
        },
      },
    ]);
  };

  const addFavoriteSession = async () => {
    if (isFavorite) {
      // Prompt to remove favorite
      removeFavoriteSession('Favorite already added');
    } else {
      // Add as a favorite
      onAddFavorite(session.id);

      // Close the open item
      ionItemSlidingRef.current && ionItemSlidingRef.current.close();

      // Create a toast
      presentToast({
        message: `${session.name} was successfully added as a favorite.`,
        duration: 3000,
        buttons: [
          {
            text: 'Close',
            role: 'cancel',
          },
        ],
      });
    }
  };

  return (
    <IonItemSliding ref={ionItemSlidingRef} className={'track-' + session.tracks[0].toLowerCase()}>
      <IonItem routerLink={`/tabs/schedule/${session.id}`}>
        <IonLabel>
          <h3>{session.name}</h3>
          <p>
            {formatTime(session.timeStart, timeZone, hour24)} &mdash;&nbsp;
            {formatTime(session.timeEnd, timeZone, hour24)}:&nbsp;
            {session.location}
          </p>
        </IonLabel>
        {isFavorite && (
          <IonIcon className="favorite-indicator" slot="end" icon={star} color="warning" aria-label="Favorite" />
        )}
      </IonItem>
      <IonItemOptions>
        {listType === 'favorites' ? (
          <IonItemOption color="danger" onClick={() => removeFavoriteSession('Remove Favorite')}>
            Remove
          </IonItemOption>
        ) : (
          <IonItemOption color="favorite" onClick={addFavoriteSession}>
            Favorite
          </IonItemOption>
        )}
      </IonItemOptions>
    </IonItemSliding>
  );
};

export default React.memo(SessionListItem);
