import { Preferences as Storage } from '@capacitor/preferences';

import type { Location } from '../models/Location';
import type { Schedule } from '../models/Schedule';
import { GENERAL_FILTER } from '../models/Schedule';
import type { Speaker } from '../models/Speaker';

import type { ConfState } from './sessions/conf.state';
import type { Appearance, SettingsState, TimeFormat } from './settings/settings.state';

const dataUrl = '/assets/data/data.json';
const locationsUrl = '/assets/data/locations.json';

const HAS_LOGGED_IN = 'hasLoggedIn';
const HAS_SEEN_TUTORIAL = 'hasSeenTutorial';
const USERNAME = 'username';
const PICTURE = 'picture';
const APPEARANCE = 'appearance';
const APPEARANCES: Appearance[] = ['system', 'light', 'dark'];
const CONFERENCE_TIME_ZONE = 'conference_time_zone';
const TIME_FORMAT = 'time_format';
const TIME_FORMATS: TimeFormat[] = ['system', '12h', '24h'];

export const getConfData = async (): Promise<
  Pick<
    ConfState,
    'schedule' | 'timeZone' | 'sessions' | 'locations' | 'speakers' | 'allCategories' | 'filteredCategories'
  >
> => {
  const response = await Promise.all([fetch(dataUrl), fetch(locationsUrl)]);
  const responseData = await response[0].json();
  const schedule = responseData.schedule as Schedule[];
  const timeZone = responseData.timeZone as string;
  const sessions = schedule.flatMap((day) => day.groups.flatMap((group) => group.sessions));
  const speakers = responseData.speakers as Speaker[];
  const locations = (await response[1].json()) as Location[];
  const allCategories = sessions
    .reduce((all, session) => all.concat(session.categories), [] as string[])
    .filter((categoryName, index, array) => array.indexOf(categoryName) === index)
    .sort();

  const data = {
    schedule,
    timeZone,
    sessions,
    locations,
    speakers,
    allCategories,
    filteredCategories: [GENERAL_FILTER, ...allCategories],
  };
  return data;
};

export const getUserData = async (): Promise<{
  isLoggedin: boolean;
  hasSeenTutorial: boolean;
  username: string | undefined;
  picture: string | undefined;
}> => {
  const response = await Promise.all([
    Storage.get({ key: HAS_LOGGED_IN }),
    Storage.get({ key: HAS_SEEN_TUTORIAL }),
    Storage.get({ key: USERNAME }),
    Storage.get({ key: PICTURE }),
  ]);
  const isLoggedin = (await response[0].value) === 'true';
  const hasSeenTutorial = (await response[1].value) === 'true';
  const username = (await response[2].value) || undefined;
  const picture = response[3].value || undefined;
  const data = {
    isLoggedin,
    hasSeenTutorial,
    username,
    picture,
  };
  return data;
};

export const setIsLoggedInData = async (isLoggedIn: boolean): Promise<void> => {
  await Storage.set({ key: HAS_LOGGED_IN, value: JSON.stringify(isLoggedIn) });
};

export const setHasSeenTutorialData = async (hasSeenTutorial: boolean): Promise<void> => {
  await Storage.set({
    key: HAS_SEEN_TUTORIAL,
    value: JSON.stringify(hasSeenTutorial),
  });
};

// The saved settings, or the defaults for the ones that are not saved: the System appearance, the conference time zone
// and the System time format.
export const getSettingsData = async (): Promise<
  Pick<SettingsState, 'appearance' | 'conferenceTimeZone' | 'timeFormat'>
> => {
  const [appearance, conferenceTimeZone, timeFormat] = await Promise.all([
    Storage.get({ key: APPEARANCE }),
    Storage.get({ key: CONFERENCE_TIME_ZONE }),
    Storage.get({ key: TIME_FORMAT }),
  ]);
  return {
    appearance: APPEARANCES.find((choice) => choice === appearance.value) ?? 'system',
    conferenceTimeZone: conferenceTimeZone.value !== 'false',
    timeFormat: TIME_FORMATS.find((choice) => choice === timeFormat.value) ?? 'system',
  };
};

export const setAppearanceData = async (appearance: Appearance): Promise<void> => {
  await Storage.set({ key: APPEARANCE, value: appearance });
};

export const setTimeFormatData = async (timeFormat: TimeFormat): Promise<void> => {
  await Storage.set({ key: TIME_FORMAT, value: timeFormat });
};

export const setConferenceTimeZoneData = async (conferenceTimeZone: boolean): Promise<void> => {
  await Storage.set({ key: CONFERENCE_TIME_ZONE, value: String(conferenceTimeZone) });
};

export const setUsernameData = async (username?: string): Promise<void> => {
  if (!username) {
    await Storage.remove({ key: USERNAME });
  } else {
    await Storage.set({ key: USERNAME, value: username });
  }
};

// Saves the picture the user took or chose, or removes it to go back to their initials.
export const setPictureData = async (picture?: string): Promise<void> => {
  if (!picture) {
    await Storage.remove({ key: PICTURE });
  } else {
    await Storage.set({ key: PICTURE, value: picture });
  }
};
