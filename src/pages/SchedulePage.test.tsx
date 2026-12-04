import { setupIonicReact } from '@ionic/react';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { ionicTooling, makeState, reactSession } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import SchedulePage from './SchedulePage';

// The page reads the mode from Ionic's config.
beforeAll(() => {
  setupIonicReact({ mode: 'md' });
});

// The page renders the All and Favorites lists, and hides the one that Favorites only doesn't show.
const lists = (container: HTMLElement) => {
  const [all, favorites] = Array.from(container.querySelectorAll('ion-content ion-list'));
  return { all: all as HTMLElement, favorites: favorites as HTMLElement };
};
const sessionNames = (list: HTMLElement) => Array.from(list.querySelectorAll('h3'), (heading) => heading.textContent);
const groupTimes = (list: HTMLElement) =>
  Array.from(list.querySelectorAll('ion-item-divider')).map((divider) => divider.textContent);

describe('SchedulePage', () => {
  it('lists the sessions grouped by time', () => {
    const { container } = renderWithState(<SchedulePage />, { state: makeState() });
    const { all } = lists(container);

    expect(groupTimes(all)).toEqual(['8:00 am', '9:00 am', '12:00 pm', '1:00 pm']);
    expect(sessionNames(all)).toEqual([
      'Breakfast',
      'Getting Started with Ionic',
      'Ionic Tooling',
      'Lunch',
      "What's New in React",
    ]);
    expect(within(all).getByText(/9:45 am — 10:00 am: Executive Ballroom/)).toBeInTheDocument();
  });

  it('lists only the sessions matching the search text', () => {
    const { container } = renderWithState(<SchedulePage />, { state: makeState({ data: { searchText: 'ionic' } }) });

    expect(groupTimes(lists(container).all)).toEqual(['9:00 am']);
    expect(sessionNames(lists(container).all)).toEqual(['Getting Started with Ionic', 'Ionic Tooling']);
  });

  it('leaves out the sessions of excluded tracks', () => {
    const { container } = renderWithState(<SchedulePage />, {
      state: makeState({ data: { filteredTracks: ['Ionic', 'React', 'Tooling'] } }),
    });

    expect(sessionNames(lists(container).all)).toEqual([
      'Getting Started with Ionic',
      'Ionic Tooling',
      "What's New in React",
    ]);
  });

  it('shows the favorited sessions in the hidden favorites list', () => {
    const { container } = renderWithState(<SchedulePage />, {
      state: makeState({ data: { favorites: [reactSession.id, ionicTooling.id] } }),
    });

    expect(sessionNames(lists(container).favorites)).toEqual(['Ionic Tooling', "What's New in React"]);
    // jsdom returns an empty computed display for ion-list, so check the inline style the page sets.
    expect(lists(container).favorites.style.display).toBe('none');
  });

  it('shows only the favorites list when Favorites only is on', () => {
    const { container } = renderWithState(<SchedulePage />, {
      state: makeState({ data: { favorites: [ionicTooling.id], favoritesOnly: true } }),
    });

    expect(sessionNames(lists(container).favorites)).toEqual(['Ionic Tooling']);
    expect(lists(container).favorites.style.display).toBe('');
    expect(lists(container).all.style.display).toBe('none');
  });

  describe('filter chips', () => {
    const chips = (container: HTMLElement) => Array.from(container.querySelectorAll<HTMLButtonElement>('.filter-chip'));
    const selected = (container: HTMLElement) =>
      chips(container).map((chip) => chip.classList.contains('filter-chip-selected'));

    it('shows unselected Favorites and Tracks chips when nothing is filtered', () => {
      const { container } = renderWithState(<SchedulePage />, { state: makeState() });

      expect(chips(container).map((chip) => chip.textContent)).toEqual(['Favorites', 'Tracks']);
      expect(selected(container)).toEqual([false, false]);
      expect(screen.getByRole('button', { name: 'Favorites' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('selects the chips and counts the shown tracks when filtered', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { favoritesOnly: true, filteredTracks: ['Ionic', 'React'] } }),
      });

      expect(chips(container).map((chip) => chip.textContent)).toEqual(['Favorites', '2 of 4 Tracks']);
      expect(chips(container)[1]).toHaveAttribute('aria-haspopup', 'dialog');
      expect(selected(container)).toEqual([true, true]);
      expect(screen.getByRole('button', { name: 'Favorites' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('names the track when only one track is shown', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { filteredTracks: ['React'] } }),
      });

      expect(chips(container)[1].textContent).toBe('React');
    });

    it('turns Favorites only on and off from the Favorites chip', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { favorites: [ionicTooling.id] } }),
      });
      const favoritesChip = screen.getByRole('button', { name: 'Favorites' });

      fireEvent.click(favoritesChip);
      expect(favoritesChip).toHaveAttribute('aria-pressed', 'true');
      expect(lists(container).all.style.display).toBe('none');

      fireEvent.click(favoritesChip);
      expect(favoritesChip).toHaveAttribute('aria-pressed', 'false');
      expect(lists(container).all.style.display).toBe('');
    });

    it('does not show the Filtered by line', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { favoritesOnly: true } }),
      });

      expect(container.querySelector('.filtered-by')).toBeNull();
    });
  });

  describe('Filtered by line on iOS', () => {
    beforeAll(() => {
      setupIonicReact({ mode: 'ios' });
    });

    afterAll(() => {
      setupIonicReact({ mode: 'md' });
    });

    it('shows no Filtered by line or chips when nothing is filtered', () => {
      const { container } = renderWithState(<SchedulePage />, { state: makeState() });

      expect(container.querySelector('.filtered-by')).toBeNull();
      expect(container.querySelector('.filter-chip')).toBeNull();
    });

    it('lists the active filters', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { favoritesOnly: true, filteredTracks: ['Ionic', 'React'] } }),
      });

      expect(container.querySelector('.filtered-by')?.textContent).toBe('Filtered by: Favorites, 2 of 4 Tracks');
      expect(container.querySelector('.filtered-by')).toHaveAttribute('aria-haspopup', 'dialog');
    });

    it('lists only the track filter when favorites are not filtered', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { filteredTracks: ['React'] } }),
      });

      expect(container.querySelector('.filtered-by')?.textContent).toBe('Filtered by: React');
    });
  });

  it('shows an empty state when no session matches', () => {
    renderWithState(<SchedulePage />, { state: makeState({ data: { filteredTracks: [] } }) });

    expect(screen.getByText('No Sessions Found')).toBeInTheDocument();
  });
});
