import type { ActionType } from '../../util/types';
import {
  getAppearanceData,
  getUserData,
  setAppearanceData,
  setIsLoggedInData,
  setUsernameData,
  setHasSeenTutorialData,
} from '../dataApi';

import type { Appearance, UserState } from './user.state';

export const loadUserData =
  () =>
  async (dispatch: React.Dispatch<any>): Promise<void> => {
    dispatch(setLoading(true));
    const [data, appearance] = await Promise.all([getUserData(), getAppearanceData()]);
    dispatch(setData({ ...data, appearance }));
    dispatch(setLoading(false));
  };

export const setLoading = (isLoading: boolean) =>
  ({
    type: 'set-user-loading',
    isLoading,
  }) as const;

export const setData = (data: Partial<UserState>) =>
  ({
    type: 'set-user-data',
    data,
  }) as const;

export const setIsLoggedIn =
  (loggedIn: boolean) =>
  async (_dispatch: React.Dispatch<any>): Promise<{ readonly type: 'set-is-loggedin'; readonly loggedIn: boolean }> => {
    await setIsLoggedInData(loggedIn);
    return {
      type: 'set-is-loggedin',
      loggedIn,
    } as const;
  };

export const setUsername =
  (username?: string) =>
  async (
    _dispatch: React.Dispatch<any>,
  ): Promise<{ readonly type: 'set-username'; readonly username: string | undefined }> => {
    await setUsernameData(username);
    return {
      type: 'set-username',
      username,
    } as const;
  };

export const setHasSeenTutorial =
  (hasSeenTutorial: boolean) =>
  async (
    _dispatch: React.Dispatch<any>,
  ): Promise<{ readonly type: 'set-has-seen-tutorial'; readonly hasSeenTutorial: boolean }> => {
    await setHasSeenTutorialData(hasSeenTutorial);
    return {
      type: 'set-has-seen-tutorial',
      hasSeenTutorial,
    } as const;
  };

export const setAppearance =
  (appearance: Appearance) =>
  async (
    _dispatch: React.Dispatch<any>,
  ): Promise<{ readonly type: 'set-appearance'; readonly appearance: Appearance }> => {
    await setAppearanceData(appearance);
    return {
      type: 'set-appearance',
      appearance,
    } as const;
  };

export type UserActions =
  | ActionType<typeof setLoading>
  | ActionType<typeof setData>
  | ActionType<typeof setIsLoggedIn>
  | ActionType<typeof setUsername>
  | ActionType<typeof setHasSeenTutorial>
  | ActionType<typeof setAppearance>;
