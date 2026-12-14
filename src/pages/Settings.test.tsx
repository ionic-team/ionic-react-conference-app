import type * as Ionic from '@ionic/react';
import { setupIonicReact } from '@ionic/react';
import { act, fireEvent, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { useContext } from 'react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { AppContext } from '../data/AppContext';
import { makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import Settings from './Settings';

const { presentActionSheet, presentAlert } = vi.hoisted(() => ({ presentActionSheet: vi.fn(), presentAlert: vi.fn() }));

// Tests run on the server build of Ionic's React wrappers, which renders ion-radio-group, ion-select and ion-toggle
// without setting their properties or listening for their events. These stand-ins set them the way the browser build
// does. The alert and action sheet are recorded instead of shown, so a test can press their buttons.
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
    useIonActionSheet: () => [presentActionSheet, vi.fn()],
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
  const item = (text: string) =>
    items().find((candidate) => candidate.textContent?.includes(text)) as HTMLIonItemElement;
  return {
    item,
    // The current value shown under a Material Design row's title.
    summary: (text: string) => item(text).querySelector('p')?.textContent,
    groupFooter: () => container.querySelector('.group-footer'),
    select: () => container.querySelector('ion-select') as HTMLIonSelectElement,
    selectOptions: () => Array.from(container.querySelectorAll('ion-select-option')),
    favorites: () => getByTestId('favorites'),
    radioGroup: () => container.querySelector('ion-radio-group') as HTMLIonRadioGroupElement,
    radios: () => Array.from(container.querySelectorAll('ion-radio')),
    toggle: () => container.querySelector('ion-toggle') as HTMLIonToggleElement,
    settings: () => getByRole('status'),
  };
};

// The dialog or action sheet the page presented, and a way to press one of its buttons.
const shown = (present: typeof presentAlert) => {
  const options = present.mock.calls[0][0];
  return {
    options,
    button: (text: string) => options.buttons.find((button: { text: string }) => button.text === text),
  };
};

describe('Settings', () => {
  beforeEach(() => {
    presentAlert.mockClear();
    presentActionSheet.mockClear();
  });

  describe('in Material Design mode', () => {
    // The page reads the mode from Ionic's config.
    beforeAll(() => {
      setupIonicReact({ mode: 'md' });
    });

    it('shows the theme with the current choice under it', () => {
      const { summary } = renderSettings();

      expect(summary('Theme')).toBe('System default');
    });

    it('changes the theme from the dialog', async () => {
      const { item, summary, settings } = renderSettings();

      fireEvent.click(item('Theme'));

      const { options, button } = shown(presentAlert);
      expect(options.header).toBe('Theme');
      expect(
        options.inputs.map(({ label, checked }: { label: string; checked: boolean }) => ({ label, checked })),
      ).toEqual([
        { label: 'System default', checked: true },
        { label: 'Light', checked: false },
        { label: 'Dark', checked: false },
      ]);
      expect(button('Cancel').role).toBe('cancel');
      act(() => button('OK').handler('dark'));

      await waitFor(() => expect(settings()).toHaveTextContent('dark,true,system'));
      expect(summary('Theme')).toBe('Dark');
    });

    it('shows the conference time zone setting turned on with a note', () => {
      const { toggle } = renderSettings();

      expect(toggle().textContent).toBe('Use conference time zone');
      expect(toggle().checked).toBe(true);
      expect(toggle().helperText).toBe("Turn off to show times in this device's time zone.");
    });

    it('turns the conference time zone off when the toggle is turned off', async () => {
      const { toggle, settings } = renderSettings();

      fireEvent(toggle(), new CustomEvent('ionChange', { detail: { checked: false } }));

      await waitFor(() => expect(settings()).toHaveTextContent('system,false,system'));
      expect(toggle().checked).toBe(false);
    });

    it('shows the time format with the current choice under it', () => {
      const { summary } = renderSettings();

      expect(summary('Time format')).toBe('System default');
    });

    it('changes the time format from the dialog', async () => {
      const { item, summary, settings } = renderSettings();

      fireEvent.click(item('Time format'));

      const { options, button } = shown(presentAlert);
      expect(options.header).toBe('Time format');
      expect(options.inputs.map(({ label }: { label: string }) => label)).toEqual([
        'System default',
        '12-hour',
        '24-hour',
      ]);
      act(() => button('OK').handler('24h'));

      await waitFor(() => expect(settings()).toHaveTextContent('system,true,24h'));
      expect(summary('Time format')).toBe('24-hour');
    });

    it('disables Clear favorites when there are no favorites', () => {
      const { item, summary } = renderSettings();

      expect(item('Clear favorites').disabled).toBe(true);
      expect(summary('Clear favorites')).toBe('No favorite sessions');
    });

    it('clears the favorites after the user confirms', () => {
      const { item, summary, favorites } = renderSettings([5, 1]);
      expect(item('Clear favorites').disabled).toBe(false);
      expect(summary('Clear favorites')).toBe('2 favorite sessions');

      fireEvent.click(item('Clear favorites'));

      const { options, button } = shown(presentAlert);
      expect(options.header).toBe('Clear favorites?');
      expect(options.message).toBe('All 2 favorite sessions will be removed.');
      expect(button('Clear').role).toBe('destructive');
      expect(favorites()).toHaveTextContent('5,1');
      act(() => button('Clear').handler());

      expect(favorites()).toBeEmptyDOMElement();
      expect(item('Clear favorites').disabled).toBe(true);
    });

    it('keeps the favorites when the user cancels', () => {
      const { item, summary, favorites } = renderSettings([5]);
      expect(summary('Clear favorites')).toBe('1 favorite session');

      fireEvent.click(item('Clear favorites'));

      const { options, button } = shown(presentAlert);
      expect(options.message).toBe('Your favorite session will be removed.');
      expect(button('Cancel').role).toBe('cancel');
      expect(button('Cancel').handler).toBeUndefined();
      expect(favorites()).toHaveTextContent('5');
    });

    it('shows the Ionic version and links to the source code and license', () => {
      const { item, summary } = renderSettings();

      expect(summary('Ionic Framework')).toMatch(/^\d+\.\d+\.\d+/);
      expect(item('Source code').getAttribute('href')).toBe('https://github.com/ionic-team/ionic-react-conference-app');
      expect(item('Source code').getAttribute('target')).toBe('_blank');
      expect(item('Source code').getAttribute('rel')).toBe('noopener');
      expect(summary('Source code')).toBe('github.com/ionic-team/ionic-react-conference-app');
      expect(item('License').getAttribute('href')).toBe(
        'https://github.com/ionic-team/ionic-react-conference-app/blob/main/LICENSE',
      );
      expect(summary('License')).toBe('MIT');
    });
  });

  describe('in iOS mode', () => {
    beforeAll(() => {
      setupIonicReact({ mode: 'ios' });
    });

    it('lists the appearance choices with the current one checked', () => {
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

    it('picks the time format from a popover menu', async () => {
      const { select, selectOptions, settings } = renderSettings();

      expect(select().label).toBe('Time Format');
      expect(select().interface).toBe('popover');
      expect(selectOptions().map((option) => option.textContent)).toEqual(['System', '12-hour', '24-hour']);
      expect(select().value).toBe('system');

      fireEvent(select(), new CustomEvent('ionChange', { detail: { value: '24h' } }));

      await waitFor(() => expect(settings()).toHaveTextContent('system,true,24h'));
      expect(select().value).toBe('24h');
    });

    it('explains the conference time zone setting below its group', () => {
      const { toggle, groupFooter } = renderSettings();

      expect(toggle().textContent).toBe('Use Conference Time Zone');
      expect(toggle().checked).toBe(true);
      expect(toggle().helperText).toBeUndefined();
      expect(groupFooter()).toHaveTextContent("Turn off to show times in this device's time zone.");
    });

    it('disables Clear Favorites when there are no favorites', () => {
      const { item } = renderSettings();

      expect(item('Clear Favorites').disabled).toBe(true);
    });

    it('confirms Clear Favorites with an action sheet', () => {
      const { item, favorites } = renderSettings([5, 1]);
      expect(item('Clear Favorites').disabled).toBe(false);

      fireEvent.click(item('Clear Favorites'));

      expect(presentAlert).not.toHaveBeenCalled();
      const { options } = shown(presentActionSheet);
      expect(options.header).toBe('This removes all 2 favorite sessions.');
      expect(options.buttons.map(({ text, role }: { text: string; role: string }) => ({ text, role }))).toEqual([
        { text: 'Clear Favorites', role: 'destructive' },
        { text: 'Cancel', role: 'cancel' },
      ]);
      expect(favorites()).toHaveTextContent('5,1');
      act(() => options.buttons[0].handler());

      expect(favorites()).toBeEmptyDOMElement();
      expect(item('Clear Favorites').disabled).toBe(true);
    });

    it('names a single favorite in the action sheet', () => {
      const { item } = renderSettings([5]);

      fireEvent.click(item('Clear Favorites'));

      expect(shown(presentActionSheet).options.header).toBe('This removes your favorite session.');
    });

    it('shows the Ionic version and license at the end of their rows', () => {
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
});
