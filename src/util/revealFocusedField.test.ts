import { afterEach, describe, expect, it, vi } from 'vitest';

import { revealFocusedField } from './revealFocusedField';

describe('revealFocusedField', () => {
  afterEach(() => {
    document.body.replaceChildren();
  });

  // An ion-input holding the native input that gets focus
  const field = (): { host: HTMLElement; input: HTMLInputElement } => {
    const host = document.createElement('ion-input');
    const input = document.createElement('input');
    host.append(input);
    document.body.append(host);
    host.scrollIntoView = vi.fn();
    return { host, input };
  };

  it('scrolls the whole field into view when its input has focus', () => {
    const { host, input } = field();
    input.focus();

    revealFocusedField();

    expect(host.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' });
  });

  it('does not scroll a field that does not have focus', () => {
    const { host } = field();

    revealFocusedField();

    expect(host.scrollIntoView).not.toHaveBeenCalled();
  });
});
