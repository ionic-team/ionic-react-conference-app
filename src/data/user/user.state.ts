export type Appearance = 'system' | 'light' | 'dark';

export interface UserState {
  isLoggedin: boolean;
  username?: string;
  appearance: Appearance;
  hasSeenTutorial: boolean;
  loading: boolean;
}
