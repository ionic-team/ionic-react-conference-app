import type { SettingsActions } from './settings.actions';
import type { SettingsState } from './settings.state';

export function settingsReducer(state: SettingsState, action: SettingsActions): SettingsState {
  switch (action.type) {
    case 'set-saved-settings':
      return {
        ...state,
        appearance: state.picked.appearance ? state.appearance : action.settings.appearance,
        conferenceTimeZone: state.picked.conferenceTimeZone
          ? state.conferenceTimeZone
          : action.settings.conferenceTimeZone,
        timeFormat: state.picked.timeFormat ? state.timeFormat : action.settings.timeFormat,
      };
    case 'set-appearance':
      return { ...state, appearance: action.appearance, picked: { ...state.picked, appearance: true } };
    case 'set-conference-time-zone':
      return {
        ...state,
        conferenceTimeZone: action.conferenceTimeZone,
        picked: { ...state.picked, conferenceTimeZone: true },
      };
    case 'set-time-format':
      return { ...state, timeFormat: action.timeFormat, picked: { ...state.picked, timeFormat: true } };
  }
}
