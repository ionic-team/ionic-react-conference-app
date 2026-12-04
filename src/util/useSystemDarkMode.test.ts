import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useSystemDarkMode } from './useSystemDarkMode';

let systemDark = false;
const listeners = new Set<() => void>();

const mockSystemDarkMode = (matches: boolean) => {
  systemDark = matches;
  vi.spyOn(window, 'matchMedia').mockImplementation(
    (query: string) =>
      ({
        get matches() {
          return query === '(prefers-color-scheme: dark)' && systemDark;
        },
        media: query,
        addEventListener: (_type: string, listener: () => void) => listeners.add(listener),
        removeEventListener: (_type: string, listener: () => void) => listeners.delete(listener),
      }) as unknown as MediaQueryList,
  );
};

const changeSystemDarkMode = (matches: boolean) => {
  systemDark = matches;
  listeners.forEach((listener) => listener());
};

afterEach(() => {
  vi.restoreAllMocks();
  listeners.clear();
});

describe('useSystemDarkMode', () => {
  it('returns the system dark mode setting', () => {
    mockSystemDarkMode(true);

    const { result } = renderHook(() => useSystemDarkMode());

    expect(result.current).toBe(true);
  });

  it('updates when the system setting changes', () => {
    mockSystemDarkMode(false);
    const { result } = renderHook(() => useSystemDarkMode());

    act(() => changeSystemDarkMode(true));

    expect(result.current).toBe(true);
  });

  it('stops listening when unmounted', () => {
    mockSystemDarkMode(false);
    const { unmount } = renderHook(() => useSystemDarkMode());

    unmount();

    expect(listeners.size).toBe(0);
  });
});
