import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';

// The conference categories, which label each session card before its name
const CATEGORIES = ['Ionic', 'Angular', 'React', 'Vue', 'Design', 'Tooling', 'Community'];
// General events show an event badge, such as Break, instead of a category
const EVENT_TYPES = ['Registration', 'Food & Drink', 'Break', 'Conference Event', 'Social Event'];
const CARD_LABELS = [...CATEGORIES, ...EVENT_TYPES].map(escapeRegExp).join('|');

// The app renders nothing until it has fetched the conference data, which can be slow on CI runners.
export const APP_LOAD_TIMEOUT = 15_000;

/**
 * Opens the app for the first time and skips the tutorial, landing on the schedule.
 */
export const openSchedule = async (page: Page): Promise<void> => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click({ timeout: APP_LOAD_TIMEOUT });
  await expect(page).toHaveURL(/\/tabs\/schedule$/);
  await expect(sessionLink(page, 'Registration and Badge Pickup')).toBeVisible();
};

// Ionic picks the mode from the device and sets it on the document.
export const isIos = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.documentElement.getAttribute('mode') === 'ios');

/**
 * Ionic keeps pages it has shown in the DOM and hides them, so scope to the page that is showing.
 */
export const visiblePage = (page: Page, id: string): Locator => page.locator(`#${id}:not(.ion-page-hidden)`);

export const visibleTitle = (page: Page): Locator => page.locator('ion-title').filter({ visible: true }).first();

// A session in the schedule list. Its accessible name is its category chips or general event badge, if any, then its
// name, time and room.
export const sessionLink = (page: Page, name: string): Locator =>
  visiblePage(page, 'schedule-page').getByRole('link', {
    name: new RegExp(`^(?:(?:${CARD_LABELS}) )*${escapeRegExp(name)} \\d`),
  });

// The days in the schedule's day row. md shows the row in the main header and iOS in the collapsible header.
export const dayButtons = (page: Page): Locator =>
  visiblePage(page, 'schedule-page').locator('ion-segment-button').filter({ visible: true });

/**
 * A day in the schedule's day row, named by its full date such as "Wednesday, October 13". The segment button's host
 * receives the clicks, and its inner tab has the name.
 */
export const dayButton = (page: Page, name: string): Locator =>
  dayButtons(page).filter({ has: page.getByRole('tab', { name, exact: true }) });

// Whether a day in the day row is the selected one.
export const daySelected = (page: Page, name: string): Locator =>
  visiblePage(page, 'schedule-page').getByRole('tab', { name, exact: true }).filter({ visible: true });

export const searchButton = (page: Page): Locator =>
  visiblePage(page, 'schedule-page').getByRole('button', { name: 'Search', exact: true });

/**
 * Shows the schedule's searchbox. iOS shows it below the title, and md shows it from the Search button.
 */
export const openSearch = async (page: Page): Promise<Locator> => {
  if (!(await isIos(page))) {
    await searchButton(page).click();
  }
  return visiblePage(page, 'schedule-page').getByRole('searchbox');
};

export const filterButton = (page: Page): Locator =>
  visiblePage(page, 'schedule-page').getByRole('button', { name: 'Filter', exact: true });

// The session detail's favorite button is labelled with what pressing it does.
export const favoriteButton = (page: Page): Locator =>
  visiblePage(page, 'session-detail-page').getByRole('button', { name: 'Add favorite', exact: true });
export const removeFavoriteButton = (page: Page): Locator =>
  visiblePage(page, 'session-detail-page').getByRole('button', { name: 'Remove favorite', exact: true });

export const openMenu = async (page: Page): Promise<Locator> => {
  const menu = page.getByRole('navigation', { name: 'menu' });
  // Let the menu finish closing if a menu item was just tapped.
  await expect(menu).toBeHidden();
  // Right after a navigation the outgoing page's menu button can still be visible and then
  // disappear mid-click, so retry until the menu is open. Every menu button opens the same menu.
  await expect(async () => {
    if (!(await menu.isVisible())) {
      await page
        .getByRole('button', { name: 'menu', exact: true })
        .filter({ visible: true })
        .first()
        .click({ timeout: 1000 });
    }
    await expect(menu).toBeVisible({ timeout: 1000 });
  }).toPass();
  // The menu shows as soon as it starts opening, but ignores Escape and taps until it has finished.
  await expect
    .poll(() => menu.evaluate((el) => (el as HTMLElement & { isOpen(): Promise<boolean> }).isOpen()))
    .toBe(true);
  return menu;
};

export const navigateFromMenu = async (page: Page, name: string): Promise<void> => {
  const menu = await openMenu(page);
  await menu.getByRole('link', { name, exact: true }).click();
  await expect(menu).toBeHidden();
};

/**
 * Turns the filter's Favorites only toggle on or off and applies the filter.
 */
export const showFavoritesOnly = async (page: Page, on: boolean): Promise<void> => {
  await filterButton(page).click();
  const modal = page.locator('ion-modal');
  const toggle = modal.getByRole('switch', { name: 'Favorites only' });
  if ((await toggle.isChecked()) !== on) {
    await toggle.click();
  }
  await expect(toggle).toBeChecked({ checked: on });
  await modal.getByRole('button', { name: 'Done' }).click();
  await expect(modal).toBeHidden();
};

// The back button is labelled back in md and shows a Back label in iOS.
export const backButton = (page: Page, pageId: string): Locator =>
  visiblePage(page, pageId).getByRole('button', { name: /^back$/i });

export const submitCredentials = async (
  page: Page,
  pageId: string,
  button: string,
  username: string,
): Promise<void> => {
  const form = visiblePage(page, pageId);
  await form.getByRole('textbox', { name: 'Username' }).fill(username);
  await passwordInput(form).fill('secret');
  await form.getByRole('button', { name: button }).click();
  await expect(page).toHaveURL(/\/tabs\/schedule$/);
};

// Opens the Sign In page from the card at the top of the menu, which shows who is signed in once they are.
export const openSignIn = async (page: Page): Promise<void> => {
  const menu = await openMenu(page);
  await menu.getByRole('link', { name: /^Sign In/ }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/\/signin$/);
};

export const signIn = async (page: Page, username: string): Promise<void> => {
  await openSignIn(page);
  await submitCredentials(page, 'signin-page', 'Sign In', username);
};

// On iOS, Ionic briefly clones a focused input while it scrolls it into view
export const passwordInput = (scope: Page | Locator): Locator =>
  scope.getByRole('textbox', { name: 'Password' }).and(scope.locator(':not(.cloned-input)'));

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
