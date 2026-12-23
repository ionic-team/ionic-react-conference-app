import { fireEvent, screen } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it, onTestFinished, vi } from 'vitest';

import { AppContext } from '../data/AppContext';
import { ionicTooling, keynote, lunch, makeState, reactSession } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import SessionDetail from './SessionDetail';

// Shows the favorited session ids from the app state.
const Favorites = () => <output>{useContext(AppContext).state.data.favorites.join(',')}</output>;

const renderSession = (id: string, favorites: number[] = [], conferenceTimeZone = true, tab = 'schedule') =>
  renderWithState(
    <>
      <SessionDetail />
      <Favorites />
    </>,
    {
      state: makeState({ data: { favorites }, settings: { conferenceTimeZone } }),
      url: tab === 'schedule' ? `/tabs/schedule/${id}` : `/tabs/speakers/sessions/${id}`,
      path: tab === 'schedule' ? '/tabs/schedule/:id' : '/tabs/speakers/sessions/:id',
    },
  );

// The favorite button's label says what pressing it does.
const favoriteButton = (container: HTMLElement) =>
  container.querySelector('ion-button[aria-label="Add favorite"]') as HTMLElement;
const removeFavoriteButton = (container: HTMLElement) =>
  container.querySelector('ion-button[aria-label="Remove favorite"]') as HTMLElement;

// The date, time and room rows under the title.
const sessionInfo = () => document.querySelector('.session-info') as HTMLElement;

// The speaker rows and where each one links to.
const speakerLinks = () =>
  Array.from(document.querySelectorAll('ion-item'))
    .filter((item) => item.querySelector('ion-avatar'))
    .map((item) => [item.querySelector('h3')?.textContent, item.getAttribute('router-link')]);

describe('SessionDetail', () => {
  it('shows the session from the URL', () => {
    renderSession(String(ionicTooling.id));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Ionic Tooling');
    expect(document.querySelector('.category-chip')).toHaveTextContent('Tooling');
    expect(sessionInfo()).toHaveTextContent('Wednesday, May 15');
    expect(sessionInfo()).toHaveTextContent('9:45 am – 10:00 am');
    expect(sessionInfo()).toHaveTextContent('Executive Ballroom');
    expect(sessionInfo()).toHaveTextContent('15-minute session');
    expect(document.querySelector('.date-tile')).toHaveTextContent('May');
  });

  it('shows the event badge instead of a category for a general event', () => {
    renderSession(String(lunch.id));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Lunch');
    expect(document.querySelector('.event-badge')).toHaveTextContent('Food & Drink');
    expect(document.querySelector('.category-chip')).toBeNull();
  });

  it('shows a session from a later day', () => {
    renderSession(String(keynote.id));

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(keynote.name);
    expect(sessionInfo()).toHaveTextContent('Thursday, May 16');
    expect(sessionInfo()).toHaveTextContent('9:00 am – 9:45 am');
    expect(sessionInfo()).toHaveTextContent('Grand Ballroom A');
  });

  it('shows the times in the device time zone when the conference time zone is turned off', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: 'America/New_York',
    } as Intl.ResolvedDateTimeFormatOptions);
    onTestFinished(() => {
      vi.restoreAllMocks();
    });

    renderSession(String(ionicTooling.id), [], false);

    expect(sessionInfo()).toHaveTextContent('Wednesday, May 15');
    expect(sessionInfo()).toHaveTextContent('10:45 am – 11:00 am');
    expect(sessionInfo()).toHaveTextContent('Executive Ballroom');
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

  describe('speakers', () => {
    it('lists the session speakers and opens them in the schedule tab', () => {
      renderSession(String(reactSession.id));

      expect(speakerLinks()).toEqual([
        ['Rachel Rabbit', expect.stringMatching(/^\/tabs\/schedule\/speakers\/\S+$/)],
        ['Ted Turtle', expect.stringMatching(/^\/tabs\/schedule\/speakers\/\S+$/)],
      ]);
    });

    it('opens the speakers in the speakers tab when the session was opened from a speaker', () => {
      renderSession(String(reactSession.id), [], true, 'speakers');

      expect(speakerLinks().map(([, link]) => link)).toEqual([
        expect.stringMatching(/^\/tabs\/speakers\/\S+$/),
        expect.stringMatching(/^\/tabs\/speakers\/\S+$/),
      ]);
    });
  });
});
