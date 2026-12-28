import { IonRouterContext, NavContext } from '@ionic/react';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import type { PropsWithChildren } from 'react';
import { useContext, useEffect } from 'react';
import { describe, expect, it, vi } from 'vitest';

import type { ConfirmLeave } from '../data/LeaveGuardContext';
import { useLeaveGuard } from '../data/LeaveGuardContext';
import { LeaveGuardProvider } from '../data/LeaveGuardProvider';
import { makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import Menu from './Menu';

// Stands in for a page that asks before it is left.
const AskBeforeLeaving = ({ confirm }: { confirm: ConfirmLeave }) => {
  const { registerConfirmLeave } = useLeaveGuard();
  useEffect(() => registerConfirmLeave(confirm), [confirm, registerConfirmLeave]);
  return null;
};

// Records the navigations of the menu's links and of the router.
const RecordNavigation = ({
  navigate,
  push,
  children,
}: PropsWithChildren<{ navigate: () => void; push: () => void }>) => {
  const nav = useContext(NavContext);
  const router = useContext(IonRouterContext);
  return (
    <NavContext.Provider value={{ ...nav, navigate }}>
      <IonRouterContext.Provider value={{ ...router, push }}>{children}</IonRouterContext.Provider>
    </NavContext.Provider>
  );
};

const renderAskingMenu = (url: string) => {
  const confirm = vi.fn();
  const navigate = vi.fn();
  const push = vi.fn();
  renderWithState(
    <RecordNavigation navigate={navigate} push={push}>
      <LeaveGuardProvider>
        <AskBeforeLeaving confirm={confirm} />
        <Menu />
      </LeaveGuardProvider>
    </RecordNavigation>,
    { state: makeState(), url },
  );
  return { confirm, navigate, push };
};

describe('Menu', () => {
  it('links to the conference pages', async () => {
    renderWithState(<Menu />, { state: makeState() });

    expect(await screen.findByText('Schedule')).toBeInTheDocument();
    for (const page of ['Schedule', 'Speakers', 'Map', 'About', 'Support']) {
      expect(screen.getByText(page)).toBeInTheDocument();
    }
    expect(screen.getByText('Show Tutorial')).toBeInTheDocument();
  });

  it('shows the conference and groups its pages', async () => {
    const { container } = renderWithState(<Menu />, { state: makeState() });

    expect(await screen.findByText('Ionic Conference')).toBeInTheDocument();
    expect(container.querySelector('.menu-brand p')?.textContent).toBe('May 15–16, 2047 · Madison, WI');
    expect(Array.from(container.querySelectorAll('ion-list-header'), (header) => header.textContent)).toEqual([
      'Conference',
      'App',
    ]);
  });

  it('offers a card to sign in when logged out', async () => {
    const { container } = renderWithState(<Menu />, { state: makeState({ user: { isLoggedin: false } }) });

    const guest = await waitFor(() => container.querySelector('.menu-guest')!);
    expect(guest.querySelector('h2')?.textContent).toBe('Sign In');
    expect(guest.getAttribute('router-link') ?? guest.getAttribute('routerLink') ?? guest.getAttribute('href')).toBe(
      '/signin',
    );
    expect(container.querySelector('.menu-user')).toBeNull();
    expect(screen.queryByText('Sign Out')).not.toBeInTheDocument();
  });

  it('shows who is logged in with their initials and offers Sign Out', async () => {
    const { container } = renderWithState(<Menu />, {
      state: makeState({ user: { isLoggedin: true, username: 'ionitron' } }),
    });

    const user = await waitFor(() => container.querySelector('.menu-user')!);
    expect(user.querySelector('h2')?.textContent).toBe('ionitron');
    expect(user.querySelector('ion-avatar img')?.getAttribute('src')).toBe(
      'https://api.dicebear.com/9.x/initials/svg?seed=ionitron&backgroundColor=e0eafc&textColor=0054e9&fontWeight=600',
    );
    expect(screen.getByText('Sign Out')).toBeInTheDocument();
    expect(container.querySelector('.menu-guest')).toBeNull();
  });

  it('shows the picture the user picked', async () => {
    const { container } = renderWithState(<Menu />, {
      state: makeState({ user: { isLoggedin: true, username: 'ionitron', picture: 'data:image/jpeg;base64,abc' } }),
    });

    const user = await waitFor(() => container.querySelector('.menu-user')!);
    expect(user.querySelector('ion-avatar img')?.getAttribute('src')).toBe('data:image/jpeg;base64,abc');
  });

  it('shows Settings when logged out', async () => {
    renderWithState(<Menu />, { state: makeState({ user: { isLoggedin: false } }) });

    expect(await screen.findByText('Settings')).toBeInTheDocument();
  });

  it('shows Settings when logged in', async () => {
    renderWithState(<Menu />, { state: makeState({ user: { isLoggedin: true, username: 'ionitron' } }) });

    expect(await screen.findByText('Sign Out')).toBeInTheDocument();
    expect(screen.getByText('Settings')).toBeInTheDocument();
  });

  it('Sign Out logs out and opens the schedule', async () => {
    const push = vi.fn();
    const { container } = renderWithState(
      <RecordNavigation navigate={vi.fn()} push={push}>
        <Menu />
      </RecordNavigation>,
      {
        state: makeState({ user: { isLoggedin: true, username: 'ionitron', picture: 'data:image/jpeg;base64,abc' } }),
        url: '/account',
      },
    );

    fireEvent.click(await screen.findByText('Sign Out'));

    // It opens the schedule directly, not the /logout route, so Ionic transitions away from the page that is showing.
    expect(push).toHaveBeenCalledWith('/tabs/schedule', 'none');
    await waitFor(() => expect(container.querySelector('.menu-guest')).not.toBeNull());
    expect(container.querySelector('.menu-user')).toBeNull();
  });

  it('opens the account from who is logged in', async () => {
    const push = vi.fn();
    const { container } = renderWithState(
      <RecordNavigation navigate={vi.fn()} push={push}>
        <LeaveGuardProvider>
          <Menu />
        </LeaveGuardProvider>
      </RecordNavigation>,
      { state: makeState({ user: { isLoggedin: true, username: 'ionitron' } }), url: '/tabs/schedule' },
    );

    fireEvent.click(await waitFor(() => container.querySelector('.menu-user')!));

    expect(push).toHaveBeenCalledWith('/account', 'none');
  });

  it('asks the page that is showing before opening another page', async () => {
    const { confirm, navigate, push } = renderAskingMenu('/support');

    fireEvent.click(await screen.findByText('Schedule'));
    expect(confirm).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByText('Show Tutorial'));
    expect(confirm).toHaveBeenCalledTimes(2);

    // Nothing opens until the page agrees to be left.
    expect(navigate).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();

    confirm.mock.calls[0][0]();
    expect(push).toHaveBeenCalledWith('/tabs/schedule', 'none');
  });

  it('does not ask when opening the page that is showing', async () => {
    const { confirm } = renderAskingMenu('/support');

    fireEvent.click(await screen.findByText('Support'));

    expect(confirm).not.toHaveBeenCalled();
  });
});
