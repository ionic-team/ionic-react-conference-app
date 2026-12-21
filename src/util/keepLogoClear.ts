import { getMode } from '@ionic/react';

// On a short Android screen, showing the whole message above the keyboard would leave the logo cut off under the
// toolbar, so start the page at the heading instead
export const keepLogoClear = async (content: HTMLIonContentElement | null): Promise<void> => {
  const field = content?.querySelector('ion-textarea');
  if (!content || getMode() === 'ios' || !field?.contains(document.activeElement)) {
    return;
  }

  const scrollEl = await content.getScrollElement();
  const top = scrollEl.getBoundingClientRect().top - scrollEl.scrollTop;
  // Positions within the page, whatever it is scrolled to now
  const offset = (el: Element | null): { top: number; bottom: number } => {
    const rect = el?.getBoundingClientRect() ?? { top: 0, bottom: 0 };
    return { top: rect.top - top, bottom: rect.bottom - top };
  };
  const logo = offset(content.querySelector('.form-logo'));
  const heading = offset(content.querySelector('.form-header h1'));
  const message = offset(field);

  // The least the page has to scroll to show the whole message
  const needed = message.bottom - scrollEl.clientHeight;
  const cutsLogo = needed > logo.top && needed < logo.bottom;
  const atHeading = heading.top - 8;
  if (cutsLogo && message.bottom - atHeading <= scrollEl.clientHeight) {
    scrollEl.scrollTo({ top: atHeading, behavior: 'smooth' });
  }
};
