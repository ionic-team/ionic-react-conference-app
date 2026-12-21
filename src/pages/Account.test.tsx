import { CameraSource } from '@capacitor/camera';
import type * as Ionic from '@ionic/react';
import { act, fireEvent, waitFor } from '@testing-library/react';
import { useContext } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppContext } from '../data/AppContext';
import { makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';
import { getPicture } from '../util/picture';

import Account from './Account';

const { presentActionSheet, presentAlert, presentToast, push } = vi.hoisted(() => ({
  presentActionSheet: vi.fn(),
  presentAlert: vi.fn(),
  presentToast: vi.fn(),
  push: vi.fn(),
}));

// The action sheet, alerts and toast are recorded instead of shown, so a test can press their buttons.
vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof Ionic>()),
  useIonActionSheet: () => [presentActionSheet, vi.fn()],
  useIonAlert: () => [presentAlert, vi.fn()],
  useIonToast: () => [presentToast, vi.fn()],
  useIonRouter: () => ({ push }),
}));

vi.mock('../util/picture', () => ({ getPicture: vi.fn() }));

const initials =
  'https://api.dicebear.com/9.x/initials/svg?seed=ionitron&backgroundColor=e0eafc&textColor=0054e9&fontWeight=600';

// Shows the user from the app state.
const SavedUser = () => {
  const { isLoggedin, username, picture } = useContext(AppContext).state.user;
  return <output>{`${isLoggedin},${username},${picture}`}</output>;
};

const renderAccount = (picture?: string) => {
  const { container, getByRole } = renderWithState(
    <>
      <Account />
      <SavedUser />
    </>,
    { state: makeState({ user: { isLoggedin: true, username: 'ionitron', picture } }) },
  );
  return {
    container,
    picture: () => container.querySelector('.user-avatar img')?.getAttribute('src'),
    item: (text: string) =>
      Array.from(container.querySelectorAll('ion-item')).find((item) => item.textContent === text) as HTMLElement,
    user: () => getByRole('status'),
  };
};

// The options of the overlay that was presented last, and a way to press one of its buttons.
const shown = (present: typeof presentAlert) => {
  const options = present.mock.lastCall![0];
  return {
    options,
    button: (text: string) =>
      options.buttons.find((button: { text: string } | string) => typeof button !== 'string' && button.text === text),
  };
};

describe('Account', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the initials of the username until a picture is picked', () => {
    const { picture } = renderAccount();

    expect(picture()).toBe(initials);
  });

  it('shows the picture the user picked', () => {
    const { picture } = renderAccount('data:image/jpeg;base64,abc');

    expect(picture()).toBe('data:image/jpeg;base64,abc');
  });

  it('offers to take or choose a photo', () => {
    const { item } = renderAccount();

    fireEvent.click(item('Update Picture'));

    const { options } = shown(presentActionSheet);
    expect(options.header).toBe('Update Picture');
    expect(options.buttons.map((button: { text: string }) => button.text)).toEqual([
      'Take Photo',
      'Choose from Library',
      'Cancel',
    ]);
  });

  it('opens the picture options when the picture is tapped', () => {
    const { container } = renderAccount();

    fireEvent.click(container.querySelector('.user-avatar-button')!);

    expect(shown(presentActionSheet).options.header).toBe('Update Picture');
  });

  it('saves the photo chosen from the library', async () => {
    vi.mocked(getPicture).mockResolvedValue('data:image/jpeg;base64,xyz');
    const { item, picture, user } = renderAccount();

    fireEvent.click(item('Update Picture'));
    act(() => shown(presentActionSheet).button('Choose from Library').handler());

    expect(getPicture).toHaveBeenCalledWith(CameraSource.Photos);
    await waitFor(() => expect(picture()).toBe('data:image/jpeg;base64,xyz'));
    expect(user()).toHaveTextContent('true,ionitron,data:image/jpeg;base64,xyz');
  });

  it('keeps the current picture when the camera is closed without a photo', async () => {
    vi.mocked(getPicture).mockResolvedValue(undefined);
    const { item, picture } = renderAccount('data:image/jpeg;base64,abc');

    fireEvent.click(item('Update Picture'));
    await act(async () => shown(presentActionSheet).button('Take Photo').handler());

    expect(getPicture).toHaveBeenCalledWith(CameraSource.Camera);
    expect(picture()).toBe('data:image/jpeg;base64,abc');
  });

  it('offers the initials again once the user has picked a picture', async () => {
    const { item, picture } = renderAccount('data:image/jpeg;base64,abc');

    fireEvent.click(item('Update Picture'));
    const { options, button } = shown(presentActionSheet);
    expect(options.buttons.map((b: { text: string }) => b.text)).toContain('Use Initials');
    act(() => button('Use Initials').handler());

    await waitFor(() => expect(picture()).toBe(initials));
  });

  it('changes the username from an alert that starts with the current one', async () => {
    const { item, user } = renderAccount();

    fireEvent.click(item('Change Username'));

    const { options, button } = shown(presentAlert);
    expect(options.header).toBe('Change Username');
    expect(options.inputs[0].value).toBe('ionitron');
    act(() => button('Ok').handler({ username: 'ionic-fan' }));

    await waitFor(() => expect(user()).toHaveTextContent('true,ionic-fan'));
  });

  describe('change password', () => {
    const openChangePassword = () => {
      const { item } = renderAccount();
      fireEvent.click(item('Change Password'));
      const { options, button } = shown(presentAlert);
      // The page keeps the alert it presented, to change its message
      const alert = { message: options.message } as HTMLIonAlertElement;
      options.onWillPresent({ target: alert });
      return { options, alert, ok: (data: { password: string; confirm: string }) => button('Ok').handler(data) };
    };

    it('asks for the new password twice', () => {
      const { options } = openChangePassword();

      expect(options.header).toBe('Change Password');
      expect(options.inputs.map((input: { name: string; type: string }) => [input.name, input.type])).toEqual([
        ['password', 'password'],
        ['confirm', 'password'],
      ]);
    });

    it('keeps the alert open until a new password is entered', () => {
      const { ok, alert } = openChangePassword();

      expect(ok({ password: '', confirm: '' })).toBe(false);
      expect(alert.message).toBe('Enter a new password');
      expect(presentToast).not.toHaveBeenCalled();
    });

    it('keeps the alert open when the passwords do not match', () => {
      const { ok, alert } = openChangePassword();

      expect(ok({ password: 'secret', confirm: 'secert' })).toBe(false);
      expect(alert.message).toBe('The passwords do not match');
      expect(presentToast).not.toHaveBeenCalled();
    });

    it('confirms the change when the passwords match', () => {
      const { ok } = openChangePassword();

      expect(ok({ password: 'secret', confirm: 'secret' })).toBe(true);
      expect(presentToast).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Your password has been changed.', duration: 3000 }),
      );
    });
  });

  it('asks before signing out, then forgets the user and opens the sign in page', async () => {
    const { item, user } = renderAccount('data:image/jpeg;base64,abc');

    fireEvent.click(item('Sign Out'));

    const { options, button } = shown(presentAlert);
    expect(options.header).toBe('Sign Out?');
    expect(button('Sign Out').role).toBe('destructive');
    expect(push).not.toHaveBeenCalled();
    act(() => button('Sign Out').handler());

    expect(push).toHaveBeenCalledWith('/signin', 'none');
    await waitFor(() => expect(user()).toHaveTextContent('false,undefined,undefined'));
  });

  it('stays signed in when signing out is canceled', () => {
    const { item, user } = renderAccount();

    fireEvent.click(item('Sign Out'));

    const cancel = shown(presentAlert).button('Cancel');
    expect(cancel.role).toBe('cancel');
    expect(cancel.handler).toBeUndefined();
    expect(user()).toHaveTextContent('true,ionitron');
  });
});
