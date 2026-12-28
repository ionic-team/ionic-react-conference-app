import { IonLoading, IonFab, IonFabButton, IonIcon, IonFabList } from '@ionic/react';
import { shareSocial, logoVimeo, logoInstagram, logoX, logoFacebook } from 'ionicons/icons';
import React, { useEffect, useRef, useState } from 'react';

interface ShareSocialFabProps {
  hidden?: boolean;
}

const ShareSocialFab: React.FC<ShareSocialFabProps> = ({ hidden = false }) => {
  const fabRef = useRef<HTMLIonFabElement>(null);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [showLoading, setShowLoading] = useState(false);

  const openSocial = (network: string) => {
    setLoadingMessage(`Posting to ${network}`);
    setShowLoading(true);
  };

  // Scrolling the button away also closes its list of networks
  useEffect(() => {
    if (hidden) {
      fabRef.current?.close();
    }
  }, [hidden]);

  return (
    <>
      <IonLoading
        isOpen={showLoading}
        message={loadingMessage}
        duration={1000}
        spinner="crescent"
        onDidDismiss={() => setShowLoading(false)}
      />
      <IonFab
        ref={fabRef}
        slot="fixed"
        vertical="bottom"
        horizontal="end"
        className={hidden ? 'fab-hidden' : undefined}
      >
        <IonFabButton aria-label="Share">
          <IonIcon icon={shareSocial} />
        </IonFabButton>
        <IonFabList side="top">
          <IonFabButton color="vimeo" aria-label="Vimeo" onClick={() => openSocial('Vimeo')}>
            <IonIcon icon={logoVimeo} />
          </IonFabButton>
          <IonFabButton color="instagram" aria-label="Instagram" onClick={() => openSocial('Instagram')}>
            <IonIcon icon={logoInstagram} />
          </IonFabButton>
          <IonFabButton color="x" aria-label="X" onClick={() => openSocial('X')}>
            <IonIcon icon={logoX} />
          </IonFabButton>
          <IonFabButton color="facebook" aria-label="Facebook" onClick={() => openSocial('Facebook')}>
            <IonIcon icon={logoFacebook} />
          </IonFabButton>
        </IonFabList>
      </IonFab>
    </>
  );
};

export default ShareSocialFab;
