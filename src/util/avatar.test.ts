import { describe, expect, it } from 'vitest';

import { avatarUrl } from './avatar';

describe('avatarUrl', () => {
  it('gives the initials of the username in the app colors until a picture is picked', () => {
    expect(avatarUrl('ionitron')).toBe(
      'https://api.dicebear.com/9.x/initials/svg?seed=ionitron&backgroundColor=e0eafc&textColor=0054e9&fontWeight=600',
    );
  });

  it('gives the picture the user picked', () => {
    expect(avatarUrl('ionitron', 'data:image/jpeg;base64,abc')).toBe('data:image/jpeg;base64,abc');
  });
});
