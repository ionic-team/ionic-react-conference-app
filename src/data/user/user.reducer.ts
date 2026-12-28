import type { UserActions } from './user.actions';
import type { UserState } from './user.state';

export function userReducer(state: UserState, action: UserActions): UserState {
  switch (action.type) {
    case 'set-user-loading':
      return { ...state, loading: action.isLoading };
    case 'set-user-data':
      return { ...state, ...action.data };
    case 'set-username':
      return { ...state, username: action.username };
    case 'set-picture':
      return { ...state, picture: action.picture };
    case 'logout':
      return { ...state, isLoggedin: false, username: undefined, picture: undefined };
    case 'set-has-seen-tutorial':
      return { ...state, hasSeenTutorial: action.hasSeenTutorial };
    case 'set-is-loggedin':
      return { ...state, isLoggedin: action.loggedIn };
  }
}
