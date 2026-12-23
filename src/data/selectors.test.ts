import { describe, expect, it } from 'vitest';

import type { Schedule, ScheduleGroup } from '../models/Schedule';
import { GENERAL_FILTER } from '../models/Schedule';
import {
  breakfast,
  gettingStarted,
  ionicTooling,
  keynote,
  lunch,
  makeSession,
  makeState,
  rachel,
  reactSession,
  ted,
  wed,
} from '../testing/fixtures';
import { formatTime } from '../util/scheduleTime';

import {
  getFilteredSchedule,
  getGroupedFavorites,
  getSearchedSchedule,
  getSelectedDay,
  getSession,
  getSpeaker,
  getSpeakerSessions,
  mapCenter,
} from './selectors';
import { setSelectedDate } from './sessions/sessions.actions';
import { reducers } from './state';

const summarize = (schedule: Schedule) =>
  schedule.groups.map((group) => [
    formatTime(group.time, 'America/Chicago'),
    group.sessions.map((session) => session.name),
  ]);

// The first conference day with the given groups.
const oneDay = (groups: ScheduleGroup[]): Schedule[] => [{ date: '2047-05-15', groups }];

describe('getSelectedDay', () => {
  it('is the first day until another is selected', () => {
    expect(getSelectedDay(makeState()).date).toBe('2047-05-15');
  });

  it('is the selected day', () => {
    const state = reducers(makeState(), setSelectedDate('2047-05-16'));

    expect(getSelectedDay(state).date).toBe('2047-05-16');
    expect(summarize(getFilteredSchedule(state))).toEqual([['9:00 am', [keynote.name]]]);
  });

  it('falls back to the first day when the selected day is not in the schedule', () => {
    expect(getSelectedDay(makeState({ data: { selectedDate: '2047-06-01' } })).date).toBe('2047-05-15');
  });

  it('is an empty day before the schedule has loaded', () => {
    expect(getSelectedDay(makeState({ data: { schedule: [] } }))).toEqual({ date: '', groups: [] });
  });
});

describe('getFilteredSchedule', () => {
  it('sorts the groups and their sessions by time', () => {
    expect(summarize(getFilteredSchedule(makeState()))).toEqual([
      ['8:00 am', ['Breakfast']],
      ['9:00 am', ['Getting Started with Ionic', 'Ionic Tooling']],
      ['12:00 pm', ['Lunch']],
      ['1:00 pm', ["What's New in React"]],
    ]);
  });

  it('keeps the schedule date', () => {
    expect(getFilteredSchedule(makeState()).date).toBe('2047-05-15');
  });

  it('sorts 12 am before morning sessions and 12 pm after them', () => {
    const midnight = makeSession({ id: 10, name: 'Midnight', timeStart: wed('00:00') });
    const state = makeState({
      data: {
        schedule: oneDay([
          { time: wed('12:30'), sessions: [lunch] },
          { time: wed('11:00'), sessions: [breakfast] },
          { time: wed('00:00'), sessions: [midnight] },
        ]),
      },
    });

    expect(getFilteredSchedule(state).groups.map((group) => group.time)).toEqual([
      wed('00:00'),
      wed('11:00'),
      wed('12:30'),
    ]);
  });

  it('sorts by the date-time, so 9:05 comes before 9:30 and 10:00', () => {
    const at = (id: number, time: string) => makeSession({ id, name: time, timeStart: wed(time) });
    const state = makeState({
      data: {
        schedule: oneDay([
          { time: wed('10:00'), sessions: [at(10, '10:00')] },
          { time: wed('09:05'), sessions: [at(11, '09:30'), at(12, '09:05')] },
        ]),
      },
    });

    expect(summarize(getFilteredSchedule(state))).toEqual([
      ['9:05 am', ['09:05', '09:30']],
      ['10:00 am', ['10:00']],
    ]);
  });

  it('lists a session once when more than one of its categories is selected', () => {
    const workshop = makeSession({ id: 10, name: 'Ionic React Workshop', categories: ['Ionic', 'React'] });
    const state = makeState({
      data: { schedule: oneDay([{ time: wed('09:00'), sessions: [workshop] }]) },
    });

    expect(summarize(getFilteredSchedule(state))).toEqual([['9:00 am', ['Ionic React Workshop']]]);
    // It is still listed when only one of its categories is selected.
    expect(
      summarize(getFilteredSchedule({ ...state, data: { ...state.data, filteredCategories: ['React'] } })),
    ).toEqual([['9:00 am', ['Ionic React Workshop']]]);
  });

  it('leaves out the sessions of excluded categories and groups left empty', () => {
    const state = makeState({ data: { filteredCategories: [GENERAL_FILTER, 'Ionic'] } });

    expect(summarize(getFilteredSchedule(state))).toEqual([
      ['8:00 am', ['Breakfast']],
      ['9:00 am', ['Getting Started with Ionic']],
      ['12:00 pm', ['Lunch']],
    ]);
  });

  it('leaves out the general events when General is not selected', () => {
    const state = makeState({ data: { filteredCategories: ['Ionic', 'React', 'Tooling'] } });

    expect(summarize(getFilteredSchedule(state))).toEqual([
      ['9:00 am', ['Getting Started with Ionic', 'Ionic Tooling']],
      ['1:00 pm', ["What's New in React"]],
    ]);
  });

  it('shows no sessions, general events included, when nothing is selected', () => {
    expect(getFilteredSchedule(makeState({ data: { filteredCategories: [] } })).groups).toEqual([]);
  });

  it('keeps the general events with no category when only General is selected', () => {
    const registration = makeSession({ id: 10, name: 'Registration', categories: [] });
    const state = makeState({
      data: {
        schedule: oneDay([{ time: wed('08:00'), sessions: [registration, ionicTooling] }]),
        filteredCategories: [GENERAL_FILTER],
      },
    });

    expect(summarize(getFilteredSchedule(state))).toEqual([['8:00 am', ['Registration']]]);
  });

  it('does not reorder the schedule in the state', () => {
    const state = makeState();
    getFilteredSchedule(state);

    expect(state.data.schedule[0].groups.map((group: ScheduleGroup) => group.time)).toEqual([
      wed('13:00'),
      wed('08:00'),
      wed('12:00'),
      wed('09:00'),
    ]);
  });
});

describe('getSearchedSchedule', () => {
  it('returns the filtered schedule when there is no search text', () => {
    const state = makeState({ data: { searchText: '' } });

    expect(getSearchedSchedule(state)).toBe(getFilteredSchedule(state));
  });

  it('keeps the sessions whose name contains the search text, ignoring case', () => {
    const state = makeState({ data: { searchText: 'IONIC' } });

    expect(summarize(getSearchedSchedule(state))).toEqual([
      ['9:00 am', ['Getting Started with Ionic', 'Ionic Tooling']],
    ]);
  });

  it('only matches session names', () => {
    // "Dining Hall" is a location and "Food & Drink" an event type, so neither matches.
    expect(getSearchedSchedule(makeState({ data: { searchText: 'dining' } })).groups).toEqual([]);
    expect(getSearchedSchedule(makeState({ data: { searchText: 'food' } })).groups).toEqual([]);
  });

  it('searches within the categories that are not excluded', () => {
    const state = makeState({ data: { searchText: 'ionic', filteredCategories: ['Tooling'] } });

    expect(summarize(getSearchedSchedule(state))).toEqual([['9:00 am', ['Ionic Tooling']]]);
  });
});

describe('getGroupedFavorites', () => {
  it('shows only the favorited sessions, grouped by time', () => {
    const state = makeState({ data: { favorites: [reactSession.id, ionicTooling.id] } });

    expect(summarize(getGroupedFavorites(state))).toEqual([
      ['9:00 am', ['Ionic Tooling']],
      ['1:00 pm', ["What's New in React"]],
    ]);
  });

  it('is empty when nothing is favorited', () => {
    expect(getGroupedFavorites(makeState()).groups).toEqual([]);
  });

  it('applies the search and the category filter to the favorites', () => {
    const favorites = [breakfast.id, ionicTooling.id, gettingStarted.id];

    expect(summarize(getGroupedFavorites(makeState({ data: { favorites, searchText: 'tool' } })))).toEqual([
      ['9:00 am', ['Ionic Tooling']],
    ]);
    expect(
      summarize(getGroupedFavorites(makeState({ data: { favorites, filteredCategories: [GENERAL_FILTER] } }))),
    ).toEqual([['8:00 am', ['Breakfast']]]);
  });
});

describe('getSession', () => {
  it('finds a session by id', () => {
    expect(getSession(makeState(), { id: ionicTooling.id })).toBe(ionicTooling);
  });

  it('finds a session on any day', () => {
    expect(getSession(makeState(), { id: keynote.id })).toBe(keynote);
  });

  it('returns undefined for an unknown id', () => {
    expect(getSession(makeState(), { id: 'missing' })).toBeUndefined();
  });
});

describe('getSpeaker', () => {
  it('finds a speaker by id', () => {
    expect(getSpeaker(makeState(), { id: ted.id })).toBe(ted);
    expect(getSpeaker(makeState(), { id: 'missing' })).toBeUndefined();
  });
});

describe('getSpeakerSessions', () => {
  it('maps each speaker name to the sessions they speak at', () => {
    expect(getSpeakerSessions(makeState())).toEqual({
      [rachel.name]: [ionicTooling, reactSession],
      [ted.name]: [gettingStarted, reactSession, keynote],
    });
  });

  it('skips sessions without speakers', () => {
    const state = makeState({ data: { sessions: [{ ...breakfast, speakerNames: undefined as unknown as string[] }] } });

    expect(getSpeakerSessions(state)).toEqual({});
  });
});

describe('mapCenter', () => {
  const locations = [
    { id: 1, name: 'Map Center', lat: 1, lng: 2 },
    { id: 2, name: 'Ionic HQ', lat: 3, lng: 4 },
  ];

  it('returns the location chosen as the map center', () => {
    expect(mapCenter(makeState({ data: { locations, mapCenterId: 2 } }))).toBe(locations[1]);
  });

  it('falls back to the conference center when no location matches', () => {
    expect(mapCenter(makeState({ data: { locations, mapCenterId: 99 } }))).toEqual({
      id: 1,
      name: 'Map Center',
      lat: 43.071584,
      lng: -89.38012,
    });
  });
});
