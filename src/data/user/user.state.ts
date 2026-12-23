export interface UserState {
  isLoggedin: boolean;
  username?: string;
  // The picture the user took or chose, as a data URL. Without one, the app shows their initials.
  picture?: string;
  hasSeenTutorial: boolean;
  loading: boolean;
}
