import { fireEvent, screen } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { AppContext } from '../data/AppContext';
import { ionicTooling, keynote, makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import SessionDetail from './SessionDetail';

// Shows the favorited session ids from the app state.
const Favorites = () => <output>{useContext(AppContext).state.data.favorites.join(',')}</output>;

const renderSession = (id: string, favorites: number[] = [], conferenceTimeZone = true) =>
  renderWithState(
    <>
      <SessionDetail />
      <Favorites />
    </>,
    {
      state: makeState({ data: { favorites }, settings: { conferenceTimeZone } }),
      url: `/tabs/schedule/${id}`,
      path: '/tabs/schedule/:id',
    },
  );

// The favorite button's label says what pressing it does.
const favoriteButton = (container: HTMLElement) =>
  container.querySelector('ion-button[aria-label="Add favorite"]') as HTMLElement;
const removeFavoriteButton = (container: HTMLElement) =>
  container.querySelector('ion-button[aria-label="Remove favorite"]') as HTMLElement;

describe('SessionDetail', () => {
  it('shows the session from the URL', () => {
    renderSession(String(ionicTooling.id));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ionic Tooling');
    expect(screen.getByText('Tooling')).toBeInTheDocument();
    expect(screen.getByText(/9:45 am – 10:00 am/)).toHaveTextContent('Executive Ballroom');
  });

  it('shows the day of the session above its times', () => {
    renderSession(String(ionicTooling.id));

    expect(screen.getByText(/9:45 am – 10:00 am/).innerHTML).toMatch(
      /^Wednesday, May 15<br>9:45 am – 10:00 am<br>Executive Ballroom$/,
    );
  });

  it('shows a session from a later day', () => {
    renderSession(String(keynote.id));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Keynote: The Future of Ionic');
    expect(screen.getByText(/9:00 am – 9:45 am/)).toHaveTextContent('Thursday, May 16');
  });

  it('shows the times in the device time zone when the conference time zone is turned off', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: 'America/New_York',
    } as Intl.ResolvedDateTimeFormatOptions);
    onTestFinished(() => {
      vi.restoreAllMocks();
    });

    renderSession(String(ionicTooling.id), [], false);

    expect(screen.getByText(/10:45 am – 11:00 am/)).toHaveTextContent('Wednesday, May 15');
  });

  it('favorites and unfavorites the session', () => {
    const { container } = renderSession(String(ionicTooling.id));

    fireEvent.click(favoriteButton(container));
    expect(screen.getByRole('status')).toHaveTextContent(new RegExp(`^${ionicTooling.id}$`));
    expect(favoriteButton(container)).toBeNull();

    fireEvent.click(removeFavoriteButton(container));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(removeFavoriteButton(container)).toBeNull();
  });

  it('shows a message for an unknown session', () => {
    renderSession('999');

    expect(screen.getByText('Session not found')).toBeInTheDocument();
  });
});
