import type { ActionType } from '../../util/types';
import { getSettingsData, setAppearanceData, setConferenceTimeZoneData, setTimeFormatData } from '../dataApi';

import type { Appearance, SettingsState, TimeFormat } from './settings.state';

const TIME_FORMATS: TimeFormat[] = ['system', '12h', '24h'];

export const loadSettings =
  () =>
  async (dispatch: React.Dispatch<any>): Promise<void> => {
    dispatch(setSavedSettings(await getSettingsData()));
  };

// The saved settings, which replace only the ones the user has not changed since the app started.
export const setSavedSettings = (settings: Pick<SettingsState, 'appearance' | 'conferenceTimeZone' | 'timeFormat'>) =>
  ({
    type: 'set-saved-settings',
    settings,
  }) as const;

export const setAppearance =
  (appearance: Appearance) =>
  async (
    _dispatch: React.Dispatch<any>,
  ): Promise<{ readonly type: 'set-appearance'; readonly appearance: Appearance }> => {
    await setAppearanceData(appearance);
    return {
      type: 'set-appearance',
      appearance,
    } as const;
  };

export const setConferenceTimeZone =
  (conferenceTimeZone: boolean) =>
  async (
    _dispatch: React.Dispatch<any>,
  ): Promise<{ readonly type: 'set-conference-time-zone'; readonly conferenceTimeZone: boolean }> => {
    await setConferenceTimeZoneData(conferenceTimeZone);
    return {
      type: 'set-conference-time-zone',
      conferenceTimeZone,
    } as const;
  };

// Ignores a value that is not a time format.
export const setTimeFormat =
  (value: unknown) =>
  async (
    _dispatch: React.Dispatch<any>,
  ): Promise<{ readonly type: 'set-time-format'; readonly timeFormat: TimeFormat } | undefined> => {
    const timeFormat = TIME_FORMATS.find((choice) => choice === value);
    if (!timeFormat) {
      return undefined;
    }
    await setTimeFormatData(timeFormat);
    return {
      type: 'set-time-format',
      timeFormat,
    } as const;
  };

export type SettingsActions =
  | ActionType<typeof setSavedSettings>
  | ActionType<typeof setAppearance>
  | ActionType<typeof setConferenceTimeZone>
  | NonNullable<ActionType<typeof setTimeFormat>>;
