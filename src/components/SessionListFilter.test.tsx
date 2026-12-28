import type * as Ionic from '@ionic/react';
import { setupIonicReact } from '@ionic/react';
import { fireEvent, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useContext } from 'react';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import { AppContext } from '../data/AppContext';
import { getFilteredSchedule } from '../data/selectors';
import type { AppState } from '../data/state';
import { GENERAL_FILTER } from '../models/Schedule';
import { makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import SessionListFilter from './SessionListFilter';

// Tests run on the server build of Ionic's React wrappers, which renders ion-checkbox without setting its properties
// or listening for its events. This stand-in sets them the way the browser build does.
vi.mock('@ionic/react', async (importOriginal) => {
  const ionic = await importOriginal<typeof Ionic>();
  const { createElement, useEffect, useLayoutEffect, useRef } = await import('react');
  const standIn =
    (tagName: string) =>
    ({ children, onIonChange, ...props }: { children?: ReactNode; onIonChange: (event: Event) => void }) => {
      const ref = useRef<HTMLElement>(null);
      useLayoutEffect(() => {
        Object.assign(ref.current!, props);
      });
      useEffect(() => {
        const element = ref.current!;
        element.addEventListener('ionChange', onIonChange);
        return () => element.removeEventListener('ionChange', onIonChange);
      }, [onIonChange]);
      return createElement(tagName, { ref }, children);
    };
  return { ...ionic, IonCheckbox: standIn('ion-checkbox') };
});

// The filter reads the mode from Ionic's config. In md it shows Reset in the header as well as the footer.
beforeAll(() => {
  setupIonicReact({ mode: 'md' });
});

// Shows the included categories from the app state.
const FilteredCategories = () => <output>{useContext(AppContext).state.data.filteredCategories.join(',')}</output>;

// Shows the names of the sessions the schedule lists for the first day.
const ShownSessions = () => {
  const { state } = useContext(AppContext);
  return (
    <span data-testid="shown-sessions">
      {getFilteredSchedule(state)
        .groups.flatMap((group) => group.sessions.map((session) => session.name))
        .join(',')}
    </span>
  );
};

// The category checkboxes, in the order they are listed.
const checkboxes = () => Array.from(document.querySelectorAll<HTMLIonCheckboxElement>('ion-checkbox'));
const toggle = (value: string) =>
  fireEvent(
    checkboxes().find((checkbox) => checkbox.value === value)!,
    new CustomEvent('ionChange'),
  );

// Shows whether the app state only shows favorites.
const FavoritesOnly = () => (
  <span data-testid="favorites-only">{String(useContext(AppContext).state.data.favoritesOnly)}</span>
);

const renderFilter = (favoritesOnly = false, data: Partial<AppState['data']> = {}) => {
  const onDismissModal = vi.fn();
  renderWithState(
    <>
      <SessionListFilter onDismissModal={onDismissModal} />
      <FilteredCategories />
      <ShownSessions />
      <FavoritesOnly />
    </>,
    { state: makeState({ data: { favoritesOnly, ...data } }) },
  );
  return { onDismissModal };
};

describe('SessionListFilter', () => {
  it('lists General and the categories under Categories, each with a dot in its color and no icon', () => {
    renderFilter();
    const rows = checkboxes().map((checkbox) => checkbox.closest('ion-item')!);

    expect(screen.getByText('Categories')).toBeInTheDocument();
    expect(checkboxes().map((checkbox) => checkbox.value)).toEqual([GENERAL_FILTER, 'Ionic', 'React', 'Tooling']);
    expect(checkboxes().map((checkbox) => checkbox.textContent)).toEqual(['General', 'Ionic', 'React', 'Tooling']);
    expect(checkboxes().every((checkbox) => checkbox.checked)).toBe(true);
    expect(rows.map((row) => row.style.getPropertyValue('--category-color'))).toEqual([
      'var(--ion-color-general)',
      'var(--ion-color-ionic)',
      'var(--ion-color-react)',
      'var(--ion-color-tooling)',
    ]);
    for (const row of rows) {
      expect(row.querySelector('.category-dot')).toHaveAttribute('aria-hidden', 'true');
      expect(row.querySelector('ion-icon')).toBeNull();
    }
  });

  it('sorts General alphabetically in with the categories', () => {
    renderFilter(false, {
      allCategories: ['Angular', 'Ionic', 'React', 'Tooling'],
      filteredCategories: [GENERAL_FILTER, 'Angular', 'Ionic', 'React', 'Tooling'],
    });

    expect(checkboxes().map((checkbox) => checkbox.textContent)).toEqual([
      'Angular',
      'General',
      'Ionic',
      'React',
      'Tooling',
    ]);
  });

  it('hides and shows the general events with the General checkbox once Done is tapped', () => {
    renderFilter();

    toggle(GENERAL_FILTER);
    expect(checkboxes()[0].checked).toBe(false);
    fireEvent.click(screen.getByText('Done'));
    expect(screen.getByRole('status')).toHaveTextContent(/^Ionic,React,Tooling$/);
    expect(screen.getByTestId('shown-sessions')).toHaveTextContent(
      /^Getting Started with Ionic,Ionic Tooling,What's New in React$/,
    );

    toggle(GENERAL_FILTER);
    fireEvent.click(screen.getByText('Done'));
    expect(screen.getByRole('status')).toHaveTextContent(/^Ionic,React,Tooling,General$/);
    expect(screen.getByTestId('shown-sessions')).toHaveTextContent(
      /^Breakfast,Getting Started with Ionic,Ionic Tooling,Lunch,What's New in React$/,
    );
  });

  it('hides a category with its checkbox and keeps the general events', () => {
    renderFilter();

    toggle('Ionic');
    fireEvent.click(screen.getByText('Done'));

    expect(screen.getByRole('status')).toHaveTextContent(/^General,React,Tooling$/);
    expect(screen.getByTestId('shown-sessions')).toHaveTextContent(
      /^Breakfast,Ionic Tooling,Lunch,What's New in React$/,
    );
  });

  it('Deselect All empties the schedule and Select All includes General and every category again once Done is tapped', () => {
    const { onDismissModal } = renderFilter();

    fireEvent.click(screen.getByText('Deselect All'));
    expect(screen.getByRole('status')).toHaveTextContent(/^General,Ionic,React,Tooling$/);
    fireEvent.click(screen.getByText('Done'));
    expect(screen.getByRole('status')).toHaveTextContent(/^$/);
    expect(screen.getByTestId('shown-sessions')).toHaveTextContent(/^$/);
    expect(onDismissModal).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByText('Select All'));
    fireEvent.click(screen.getByText('Done'));
    expect(screen.getByRole('status')).toHaveTextContent(/^General,Ionic,React,Tooling$/);
    expect(screen.getByTestId('shown-sessions')).toHaveTextContent(
      /^Breakfast,Getting Started with Ionic,Ionic Tooling,Lunch,What's New in React$/,
    );
  });

  it('Done keeps Favorites only on when it was on', () => {
    renderFilter(true);

    fireEvent.click(screen.getByText('Done'));

    expect(screen.getByTestId('favorites-only')).toHaveTextContent('true');
  });

  it('Reset deselects every category and turns off Favorites only once Done is tapped', () => {
    renderFilter(true);

    fireEvent.click(screen.getByText('Reset'));
    fireEvent.click(screen.getByText('Done'));

    expect(screen.getByRole('status')).toHaveTextContent(/^$/);
    expect(screen.getByTestId('favorites-only')).toHaveTextContent('false');
  });
});

describe('SessionListFilter in iOS', () => {
  beforeAll(() => {
    setupIonicReact({ mode: 'ios' });
  });

  afterAll(() => {
    setupIonicReact({ mode: 'md' });
  });

  it('Cancel closes the filter without applying the category changes', () => {
    const { onDismissModal } = renderFilter();

    fireEvent.click(screen.getByText('Deselect All'));
    fireEvent.click(screen.getByText('Cancel'));

    expect(onDismissModal).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toHaveTextContent(/^General,Ionic,React,Tooling$/);
  });
});
