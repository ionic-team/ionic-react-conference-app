import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  APP_LOAD_TIMEOUT,
  backButton,
  dayButton,
  daySelected,
  favoriteButton,
  openSchedule,
  removeFavoriteButton,
  sessionLink,
  showFavoritesOnly,
  visiblePage,
} from './helpers';

interface ConferenceData {
  schedule: {
    groups: {
      sessions: {
        id: string;
        name: string;
        location: string;
        description: string;
        categories: string[];
        eventType?: string;
      }[];
    }[];
  }[];
}

const conferenceData = JSON.parse(
  readFileSync(join(import.meta.dirname, '../public/assets/data/data.json'), 'utf8'),
) as ConferenceData;
const allSessions = conferenceData.schedule.flatMap((day) => day.groups.flatMap((group) => group.sessions));

const detail = (page: Page) => visiblePage(page, 'session-detail-page');
const schedule = (page: Page) => visiblePage(page, 'schedule-page');

const toggleFavoriteFromDetail = async (page: Page, name: string, button: typeof favoriteButton) => {
  await showFavoritesOnly(page, false);
  await sessionLink(page, name).click();
  await expect(detail(page).getByRole('heading', { level: 1 })).toHaveText(name);
  await button(page).click();
  await backButton(page, 'session-detail-page').click();
  await showFavoritesOnly(page, true);
};

// Drags a session's item to the left to reveal its options.
const swipeOpen = async (page: Page, name: string) => {
  const item = sessionLink(page, name);
  await expect(item).toBeVisible();
  // Center the item so the floating share button at the bottom of the schedule does not cover it.
  await item.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  // Wait for an item that was just closed to finish closing, or the swipe is lost.
  await expect(schedule(page).locator('ion-item-sliding.item-sliding-active-slide')).toHaveCount(0);
  const box = (await item.boundingBox())!;
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width - 20, y);
  await page.mouse.down();
  await page.mouse.move(box.x + 40, y, { steps: 10 });
  await page.mouse.up();
};

const visibleSessions = (page: Page) => schedule(page).getByRole('link').filter({ visible: true });

const itemOption = (page: Page, name: string) =>
  schedule(page).getByRole('button', { name, exact: true }).filter({ visible: true });

test.describe('Session detail', () => {
  test.beforeEach(async ({ page }) => {
    await openSchedule(page);
  });

  test('shows the session title, category, time and location', async ({ page }) => {
    await sessionLink(page, 'Getting Started with Ionic').click();

    await expect(page).toHaveURL(/\/tabs\/schedule\/6$/);
    await expect(detail(page).getByRole('heading', { level: 1 })).toHaveText('Getting Started with Ionic');
    await expect(detail(page).locator('.category-chip')).toHaveText(['Ionic']);
    await expect(detail(page).locator('.session-date')).toHaveText('Tuesday, October 12');
    await expect(detail(page).locator('.session-time')).toHaveText('10:00 am – 10:45 am');
    await expect(detail(page).locator('.session-duration')).toHaveText('45-minute session');
    await expect(detail(page).locator('.session-location')).toHaveText('Lecture Hall');
    await expect(detail(page)).toContainText('how pages, navigation and components fit together');
  });

  test('shows the 25-minute Design session on Tuesday morning', async ({ page }) => {
    await sessionLink(page, 'Designing Cross-Platform Experiences That Feel Native').click();

    await expect(page).toHaveURL(/\/tabs\/schedule\/75$/);
    await expect(detail(page).getByRole('heading', { level: 1 })).toHaveText(
      'Designing Cross-Platform Experiences That Feel Native',
    );
    await expect(detail(page).locator('.category-chip')).toHaveText(['Design']);
    await expect(detail(page).locator('.session-date')).toHaveText('Tuesday, October 12');
    await expect(detail(page).locator('.date-tile')).toHaveText(/Oct\s*12/i);
    await expect(detail(page).locator('.session-time')).toHaveText('9:30 am – 9:55 am');
    await expect(detail(page).locator('.session-duration')).toHaveText('25-minute session');
    await expect(detail(page).locator('.session-location')).toHaveText('Hall of Ideas F');
    await expect(detail(page).locator('ion-item').filter({ hasText: 'Gino Giraffe' })).toBeVisible();
  });

  test('shows a general event with its event badge instead of a category', async ({ page }) => {
    await sessionLink(page, 'Lunch').click();

    await expect(detail(page).getByRole('heading', { level: 1 })).toHaveText('Lunch');
    await expect(detail(page).locator('.event-badge')).toHaveText(['Food & Drink']);
    await expect(detail(page).locator('.category-chip')).toHaveCount(0);
    await expect(detail(page).locator('.session-location')).toHaveText('Community Terrace');
  });

  test('shows the day of a session on a later day', async ({ page }) => {
    await dayButton(page, 'Wednesday, October 13').click();
    await sessionLink(page, "Keynote: What's Next for Cross-Platform Development").click();

    await expect(page).toHaveURL(/\/tabs\/schedule\/27$/);
    await expect(detail(page).getByRole('heading', { level: 1 })).toHaveText(
      "Keynote: What's Next for Cross-Platform Development",
    );
    await expect(detail(page)).toContainText('Wednesday, October 13');
    await expect(detail(page)).toContainText('9:00 am – 10:00 am');
    await expect(detail(page)).toContainText('Madison Ballroom');

    // Going back keeps the selected day.
    await backButton(page, 'session-detail-page').click();
    await expect(daySelected(page, 'Wednesday, October 13')).toHaveAttribute('aria-selected', 'true');
    await expect(sessionLink(page, "Keynote: What's Next for Cross-Platform Development")).toBeVisible();
  });

  test('lists the session speakers and opens one in the schedule tab', async ({ page }) => {
    await sessionLink(page, 'Getting Started with Ionic').click();

    const speaker = detail(page).locator('ion-item').filter({ hasText: 'Karl Kitten' });
    await expect(speaker).toBeVisible();
    await speaker.click();

    await expect(page).toHaveURL(/\/tabs\/schedule\/speakers\/\d+$/);
    await expect(visiblePage(page, 'speaker-detail').getByRole('heading', { level: 2 })).toHaveText('Karl Kitten');

    await backButton(page, 'speaker-detail').click();

    await expect(page).toHaveURL(/\/tabs\/schedule\/6$/);
  });

  test('opens a session on a later day from a direct link', async ({ page }) => {
    await page.goto('/tabs/schedule/53');

    await expect(detail(page).getByRole('heading', { level: 1 })).toHaveText('Securing Mobile Apps');
    await expect(detail(page)).toContainText('Thursday, October 14');
    await expect(detail(page)).toContainText('11:00 am – 11:45 am');
  });

  test('every session opens from a direct link with its title, badge, location and description', async ({ page }) => {
    test.setTimeout(allSessions.length * 5_000);

    for (const session of allSessions) {
      await page.goto(`/tabs/schedule/${session.id}`);

      await expect(detail(page).getByRole('heading', { level: 1 }), session.id).toHaveText(session.name, {
        timeout: APP_LOAD_TIMEOUT,
      });
      await expect(detail(page).locator('.session-location'), session.name).toHaveText(session.location);
      await expect(detail(page).locator('.description'), session.name).toHaveText(session.description);
      const label = `session ${session.id}`;
      if (session.categories.length) {
        await expect(detail(page).locator('.category-chip'), label).toHaveText(session.categories);
        await expect(detail(page).locator('.event-badge'), label).toHaveCount(0);
      } else {
        await expect(detail(page).locator('.event-badge'), label).toHaveText([session.eventType ?? '']);
        await expect(detail(page).locator('.category-chip'), label).toHaveCount(0);
      }
    }
  });

  test('opens a session from a direct link', async ({ page }) => {
    await page.goto('/tabs/schedule/8');

    await expect(detail(page).getByRole('heading', { level: 1 })).toHaveText('Designing for iOS and Material Design');
    await expect(detail(page).locator('.category-chip')).toHaveText(['Design']);
    await expect(detail(page)).toContainText('Tuesday, October 12');
    await expect(detail(page)).toContainText('10:00 am – 10:45 am');
    await expect(detail(page)).toContainText('Hall of Ideas F');

    // There is no earlier page to go back to, so the back button opens the schedule.
    await backButton(page, 'session-detail-page').click();

    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeVisible();
  });

  test('the favorite button label says whether it adds or removes the favorite', async ({ page }) => {
    await sessionLink(page, 'Getting Started with Ionic').click();
    await expect(removeFavoriteButton(page)).toHaveCount(0);

    await favoriteButton(page).click();

    await expect(removeFavoriteButton(page)).toBeVisible();
    await expect(favoriteButton(page)).toHaveCount(0);
    await expect(detail(page).getByRole('button', { name: 'Share', exact: true })).toBeVisible();
  });

  test('the Share button opens the share options for the session', async ({ page }) => {
    await sessionLink(page, 'Getting Started with Ionic').click();

    await detail(page).getByRole('button', { name: 'Share', exact: true }).click();

    const sheet = page.getByRole('dialog', { name: 'Share Getting Started with Ionic' });
    await expect(sheet).toBeVisible();
    await expect(sheet.getByRole('button')).toHaveText(['Copy Link', 'Share via ...', 'Cancel']);

    await sheet.getByRole('button', { name: 'Cancel' }).click();

    await expect(sheet).toBeHidden();
  });

  test('Copy Link in the share sheet copies the session link', async ({ context, page }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await sessionLink(page, 'Getting Started with Ionic').click();

    await detail(page).getByRole('button', { name: 'Share', exact: true }).click();
    const sheet = page.getByRole('dialog', { name: 'Share Getting Started with Ionic' });
    await sheet.getByRole('button', { name: 'Copy Link' }).click();

    await expect(sheet).toBeHidden();
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toBe(page.url());
  });

  test('unfavoriting from the detail page removes the session from Favorites', async ({ page }) => {
    await toggleFavoriteFromDetail(page, 'Getting Started with Ionic', favoriteButton);
    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeVisible();

    await toggleFavoriteFromDetail(page, 'Getting Started with Ionic', removeFavoriteButton);

    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeHidden();
    await expect(schedule(page).getByText('No Sessions Found')).toBeVisible();
  });

  test('unfavoriting a session opened from Favorites removes it from the list', async ({ page }) => {
    await toggleFavoriteFromDetail(page, 'Getting Started with Ionic', favoriteButton);

    await sessionLink(page, 'Getting Started with Ionic').click();
    await removeFavoriteButton(page).click();
    await backButton(page, 'session-detail-page').click();

    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeHidden();
    await expect(schedule(page).getByText('No Sessions Found')).toBeVisible();
  });

  test('the back button returns to the schedule', async ({ page }) => {
    await sessionLink(page, 'Getting Started with Ionic').click();
    await expect(page).toHaveURL(/\/tabs\/schedule\/6$/);

    await backButton(page, 'session-detail-page').click();

    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expect(visiblePage(page, 'session-detail-page')).toHaveCount(0);
    await expect(visibleSessions(page)).toHaveCount(23);
  });

  test('favoriting from the sliding item adds the session to Favorites', async ({ page }) => {
    await swipeOpen(page, 'Getting Started with Ionic');
    await itemOption(page, 'Favorite').click();

    await expect(page.getByText('Getting Started with Ionic was successfully added as a favorite.')).toBeVisible();

    await showFavoritesOnly(page, true);
    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeVisible();
  });

  test('removing from Favorites with the sliding item unfavorites the session', async ({ page }) => {
    await swipeOpen(page, 'Getting Started with Ionic');
    await itemOption(page, 'Favorite').click();
    await showFavoritesOnly(page, true);

    await swipeOpen(page, 'Getting Started with Ionic');
    await itemOption(page, 'Remove').click();
    const alert = page.getByRole('alertdialog', { name: 'Remove Favorite' });
    await expect(alert).toContainText('Would you like to remove this session from your favorites?');
    await alert.getByRole('button', { name: 'Remove' }).click();

    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeHidden();
    await expect(schedule(page).getByText('No Sessions Found')).toBeVisible();
  });

  test('favoriting a session that is already a favorite asks to remove it, and Cancel keeps it', async ({ page }) => {
    await swipeOpen(page, 'Getting Started with Ionic');
    await itemOption(page, 'Favorite').click();
    await expect(page.getByText('Getting Started with Ionic was successfully added as a favorite.')).toBeVisible();

    await swipeOpen(page, 'Getting Started with Ionic');
    await itemOption(page, 'Favorite').click();
    const alert = page.getByRole('alertdialog', { name: 'Favorite already added' });
    await alert.getByRole('button', { name: 'Cancel' }).click();
    await expect(alert).toBeHidden();

    await showFavoritesOnly(page, true);
    await expect(visibleSessions(page)).toHaveCount(1);
    await expect(sessionLink(page, 'Getting Started with Ionic')).toBeVisible();
  });

  test('Remove in the already-a-favorite prompt unfavorites the session', async ({ page }) => {
    await swipeOpen(page, 'Getting Started with Ionic');
    await itemOption(page, 'Favorite').click();

    await swipeOpen(page, 'Getting Started with Ionic');
    await itemOption(page, 'Favorite').click();
    await page
      .getByRole('alertdialog', { name: 'Favorite already added' })
      .getByRole('button', { name: 'Remove' })
      .click();

    await showFavoritesOnly(page, true);
    await expect(schedule(page).getByText('No Sessions Found')).toBeVisible();
  });
});
