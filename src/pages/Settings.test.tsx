import type * as Ionic from '@ionic/react';
import { act, fireEvent, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useContext } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AppContext } from '../data/AppContext';
import { makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import Settings from './Settings';

const { presentAlert } = vi.hoisted(() => ({ presentAlert: vi.fn() }));

// Tests run on the server build of Ionic's React wrappers, which renders ion-radio-group, ion-select and ion-toggle
// without setting their properties or listening for their events. These stand-ins set them the way the browser build
// does. The alert is recorded instead of shown, so a test can press its buttons.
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
  return {
    ...ionic,
    IonRadioGroup: standIn('ion-radio-group'),
    IonSelect: standIn('ion-select'),
    IonToggle: standIn('ion-toggle'),
    useIonAlert: () => [presentAlert, vi.fn()],
  };
});

// Shows the settings from the app state.
const SavedSettings = () => {
  const { appearance, conferenceTimeZone, timeFormat } = useContext(AppContext).state.settings;
  return <output>{`${appearance},${conferenceTimeZone},${timeFormat}`}</output>;
};

// Shows the favorited session ids from the app state.
const Favorites = () => <span data-testid="favorites">{useContext(AppContext).state.data.favorites.join(',')}</span>;

const renderSettings = (favorites: number[] = []) => {
  const { container, getByRole, getByTestId } = renderWithState(
    <>
      <Settings />
      <SavedSettings />
      <Favorites />
    </>,
    { state: makeState({ data: { favorites } }) },
  );
  const items = () => Array.from(container.querySelectorAll('ion-item'));
  return {
    item: (text: string) => items().find((candidate) => candidate.textContent?.includes(text)) as HTMLIonItemElement,
    select: () => container.querySelector('ion-select') as HTMLIonSelectElement,
    selectOptions: () => Array.from(container.querySelectorAll('ion-select-option')),
    favorites: () => getByTestId('favorites'),
    radioGroup: () => container.querySelector('ion-radio-group') as HTMLIonRadioGroupElement,
    radios: () => Array.from(container.querySelectorAll('ion-radio')),
    toggle: () => container.querySelector('ion-toggle') as HTMLIonToggleElement,
    settings: () => getByRole('status'),
  };
};

// The alert the page presented, and a way to press one of its buttons.
const shownAlert = () => {
  const options = presentAlert.mock.calls[0][0];
  return {
    options,
    button: (text: string) => options.buttons.find((button: { text: string }) => button.text === text),
  };
};

describe('Settings', () => {
  beforeEach(() => {
    presentAlert.mockClear();
  });

  it('lists the appearance choices with the current one selected', () => {
    const { radioGroup, radios } = renderSettings();

    expect(radios().map((radio) => radio.textContent)).toEqual(['System', 'Light', 'Dark']);
    expect(radioGroup().value).toBe('system');
  });

  it('changes the appearance when a choice is picked', async () => {
    const { radioGroup, settings } = renderSettings();

    fireEvent(radioGroup(), new CustomEvent('ionChange', { detail: { value: 'dark' } }));

    await waitFor(() => expect(settings()).toHaveTextContent('dark,true,system'));
    expect(radioGroup().value).toBe('dark');
  });

  it('shows the conference time zone setting turned on', () => {
    const { toggle } = renderSettings();

    expect(toggle().textContent).toBe('Use conference time zone');
    expect(toggle().checked).toBe(true);
  });

  it('turns the conference time zone off when the toggle is turned off', async () => {
    const { toggle, settings } = renderSettings();

    fireEvent(toggle(), new CustomEvent('ionChange', { detail: { checked: false } }));

    await waitFor(() => expect(settings()).toHaveTextContent('system,false,system'));
    expect(toggle().checked).toBe(false);
  });

  it('lists the time formats with System selected', () => {
    const { select, selectOptions } = renderSettings();

    expect(select().label).toBe('Time Format');
    expect(selectOptions().map((option) => option.textContent)).toEqual(['System', '12-hour', '24-hour']);
    expect(select().value).toBe('system');
  });

  it('changes the time format when one is picked', async () => {
    const { select, settings } = renderSettings();

    fireEvent(select(), new CustomEvent('ionChange', { detail: { value: '24h' } }));

    await waitFor(() => expect(settings()).toHaveTextContent('system,true,24h'));
    expect(select().value).toBe('24h');
  });

  it('disables Clear Favorites when there are no favorites', () => {
    const { item } = renderSettings();

    expect(item('Clear Favorites').disabled).toBe(true);
  });

  it('clears the favorites after the user confirms', () => {
    const { item, favorites } = renderSettings([5, 1]);
    expect(item('Clear Favorites').disabled).toBe(false);

    fireEvent.click(item('Clear Favorites'));

    const { options, button } = shownAlert();
    expect(options.header).toBe('Clear Favorites');
    expect(options.message).toBe('Remove all 2 favorite sessions?');
    expect(button('Clear').role).toBe('destructive');
    expect(favorites()).toHaveTextContent('5,1');
    act(() => button('Clear').handler());

    expect(favorites()).toBeEmptyDOMElement();
    expect(item('Clear Favorites').disabled).toBe(true);
  });

  it('keeps the favorites when the user cancels', () => {
    const { item, favorites } = renderSettings([5]);

    fireEvent.click(item('Clear Favorites'));

    const { options, button } = shownAlert();
    expect(options.message).toBe('Remove your favorite session?');
    expect(button('Cancel').role).toBe('cancel');
    expect(button('Cancel').handler).toBeUndefined();
    expect(favorites()).toHaveTextContent('5');
  });

  it('shows the Ionic version and links to the source code and license', () => {
    const { item } = renderSettings();

    expect(item('Ionic Framework').querySelector('ion-note')?.textContent).toMatch(/^\d+\.\d+\.\d+/);
    expect(item('Source Code').getAttribute('href')).toBe('https://github.com/ionic-team/ionic-react-conference-app');
    expect(item('Source Code').getAttribute('target')).toBe('_blank');
    expect(item('Source Code').getAttribute('rel')).toBe('noopener');
    expect(item('License').getAttribute('href')).toBe(
      'https://github.com/ionic-team/ionic-react-conference-app/blob/main/LICENSE',
    );
    expect(item('License').querySelector('ion-note')?.textContent).toBe('MIT');
  });
});
