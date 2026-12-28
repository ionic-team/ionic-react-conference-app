import type { AlertButton } from '@ionic/react';
import {
  IonAvatar,
  IonChip,
  IonIcon,
  IonItemSliding,
  IonItem,
  IonLabel,
  IonItemOptions,
  IonItemOption,
  useIonToast,
} from '@ionic/react';
import { star } from 'ionicons/icons';
import React, { useRef } from 'react';

import type { Session } from '../models/Schedule';
import type { Speaker } from '../models/Speaker';
import { categoryColor, categorySurface } from '../util/categoryColor';
import { formatTime } from '../util/scheduleTime';

interface SessionListItemProps {
  session: Session;
  speakers: Speaker[];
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
  speakers,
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
    // Each session is a card tinted in its first category color, and general events like meals have no category
    <IonItemSliding
      ref={ionItemSlidingRef}
      className={session.categories.length ? 'session-card' : 'session-card session-card-general'}
      style={
        session.categories.length
          ? ({
              '--category-color': categoryColor(session.categories[0]),
              '--category-surface': categorySurface(session.categories[0]),
            } as React.CSSProperties)
          : undefined
      }
    >
      <IonItem routerLink={`/tabs/schedule/${session.id}`} detail={false}>
        <IonLabel>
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
          <h3>{session.name}</h3>
          <p>
            {formatTime(session.timeStart, timeZone, hour24)} &ndash; {formatTime(session.timeEnd, timeZone, hour24)}{' '}
            &middot; {session.location}
          </p>
          {speakers.length > 0 && (
            <div className="session-speakers">
              <span className="speaker-avatars" aria-hidden="true">
                {speakers.map((speaker) => (
                  <IonAvatar key={speaker.id}>
                    <img src={speaker.profilePic} alt="" />
                  </IonAvatar>
                ))}
              </span>
              <span>{speakers.map((speaker) => speaker.name).join(', ')}</span>
            </div>
          )}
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
