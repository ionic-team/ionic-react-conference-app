import { expect, test } from '@playwright/test';

import {
  APP_LOAD_TIMEOUT,
  isIos,
  navigateFromMenu,
  openMenu,
  openSchedule,
  openSignIn,
  visiblePage,
  visibleTitle,
} from './helpers';

test.describe('Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await openSchedule(page);
  });

  test('the tab bar reaches each tab', async ({ page }) => {
    for (const tab of [
      { name: 'Speakers', url: /\/tabs\/speakers$/, title: 'Speakers' },
      { name: 'Map', url: /\/tabs\/map$/, title: 'Map' },
      { name: 'Schedule', url: /\/tabs\/schedule$/, title: 'Schedule' },
    ]) {
      await page.getByRole('tab', { name: tab.name }).click();

      await expect(page).toHaveURL(tab.url);
      await expect(visibleTitle(page)).toHaveText(tab.title);
      await expect(page.getByRole('tab', { name: tab.name })).toHaveAttribute('aria-selected', 'true');
    }

    // The About page has no title in its toolbar, just an About heading.
    await page.getByRole('tab', { name: 'About' }).click();
    await expect(page).toHaveURL(/\/tabs\/about$/);
    await expect(visiblePage(page, 'about-page').getByRole('heading', { name: 'About' })).toBeVisible();
  });

  for (const item of [
    { name: 'Speakers', url: /\/tabs\/speakers$/, title: 'Speakers' },
    { name: 'Map', url: /\/tabs\/map$/, title: 'Map' },
    { name: 'Support', url: /\/support$/, title: 'Support' },
    { name: 'Settings', url: /\/settings$/, title: 'Settings' },
    { name: 'Schedule', url: /\/tabs\/schedule$/, title: 'Schedule' },
  ]) {
    test(`the menu opens the ${item.name} page`, async ({ page }) => {
      // Start somewhere else so that opening Schedule is a navigation too.
      if (item.name === 'Schedule') {
        await navigateFromMenu(page, 'Speakers');
        await expect(page).toHaveURL(/\/tabs\/speakers$/);
      }

      await navigateFromMenu(page, item.name);

      await expect(page).toHaveURL(item.url);
      await expect(visibleTitle(page)).toHaveText(item.title);
      // The menu marks the page that is showing
      await expect(page.locator('ion-menu ion-item.selected')).toHaveText(item.name);
    });
  }

  test('the menu opens the Sign In page from the card at its top', async ({ page }) => {
    await openSignIn(page);

    await expect(visibleTitle(page)).toHaveText('Sign In');
  });

  test('the menu shows the conference and groups its pages', async ({ page }) => {
    const menu = await openMenu(page);

    await expect(menu.locator('.menu-brand')).toContainText('Ionic Conference');
    await expect(menu.locator('.menu-brand')).toContainText('October 12–14, 2027');
    await expect(menu.locator('.menu-brand')).toContainText('Madison, WI');
    await expect(menu.locator('.menu-guest')).toContainText('Save your favorites');
    await expect(menu.locator('ion-list-header')).toHaveText(['Conference', 'App']);
    await expect(menu.locator('.menu-user')).toHaveCount(0);
  });

  test('the menu changes pages without a page transition', async ({ page }) => {
    for (const { name, pageId } of [
      { name: 'Support', pageId: 'support-page' },
      { name: 'Settings', pageId: 'settings-page' },
      { name: 'Schedule', pageId: 'schedule-page' },
    ]) {
      const menu = await openMenu(page);
      // Collect every page that animates while the menu link changes the page
      await page.evaluate(() => {
        const w = window as unknown as { animatedPages: string[]; pagePoll: number };
        w.animatedPages = [];
        w.pagePoll = window.setInterval(() => {
          for (const animation of document.getAnimations()) {
            const target = (animation.effect as KeyframeEffect | null)?.target;
            const animatedPage = target?.closest('ion-router-outlet .ion-page');
            if (animatedPage && !target?.closest('ion-menu')) {
              w.animatedPages.push(animatedPage.id);
            }
          }
        }, 10);
      });
      await menu.getByRole('link', { name, exact: true }).click();
      await expect(visiblePage(page, pageId)).toBeVisible();
      await page.waitForTimeout(600);

      const animatedPages = await page.evaluate(() => {
        const w = window as unknown as { animatedPages: string[]; pagePoll: number };
        window.clearInterval(w.pagePoll);
        return w.animatedPages;
      });
      expect(animatedPages, `${pageId} should not slide in`).toEqual([]);
    }
  });

  test('an unknown address opens the schedule', async ({ page }) => {
    await page.goto('/no-such-page');

    await expect(page).toHaveURL(/\/tabs\/schedule$/, { timeout: APP_LOAD_TIMEOUT });
  });

  test('the menu opens the About page', async ({ page }) => {
    await navigateFromMenu(page, 'About');

    await expect(page).toHaveURL(/\/tabs\/about$/);
    await expect(visiblePage(page, 'about-page')).toContainText('The Ionic Conference is a three-day event');
  });

  test('the About page shows the conference date and location', async ({ page }) => {
    await page.getByRole('tab', { name: 'About' }).click();

    const about = visiblePage(page, 'about-page');
    await expect(about).toContainText('a three-day event taking place October 12–14, 2027');
    await expect(about.locator('ion-item').filter({ hasText: 'Dates' })).toContainText('October 12–14, 2027');
    await expect(about.locator('ion-item').filter({ hasText: 'Location' })).toContainText('Madison, WI');
    await expect(about).toContainText('ica2027');
  });

  test('the About page Location opens the map', async ({ page }) => {
    await page.getByRole('tab', { name: 'About' }).click();
    const about = visiblePage(page, 'about-page');

    await about.locator('ion-item').filter({ hasText: 'Location' }).click();

    await expect(page).toHaveURL(/\/tabs\/map$/);
    await expect(visibleTitle(page)).toHaveText('Map');
  });

  test('the Dates calendar shows the conference days and cannot change them', async ({ page }) => {
    await page.getByRole('tab', { name: 'About' }).click();
    const about = visiblePage(page, 'about-page');

    await about.locator('ion-item').filter({ hasText: 'Dates' }).click();
    const popover = page.locator('ion-popover').filter({ has: page.locator('ion-datetime') });
    const calendar = popover.locator('ion-datetime');
    await expect(calendar).toContainText('October 2027');
    for (const name of ['Tuesday, October 12', 'Wednesday, October 13', 'Thursday, October 14']) {
      await expect(calendar.getByRole('button', { name })).toHaveAttribute('aria-selected', 'true');
    }
    // The calendar is read-only, so the other days cannot be picked.
    await expect(calendar.getByRole('button', { name: 'Monday, October 18' })).toBeDisabled();

    await page.keyboard.press('Escape');
    await expect(popover).toBeHidden();
  });

  test('the map page shows a marker for each location', async ({ page }) => {
    // Keep the test independent of the network by not loading the map tiles.
    await page.route(/tile\.openstreetmap\.org/, (route) => route.abort());

    await page.getByRole('tab', { name: 'Map' }).click();

    const map = page.locator('.map-canvas');
    await expect(map).toHaveClass(/leaflet-container/);
    await expect(map).toHaveClass(/show-map/);
    await expect(map.locator('.leaflet-marker-icon')).toHaveCount(3);
  });

  test('the Support page tells the user that messages are not actually sent', async ({ page }) => {
    await navigateFromMenu(page, 'Support');

    await expect(
      visiblePage(page, 'support-page').getByText('This is a demo. No real support requests will be submitted.'),
    ).toBeVisible();
    await expect(page.locator('ion-toast')).toHaveCount(0);
  });

  test('the Support page sends a message and clears the form', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');

    const message = support.getByRole('textbox', { name: 'Message' });
    await message.fill('The app is great!');
    await support.getByRole('button', { name: 'Send' }).click();

    await expect(page.getByText('Your message was not sent. This is a demo.')).toBeVisible();
    await expect(message).toHaveValue('');
    await expect(page.getByText('Support message is required')).toBeHidden();
  });

  test('the Support page shows one confirmation when two messages are sent quickly', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    const message = support.getByRole('textbox', { name: 'Message' });

    await message.fill('The schedule is great!');
    await support.getByRole('button', { name: 'Send' }).click();
    await expect(page.getByText('Your message was not sent. This is a demo.')).toBeVisible();
    await message.fill('So is the map!');
    await support.getByRole('button', { name: 'Send' }).click();

    await expect(page.getByText('Your message was not sent. This is a demo.')).toBeVisible();
    // The confirmation closes on its own after 3 seconds, so count the toasts once instead of waiting for it to go.
    expect(await page.locator('ion-toast').count()).toBe(1);
  });

  test('the Support page keeps its place when an empty message is submitted', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    const send = support.getByRole('button', { name: 'Send' });
    // Only iOS shows a hint under the group, which the error replaces
    const hint = support.getByText('Ask a question or tell us what went wrong');
    await expect(hint).toHaveCount((await isIos(page)) ? 1 : 0);
    const sendTop = (await send.boundingBox())?.y;

    await send.click();

    await expect(support.getByText('Support message is required')).toBeVisible();
    await expect(hint).toHaveCount(0);
    // The error fills the line kept for it under the field, so the form does not move
    expect((await send.boundingBox())?.y).toBe(sendTop);
  });

  test('the Support page does not send an empty message', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    await expect(support.getByText('Support message is required')).toBeHidden();

    await support.getByRole('button', { name: 'Send' }).click();

    await expect(support.getByText('Support message is required')).toBeVisible();
    // The confirmation would show right away, so it not showing within a second means nothing was sent.
    await expect(
      page.getByText('Your message was not sent. This is a demo.').waitFor({ timeout: 1000 }),
    ).rejects.toThrow();

    // Typing a message clears the error.
    await support.getByRole('textbox', { name: 'Message' }).fill('Hello');
    await expect(support.getByText('Support message is required')).toBeHidden();
  });

  test('the Support page shows the required message when the message is left empty', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    const message = support.getByRole('textbox', { name: 'Message' });

    await message.focus();
    await message.blur();

    await expect(support.getByText('Support message is required')).toBeVisible();
  });

  test('the Support page asks before leaving with an unsent message', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    const message = support.getByRole('textbox', { name: 'Message' });
    await message.fill('Unsent message');

    await navigateFromMenu(page, 'Schedule');
    const alert = page.getByRole('alertdialog', { name: 'Leave this page?' });
    await expect(alert).toContainText(
      'Are you sure you want to leave this page? Your support message will not be submitted.',
    );
    await alert.getByRole('button', { name: 'Stay' }).click();

    await expect(alert).toBeHidden();
    await expect(page).toHaveURL(/\/support$/);
    await expect(message).toHaveValue('Unsent message');

    await navigateFromMenu(page, 'Schedule');
    await alert.getByRole('button', { name: 'Leave' }).click();

    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expect(visibleTitle(page)).toHaveText('Schedule');

    // Once the page is left, other pages are left without asking.
    await navigateFromMenu(page, 'Speakers');
    await expect(page).toHaveURL(/\/tabs\/speakers$/);
    await expect(alert).toHaveCount(0);
  });

  test('the Support page asks before showing the tutorial with an unsent message', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    await visiblePage(page, 'support-page').getByRole('textbox', { name: 'Message' }).fill('Unsent message');

    const menu = await openMenu(page);
    await menu.getByRole('button', { name: 'Show Tutorial' }).click();
    const alert = page.getByRole('alertdialog', { name: 'Leave this page?' });
    await alert.getByRole('button', { name: 'Leave' }).click();

    await expect(page).toHaveURL(/\/tutorial$/);
  });

  test('the Support page leaves without asking when the message is empty', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    // A message of only spaces has nothing to lose.
    await visiblePage(page, 'support-page').getByRole('textbox', { name: 'Message' }).fill('   ');

    await navigateFromMenu(page, 'Schedule');

    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expect(visibleTitle(page)).toHaveText('Schedule');
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  });

  test('the share button opens the social share buttons', async ({ page }) => {
    const schedule = visiblePage(page, 'schedule-page');
    await schedule.getByRole('button', { name: 'Share', exact: true }).click();
    for (const name of ['Instagram', 'X', 'Facebook']) {
      await expect(schedule.getByRole('button', { name, exact: true })).toBeVisible();
    }
    // The loading indicator only shows briefly, so read its message when it opens.
    const loadingMessage = page.evaluate(
      () =>
        new Promise<unknown>((resolve) => {
          const onPresent = (ev: Event) => resolve((ev.target as { message?: unknown }).message);
          document.addEventListener('ionLoadingDidPresent', onPresent, { once: true });
        }),
    );
    await schedule.getByRole('button', { name: 'Vimeo', exact: true }).click();

    expect(await loadingMessage).toBe('Posting to Vimeo');
  });

  test('the posting message shows for one second', async ({ page }) => {
    const schedule = visiblePage(page, 'schedule-page');
    await schedule.getByRole('button', { name: 'Share', exact: true }).click();
    // Record the duration the loading indicator is given and how long it stays open.
    const timing = page.evaluate(
      () =>
        new Promise<{ duration: number; shownFor: number }>((resolve) => {
          document.addEventListener(
            'ionLoadingDidPresent',
            (presented) => {
              const shownAt = performance.now();
              const { duration } = presented.target as HTMLElement & { duration: number };
              document.addEventListener(
                'ionLoadingDidDismiss',
                () => resolve({ duration, shownFor: performance.now() - shownAt }),
                { once: true },
              );
            },
            { once: true },
          );
        }),
    );
    await schedule.getByRole('button', { name: 'Vimeo', exact: true }).click();

    const { duration, shownFor } = await timing;
    expect(duration).toBe(1000);
    // It closes itself once the duration is up, plus the time its leave animation takes.
    expect(shownFor).toBeGreaterThanOrEqual(1000);
    expect(shownFor).toBeLessThan(2000);
  });

  test('the About page opens its options from the More options button', async ({ page }) => {
    await page.getByRole('tab', { name: 'About' }).click();
    await visiblePage(page, 'about-page').getByRole('button', { name: 'More options', exact: true }).click();

    await expect(page.getByText('Learn Ionic')).toBeVisible();
  });

  test('the app is dark before the schedule loads when the system prefers dark mode', async ({ page }) => {
    let loadSchedule = () => {};
    const scheduleHeld = new Promise<void>((resolve) => (loadSchedule = resolve));
    await page.route('**/assets/data/data.json', async (route) => {
      await scheduleHeld;
      await route.continue();
    });
    await page.emulateMedia({ colorScheme: 'dark' });

    await page.goto('/tabs/schedule');

    await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
    await expect(page.locator('ion-app')).toHaveCount(0);
    loadSchedule();
  });
});
