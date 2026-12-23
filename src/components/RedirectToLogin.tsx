import { IonRouterContext } from '@ionic/react';
import type React from 'react';
import { useEffect, useContext, useRef } from 'react';

import type { logout } from '../data/user/user.actions';

interface RedirectToLoginProps {
  logout: typeof logout;
}

const RedirectToLogin: React.FC<RedirectToLoginProps> = ({ logout }) => {
  const ionRouterContext = useContext(IonRouterContext);
  const hasRedirected = useRef(false);
  useEffect(() => {
    if (hasRedirected.current) {
      return;
    }
    hasRedirected.current = true;
    logout();
    ionRouterContext.push('/tabs/schedule');
  }, [ionRouterContext, logout]);
  return null;
};

export default RedirectToLogin;
