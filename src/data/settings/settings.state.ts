export type Appearance = 'system' | 'light' | 'dark';
export type TimeFormat = 'system' | '12h' | '24h';

export interface SettingsState {
  appearance: Appearance;
  // Whether the schedule shows times in the conference time zone instead of the device time zone.
  conferenceTimeZone: boolean;
  // Whether times show on a 12-hour or 24-hour clock, or follow the device clock.
  timeFormat: TimeFormat;
  // Set once the user changes a setting, so the saved one does not replace it when it finishes loading.
  picked: {
    appearance: boolean;
    conferenceTimeZone: boolean;
    timeFormat: boolean;
  };
}
