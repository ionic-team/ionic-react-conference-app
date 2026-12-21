import { CameraSource } from '@capacitor/camera';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonPage,
  IonButtons,
  IonMenuButton,
  IonList,
  IonItem,
  IonAvatar,
  IonIcon,
  IonLabel,
  useIonActionSheet,
  useIonAlert,
  useIonRouter,
  useIonToast,
} from '@ionic/react';
import type { AlertInput } from '@ionic/react';
import { camera } from 'ionicons/icons';
import React from 'react';

import './Account.scss';
import { connect } from '../data/connect';
import { logout, setPicture, setUsername } from '../data/user/user.actions';
import { avatarUrl } from '../util/avatar';
import { getPicture } from '../util/picture';

// The same inputs every time, so the alert keeps what was typed when its message changes
const passwordInputs: AlertInput[] = [
  {
    type: 'password',
    name: 'password',
    placeholder: 'New Password',
    attributes: { 'aria-label': 'New Password' },
  },
  {
    type: 'password',
    name: 'confirm',
    placeholder: 'Confirm Password',
    attributes: { 'aria-label': 'Confirm Password' },
  },
];

interface OwnProps {}

interface StateProps {
  username?: string;
  picture?: string;
}

interface DispatchProps {
  logout: typeof logout;
  setPicture: typeof setPicture;
  setUsername: typeof setUsername;
}

interface AccountProps extends OwnProps, StateProps, DispatchProps {}

const Account: React.FC<AccountProps> = ({ logout, setPicture, setUsername, username, picture }) => {
  const router = useIonRouter();
  const [presentActionSheet] = useIonActionSheet();
  const [presentAlert] = useIonAlert();
  const [presentToast] = useIonToast();

  const choosePicture = async (source: CameraSource.Camera | CameraSource.Photos) => {
    const chosen = await getPicture(source);
    // Backing out of the camera or the picker keeps the current picture
    if (chosen) {
      setPicture(chosen);
    }
  };

  const updatePicture = () => {
    const buttons = [
      { text: 'Take Photo', handler: () => void choosePicture(CameraSource.Camera) },
      { text: 'Choose from Library', handler: () => void choosePicture(CameraSource.Photos) },
    ];
    if (picture) {
      buttons.push({ text: 'Use Initials', handler: () => void setPicture(undefined) });
    }

    presentActionSheet({
      header: 'Update Picture',
      buttons: [...buttons, { text: 'Cancel', role: 'cancel' }],
    });
  };

  // Presents an alert with the current username filled in, which Ok saves
  const changeUsername = () => {
    presentAlert({
      header: 'Change Username',
      buttons: [
        'Cancel',
        {
          text: 'Ok',
          handler: (data: { username: string }) => {
            setUsername(data.username);
          },
        },
      ],
      inputs: [
        {
          type: 'text',
          name: 'username',
          value: username,
          placeholder: 'username',
        },
      ],
    });
  };

  // The demo accepts any password when logging in, so the new one only has to be entered twice the same way
  const changePassword = () => {
    let alert: HTMLIonAlertElement | undefined;
    presentAlert({
      header: 'Change Password',
      message: 'This demo accepts any password, so it is not checked when you sign in.',
      inputs: passwordInputs,
      buttons: [
        'Cancel',
        {
          text: 'Ok',
          handler: (data: { password: string; confirm: string }) => {
            if (!data.password) {
              alert!.message = 'Enter a new password';
              return false;
            }
            if (data.password !== data.confirm) {
              alert!.message = 'The passwords do not match';
              return false;
            }
            presentToast({ message: 'Your password has been changed.', duration: 3000 });
            return true;
          },
        },
      ],
      onWillPresent: (e) => {
        alert = e.target as HTMLIonAlertElement;
      },
    });
  };

  // Asks before signing out, since it also forgets the picture
  const signOut = () => {
    presentAlert({
      header: 'Sign Out?',
      buttons: [
        { text: 'Cancel', role: 'cancel' },
        {
          text: 'Sign Out',
          role: 'destructive',
          handler: () => {
            logout();
            router.push('/signin', 'root');
          },
        },
      ],
    });
  };

  return (
    <IonPage id="account-page">
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton></IonMenuButton>
          </IonButtons>
          <IonTitle>Account</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="grouped">
        {username && (
          <div className="account-profile ion-text-center">
            {/* Like a contacts app, tapping the picture changes it */}
            <button type="button" className="user-avatar-button" aria-label="Update Picture" onClick={updatePicture}>
              <IonAvatar className="user-avatar">
                <img src={avatarUrl(username, picture)} alt="" />
              </IonAvatar>
              <span className="user-avatar-badge" aria-hidden="true">
                <IonIcon icon={camera} />
              </span>
            </button>
            <h2 className="account-username">{username}</h2>

            <IonList inset>
              <IonItem button detail onClick={updatePicture}>
                Update Picture
              </IonItem>
              <IonItem button detail onClick={changeUsername}>
                Change Username
              </IonItem>
              <IonItem button detail onClick={changePassword}>
                Change Password
              </IonItem>
              <IonItem button detail routerLink="/support" routerDirection="root">
                Support
              </IonItem>
            </IonList>

            <IonList inset>
              <IonItem button detail={false} onClick={signOut}>
                <IonLabel color="danger">Sign Out</IonLabel>
              </IonItem>
            </IonList>
          </div>
        )}
      </IonContent>
    </IonPage>
  );
};

export default connect<OwnProps, StateProps, DispatchProps>({
  mapStateToProps: (state) => ({
    username: state.user.username,
    picture: state.user.picture,
  }),
  mapDispatchToProps: {
    logout,
    setPicture,
    setUsername,
  },
  component: Account,
});
