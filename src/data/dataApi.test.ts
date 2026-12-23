import { Preferences } from '@capacitor/preferences';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { GENERAL_FILTER } from '../models/Schedule';

import {
  getConfData,
  getUserData,
  setHasSeenTutorialData,
  setIsLoggedInData,
  setPictureData,
  setUsernameData,
} from './dataApi';

vi.mock('@capacitor/preferences', () => {
  const store = new Map<string, string>();
  return {
    Preferences: {
      get: vi.fn(async ({ key }: { key: string }) => ({ value: store.has(key) ? store.get(key) : null })),
      set: vi.fn(async ({ key, value }: { key: string; value: string }) => {
        store.set(key, value);
      }),
      remove: vi.fn(async ({ key }: { key: string }) => {
        store.delete(key);
      }),
      clear: vi.fn(async () => store.clear()),
    },
  };
});

const readData = (file: string) => readFileSync(join(import.meta.dirname, '../../public/assets/data', file), 'utf8');

beforeEach(async () => {
  vi.clearAllMocks();
  await Preferences.clear();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('getConfData', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string) => new Response(readData(url.replace('/assets/data/', '')))),
    );
  });

  it('loads the schedule, sessions, speakers and locations', async () => {
    const data = await getConfData();

    expect(fetch).toHaveBeenCalledWith('/assets/data/data.json');
    expect(fetch).toHaveBeenCalledWith('/assets/data/locations.json');
    expect(data.schedule.map((day) => day.date)).toEqual(['2027-10-12', '2027-10-13', '2027-10-14']);
    expect(data.schedule.map((day) => day.groups.length)).toEqual([11, 11, 12]);
    expect(data.timeZone).toBe('America/Chicago');
    expect(data.speakers).toHaveLength(13);
    expect(data.locations.map((location) => location.name)).toContain('Monona Terrace Convention Center');
  });

  it('flattens every day of the schedule into a list of sessions', async () => {
    const data = await getConfData();

    expect(data.sessions).toHaveLength(72);
    expect(data.sessions[0].name).toBe('Registration and Badge Pickup');
    expect(data.sessions.find((session) => session.id === ('27' as unknown as number))?.name).toBe(
      "Keynote: What's Next for Cross-Platform Development",
    );
    expect(data.sessions.at(-1)?.name).toBe('Closing Remarks');
  });

  it('collects each category once, sorted, and starts with General and every category shown', async () => {
    const data = await getConfData();

    expect(data.allCategories).toEqual(['Angular', 'Community', 'Design', 'Ionic', 'React', 'Tooling', 'Vue']);
    expect(data.filteredCategories).toEqual([GENERAL_FILTER, ...data.allCategories]);
  });
});

describe('user data', () => {
  it('is logged out, before the tutorial and without a username when nothing is saved', async () => {
    expect(await getUserData()).toEqual({ isLoggedin: false, hasSeenTutorial: false, username: undefined });
  });

  it('saves and reads back the logged in state, tutorial flag and username', async () => {
    await setIsLoggedInData(true);
    await setHasSeenTutorialData(true);
    await setUsernameData('ionitron');

    expect(Preferences.set).toHaveBeenCalledWith({ key: 'hasLoggedIn', value: 'true' });
    expect(Preferences.set).toHaveBeenCalledWith({ key: 'hasSeenTutorial', value: 'true' });
    expect(Preferences.set).toHaveBeenCalledWith({ key: 'username', value: 'ionitron' });
    expect(await getUserData()).toEqual({ isLoggedin: true, hasSeenTutorial: true, username: 'ionitron' });
  });

  it('saves logging out', async () => {
    await setIsLoggedInData(true);
    await setIsLoggedInData(false);

    expect((await getUserData()).isLoggedin).toBe(false);
  });

  it('removes the saved username when it is cleared', async () => {
    await setUsernameData('ionitron');
    await setUsernameData(undefined);

    expect(Preferences.remove).toHaveBeenCalledWith({ key: 'username' });
    expect((await getUserData()).username).toBeUndefined();
  });
});

describe('setPictureData', () => {
  it('saves the picture so the user data loads it again', async () => {
    await setPictureData('data:image/jpeg;base64,abc');

    expect((await getUserData()).picture).toBe('data:image/jpeg;base64,abc');
  });

  it('removes the picture when it is cleared', async () => {
    await setPictureData('data:image/jpeg;base64,abc');

    await setPictureData(undefined);

    expect((await getUserData()).picture).toBeUndefined();
  });
});
