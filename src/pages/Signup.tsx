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

interface SignupProps {
  setIsLoggedIn: typeof setIsLoggedIn;
  setUsername: typeof setUsername;
}

const Signup: React.FC<SignupProps> = ({ setIsLoggedIn, setUsername: setUsernameAction }) => {
  const ios = getMode() === 'ios';
  const router = useIonRouter();
  const [signup, setSignup] = useState({ username: '', password: '' });
  const [submitted, setSubmitted] = useState(false);
  // A field shows its error once it has been left, or the form has been submitted
  const [touched, setTouched] = useState({ username: false, password: false });
  const usernameTouched = submitted || touched.username;
  const passwordTouched = submitted || touched.password;

  // On iOS, the one line under the form names every required field left empty
  const missing = requiredMessage([
    { label: 'Username', invalid: !signup.username, touched: usernameTouched },
    { label: 'Password', invalid: !signup.password, touched: passwordTouched },
  ]);

  const onSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    if (signup.username && signup.password) {
      await setIsLoggedIn(true);
      await setUsernameAction(signup.username);
      router.push('/tabs/schedule', 'root');
    }
  };

  const onSignin = () => {
    router.push('/signin', 'root');
  };

  const field = (name: 'username' | 'password') => ({
    value: signup[name],
    name,
    className: validationClasses(!!signup[name], name === 'username' ? usernameTouched : passwordTouched),
    onIonBlur: () => setTouched((current) => ({ ...current, [name]: true })),
    onIonInput: (e: CustomEvent<{ value?: string | null }>) =>
      setSignup((current) => ({ ...current, [name]: e.detail.value ?? '' })),
    required: true,
  });

  return (
    <IonPage id="signup-page">
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton></IonMenuButton>
          </IonButtons>
          <IonTitle>Sign Up</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="grouped">
        <div className="form-header">
          <div className="form-logo" aria-hidden="true"></div>
          <h1>Create your account</h1>
          <IonText color="medium">
            <p>Keep your favorite sessions across visits.</p>
          </IonText>
        </div>

        <form onSubmit={onSignup} noValidate>
          {ios ? (
            <>
              <IonList inset>
                <IonItem>
                  <IonInput
                    {...field('username')}
                    label="Username"
                    placeholder="Choose a username"
                    type="text"
                    spellcheck={false}
                    autocapitalize="off"
                    autocomplete="username"
                    enterkeyhint="next"
                    aria-describedby="signup-hint"
                  />
                </IonItem>
                <IonItem>
                  <IonInput
                    {...field('password')}
                    label="Password"
                    placeholder="Choose a password"
                    type="password"
                    autocomplete="new-password"
                    enterkeyhint="go"
                    aria-describedby="signup-hint"
                  >
                    <IonInputPasswordToggle slot="end" />
                  </IonInput>
                </IonItem>
              </IonList>
              <IonNote id="signup-hint" className={`group-footer form-hint${missing ? ' form-hint-error' : ''}`}>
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
                placeholder="Choose a username"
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
                autocomplete="new-password"
                enterkeyhint="go"
                placeholder="Choose a password"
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
              Create Account
            </IonButton>
          </div>

          <p className="form-switch">
            Already have an account?
            <IonButton onClick={onSignin} fill="clear" size="small">
              Sign in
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

export default connect<{}, {}, SignupProps>({
  mapDispatchToProps: {
    setIsLoggedIn,
    setUsername,
  },
  component: Signup,
});
