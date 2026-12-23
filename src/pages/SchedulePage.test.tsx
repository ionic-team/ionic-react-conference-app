import { setupIonicReact } from '@ionic/react';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it, onTestFinished, vi } from 'vitest';

import { GENERAL_FILTER } from '../models/Schedule';
import { ionicTooling, keynote, makeState, reactSession } from '../testing/fixtures';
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

// The day row, in the main header on md and in the collapsible header inside the content on iOS.
const daySegments = (container: HTMLElement) => Array.from(container.querySelectorAll('ion-segment'));
const inContent = (element: Element) => element.closest('ion-content') !== null;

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
    expect(within(all).getByText(/9:45 am – 10:00 am · Executive Ballroom/)).toBeInTheDocument();
  });

  it('shows times in the device time zone when the conference time zone is turned off', () => {
    vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      timeZone: 'America/New_York',
    } as Intl.ResolvedDateTimeFormatOptions);
    onTestFinished(() => {
      vi.restoreAllMocks();
    });

    const { container } = renderWithState(<SchedulePage />, {
      state: makeState({ settings: { conferenceTimeZone: false } }),
    });
    const { all } = lists(container);

    expect(groupTimes(all)).toEqual(['9:00 am', '10:00 am', '1:00 pm', '2:00 pm']);
    expect(within(all).getByText(/10:45 am – 11:00 am · Executive Ballroom/)).toBeInTheDocument();
    // The days stay the conference days.
    expect(Array.from(daySegments(container)[0].querySelectorAll('.day-number'), (day) => day.textContent)).toEqual([
      '15',
      '16',
    ]);
  });

  it('shows times on a 24-hour clock when that time format is picked', () => {
    const { container } = renderWithState(<SchedulePage />, { state: makeState({ settings: { timeFormat: '24h' } }) });
    const { all } = lists(container);

    expect(groupTimes(all)).toEqual(['08:00', '09:00', '12:00', '13:00']);
    expect(within(all).getByText(/09:45 – 10:00 · Executive Ballroom/)).toBeInTheDocument();
  });

  describe('day row', () => {
    it('shows a button for each day', () => {
      const { container } = renderWithState(<SchedulePage />, { state: makeState() });
      const buttons = Array.from(daySegments(container)[0].querySelectorAll('ion-segment-button'));

      expect(buttons.map((button) => button.querySelector('.day-weekday')?.textContent)).toEqual(['Wed', 'Thu']);
      expect(buttons.map((button) => button.querySelector('.day-number')?.textContent)).toEqual(['15', '16']);
      expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
        'Wednesday, May 15',
        'Thursday, May 16',
      ]);
    });

    it('is only in the main header on md', () => {
      const { container } = renderWithState(<SchedulePage />, { state: makeState() });

      expect(daySegments(container).map(inContent)).toEqual([false]);
    });

    it('shows the sessions of the first day until another day is selected', () => {
      const { container } = renderWithState(<SchedulePage />, { state: makeState() });

      expect(sessionNames(lists(container).all)).not.toContain(keynote.name);
    });

    it('shows the sessions of the selected day', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { selectedDate: '2047-05-16' } }),
      });

      expect(groupTimes(lists(container).all)).toEqual(['9:00 am']);
      expect(sessionNames(lists(container).all)).toEqual([keynote.name]);
    });

    it('searches only the selected day', () => {
      const { container } = renderWithState(<SchedulePage />, {
        // "What" is in a session name on both days.
        state: makeState({ data: { searchText: 'what', selectedDate: '2047-05-16' } }),
      });

      expect(sessionNames(lists(container).all)).toEqual([keynote.name]);
    });
  });

  it('lists only the sessions matching the search text', () => {
    const { container } = renderWithState(<SchedulePage />, { state: makeState({ data: { searchText: 'ionic' } }) });

    expect(groupTimes(lists(container).all)).toEqual(['9:00 am']);
    expect(sessionNames(lists(container).all)).toEqual(['Getting Started with Ionic', 'Ionic Tooling']);
  });

  it('leaves out the sessions of excluded categories', () => {
    const { container } = renderWithState(<SchedulePage />, {
      state: makeState({ data: { filteredCategories: [GENERAL_FILTER, 'Ionic', 'React'] } }),
    });

    expect(sessionNames(lists(container).all)).toEqual([
      'Breakfast',
      'Getting Started with Ionic',
      'Lunch',
      "What's New in React",
    ]);
  });

  it('leaves out the general events when General is deselected', () => {
    const { container } = renderWithState(<SchedulePage />, {
      state: makeState({ data: { filteredCategories: ['Ionic', 'React', 'Tooling'] } }),
    });

    expect(groupTimes(lists(container).all)).toEqual(['9:00 am', '1:00 pm']);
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

    it('shows unselected Favorites and Categories chips when nothing is filtered', () => {
      const { container } = renderWithState(<SchedulePage />, { state: makeState() });

      expect(chips(container).map((chip) => chip.textContent)).toEqual(['Favorites', 'Categories']);
      expect(selected(container)).toEqual([false, false]);
      expect(screen.getByRole('button', { name: 'Favorites' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('selects the chips and counts the shown categories when filtered', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { favoritesOnly: true, filteredCategories: [GENERAL_FILTER, 'Ionic', 'React'] } }),
      });

      expect(chips(container).map((chip) => chip.textContent)).toEqual(['Favorites', '2 of 3 Categories']);
      expect(chips(container)[1]).toHaveAttribute('aria-haspopup', 'dialog');
      expect(selected(container)).toEqual([true, true]);
      expect(screen.getByRole('button', { name: 'Favorites' })).toHaveAttribute('aria-pressed', 'true');
    });

    it('names the category when only one category is shown', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { filteredCategories: [GENERAL_FILTER, 'React'] } }),
      });

      expect(chips(container)[1].textContent).toBe('React');
    });

    it('says No General when every category but not General is shown', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { filteredCategories: ['Ionic', 'React', 'Tooling'] } }),
      });

      expect(chips(container)[1].textContent).toBe('No General');
      expect(selected(container)).toEqual([false, true]);
    });

    it('adds No General to the shown categories when General is hidden too', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { filteredCategories: ['Ionic', 'React'] } }),
      });

      expect(chips(container)[1].textContent).toBe('2 of 3 Categories, No General');
    });

    it('names the category and adds No General when only one category is shown', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { filteredCategories: ['React'] } }),
      });

      expect(chips(container)[1].textContent).toBe('React, No General');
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

    it('shows the day row only in the collapsible header', () => {
      const { container } = renderWithState(<SchedulePage />, { state: makeState() });

      expect(daySegments(container).map(inContent)).toEqual([true]);
    });

    it('shows no Filtered by line or chips when nothing is filtered', () => {
      const { container } = renderWithState(<SchedulePage />, { state: makeState() });

      expect(container.querySelector('.filtered-by')).toBeNull();
      expect(container.querySelector('.filter-chip')).toBeNull();
    });

    it('lists the active filters', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { favoritesOnly: true, filteredCategories: [GENERAL_FILTER, 'Ionic', 'React'] } }),
      });

      expect(container.querySelector('.filtered-by')?.textContent).toBe('Filtered by: Favorites, 2 of 3 Categories');
      expect(container.querySelector('.filtered-by')).toHaveAttribute('aria-haspopup', 'dialog');
    });

    it('lists only the category filter when favorites are not filtered', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { filteredCategories: [GENERAL_FILTER, 'React'] } }),
      });

      expect(container.querySelector('.filtered-by')?.textContent).toBe('Filtered by: React');
    });

    it('lists No General when only the general events are hidden', () => {
      const { container } = renderWithState(<SchedulePage />, {
        state: makeState({ data: { filteredCategories: ['Ionic', 'React', 'Tooling'] } }),
      });

      expect(container.querySelector('.filtered-by')?.textContent).toBe('Filtered by: No General');
    });
  });

  it('shows an empty state when nothing is selected, general events included', () => {
    renderWithState(<SchedulePage />, { state: makeState({ data: { filteredCategories: [] } }) });

    expect(screen.getByText('No Sessions Found')).toBeInTheDocument();
  });
});
