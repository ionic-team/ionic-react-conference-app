import { describe, expect, it } from 'vitest';

import { makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import About from './About';

// Ionic's labels hide their text from Testing Library's text queries in jsdom, so find the items by their content.
const item = (container: HTMLElement, text: string) =>
  Array.from(container.querySelectorAll('ion-item')).find((candidate) => candidate.textContent?.includes(text));

describe('About', () => {
  it('shows the conference days from the schedule as one range', () => {
    const { container } = renderWithState(<About />, { state: makeState() });

    expect(container.querySelector('.about-info p')).toHaveTextContent(
      /^The Ionic Conference is a three-day event taking place May 15–16, 2047, featuring talks/,
    );
    expect(item(container, 'Dates')).toHaveTextContent('May 15–16, 2047');
  });

  it('names the wifi network after the year of the first day', () => {
    const { container } = renderWithState(<About />, { state: makeState() });

    expect(item(container, 'Wifi network')).toHaveTextContent('ica2047');
  });

  it('shows Madison as the location, without a choice of locations', () => {
    const { container } = renderWithState(<About />, { state: makeState() });

    expect(item(container, 'Location')).toHaveTextContent('Madison, WI');
    expect(container.querySelector('ion-select')).toBeNull();
  });
});
