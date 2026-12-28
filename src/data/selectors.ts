import { createSelector } from 'reselect';

import type { Location } from '../models/Location';
import type { Schedule, Session, ScheduleGroup } from '../models/Schedule';
import { GENERAL_FILTER } from '../models/Schedule';
import type { Speaker } from '../models/Speaker';

import type { AppState } from './state';

export const getScheduleDays = (state: AppState): Schedule[] => state.data.schedule;
const getSelectedDate = (state: AppState) => state.data.selectedDate;
export const getSpeakers = (state: AppState): Speaker[] => state.data.speakers;
const getSessions = (state: AppState) => state.data.sessions;
const getFilteredCategories = (state: AppState) => state.data.filteredCategories;
const getFavoriteIds = (state: AppState) => state.data.favorites;
const getSearchText = (state: AppState) => state.data.searchText;

// The time zone schedule times show in: the conference's, or the device's when the setting to use the conference one is off.
export const getScheduleTimeZone = (state: AppState): string =>
  state.settings.conferenceTimeZone ? state.data.timeZone : Intl.DateTimeFormat().resolvedOptions().timeZone;

// Whether the device shows times on a 24-hour clock.
const deviceUses24Hour = (): boolean => {
  const { hourCycle } = new Intl.DateTimeFormat(undefined, { hour: 'numeric' }).resolvedOptions();
  return hourCycle === 'h23' || hourCycle === 'h24';
};

// Whether schedule times show on a 24-hour clock, following the device when the time format is System.
export const getHour24 = (state: AppState): boolean =>
  state.settings.timeFormat === 'system' ? deviceUses24Hour() : state.settings.timeFormat === '24h';

const noSchedule: Schedule = { date: '', groups: [] };

// The day the schedule shows, which is the first day until another is selected.
export const getSelectedDay = createSelector(
  getScheduleDays,
  getSelectedDate,
  (days, selectedDate): Schedule => days.find((day) => day.date === selectedDate) ?? days[0] ?? noSchedule,
);

export const getFilteredSchedule = createSelector(
  getSelectedDay,
  getFilteredCategories,
  (schedule, filteredCategories) => {
    const groups: ScheduleGroup[] = [];

    // Sort the groups by time
    const sortedGroups = [...schedule.groups].sort((a, b) => Date.parse(a.time) - Date.parse(b.time));

    sortedGroups.forEach((group: ScheduleGroup) => {
      // A session is listed once, even when more than one of its categories is selected.
      // General events like meals have no category, so they are listed while General is selected.
      const sessions = group.sessions.filter((session) =>
        session.categories.length
          ? session.categories.some((category) => filteredCategories.includes(category))
          : filteredCategories.includes(GENERAL_FILTER),
      );

      if (sessions.length) {
        // Sort sessions within each group by start time
        const sortedSessions = sessions.sort((a, b) => Date.parse(a.timeStart) - Date.parse(b.timeStart));

        const groupToAdd: ScheduleGroup = {
          time: group.time,
          sessions: sortedSessions,
        };
        groups.push(groupToAdd);
      }
    });

    return {
      date: schedule.date,
      groups,
    } as Schedule;
  },
);

export const getSearchedSchedule = createSelector(getFilteredSchedule, getSearchText, (schedule, searchText) => {
  if (!searchText) {
    return schedule;
  }
  const groups: ScheduleGroup[] = [];
  schedule.groups.forEach((group) => {
    const sessions = group.sessions.filter((s) => s.name.toLowerCase().indexOf(searchText.toLowerCase()) > -1);
    if (sessions.length) {
      const groupToAdd: ScheduleGroup = {
        time: group.time,
        sessions,
      };
      groups.push(groupToAdd);
    }
  });
  return {
    date: schedule.date,
    groups,
  } as Schedule;
});

export const getGroupedFavorites = createSelector(getSearchedSchedule, getFavoriteIds, (schedule, favoriteIds) => {
  const groups: ScheduleGroup[] = [];
  schedule.groups.forEach((group) => {
    const sessions = group.sessions.filter((s) => favoriteIds.indexOf(s.id) > -1);
    if (sessions.length) {
      const groupToAdd: ScheduleGroup = {
        time: group.time,
        sessions,
      };
      groups.push(groupToAdd);
    }
  });
  return {
    date: schedule.date,
    groups,
  } as Schedule;
});

const getIdParam = (_state: AppState, props: any) => {
  return props.id;
};

export const getSession = createSelector(getSessions, getIdParam, (sessions, id) => {
  return sessions.find((s: Session) => s.id === id);
});

export const getSpeaker = createSelector(getSpeakers, getIdParam, (speakers, id) =>
  speakers.find((x: Speaker) => x.id === id),
);

export const getSpeakerSessions = createSelector(getSessions, (sessions) => {
  const speakerSessions: { [key: string]: Session[] } = {};

  sessions.forEach((session: Session) => {
    session.speakerNames &&
      session.speakerNames.forEach((name) => {
        if (speakerSessions[name]) {
          speakerSessions[name].push(session);
        } else {
          speakerSessions[name] = [session];
        }
      });
  });
  return speakerSessions;
});

export const mapCenter = (state: AppState): Location => {
  const item = state.data.locations.find((l: Location) => l.id === state.data.mapCenterId);
  if (item == null) {
    return {
      id: 1,
      name: 'Map Center',
      lat: 43.071584,
      lng: -89.38012,
    };
  }
  return item;
};
