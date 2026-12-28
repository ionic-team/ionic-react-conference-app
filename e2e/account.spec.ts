import type { Page } from '@playwright/test';
import { expect, test } from '@playwright/test';

import {
  APP_LOAD_TIMEOUT,
  isIos,
  openMenu,
  openSchedule,
  openSignIn,
  passwordInput,
  signIn,
  submitCredentials,
  visiblePage,
  visibleTitle,
} from './helpers';

const initials =
  'https://api.dicebear.com/9.x/initials/svg?seed=ionitron&backgroundColor=e0eafc&textColor=0054e9&fontWeight=600';

const closeMenu = async (page: Page) => {
  const menu = page.getByRole('navigation', { name: 'menu' });
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
};

const expectLoggedIn = async (page: Page) => {
  const menu = await openMenu(page);
  await expect(menu.locator('.menu-user')).toBeVisible();
  await expect(menu.getByRole('button', { name: 'Sign Out' })).toBeVisible();
  await expect(menu.locator('.menu-guest')).toHaveCount(0);
  await closeMenu(page);
};

const expectLoggedOut = async (page: Page) => {
  const menu = await openMenu(page);
  await expect(menu.getByRole('link', { name: /^Sign In/ })).toBeVisible();
  await expect(menu.locator('.menu-user')).toHaveCount(0);
  await expect(menu.getByRole('button', { name: 'Sign Out' })).toHaveCount(0);
  await closeMenu(page);
};

// Opens the Account page from who is signed in at the top of the menu.
const openAccount = async (page: Page) => {
  const menu = await openMenu(page);
  await menu.locator('.menu-user').click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/\/account$/);
  await expect(visibleTitle(page)).toHaveText('Account');
};

const accountPage = (page: Page) => visiblePage(page, 'account-page');
const accountPicture = (page: Page) => accountPage(page).locator('.user-avatar img');

// Waits for an alert to finish opening, since typing into it before then can be lost.
const openAlert = async (page: Page, item: string, name: string) => {
  const opened = page.evaluate(
    () =>
      new Promise<void>((resolve) => document.addEventListener('ionAlertDidPresent', () => resolve(), { once: true })),
  );
  await accountPage(page).getByText(item, { exact: true }).click();
  await opened;
  return page.getByRole('alertdialog', { name });
};

test.describe('Account', () => {
  test.beforeEach(async ({ page }) => {
    await openSchedule(page);
  });

  test('the menu starts logged out', async ({ page }) => {
    await expectLoggedOut(page);
  });

  test('logging in requires a password', async ({ page }) => {
    await openSignIn(page);
    const signin = visiblePage(page, 'signin-page');
    await signin.getByRole('textbox', { name: 'Username' }).fill('ionitron');
    await signin.getByRole('button', { name: 'Sign In' }).click();

    await expect(page).toHaveURL(/\/signin$/);
    await expect(signin.getByText('Password is required')).toBeVisible();
    await expect(signin.getByText('Username is required')).toHaveCount(0);
    await expectLoggedOut(page);
  });

  for (const fields of [
    { filled: 'Username', missing: 'Password' },
    { filled: 'Password', missing: 'Username' },
  ]) {
    test(`signing up requires a ${fields.missing.toLowerCase()}`, async ({ page }) => {
      await page.goto('/signup');
      const signup = visiblePage(page, 'signup-page');
      await signup
        .getByRole('textbox', { name: fields.filled })
        .and(page.locator(':not(.cloned-input)'))
        .fill('newbie');
      await signup.getByRole('button', { name: 'Create Account' }).click();

      await expect(page).toHaveURL(/\/signup$/);
      await expect(signup.getByText(`${fields.missing} is required`)).toBeVisible();
      await expect(signup.getByText(`${fields.filled} is required`)).toHaveCount(0);
      await expectLoggedOut(page);
    });
  }

  for (const form of [
    { name: 'Sign In', path: '/signin', pageId: 'signin-page', button: 'Sign In' },
    { name: 'Sign Up', path: '/signup', pageId: 'signup-page', button: 'Create Account' },
  ]) {
    test(`the ${form.name} page shows the required messages when submitted empty`, async ({ page }) => {
      await page.goto(form.path);
      const formPage = visiblePage(page, form.pageId);
      const button = formPage.getByRole('button', { name: form.button, exact: true });
      const demoNote = formPage.getByText('This demo accepts any username and password.');
      await expect(demoNote).toBeVisible();
      const ios = await isIos(page);
      // iOS names every empty field in one message under the group, Material Design shows one under each field
      const errors = ios ? ['Username and password are required'] : ['Username is required', 'Password is required'];
      for (const error of errors) {
        await expect(formPage.getByText(error)).toBeHidden();
      }
      const buttonTop = (await button.boundingBox())?.y;

      await button.click();

      for (const error of errors) {
        await expect(formPage.getByText(error)).toBeVisible();
      }
      await expect(demoNote).toBeVisible();
      // The errors fill the line kept for them under the fields, so the form does not move. The exception is
      // iOS on a short screen like this one, which makes room between the message and the button.
      const moved = ((await button.boundingBox())?.y ?? 0) - (buttonTop ?? 0);
      expect(moved).toBe(ios ? 12 : 0);
      await expect(page).toHaveURL(new RegExp(`${form.path}$`));
    });

    test(`the ${form.name} page shows a required message when an empty field is left`, async ({ page }) => {
      await page.goto(form.path);
      const formPage = visiblePage(page, form.pageId);
      const username = formPage.getByRole('textbox', { name: 'Username' });

      await username.focus();
      await username.blur();

      await expect(formPage.getByText('Username is required')).toBeVisible();
      await expect(formPage.getByText('Password is required')).toBeHidden();

      await username.fill('ionitron');
      await expect(formPage.getByText('Username is required')).toBeHidden();
    });

    test(`the password toggle on the ${form.name} page shows and hides the password`, async ({ page }) => {
      await page.goto(form.path);
      const formPage = visiblePage(page, form.pageId);
      const password = passwordInput(formPage);
      await password.fill('secret');
      await expect(password).toHaveAttribute('type', 'password');

      await formPage.getByRole('button', { name: 'Show password' }).click();
      await expect(password).toHaveAttribute('type', 'text');

      await formPage.getByRole('button', { name: 'Hide password' }).click();
      await expect(password).toHaveAttribute('type', 'password');
    });
  }

  test('logging in marks the user as logged in', async ({ page }) => {
    await signIn(page, 'ionitron');

    await expectLoggedIn(page);
  });

  test('pressing Enter in the password field logs in', async ({ page }) => {
    await openSignIn(page);
    const signin = visiblePage(page, 'signin-page');
    await signin.getByRole('textbox', { name: 'Username' }).fill('ionitron');
    await passwordInput(signin).fill('secret');
    await passwordInput(signin).press('Enter');

    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expectLoggedIn(page);
  });

  test('tapping who is logged in at the top of the menu opens the Account page', async ({ page }) => {
    await signIn(page, 'ionitron');

    await openAccount(page);

    await expect(accountPage(page).getByRole('heading', { name: 'ionitron' })).toBeVisible();
  });

  test('the Account page shows the username and can change it', async ({ page }) => {
    await signIn(page, 'ionitron');
    await openAccount(page);

    const account = accountPage(page);
    await expect(account.getByRole('heading', { name: 'ionitron' })).toBeVisible();

    const alert = await openAlert(page, 'Change Username', 'Change Username');
    const input = alert.getByRole('textbox', { name: 'username' });
    await expect(input).toHaveValue('ionitron');
    await input.fill('capacitor');
    await alert.getByRole('button', { name: 'Ok' }).click();

    await expect(account.getByRole('heading', { name: 'capacitor' })).toBeVisible();

    // The new username is saved.
    await page.reload();
    await expect(accountPage(page).getByRole('heading', { name: 'capacitor' })).toBeVisible({
      timeout: APP_LOAD_TIMEOUT,
    });
  });

  test('the menu shows who is logged in and follows a username change', async ({ page }) => {
    await signIn(page, 'ionitron');
    let menu = await openMenu(page);
    await expect(menu.locator('.menu-user h2')).toHaveText('ionitron');
    await closeMenu(page);

    await openAccount(page);
    const alert = await openAlert(page, 'Change Username', 'Change Username');
    await alert.getByRole('textbox', { name: 'username' }).fill('ionic-fan');
    await alert.getByRole('button', { name: 'Ok' }).click();
    await expect(accountPage(page).getByRole('heading', { name: 'ionic-fan' })).toBeVisible();

    menu = await openMenu(page);
    await expect(menu.locator('.menu-user h2')).toHaveText('ionic-fan');
  });

  test('the Account page keeps the username when changing it is cancelled', async ({ page }) => {
    await signIn(page, 'ionitron');
    await openAccount(page);
    const account = accountPage(page);

    const alert = await openAlert(page, 'Change Username', 'Change Username');
    await alert.getByRole('textbox', { name: 'username' }).fill('capacitor');
    await alert.getByRole('button', { name: 'Cancel' }).click();

    await expect(alert).toBeHidden();
    await expect(account.getByRole('heading', { name: 'ionitron' })).toBeVisible();
    await expect(account.getByRole('heading', { name: 'capacitor' })).toHaveCount(0);
  });

  test('the Account page updates the picture from the library and can go back to the initials', async ({ page }) => {
    await signIn(page, 'ionitron');
    await openAccount(page);
    const picture = accountPicture(page);
    await expect(picture).toHaveAttribute('src', initials);

    await accountPage(page).getByText('Update Picture', { exact: true }).click();
    const actionSheet = page.locator('ion-action-sheet');
    await expect(actionSheet.getByRole('button', { name: 'Choose from Library' })).toBeVisible();
    await expect(actionSheet.getByRole('button', { name: 'Use Initials' })).toHaveCount(0);
    // On the web, the library opens the browser file picker
    const fileChooser = page.waitForEvent('filechooser');
    await actionSheet.getByRole('button', { name: 'Choose from Library' }).click();
    await (
      await fileChooser
    ).setFiles({
      name: 'me.png',
      mimeType: 'image/png',
      buffer: Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==',
        'base64',
      ),
    });

    await expect(picture).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
    const menu = await openMenu(page);
    await expect(menu.locator('.menu-user img')).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
    await closeMenu(page);

    // The picture is saved
    await page.reload();
    await expect(accountPicture(page)).toHaveAttribute('src', /^data:image\/jpeg;base64,/, {
      timeout: APP_LOAD_TIMEOUT,
    });

    // Tapping the picture opens the same options
    await accountPage(page).locator('.user-avatar-button').click();
    await actionSheet.getByRole('button', { name: 'Use Initials' }).click();
    await expect(accountPicture(page)).toHaveAttribute('src', initials);
  });

  test('the Account page changes the password once it is entered twice the same way', async ({ page }) => {
    await signIn(page, 'ionitron');
    await openAccount(page);
    const alert = await openAlert(page, 'Change Password', 'Change Password');

    await alert.getByRole('button', { name: 'Ok' }).click();
    await expect(alert.getByText('Enter a new password')).toBeVisible();

    await alert.getByLabel('New Password').fill('new-secret');
    await alert.getByLabel('Confirm Password').fill('new-secrte');
    await alert.getByRole('button', { name: 'Ok' }).click();
    await expect(alert.getByText('The passwords do not match')).toBeVisible();
    // Changing the message keeps what was typed
    await expect(alert.getByLabel('New Password')).toHaveValue('new-secret');

    await alert.getByLabel('Confirm Password').fill('new-secret');
    await alert.getByRole('button', { name: 'Ok' }).click();
    await expect(alert).toBeHidden();
    await expect(page.getByText('Your password has been changed.')).toBeVisible();
  });

  test('logging out returns to the logged out state', async ({ page }) => {
    await signIn(page, 'ionitron');
    await expectLoggedIn(page);

    const menu = await openMenu(page);
    await menu.getByRole('button', { name: 'Sign Out' }).click();

    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expectLoggedOut(page);

    // Logging out is saved too.
    await page.reload();
    await expect(page.getByRole('button', { name: 'menu' })).toBeVisible({ timeout: APP_LOAD_TIMEOUT });
    await expectLoggedOut(page);
  });

  test('logging out from the account page asks first, then opens the sign in page', async ({ page }) => {
    await signIn(page, 'ionitron');
    await openAccount(page);

    const alert = await openAlert(page, 'Sign Out', 'Sign Out?');
    await alert.getByRole('button', { name: 'Cancel' }).click();
    await expect(alert).toHaveCount(0);
    await expect(page).toHaveURL(/\/account$/);

    const confirm = await openAlert(page, 'Sign Out', 'Sign Out?');
    await confirm.getByRole('button', { name: 'Sign Out' }).click();

    await expect(page).toHaveURL(/\/signin$/);
    await expect(visibleTitle(page)).toHaveText('Sign In');
    await expectLoggedOut(page);
  });

  test('logging in again after logging out from the account page shows the schedule', async ({ page }) => {
    await signIn(page, 'ionitron');
    await openAccount(page);
    await expect(accountPage(page)).toBeVisible();

    const menu = await openMenu(page);
    await menu.getByRole('button', { name: 'Sign Out' }).click();
    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expect(page.locator('#account-page')).toBeHidden();
    await signIn(page, 'ionitron');

    await expect(page).toHaveURL(/\/tabs\/schedule$/);
    await expect(page.locator('#account-page')).toBeHidden();
    await expect(visibleTitle(page)).toHaveText('Schedule');
  });

  test('the Account page redirects to Sign In while logged out', async ({ page }) => {
    await page.goto('/account');

    await expect(page).toHaveURL(/\/signin$/, { timeout: APP_LOAD_TIMEOUT });
    await expect(visibleTitle(page)).toHaveText('Sign In');
    await expect(page.locator('#account-page')).toHaveCount(0);
  });

  test('signing up logs the user in', async ({ page }) => {
    await openSignIn(page);
    await visiblePage(page, 'signin-page').getByRole('button', { name: 'Sign up' }).click();
    await expect(page).toHaveURL(/\/signup$/);
    await expect(visibleTitle(page)).toHaveText('Sign Up');
    await submitCredentials(page, 'signup-page', 'Create Account', 'newbie');

    await expectLoggedIn(page);
    await openAccount(page);
    await expect(accountPage(page).getByRole('heading', { name: 'newbie' })).toBeVisible();
  });

  test('the Sign Up page links back to Sign In', async ({ page }) => {
    await page.goto('/signup');
    await expect(visibleTitle(page)).toHaveText('Sign Up');

    await visiblePage(page, 'signup-page').getByRole('button', { name: 'Sign in' }).click();

    await expect(page).toHaveURL(/\/signin$/);
    await expect(visibleTitle(page)).toHaveText('Sign In');
  });

  test('logging in survives a reload', async ({ page }) => {
    await signIn(page, 'ionitron');

    await page.reload();
    await expect(page.getByRole('button', { name: 'menu' })).toBeVisible({ timeout: APP_LOAD_TIMEOUT });

    await expectLoggedIn(page);
    await openAccount(page);
    await expect(accountPage(page).getByRole('heading', { name: 'ionitron' })).toBeVisible();
  });
});
