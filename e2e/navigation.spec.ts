import type { Locator } from '@playwright/test';
import { expect, test } from '@playwright/test';

import { login, navigateFromMenu, openMenu, openSchedule, visiblePage, visibleTitle } from './helpers';

const pickAppearance = async (menu: Locator, appearance: string) => {
  const radio = menu.getByRole('radio', { name: appearance });
  await radio.click();
  await expect(radio).toBeChecked();
};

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
    { name: 'Login', url: /\/login$/, title: 'Login' },
    { name: 'Signup', url: /\/signup$/, title: 'Signup' },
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
    });
  }

  test('the menu opens the About page', async ({ page }) => {
    await navigateFromMenu(page, 'About');

    await expect(page).toHaveURL(/\/tabs\/about$/);
    await expect(visiblePage(page, 'about-page')).toContainText('The Ionic Conference is a three-day event');
  });

  test('the About page shows the conference date and location', async ({ page }) => {
    await page.getByRole('tab', { name: 'About' }).click();

    const about = visiblePage(page, 'about-page');
    await expect(about).toContainText('a three-day event taking place May 15–17, 2047');
    await expect(about.locator('ion-item').filter({ hasText: 'Dates' })).toContainText('May 15–17, 2047');
    await expect(about.getByRole('button', { name: 'Location, Madison, WI' })).toBeVisible();
    await expect(about).toContainText('ica2047');
  });

  test('choosing a different location on the About page shows it and its image', async ({ page }) => {
    await page.getByRole('tab', { name: 'About' }).click();
    const about = visiblePage(page, 'about-page');
    await expect(about.locator('.about-image.madison')).toHaveCSS('opacity', '1');

    // The select's host element receives the pointer events, not its inner button.
    await about.locator('ion-select').click();
    const alert = page.getByRole('alertdialog', { name: 'Select a Location' });
    await alert.getByRole('radio', { name: 'Austin, TX' }).click();
    await alert.getByRole('button', { name: 'OK' }).click();

    await expect(alert).toBeHidden();
    await expect(about.getByRole('button', { name: 'Location, Austin, TX' })).toBeVisible();
    await expect(about.locator('.about-image.austin')).toHaveCSS('opacity', '1');
    await expect(about.locator('.about-image.madison')).toHaveCSS('opacity', '0');
  });

  test('the Dates calendar shows the conference days and cannot change them', async ({ page }) => {
    await page.getByRole('tab', { name: 'About' }).click();
    const about = visiblePage(page, 'about-page');

    await about.locator('ion-item').filter({ hasText: 'Dates' }).click();
    const popover = page.locator('ion-popover').filter({ has: page.locator('ion-datetime') });
    const calendar = popover.locator('ion-datetime');
    await expect(calendar).toContainText('May 2047');
    for (const name of ['Wednesday, May 15', 'Thursday, May 16', 'Friday, May 17']) {
      await expect(calendar.getByRole('button', { name })).toHaveAttribute('aria-selected', 'true');
    }
    // The calendar is read-only, so the other days cannot be picked.
    await expect(calendar.getByRole('button', { name: 'Monday, May 20' })).toBeDisabled();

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
    await expect(map.locator('.leaflet-marker-icon')).toHaveCount(4);
  });

  test('the Support page sends a message and clears the form', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    const notice = page.getByText('This does not actually send a support request.');
    await expect(notice).toBeVisible();
    await expect(notice).toBeHidden({ timeout: 10_000 });

    const message = support.getByRole('textbox', { name: 'Enter your support message below' });
    await message.fill('The app is great!');
    await support.getByRole('button', { name: 'Submit' }).click();

    await expect(page.getByText('Your support request has been sent.')).toBeVisible();
    await expect(message).toHaveValue('');
    await expect(page.getByText('Support message is required')).toBeHidden();
  });

  test('the Support page shows the confirmation even while the notice is still open', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    const notice = page.getByText('This does not actually send a support request.');
    // The role the notice closes with, which is "timeout" when its own timer closes it.
    const noticeDismissRole = page.evaluate(
      () =>
        new Promise<unknown>((resolve) => {
          const onDismiss = (ev: Event) => resolve((ev as CustomEvent).detail.role);
          document.addEventListener('ionToastDidDismiss', onDismiss, { once: true });
        }),
    );

    await support.getByRole('textbox', { name: 'Enter your support message below' }).fill('The app is great!');
    await expect(notice).toBeVisible();
    await support.getByRole('button', { name: 'Submit' }).click();

    await expect(page.getByText('Your support request has been sent.')).toBeVisible();
    // Submitting closed the notice, so the confirmation is the only toast.
    expect(await noticeDismissRole).not.toBe('timeout');
    await expect(page.locator('ion-toast')).toHaveCount(1);
    await expect(notice).toBeHidden();
  });

  test('the Support page does not send an empty message', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    await expect(support.getByText('Support message is required')).toBeHidden();

    await support.getByRole('button', { name: 'Submit' }).click();

    await expect(support.getByText('Support message is required')).toBeVisible();
    // The confirmation would show right away, so it not showing within a second means nothing was sent.
    await expect(page.getByText('Your support request has been sent.').waitFor({ timeout: 1000 })).rejects.toThrow();

    // Typing a message clears the error.
    await support.getByRole('textbox', { name: 'Enter your support message below' }).fill('Hello');
    await expect(support.getByText('Support message is required')).toBeHidden();
  });

  test('the Support page shows the required message when the message is left empty', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    const message = support.getByRole('textbox', { name: 'Enter your support message below' });

    await message.focus();
    await message.blur();

    await expect(support.getByText('Support message is required')).toBeVisible();
  });

  test('the Support page asks before leaving with an unsent message', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    const support = visiblePage(page, 'support-page');
    const message = support.getByRole('textbox', { name: 'Enter your support message below' });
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
    await visiblePage(page, 'support-page')
      .getByRole('textbox', { name: 'Enter your support message below' })
      .fill('Unsent message');

    const menu = await openMenu(page);
    await menu.getByRole('button', { name: 'Show Tutorial' }).click();
    const alert = page.getByRole('alertdialog', { name: 'Leave this page?' });
    await alert.getByRole('button', { name: 'Leave' }).click();

    await expect(page).toHaveURL(/\/tutorial$/);
  });

  test('the Support page leaves without asking when the message is empty', async ({ page }) => {
    await navigateFromMenu(page, 'Support');
    // A message of only spaces has nothing to lose.
    await visiblePage(page, 'support-page')
      .getByRole('textbox', { name: 'Enter your support message below' })
      .fill('   ');

    await navigateFromMenu(page, 'Schedule');

    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expect(visibleTitle(page)).toHaveText('Schedule');
    await expect(page.getByRole('alertdialog')).toHaveCount(0);
  });

  test('the share button opens the social share buttons', async ({ page }) => {
    const schedule = visiblePage(page, 'schedule-page');
    await schedule.getByRole('button', { name: 'Share', exact: true }).click();
    for (const name of ['Instagram', 'Twitter', 'Facebook']) {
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

  test('the appearance choices switch the dark palette', async ({ page }) => {
    const html = page.locator('html');
    await expect(html).not.toHaveClass(/ion-palette-dark/);

    const menu = await openMenu(page);
    await pickAppearance(menu, 'Dark');
    await expect(html).toHaveClass(/ion-palette-dark/);

    await pickAppearance(menu, 'Light');
    await expect(html).not.toHaveClass(/ion-palette-dark/);
  });

  test('the appearance choices are in the menu while logged in', async ({ page }) => {
    await login(page, 'ionitron');

    const menu = await openMenu(page);
    await expect(menu.getByRole('link', { name: 'Logout', exact: true })).toBeVisible();
    await pickAppearance(menu, 'Dark');

    await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
  });

  test('the System appearance follows the system setting', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.reload();
    const html = page.locator('html');
    await expect(html).toHaveClass(/ion-palette-dark/);
    const menu = await openMenu(page);
    await expect(menu.getByRole('radio', { name: 'System' })).toBeChecked();

    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).not.toHaveClass(/ion-palette-dark/);

    await pickAppearance(menu, 'Dark');
    await page.emulateMedia({ colorScheme: 'dark' });
    await pickAppearance(menu, 'System');
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(html).not.toHaveClass(/ion-palette-dark/);
  });

  test('the appearance is kept after a reload', async ({ page }) => {
    const menu = await openMenu(page);
    await pickAppearance(menu, 'Dark');
    await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);

    await page.reload();

    await expect(page.locator('html')).toHaveClass(/ion-palette-dark/);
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
