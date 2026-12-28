import { combineReducers } from './combineReducers';
import { locationsReducer } from './locations/locations.reducer';
import { sessionsReducer } from './sessions/sessions.reducer';
import { settingsReducer } from './settings/settings.reducer';
import { userReducer } from './user/user.reducer';

export const initialState: AppState = {
  data: {
    schedule: [],
    timeZone: '',
    sessions: [],
    speakers: [],
    favorites: [],
    locations: [],
    allCategories: [],
    filteredCategories: [],
    favoritesOnly: false,
    mapCenterId: 0,
    loading: false,
    menuEnabled: true,
  },
  user: {
    hasSeenTutorial: false,
    isLoggedin: false,
    loading: false,
  },
  settings: {
    appearance: 'system',
    conferenceTimeZone: true,
    timeFormat: 'system',
    picked: {
      appearance: false,
      conferenceTimeZone: false,
      timeFormat: false,
    },
  },
  locations: {
    locations: [],
  },
};

export const reducers = combineReducers({
  data: sessionsReducer,
  user: userReducer,
  settings: settingsReducer,
  locations: locationsReducer,
});

export type AppState = ReturnType<typeof reducers>;
