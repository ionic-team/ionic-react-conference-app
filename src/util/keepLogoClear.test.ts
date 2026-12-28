import { setupIonicReact } from '@ionic/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { keepLogoClear } from './keepLogoClear';

// Lays the Support page out like a 640px Android screen with the keyboard open: 285px left to scroll in,
// the logo 16 to 60px down, the heading at 72px and the message from 146 to 308px
const layOut = () => {
  const content = document.createElement('ion-content') as HTMLIonContentElement;
  content.innerHTML =
    '<div class="form-header"><div class="form-logo"></div><h1>How can we help?</h1></div><ion-textarea></ion-textarea>';
  document.body.append(content);
  const scrollEl = {
    scrollTop: 0,
    clientHeight: 285,
    getBoundingClientRect: () => ({ top: 56 }),
    scrollTo: vi.fn(),
  };
  content.getScrollElement = vi.fn().mockResolvedValue(scrollEl);
  const place = (selector: string, top: number, bottom: number) => {
    const el = content.querySelector(selector) as HTMLElement;
    el.getBoundingClientRect = () => ({ top: 56 + top, bottom: 56 + bottom }) as DOMRect;
    return el;
  };
  place('.form-logo', 16, 60);
  place('.form-header h1', 72, 100);
  const field = place('ion-textarea', 146, 308);
  const textarea = document.createElement('textarea');
  field.append(textarea);
  return { content, scrollEl, textarea };
};

// Focus does not move into Ionic's textarea in jsdom, so report the focus instead
const focus = (element: Element) => vi.spyOn(document, 'activeElement', 'get').mockReturnValue(element);

describe('keepLogoClear', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('starts the page at the heading instead of cutting off the logo', async () => {
    setupIonicReact({ mode: 'md' });
    const { content, scrollEl, textarea } = layOut();
    focus(textarea);

    await keepLogoClear(content);

    expect(scrollEl.scrollTo).toHaveBeenCalledWith({ top: 64, behavior: 'smooth' });
  });

  it('leaves the page alone when the message is not focused', async () => {
    setupIonicReact({ mode: 'md' });
    const { content, scrollEl } = layOut();

    await keepLogoClear(content);

    expect(scrollEl.scrollTo).not.toHaveBeenCalled();
  });

  it('leaves iOS alone', async () => {
    setupIonicReact({ mode: 'ios' });
    const { content, scrollEl, textarea } = layOut();
    focus(textarea);

    await keepLogoClear(content);

    expect(scrollEl.scrollTo).not.toHaveBeenCalled();
  });
});
