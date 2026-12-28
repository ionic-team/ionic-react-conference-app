import {
  IonButton,
  IonButtons,
  IonContent,
  IonHeader,
  IonIcon,
  IonInput,
  IonInputPasswordToggle,
  IonItem,
  IonList,
  IonMenuButton,
  IonNote,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar,
  getMode,
  useIonRouter,
} from '@ionic/react';
import { informationCircleOutline } from 'ionicons/icons';
import React, { useState } from 'react';

import { connect } from '../data/connect';
import { setIsLoggedIn, setUsername } from '../data/user/user.actions';
import { requiredMessage } from '../util/requiredMessage';
import { validationClasses } from '../util/validation';

interface SigninProps {
  setIsLoggedIn: typeof setIsLoggedIn;
  setUsername: typeof setUsername;
}

const Signin: React.FC<SigninProps> = ({ setIsLoggedIn, setUsername: setUsernameAction }) => {
  const ios = getMode() === 'ios';
  const router = useIonRouter();
  const [signin, setSignin] = useState({ username: '', password: '' });
  const [submitted, setSubmitted] = useState(false);
  // A field shows its error once it has been left, or the form has been submitted
  const [touched, setTouched] = useState({ username: false, password: false });
  const usernameTouched = submitted || touched.username;
  const passwordTouched = submitted || touched.password;

  // On iOS, the one line under the form names every required field left empty
  const missing = requiredMessage([
    { label: 'Username', invalid: !signin.username, touched: usernameTouched },
    { label: 'Password', invalid: !signin.password, touched: passwordTouched },
  ]);

  const onSignin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    if (signin.username && signin.password) {
      await setIsLoggedIn(true);
      await setUsernameAction(signin.username);
      router.push('/tabs/schedule', 'root');
    }
  };

  const onSignup = () => {
    router.push('/signup', 'root');
  };

  const field = (name: 'username' | 'password') => ({
    value: signin[name],
    name,
    className: validationClasses(!!signin[name], name === 'username' ? usernameTouched : passwordTouched),
    onIonBlur: () => setTouched((current) => ({ ...current, [name]: true })),
    onIonInput: (e: CustomEvent<{ value?: string | null }>) =>
      setSignin((current) => ({ ...current, [name]: e.detail.value ?? '' })),
    required: true,
  });

  return (
    <IonPage id="signin-page">
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton></IonMenuButton>
          </IonButtons>
          <IonTitle>Sign In</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="grouped">
        <div className="form-header">
          <div className="form-logo" aria-hidden="true"></div>
          <h1>Welcome back</h1>
          <IonText color="medium">
            <p>Sign in to save your favorite sessions.</p>
          </IonText>
        </div>

        <form onSubmit={onSignin} noValidate>
          {ios ? (
            <>
              <IonList inset>
                <IonItem>
                  <IonInput
                    {...field('username')}
                    label="Username"
                    placeholder="Enter your username"
                    type="text"
                    spellcheck={false}
                    autocapitalize="off"
                    autocomplete="username"
                    enterkeyhint="next"
                    aria-describedby="signin-hint"
                  />
                </IonItem>
                <IonItem>
                  <IonInput
                    {...field('password')}
                    label="Password"
                    placeholder="Enter your password"
                    type="password"
                    autocomplete="current-password"
                    enterkeyhint="go"
                    aria-describedby="signin-hint"
                  >
                    <IonInputPasswordToggle slot="end" />
                  </IonInput>
                </IonItem>
              </IonList>
              <IonNote id="signin-hint" className={`group-footer form-hint${missing ? ' form-hint-error' : ''}`}>
                {missing}
              </IonNote>
            </>
          ) : (
            <div className="form-fields">
              <IonInput
                {...field('username')}
                labelPlacement="floating"
                fill="solid"
                type="text"
                spellcheck={false}
                autocapitalize="off"
                autocomplete="username"
                enterkeyhint="next"
                placeholder="Enter your username"
                errorText="Username is required"
              >
                <div slot="label">
                  {'Username '}
                  <IonText color="danger" aria-hidden="true">
                    *
                  </IonText>
                </div>
              </IonInput>
              <IonInput
                {...field('password')}
                labelPlacement="floating"
                fill="solid"
                type="password"
                autocomplete="current-password"
                enterkeyhint="go"
                placeholder="Enter your password"
                errorText="Password is required"
              >
                <div slot="label">
                  {'Password '}
                  <IonText color="danger" aria-hidden="true">
                    *
                  </IonText>
                </div>
                <IonInputPasswordToggle slot="end" />
              </IonInput>
            </div>
          )}

          <div className="form-actions">
            <IonButton type="submit" expand="block">
              Sign In
            </IonButton>
          </div>

          <p className="form-switch">
            Don&apos;t have an account?
            <IonButton onClick={onSignup} fill="clear" size="small">
              Sign up
            </IonButton>
          </p>
        </form>

        <IonNote className="form-demo-note">
          <IonIcon icon={informationCircleOutline} aria-hidden="true" />
          This demo accepts any username and password.
        </IonNote>
      </IonContent>
    </IonPage>
  );
};

export default connect<{}, {}, SigninProps>({
  mapDispatchToProps: {
    setIsLoggedIn,
    setUsername,
  },
  component: Signin,
});
