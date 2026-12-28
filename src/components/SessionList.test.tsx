import { fireEvent, screen } from '@testing-library/react';
import { useContext } from 'react';
import { describe, expect, it } from 'vitest';

import { AppContext } from '../data/AppContext';
import { getFilteredSchedule } from '../data/selectors';
import { breakfast, ionicTooling, makeSession, makeState, reactSession, wed } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import SessionList from './SessionList';

// Shows the favorited session ids from the app state.
const Favorites = () => <output>{useContext(AppContext).state.data.favorites.join(',')}</output>;

const renderList = (favorites: number[]) => {
  const state = makeState({ data: { favorites } });
  return renderWithState(
    <>
      <SessionList schedule={getFilteredSchedule(state)} listType="all" hide={false} />
      <Favorites />
    </>,
    { state },
  );
};

// The Favorite option revealed by swiping a session's item.
const favoriteOption = (container: HTMLElement, name: string) => {
  const item = Array.from(container.querySelectorAll('ion-item-sliding')).find(
    (sliding) => sliding.querySelector('h3')?.textContent === name,
  )!;
  return item.querySelector('ion-item-option') as HTMLElement;
};

// The card of a session, found by its name.
const card = (container: HTMLElement, name: string) =>
  Array.from(container.querySelectorAll<HTMLElement>('ion-item-sliding')).find(
    (sliding) => sliding.querySelector('h3')?.textContent === name,
  )!;
const chipTexts = (element: HTMLElement, selector: string) =>
  Array.from(element.querySelectorAll(selector), (chip) => chip.textContent);

describe('SessionList', () => {
  it('tints a session card in its category color and labels it with its category', () => {
    const { container } = renderList([]);
    const tooling = card(container, 'Ionic Tooling');

    expect(tooling).toHaveClass('session-card');
    expect(tooling).not.toHaveClass('session-card-general');
    expect(tooling.style.getPropertyValue('--category-color')).toBe('var(--ion-color-tooling)');
    expect(tooling.style.getPropertyValue('--category-surface')).toBe('var(--ion-color-tooling-surface)');
    expect(chipTexts(tooling, '.category-chip')).toEqual(['Tooling']);
    expect(tooling.querySelector('.event-badge')).toBeNull();
    expect(tooling).toHaveTextContent('9:45 am – 10:00 am · Executive Ballroom');
  });

  it('shows a general event with its event badge on a General card', () => {
    const { container } = renderList([]);
    const breakfastCard = card(container, 'Breakfast');

    expect(breakfastCard).toHaveClass('session-card', 'session-card-general');
    expect(breakfastCard.style.getPropertyValue('--category-color')).toBe('');
    expect(chipTexts(breakfastCard, '.event-badge')).toEqual(['Food & Drink']);
    expect(breakfastCard.querySelector('.category-chip')).toBeNull();
    expect(breakfastCard.querySelector('.session-speakers')).toBeNull();
  });

  it('shows a chip for each category and tints the card in the first one', () => {
    const workshop = makeSession({
      id: 10,
      name: 'Ionic React Workshop',
      timeStart: wed('09:00'),
      categories: ['React', 'Ionic'],
    });
    const state = makeState();
    const { container } = renderWithState(
      <SessionList
        schedule={{ date: '2047-05-15', groups: [{ time: workshop.timeStart, sessions: [workshop] }] }}
        listType="all"
        hide={false}
      />,
      { state },
    );
    const workshopCard = card(container, 'Ionic React Workshop');

    expect(workshopCard.style.getPropertyValue('--category-color')).toBe('var(--ion-color-react)');
    expect(chipTexts(workshopCard, '.category-chip')).toEqual(['React', 'Ionic']);
    expect(
      Array.from(workshopCard.querySelectorAll<HTMLElement>('.category-chip'), (chip) =>
        chip.style.getPropertyValue('--category-color'),
      ),
    ).toEqual(['var(--ion-color-react)', 'var(--ion-color-ionic)']);
  });

  it('shows the speakers of a session with their photos, in the order the session lists them', () => {
    const { container } = renderList([]);
    const speakers = card(container, reactSession.name).querySelector('.session-speakers')!;

    expect(speakers).toHaveTextContent(/^Rachel Rabbit, Ted Turtle$/);
    expect(Array.from(speakers.querySelectorAll('ion-avatar img'), (img) => img.getAttribute('src'))).toEqual([
      '/assets/img/speakers/Rachel Rabbit.jpg',
      '/assets/img/speakers/Ted Turtle.jpg',
    ]);
    expect(speakers.querySelector('.speaker-avatars')).toHaveAttribute('aria-hidden', 'true');
  });

  it('marks the favorite sessions with a star', () => {
    const { container } = renderList([ionicTooling.id]);

    const starred = Array.from(container.querySelectorAll('ion-item-sliding')).filter((item) =>
      item.querySelector('ion-icon[aria-label="Favorite"]'),
    );
    expect(starred.map((item) => item.querySelector('h3')?.textContent)).toEqual(['Ionic Tooling']);
  });

  it('favorites a session from its item', () => {
    const { container } = renderList([]);

    fireEvent.click(favoriteOption(container, 'Ionic Tooling'));

    expect(screen.getByRole('status')).toHaveTextContent(new RegExp(`^${ionicTooling.id}$`));
  });

  it('does not favorite a session twice when it is already a favorite', () => {
    const { container } = renderList([ionicTooling.id, breakfast.id]);

    // This asks whether to remove the favorite instead, and leaves the favorites alone until it is answered.
    fireEvent.click(favoriteOption(container, 'Ionic Tooling'));

    expect(screen.getByRole('status')).toHaveTextContent(new RegExp(`^${ionicTooling.id},${breakfast.id}$`));
  });
});
