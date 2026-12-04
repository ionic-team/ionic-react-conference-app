import { useSyncExternalStore } from 'react';

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)');

const subscribe = (onChange: () => void) => {
  const query = prefersDark();
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

export const useSystemDarkMode = (): boolean => useSyncExternalStore(subscribe, () => prefersDark().matches);
