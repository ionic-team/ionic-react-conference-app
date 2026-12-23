import type { ConfState } from './conf.state';
import type { SessionsActions } from './sessions.actions';

export const sessionsReducer = (state: ConfState, action: SessionsActions): ConfState => {
  switch (action.type) {
    case 'set-conf-loading': {
      return { ...state, loading: action.isLoading };
    }
    case 'set-conf-data': {
      return { ...state, ...action.data };
    }
    case 'add-favorite': {
      if (state.favorites.includes(action.sessionId)) {
        return state;
      }
      return { ...state, favorites: [...state.favorites, action.sessionId] };
    }
    case 'remove-favorite': {
      return {
        ...state,
        favorites: [...state.favorites.filter((x) => x !== action.sessionId)],
      };
    }
    case 'clear-favorites': {
      return { ...state, favorites: [] };
    }
    case 'update-filtered-categories': {
      return { ...state, filteredCategories: action.filteredCategories };
    }
    case 'set-favorites-only': {
      return { ...state, favoritesOnly: action.favoritesOnly };
    }
    case 'set-search-text': {
      return { ...state, searchText: action.searchText };
    }
    case 'set-selected-date': {
      return { ...state, selectedDate: action.selectedDate };
    }
    case 'set-menu-enabled': {
      return { ...state, menuEnabled: action.menuEnabled };
    }
  }
};
