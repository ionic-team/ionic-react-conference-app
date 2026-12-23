import type { ActionType } from '../../util/types';
import { getConfData } from '../dataApi';

import type { ConfState } from './conf.state';

export const loadConfData =
  () =>
  async (dispatch: React.Dispatch<any>): Promise<void> => {
    dispatch(setLoading(true));
    const data = await getConfData();
    dispatch(setData(data));
    dispatch(setLoading(false));
  };

export const setLoading = (isLoading: boolean) =>
  ({
    type: 'set-conf-loading',
    isLoading,
  }) as const;

export const setData = (data: Partial<ConfState>) =>
  ({
    type: 'set-conf-data',
    data,
  }) as const;

export const addFavorite = (sessionId: number) =>
  ({
    type: 'add-favorite',
    sessionId,
  }) as const;

export const removeFavorite = (sessionId: number) =>
  ({
    type: 'remove-favorite',
    sessionId,
  }) as const;

export const clearFavorites = () =>
  ({
    type: 'clear-favorites',
  }) as const;

export const updateFilteredCategories = (filteredCategories: string[]) =>
  ({
    type: 'update-filtered-categories',
    filteredCategories,
  }) as const;

export const setFavoritesOnly = (favoritesOnly: boolean) =>
  ({
    type: 'set-favorites-only',
    favoritesOnly,
  }) as const;

export const setSearchText = (searchText?: string) =>
  ({
    type: 'set-search-text',
    searchText,
  }) as const;

export const setSelectedDate = (selectedDate: string) =>
  ({
    type: 'set-selected-date',
    selectedDate,
  }) as const;

export const setMenuEnabled = (menuEnabled: boolean) =>
  ({
    type: 'set-menu-enabled',
    menuEnabled,
  }) as const;

export type SessionsActions =
  | ActionType<typeof setLoading>
  | ActionType<typeof setData>
  | ActionType<typeof addFavorite>
  | ActionType<typeof removeFavorite>
  | ActionType<typeof clearFavorites>
  | ActionType<typeof updateFilteredCategories>
  | ActionType<typeof setFavoritesOnly>
  | ActionType<typeof setSearchText>
  | ActionType<typeof setSelectedDate>
  | ActionType<typeof setMenuEnabled>;
