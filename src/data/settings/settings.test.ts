import { Preferences } from '@capacitor/preferences';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { makeState } from '../../testing/fixtures';
import type { DispatchObject } from '../../util/types';
import { getHour24, getScheduleTimeZone } from '../selectors';
import { reducers } from '../state';

import { loadSettings, setAppearance, setConferenceTimeZone, setTimeFormat } from './settings.actions';

vi.mock('@capacitor/preferences', () => {
  const store = new Map<string, string>();
  return {
    Preferences: {
      get: vi.fn(async ({ key }: { key: string }) => ({ value: store.has(key) ? store.get(key) : null })),
      set: vi.fn(async ({ key, value }: { key: string; value: string }) => {
        store.set(key, value);
      }),
      clear: vi.fn(async () => store.clear()),
    },
  };
});

// Runs actions against the app state the way connect() does, dispatching the action a thunk returns once it resolves.
const createStore = () => {
  let state = makeState();
  const dispatch = (action: DispatchObject) => {
    state = reducers(state, action);
  };
  return {
    settings: () => state.settings,
    scheduleTimeZone: () => getScheduleTimeZone(state),
    hour24: () => getHour24(state),
    run: async (thunk: (dispatch: (action: DispatchObject) => void) => Promise<DispatchObject | void>) => {
      const action = await thunk(dispatch);
      if (action) {
        dispatch(action);
      }
    },
  };
};

const saved = async (key: string) => (await Preferences.get({ key })).value;

// Holds back the saved settings until the returned function is called, as if reading them were slow.
const holdSavedSettings = () => {
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  const get = vi.mocked(Preferences.get).getMockImplementation()!;
  vi.mocked(Preferences.get).mockImplementation(async (options) => {
    const value = await get(options);
    await held;
    return value;
  });
  return release;
};

beforeEach(async () => {
  await Preferences.clear();
});

afterEach(() => {
  vi.mocked(Preferences.get).mockRestore();
});

describe('appearance', () => {
  it('uses the System appearance until one is saved', async () => {
    const store = createStore();

    await store.run(loadSettings());

    expect(store.settings().appearance).toBe('system');
  });

  it('uses the saved appearance', async () => {
    await Preferences.set({ key: 'appearance', value: 'light' });
    const store = createStore();

    await store.run(loadSettings());

    expect(store.settings().appearance).toBe('light');
  });

  it('uses the System appearance when the saved one is not a choice', async () => {
    await Preferences.set({ key: 'appearance', value: 'true' });
    const store = createStore();

    await store.run(loadSettings());

    expect(store.settings().appearance).toBe('system');
  });

  it('saves the appearance when the user picks one', async () => {
    const store = createStore();
    await store.run(loadSettings());

    await store.run(setAppearance('dark'));

    expect(store.settings().appearance).toBe('dark');
    expect(await saved('appearance')).toBe('dark');
  });

  it('keeps the picked appearance when the saved one loads after it', async () => {
    await Preferences.set({ key: 'appearance', value: 'light' });
    const store = createStore();
    const release = holdSavedSettings();

    const loading = store.run(loadSettings());
    await store.run(setAppearance('dark'));
    release();
    await loading;

    expect(store.settings().appearance).toBe('dark');
  });
});

describe('time format', () => {
  // Reports the hour cycle the device uses for its locale.
  const mockDeviceHourCycle = (hourCycle: Intl.ResolvedDateTimeFormatOptions['hourCycle']) => {
    const resolvedOptions = vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockReturnValue({
      hourCycle,
    } as Intl.ResolvedDateTimeFormatOptions);
    onTestFinished(() => {
      resolvedOptions.mockRestore();
    });
  };

  it('follows the device clock by default', async () => {
    const store = createStore();
    await store.run(loadSettings());
    expect(store.settings().timeFormat).toBe('system');

    mockDeviceHourCycle('h23');
    expect(store.hour24()).toBe(true);
  });

  it('uses a 12-hour clock when the device does', async () => {
    mockDeviceHourCycle('h12');
    const store = createStore();

    await store.run(loadSettings());

    expect(store.hour24()).toBe(false);
  });

  it('saves the time format when the user picks one', async () => {
    mockDeviceHourCycle('h12');
    const store = createStore();
    await store.run(loadSettings());

    await store.run(setTimeFormat('24h'));

    expect(store.hour24()).toBe(true);
    expect(await saved('time_format')).toBe('24h');
  });

  it('loads the saved time format', async () => {
    await Preferences.set({ key: 'time_format', value: '12h' });
    mockDeviceHourCycle('h23');
    const store = createStore();

    await store.run(loadSettings());

    expect(store.settings().timeFormat).toBe('12h');
    expect(store.hour24()).toBe(false);
  });

  it('ignores a value that is not a time format', async () => {
    const store = createStore();
    await store.run(loadSettings());

    await store.run(setTimeFormat('36h'));

    expect(store.settings().timeFormat).toBe('system');
    expect(await saved('time_format')).toBeNull();
  });

  it('uses the System time format when the saved one is not a choice', async () => {
    await Preferences.set({ key: 'time_format', value: '36h' });
    const store = createStore();

    await store.run(loadSettings());

    expect(store.settings().timeFormat).toBe('system');
  });

  it('keeps the picked time format when the saved one loads after it', async () => {
    await Preferences.set({ key: 'time_format', value: '12h' });
    const store = createStore();
    const release = holdSavedSettings();

    const loading = store.run(loadSettings());
    await store.run(setTimeFormat('24h'));
    release();
    await loading;

    expect(store.settings().timeFormat).toBe('24h');
  });
});

describe('conference time zone', () => {
  const deviceTimeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;

  it('uses the conference time zone by default', async () => {
    const store = createStore();

    await store.run(loadSettings());

    expect(store.settings().conferenceTimeZone).toBe(true);
    expect(store.scheduleTimeZone()).toBe('America/Chicago');
  });

  it('uses the device time zone when the setting is off', async () => {
    const store = createStore();
    await store.run(loadSettings());

    await store.run(setConferenceTimeZone(false));

    expect(store.scheduleTimeZone()).toBe(deviceTimeZone);
    expect(await saved('conference_time_zone')).toBe('false');
  });

  it('loads the saved setting', async () => {
    await Preferences.set({ key: 'conference_time_zone', value: 'false' });
    const store = createStore();

    await store.run(loadSettings());

    expect(store.settings().conferenceTimeZone).toBe(false);
  });

  it('keeps the picked setting when the saved one loads after it', async () => {
    await Preferences.set({ key: 'conference_time_zone', value: 'false' });
    const store = createStore();
    const release = holdSavedSettings();

    const loading = store.run(loadSettings());
    await store.run(setConferenceTimeZone(true));
    release();
    await loading;

    expect(store.settings().conferenceTimeZone).toBe(true);
  });
});
