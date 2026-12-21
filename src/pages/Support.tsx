import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonPage,
  IonButtons,
  IonMenuButton,
  IonButton,
  IonIcon,
  IonItem,
  IonList,
  IonNote,
  IonText,
  IonTextarea,
  getMode,
  useIonAlert,
  useIonToast,
  useIonViewWillEnter,
  useIonViewWillLeave,
} from '@ionic/react';
import { informationCircleOutline } from 'ionicons/icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';

import { useLeaveGuard } from '../data/LeaveGuardContext';
import { keepLogoClear } from '../util/keepLogoClear';
import { requiredMessage } from '../util/requiredMessage';
import { validationClasses } from '../util/validation';

const Support: React.FC = () => {
  const ios = getMode() === 'ios';
  const contentRef = useRef<HTMLIonContentElement>(null);
  const [present, dismiss] = useIonToast();
  const [supportMessage, setSupportMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [touched, setTouched] = useState(false);
  const [isShowing, setIsShowing] = useState(false);
  const [presentAlert] = useIonAlert();
  const { registerConfirmLeave } = useLeaveGuard();
  const hasUnsentMessage = supportMessage.trim() !== '';

  useIonViewWillEnter(() => {
    setIsShowing(true);
  });

  useIonViewWillLeave(() => {
    setIsShowing(false);
  });

  // Ask before leaving while this page is showing a message that has not been submitted.
  useEffect(() => {
    if (!isShowing || !hasUnsentMessage) {
      return;
    }
    return registerConfirmLeave((leave) => {
      presentAlert({
        header: 'Leave this page?',
        message: 'Are you sure you want to leave this page? Your support message will not be submitted.',
        buttons: [
          { text: 'Stay', role: 'cancel' },
          { text: 'Leave', handler: leave },
        ],
      });
    });
  }, [isShowing, hasUnsentMessage, presentAlert, registerConfirmLeave]);

  const onKeyboardDidShow = useCallback(() => keepLogoClear(contentRef.current), []);
  useEffect(() => {
    window.addEventListener('ionKeyboardDidShow', onKeyboardDidShow);
    return () => window.removeEventListener('ionKeyboardDidShow', onKeyboardDidShow);
  }, [onKeyboardDidShow]);

  // On iOS, the one line under the form names every required field left empty
  const missing = requiredMessage([
    { label: 'Support message', invalid: !supportMessage, touched: submitted || touched },
  ]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);

    if (supportMessage) {
      setSupportMessage('');
      setSubmitted(false);
      setTouched(false);

      // The hook only shows one toast at a time and ignores new ones while one is open, so close a confirmation
      // that is still open before showing the next.
      await dismiss();
      present({
        message: 'Your message was not sent. This is a demo.',
        duration: 3000,
      });
    }
  };

  const field = {
    value: supportMessage,
    name: 'supportQuestion',
    rows: 6,
    placeholder: 'Describe your question or issue',
    className: validationClasses(!!supportMessage, submitted || touched),
    onIonBlur: () => setTouched(true),
    onIonInput: (e: CustomEvent<{ value?: string | null }>) => setSupportMessage(e.detail.value ?? ''),
    required: true,
  };

  return (
    <IonPage id="support-page">
      <IonHeader>
        <IonToolbar>
          <IonButtons slot="start">
            <IonMenuButton></IonMenuButton>
          </IonButtons>
          <IonTitle>Support</IonTitle>
        </IonToolbar>
      </IonHeader>
      <IonContent className="grouped" ref={contentRef}>
        <div className="form-header">
          <div className="form-logo form-logo-small" aria-hidden="true"></div>
          <h1>How can we help?</h1>
          <IonText color="medium">
            <p>Send the conference team a message.</p>
          </IonText>
        </div>

        <form onSubmit={submit} noValidate>
          {ios ? (
            <>
              <IonList inset>
                <IonItem>
                  <IonTextarea {...field} label="Message" labelPlacement="stacked" aria-describedby="support-hint" />
                </IonItem>
              </IonList>
              <IonNote id="support-hint" className={`group-footer form-hint${missing ? ' form-hint-error' : ''}`}>
                {missing ?? 'Ask a question or tell us what went wrong'}
              </IonNote>
            </>
          ) : (
            <div className="form-fields">
              <IonTextarea
                {...field}
                label="Message"
                labelPlacement="floating"
                fill="solid"
                errorText="Support message is required"
              />
            </div>
          )}

          <div className="form-actions">
            <IonButton expand="block" type="submit">
              Send
            </IonButton>
          </div>
        </form>

        <IonNote className="form-demo-note">
          <IonIcon icon={informationCircleOutline} aria-hidden="true" />
          This is a demo. No real support requests will be submitted.
        </IonNote>
      </IonContent>
    </IonPage>
  );
};

export default Support;
