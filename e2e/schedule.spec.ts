import type { Locator, Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import {
  backButton,
  dayButton,
  dayButtons,
  daySelected,
  favoriteButton,
  filterButton,
  isIos,
  openSchedule,
  openSearch,
  searchButton,
  sessionLink,
  showFavoritesOnly,
  visiblePage,
} from './helpers';

const schedule = (page: Page) => visiblePage(page, 'schedule-page');
const timeGroups = (page: Page) => schedule(page).getByRole('group').filter({ visible: true });
const timeGroup = (page: Page, time: string) => timeGroups(page).filter({ has: page.getByText(time, { exact: true }) });
const visibleSessions = (page: Page) => schedule(page).getByRole('link').filter({ visible: true });
// The modal's dialog role is on an element in its shadow root, which doesn't contain the slotted content.
const filterModal = (page: Page) => page.locator('ion-modal');
// The checkbox's host element receives the pointer events, not its inner checkbox element.
const categoryCheckbox = (page: Page, category: string) =>
  filterModal(page).locator('ion-checkbox', { hasText: category });
const favoritesOnlySwitch = (page: Page) => filterModal(page).getByRole('switch', { name: 'Favorites only' });
const sessionCard = (page: Page, name: string) =>
  schedule(page)
    .locator('ion-item-sliding')
    .filter({ has: page.getByRole('heading', { name, exact: true }) });
// The card fill is drawn by the native element in the item's shadow root.
const cardSurface = (page: Page, name: string) => sessionCard(page, name).locator('ion-item .item-native');
// The color of the dot that chips draw before their label.
const chipDotColor = (chip: Locator) =>
  chip.evaluate((element) => getComputedStyle(element, '::before').backgroundColor);

// A Tuesday session of each category, with its accent color and, for the Material Design categories, its light surface
const CATEGORY_CARDS = [
  { name: 'Getting Started with Ionic', color: 'rgb(0, 84, 233)' },
  { name: 'Modern Angular for Ionic Apps', color: 'rgb(172, 40, 43)' },
  { name: 'Modern React Patterns for Ionic Apps', color: 'rgb(97, 218, 251)' },
  { name: 'TypeScript-First Ionic Vue Apps', color: 'rgb(66, 184, 131)' },
  {
    name: 'Designing Cross-Platform Experiences That Feel Native',
    color: 'rgb(103, 58, 183)',
    surface: 'rgb(237, 231, 246)',
  },
  { name: 'Debugging on Real Devices', color: 'rgb(0, 150, 136)', surface: 'rgb(224, 242, 241)' },
  {
    name: 'Panel: Shipping Cross-Platform Apps at Scale',
    color: 'rgb(255, 193, 7)',
    surface: 'rgb(255, 248, 225)',
  },
  { name: 'Lunch', color: 'rgb(255, 152, 0)', surface: 'rgb(255, 243, 224)' },
];

test.describe('Schedule', () => {
  test.beforeEach(async ({ page }) => {
    await openSchedule(page);
  });

  test('lists the sessions grouped by time', async ({ page }) => {
    await expect(timeGroups(page)).toHaveCount(11);
    await expect(visibleSessions(page)).toHaveCount(23);

    // Groups are in time order, and each group lists its sessions.
    await expect(timeGroups(page).first()).toContainText('7:30 am');
    await expect(timeGroups(page).last()).toContainText('5:00 pm');
    await expect(timeGroup(page, '10:00 am').getByRole('heading')).toHaveText([
      'Getting Started with Ionic',
      'Modern Angular for Ionic Apps',
      'Designing for iOS and Material Design',
      'Modern React Patterns for Ionic Apps',
    ]);
    await expect(sessionLink(page, 'Getting Started with Ionic')).toHaveAccessibleName(
      /Getting Started with Ionic 10:00 am – 10:45 am · Lecture Hall/,
    );
  });

  test('general events like meals show without a category', async ({ page }) => {
    const card = (name: string) =>
      schedule(page)
        .locator('ion-item-sliding')
        .filter({ has: page.getByRole('heading', { name, exact: true }) });

    await expect(card('Registration and Badge Pickup')).toHaveClass(/session-card-general/);
    await expect(card('Registration and Badge Pickup').locator('.category-chip')).toHaveCount(0);
    await expect(card('Registration and Badge Pickup').locator('.event-badge')).toHaveText('Registration');
    await expect(card('Lunch')).toHaveClass(/session-card-general/);
    await expect(card('Lunch').locator('.category-chip')).toHaveCount(0);
    await expect(card('Lunch').locator('.event-badge')).toHaveText('Food & Drink');
    await expect(card('Keynote: Building for Every Platform')).not.toHaveClass(/session-card-general/);
    await expect(card('Keynote: Building for Every Platform').locator('.category-chip')).toHaveText(['Ionic']);
    await expect(card('Keynote: Building for Every Platform').locator('.event-badge')).toHaveCount(0);
  });

  test('the Design session at 9:30 am ends at 9:55 am, before the 10:00 am sessions', async ({ page }) => {
    const name = 'Designing Cross-Platform Experiences That Feel Native';

    await expect(timeGroup(page, '9:30 am').getByRole('heading')).toHaveText([name]);
    await expect(sessionLink(page, name)).toHaveAccessibleName(
      /^Design Designing Cross-Platform Experiences That Feel Native 9:30 am – 9:55 am · Hall of Ideas F Gino Giraffe$/,
    );
    await expect(sessionCard(page, name).locator('.category-chip')).toHaveText(['Design']);
    await expect(sessionLink(page, 'Coffee Break')).toHaveAccessibleName(/3:30 pm – 3:45 pm/);
  });

  test('session cards are filled and marked in their category colors', async ({ page }) => {
    const ios = await isIos(page);

    for (const { name, color, surface } of CATEGORY_CARDS) {
      const item = sessionCard(page, name).locator('ion-item');
      await expect(item, name).toHaveCSS('border-left-color', color);
      // Material Design marks each card with a leading accent, and iOS shows the category through the fill alone.
      await expect(item, name).toHaveCSS('border-left-width', ios ? '0px' : '4px');
      if (surface) {
        await expect(cardSurface(page, name), name).toHaveCSS('background-color', surface);
      }
    }

    const design = sessionCard(page, 'Designing Cross-Platform Experiences That Feel Native');
    expect(await chipDotColor(design.locator('.category-chip'))).toBe('rgb(103, 58, 183)');
    expect(await chipDotColor(sessionCard(page, 'Lunch').locator('.event-badge'))).toBe('rgb(255, 152, 0)');
  });

  test('dark session cards share a dark surface and are marked by a leading accent', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);

    // The dark palette lightens the primary color, so the Ionic card is left out.
    for (const { name, color } of CATEGORY_CARDS.slice(1)) {
      const item = sessionCard(page, name).locator('ion-item');
      await expect(cardSurface(page, name), name).toHaveCSS('background-color', 'rgb(30, 30, 30)');
      await expect(item, name).toHaveCSS('border-left-width', '4px');
      await expect(item, name).toHaveCSS('border-left-color', color);
    }
  });

  test('the day row selects the first day and shows a button for each day', async ({ page }) => {
    await expect(dayButtons(page).locator('.day-weekday')).toHaveText(['Tue', 'Wed', 'Thu']);
    await expect(dayButtons(page).locator('.day-number')).toHaveText(['12', '13', '14']);
    await expect(daySelected(page, 'Tuesday, October 12')).toHaveAttribute('aria-selected', 'true');
    await expect(daySelected(page, 'Wednesday, October 13')).toHaveAttribute('aria-selected', 'false');
  });

  test('switching days shows the sessions of that day', async ({ page }) => {
    await dayButton(page, 'Wednesday, October 13').click();

    await expect(daySelected(page, 'Wednesday, October 13')).toHaveAttribute('aria-selected', 'true');
    await expect(sessionLink(page, "Keynote: What's Next for Cross-Platform Development")).toHaveAccessibleName(
      /Keynote: What's Next for Cross-Platform Development 9:00 am – 10:00 am · Madison Ballroom/,
    );
    await expect(sessionLink(page, 'Keynote: Building for Every Platform')).toBeHidden();
    await expect(visibleSessions(page)).toHaveCount(22);
    await expect(timeGroups(page)).toHaveCount(11);
    await expect(timeGroups(page).last()).toContainText('6:00 pm');

    await dayButton(page, 'Thursday, October 14').click();
    await expect(sessionLink(page, 'Keynote: Building Apps That Last')).toHaveAccessibleName(
      /Keynote: Building Apps That Last 9:00 am – 9:45 am · Madison Ballroom/,
    );
    await expect(sessionLink(page, 'Closing Remarks')).toHaveAccessibleName(
      /Closing Remarks 4:30 pm – 4:45 pm · Madison Ballroom/,
    );
    await expect(visibleSessions(page)).toHaveCount(27);
    await expect(timeGroups(page)).toHaveCount(12);

    await dayButton(page, 'Tuesday, October 12').click();
    await expect(sessionLink(page, 'Keynote: Building for Every Platform')).toBeVisible();
    await expect(visibleSessions(page)).toHaveCount(23);
  });

  test('switching days scrolls back to the top', async ({ page }) => {
    test.skip(await isIos(page), 'iOS shows the day row under the large title, which scrolls away with the sessions.');
    type Content = HTMLElement & { getScrollElement(): Promise<HTMLElement>; scrollToBottom(): Promise<void> };
    const content = schedule(page).locator('ion-content');
    const scrollTop = () => content.evaluate(async (el) => (await (el as Content).getScrollElement()).scrollTop);
    await content.evaluate((el) => (el as Content).scrollToBottom());
    await expect.poll(scrollTop).toBeGreaterThan(0);

    await dayButton(page, 'Wednesday, October 13').click();

    await expect(sessionLink(page, "Keynote: What's Next for Cross-Platform Development")).toBeVisible();
    await expect.poll(scrollTop).toBe(0);
  });

  test('the share button slides away while scrolling down and comes back when scrolling up or at the end', async ({
    page,
  }) => {
    type Content = HTMLElement & { getScrollElement(): Promise<HTMLElement> };
    const fab = schedule(page).locator('ion-fab');
    const scrollTo = (top: number | 'end') =>
      schedule(page)
        .locator('ion-content')
        .evaluate(async (el, top) => {
          const scrollElement = await (el as Content).getScrollElement();
          scrollElement.scrollTop = top === 'end' ? scrollElement.scrollHeight : top;
        }, top);
    await expect(fab).not.toHaveClass(/fab-hidden/);

    await scrollTo(400);
    await expect(fab).toHaveClass(/fab-hidden/);

    await scrollTo(200);
    await expect(fab).not.toHaveClass(/fab-hidden/);

    await scrollTo(400);
    await expect(fab).toHaveClass(/fab-hidden/);
    // The end of the list leaves room for the button below the last session.
    await scrollTo('end');
    await expect(fab).not.toHaveClass(/fab-hidden/);
  });

  test('search only looks in the selected day', async ({ page }) => {
    await dayButton(page, 'Wednesday, October 13').click();
    await (await openSearch(page)).fill('form');

    // The search matches anywhere in the name, so Performance and Cross-Platform are found too, while the Tuesday
    // sessions with Platform in their names are not
    await expect(visibleSessions(page)).toHaveCount(4);
    await expect(sessionLink(page, "Keynote: What's Next for Cross-Platform Development")).toBeVisible();
    await expect(sessionLink(page, 'Performance Profiling for Mobile')).toBeVisible();
    await expect(sessionLink(page, 'Signal Forms in Ionic Angular Apps')).toBeVisible();
    await expect(sessionLink(page, 'Forms and Validation in React')).toBeVisible();
  });

  test('the icon-only buttons have accessible names', async ({ page }) => {
    if (await isIos(page)) {
      // iOS shows the searchbar instead of a Search button.
      await expect(searchButton(page)).toHaveCount(0);
      await expect(schedule(page).getByRole('searchbox')).toBeVisible();
    } else {
      await expect(searchButton(page)).toBeVisible();
    }
    await expect(filterButton(page)).toBeVisible();
    await expect(schedule(page).getByRole('button', { name: 'Share', exact: true })).toBeVisible();
  });

  test('search filters the sessions by name and clearing it restores them', async ({ page }) => {
    const searchbox = await openSearch(page);
    await searchbox.fill('react');

    await expect(visibleSessions(page)).toHaveCount(2);
    await expect(sessionLink(page, 'Modern React Patterns for Ionic Apps')).toBeVisible();
    await expect(sessionLink(page, 'State Management with React Hooks')).toBeVisible();
    await expect(timeGroups(page)).toHaveCount(2);

    await schedule(page).getByRole('button', { name: 'reset', exact: true }).click();

    await expect(searchbox).toHaveValue('');
    await expect(visibleSessions(page)).toHaveCount(23);
    await expect(timeGroups(page)).toHaveCount(11);
  });

  test('cancelling the search hides the searchbar and shows every session again', async ({ page }) => {
    test.skip(await isIos(page), 'iOS always shows the searchbar, without a cancel button.');
    await searchButton(page).click();
    const searchbar = schedule(page).locator('ion-searchbar').filter({ visible: true });
    await schedule(page).getByRole('searchbox').fill('react');
    await expect(visibleSessions(page)).toHaveCount(2);

    await searchbar.getByRole('button', { name: 'cancel' }).click();

    await expect(searchbar).toHaveCount(0);
    await expect(visibleSessions(page)).toHaveCount(23);
  });

  test('search shows an empty state when no session matches', async ({ page }) => {
    await (await openSearch(page)).fill('no such session');

    await expect(schedule(page).getByText('No Sessions Found')).toBeVisible();
    await expect(visibleSessions(page)).toHaveCount(0);
  });

  test('Favorites only shows an empty state when nothing is favorited', async ({ page }) => {
    await showFavoritesOnly(page, true);

    await expect(schedule(page).getByText('No Sessions Found')).toBeVisible();
    await expect(visibleSessions(page)).toHaveCount(0);
  });

  test('Favorites only shows only the favorited sessions', async ({ page }) => {
    await sessionLink(page, 'Getting Started with Ionic').click();
    await favoriteButton(page).click();
    await backButton(page, 'session-detail-page').click();

    await showFavoritesOnly(page, true);

    await expect(visibleSessions(page)).toHaveCount(1);
    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeVisible();
    await expect(timeGroups(page)).toHaveCount(1);
    await expect(timeGroups(page)).toContainText('10:00 am');

    await showFavoritesOnly(page, false);
    await expect(visibleSessions(page)).toHaveCount(23);
  });

  test('search and Favorites only combine', async ({ page }) => {
    for (const name of ['Getting Started with Ionic', 'Lunch']) {
      await sessionLink(page, name).click();
      await favoriteButton(page).click();
      await backButton(page, 'session-detail-page').click();
    }
    await showFavoritesOnly(page, true);

    await (await openSearch(page)).fill('ionic');

    await expect(visibleSessions(page)).toHaveCount(1);
    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeVisible();
  });

  test('favorite sessions are marked with a star', async ({ page }) => {
    // The star is slotted into the item, outside the link in its shadow root.
    const favoriteStar = (name: string) =>
      schedule(page)
        .locator('ion-item')
        .filter({ has: page.getByRole('heading', { name, exact: true }) })
        .getByRole('img', { name: 'Favorite' });
    await expect(favoriteStar('Lunch')).toHaveCount(0);

    await sessionLink(page, 'Lunch').click();
    await favoriteButton(page).click();
    await backButton(page, 'session-detail-page').click();

    await expect(favoriteStar('Lunch')).toBeVisible();
    await expect(favoriteStar('Registration and Badge Pickup')).toHaveCount(0);
  });

  test('the schedule shows which filters are on', async ({ page }) => {
    await sessionLink(page, 'Lunch').click();
    await favoriteButton(page).click();
    await backButton(page, 'session-detail-page').click();
    await filterButton(page).click();
    await categoryCheckbox(page, 'React').click();
    await favoritesOnlySwitch(page).click();
    await expect(favoritesOnlySwitch(page)).toBeChecked();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();
    await expect(visibleSessions(page)).toHaveCount(1);

    if (await isIos(page)) {
      await schedule(page).getByRole('button', { name: 'Filtered by: Favorites, 6 of 7 Categories' }).click();
      await expect(filterModal(page)).toBeVisible();
      return;
    }

    const favoritesChip = schedule(page).getByRole('button', { name: 'Favorites', exact: true });
    await expect(favoritesChip).toHaveAttribute('aria-pressed', 'true');
    await favoritesChip.click();
    await expect(favoritesChip).toHaveAttribute('aria-pressed', 'false');
    await expect(visibleSessions(page)).toHaveCount(21);

    await schedule(page).getByRole('button', { name: '6 of 7 Categories' }).click();
    await expect(filterModal(page)).toBeVisible();
  });

  test('the filter excludes a category and including it brings its sessions back', async ({ page }) => {
    await filterButton(page).click();
    await categoryCheckbox(page, 'Community').click();
    await expect(filterModal(page).getByRole('checkbox', { name: 'Community' })).not.toBeChecked();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();

    await expect(sessionLink(page, 'Panel: Shipping Cross-Platform Apps at Scale')).toBeHidden();
    // General events have no category, so excluding a category leaves them shown.
    await expect(sessionLink(page, 'Registration and Badge Pickup')).toBeVisible();
    await expect(sessionLink(page, 'Welcome Reception')).toBeVisible();
    await expect(sessionLink(page, 'Lunch')).toBeVisible();
    await expect(visibleSessions(page)).toHaveCount(22);
    // The Community panel shares its time group with another session, so every group stays.
    await expect(timeGroups(page)).toHaveCount(11);

    await filterButton(page).click();
    await categoryCheckbox(page, 'Community').click();
    await expect(filterModal(page).getByRole('checkbox', { name: 'Community' })).toBeChecked();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();

    await expect(sessionLink(page, 'Panel: Shipping Cross-Platform Apps at Scale')).toBeVisible();
    await expect(visibleSessions(page)).toHaveCount(23);
  });

  test('the filter lists General and the categories alphabetically, each with a dot in its color', async ({ page }) => {
    await filterButton(page).click();

    await expect(filterModal(page).getByText('Categories', { exact: true })).toBeVisible();
    await expect(filterModal(page).locator('ion-checkbox')).toHaveText([
      'Angular',
      'Community',
      'Design',
      'General',
      'Ionic',
      'React',
      'Tooling',
      'Vue',
    ]);
    await expect(filterModal(page).getByRole('checkbox', { checked: true })).toHaveCount(8);
    // Each category shows a 12px dot in its color, in md as well as iOS.
    await expect(filterModal(page).locator('ion-item .category-dot').filter({ visible: true })).toHaveCount(8);
    const general = filterModal(page)
      .locator('ion-item')
      .filter({ has: page.getByRole('checkbox', { name: 'General', exact: true }) });
    const dot = general.locator('.category-dot');
    await expect(dot).toHaveCSS('width', '12px');
    await expect(dot).toHaveCSS('height', '12px');
    await expect(dot).toHaveCSS('background-color', 'rgb(255, 152, 0)');
    // The dot is centered under the Favorites only star, which is wider in md.
    const ios = await isIos(page);
    await expect(dot).toHaveCSS('margin-left', ios ? '7px' : '6px');
    await expect(dot).toHaveCSS('margin-right', ios ? '23px' : '38px');
    // Only the Favorites only row has an icon.
    await expect(filterModal(page).locator('ion-item ion-icon')).toHaveCount(1);
  });

  test('General hides the general events and selecting it again brings them back', async ({ page }) => {
    await filterButton(page).click();
    await categoryCheckbox(page, 'General').click();
    await expect(filterModal(page).getByRole('checkbox', { name: 'General' })).not.toBeChecked();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();

    // The four general events are hidden and every category session stays.
    await expect(sessionLink(page, 'Registration and Badge Pickup')).toBeHidden();
    await expect(sessionLink(page, 'Lunch')).toBeHidden();
    await expect(sessionLink(page, 'Coffee Break')).toBeHidden();
    await expect(sessionLink(page, 'Welcome Reception')).toBeHidden();
    await expect(sessionLink(page, 'Keynote: Building for Every Platform')).toBeVisible();
    await expect(sessionLink(page, 'Designing Cross-Platform Experiences That Feel Native')).toBeVisible();
    await expect(visibleSessions(page)).toHaveCount(19);
    // The 7:30 am, 12:30 pm, 3:30 pm and 5:00 pm groups only held general events.
    await expect(timeGroups(page)).toHaveCount(7);

    if (await isIos(page)) {
      await schedule(page).getByRole('button', { name: 'Filtered by: No General' }).click();
    } else {
      await schedule(page).getByRole('button', { name: 'No General', exact: true }).click();
    }
    await categoryCheckbox(page, 'General').click();
    await expect(filterModal(page).getByRole('checkbox', { name: 'General' })).toBeChecked();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();

    await expect(sessionLink(page, 'Registration and Badge Pickup')).toBeVisible();
    await expect(visibleSessions(page)).toHaveCount(23);
    await expect(timeGroups(page)).toHaveCount(11);
  });

  test('the filter summary notes No General along with the shown categories', async ({ page }) => {
    await filterButton(page).click();
    await categoryCheckbox(page, 'General').click();
    await categoryCheckbox(page, 'React').click();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();

    // The four general events and the two React sessions are hidden.
    await expect(visibleSessions(page)).toHaveCount(17);
    const summary = (await isIos(page))
      ? schedule(page).getByRole('button', { name: 'Filtered by: 6 of 7 Categories, No General' })
      : schedule(page).getByRole('button', { name: '6 of 7 Categories, No General', exact: true });
    await expect(summary).toBeVisible();
  });

  test('closing the filter without Done keeps the filter', async ({ page }) => {
    await filterButton(page).click();
    await categoryCheckbox(page, 'Community').click();
    await expect(filterModal(page).getByRole('checkbox', { name: 'Community' })).not.toBeChecked();
    await favoritesOnlySwitch(page).click();
    await expect(favoritesOnlySwitch(page)).toBeChecked();

    // Escape closes the modal the way swiping the card down or tapping the backdrop does.
    await page.keyboard.press('Escape');
    await expect(filterModal(page)).toBeHidden();

    await expect(visibleSessions(page)).toHaveCount(23);
    await filterButton(page).click();
    await expect(filterModal(page).getByRole('checkbox', { name: 'Community' })).toBeChecked();
    await expect(favoritesOnlySwitch(page)).not.toBeChecked();
  });

  test('Reset in the filter deselects every category and turns off Favorites only', async ({ page }) => {
    test.skip(await isIos(page), 'iOS shows Cancel instead of Reset.');
    await filterButton(page).click();
    await favoritesOnlySwitch(page).click();
    await expect(favoritesOnlySwitch(page)).toBeChecked();
    await filterModal(page).getByRole('button', { name: 'Reset' }).click();

    await expect(favoritesOnlySwitch(page)).not.toBeChecked();
    await expect(filterModal(page).getByRole('checkbox', { checked: true })).toHaveCount(0);
    await expect(filterModal(page).getByRole('checkbox', { checked: false })).toHaveCount(8);

    await categoryCheckbox(page, 'Tooling').click();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();

    // Only the three Tooling sessions, since General was deselected too.
    await expect(visibleSessions(page)).toHaveCount(3);
    await expect(sessionLink(page, 'Registration and Badge Pickup')).toBeHidden();
    await expect(sessionLink(page, 'Workshop: Capacitor Plugins from Scratch')).toBeVisible();
    await expect(sessionLink(page, 'Debugging on Real Devices')).toBeVisible();
    await expect(sessionLink(page, 'Native Device Features with Capacitor')).toBeVisible();
  });

  test('the filter toolbar buttons keep their casing', async ({ page }) => {
    test.skip(await isIos(page), 'iOS does not uppercase toolbar buttons.');
    await filterButton(page).click();

    // Not Android's uppercase.
    for (const name of ['Deselect All', 'Select All']) {
      await expect(filterModal(page).getByRole('button', { name, exact: true })).toHaveCSS(
        'text-transform',
        'capitalize',
      );
    }
  });

  test('Cancel in the filter closes it without applying the changes', async ({ page }) => {
    test.skip(!(await isIos(page)), 'md shows Reset instead of Cancel.');
    await filterButton(page).click();
    await categoryCheckbox(page, 'Community').click();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();
    await expect(visibleSessions(page)).toHaveCount(22);

    await filterButton(page).click();
    await categoryCheckbox(page, 'React').click();
    await expect(filterModal(page).getByRole('checkbox', { name: 'React' })).not.toBeChecked();
    await favoritesOnlySwitch(page).click();
    await expect(favoritesOnlySwitch(page)).toBeChecked();
    await filterModal(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(filterModal(page)).toBeHidden();

    // Only the change made with Done is kept.
    await expect(visibleSessions(page)).toHaveCount(22);
    await expect(sessionLink(page, 'Panel: Shipping Cross-Platform Apps at Scale')).toBeHidden();
    await expect(sessionLink(page, 'Modern React Patterns for Ionic Apps')).toBeVisible();

    await filterButton(page).click();
    await expect(filterModal(page).getByRole('checkbox', { name: 'Community' })).not.toBeChecked();
    await expect(filterModal(page).getByRole('checkbox', { name: 'React' })).toBeChecked();
    await expect(favoritesOnlySwitch(page)).not.toBeChecked();
  });

  test('Deselect All empties the schedule and Select All brings every session back', async ({ page }) => {
    await filterButton(page).click();
    await filterModal(page).getByRole('button', { name: 'Deselect All', exact: true }).click();
    await expect(filterModal(page).getByRole('checkbox', { checked: true })).toHaveCount(0);
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();

    // General is deselected along with the categories, so the general events are hidden too.
    await expect(schedule(page).getByText('No Sessions Found')).toBeVisible();
    await expect(visibleSessions(page)).toHaveCount(0);
    await expect(timeGroups(page)).toHaveCount(0);

    await filterButton(page).click();
    await filterModal(page).getByRole('button', { name: 'Select All', exact: true }).click();
    await expect(filterModal(page).getByRole('checkbox', { checked: false })).toHaveCount(0);
    await expect(filterModal(page).getByRole('checkbox', { checked: true })).toHaveCount(8);
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();

    await expect(visibleSessions(page)).toHaveCount(23);
    await expect(timeGroups(page)).toHaveCount(11);
  });

  test('search and the category filter combine', async ({ page }) => {
    // The filter button is hidden while searching, so filter first.
    await filterButton(page).click();
    await filterModal(page).getByRole('button', { name: 'Deselect All', exact: true }).click();
    await categoryCheckbox(page, 'React').click();
    await filterModal(page).getByRole('button', { name: 'Done' }).click();
    await expect(filterModal(page)).toBeHidden();
    // Only the two React sessions, since Deselect All hides the general events too.
    await expect(visibleSessions(page)).toHaveCount(2);

    // Sessions in other categories match the search too.
    await (await openSearch(page)).fill('with');

    // Only the session that matches both the search and the category is left.
    await expect(visibleSessions(page)).toHaveCount(1);
    await expect(sessionLink(page, 'State Management with React Hooks')).toBeVisible();

    await schedule(page).getByRole('button', { name: 'reset', exact: true }).click();

    // Clearing the search keeps the category filter.
    await expect(visibleSessions(page)).toHaveCount(2);
    await expect(sessionLink(page, 'Modern Angular for Ionic Apps')).toBeHidden();
    await expect(sessionLink(page, 'Modern React Patterns for Ionic Apps')).toBeVisible();
  });
});
