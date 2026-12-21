import { setupIonicReact } from '@ionic/react';
import { fireEvent } from '@testing-library/react';
import type React from 'react';
import { beforeEach, describe, expect, it } from 'vitest';

import { makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';
import { validationClasses } from '../util/validation';

import Signin from './Signin';
import Signup from './Signup';
import Support from './Support';

// Ionic only shows an input's error text when it has both the ion-invalid and ion-touched classes.
// Vitest loads the server build of Ionic's React wrappers, which doesn't pass props or events to the inputs, so
// typing and leaving an input are covered by the e2e tests.
const showsError = (input: Element) =>
  input.classList.contains('ion-invalid') && input.classList.contains('ion-touched');

const fields = (container: HTMLElement) => Array.from(container.querySelectorAll('ion-input, ion-textarea'));

describe('validationClasses', () => {
  it('marks a field valid or invalid, and touched or untouched', () => {
    expect(validationClasses(true, false)).toBe('ion-valid ion-untouched');
    expect(validationClasses(false, true)).toBe('ion-invalid ion-touched');
  });
});

describe.each<[string, React.ReactElement, number]>([
  ['Signin', <Signin key="signin" />, 2],
  ['Signup', <Signup key="signup" />, 2],
  ['Support', <Support key="support" />, 1],
])('%s required fields', (_name, page, count) => {
  const renderPage = () => renderWithState(page, { state: makeState() });

  describe('in Material Design', () => {
    beforeEach(() => {
      setupIonicReact({ mode: 'md' });
    });

    it('do not show an error before they are used', () => {
      const { container } = renderPage();

      expect(fields(container)).toHaveLength(count);
      expect(fields(container).some(showsError)).toBe(false);
    });

    it('show an error on every empty field when the form is submitted', () => {
      const { container } = renderPage();

      fireEvent.submit(container.querySelector('form')!);

      expect(fields(container)).toHaveLength(count);
      expect(fields(container).every(showsError)).toBe(true);
      // Each field has its own error text, with no message under the group
      expect(container.querySelector('.form-fields')).not.toBeNull();
      expect(container.querySelector('.form-hint')).toBeNull();
    });
  });

  describe('in iOS', () => {
    beforeEach(() => {
      setupIonicReact({ mode: 'ios' });
    });

    it('put the fields in a list with one message under it', () => {
      const { container } = renderPage();

      expect(container.querySelectorAll('ion-list ion-item :is(ion-input, ion-textarea)')).toHaveLength(count);
      const hint = container.querySelector('.form-hint')!;
      expect(hint.classList.contains('form-hint-error')).toBe(false);
      expect(fields(container).some(showsError)).toBe(false);
    });

    it('name every empty field in the message when the form is submitted', () => {
      const { container } = renderPage();

      fireEvent.submit(container.querySelector('form')!);

      const hint = container.querySelector('.form-hint')!;
      expect(hint.classList.contains('form-hint-error')).toBe(true);
      expect(hint.textContent).toBe(count === 2 ? 'Username and password are required' : 'Support message is required');
      // The empty fields are marked, which turns their labels red
      expect(fields(container).every(showsError)).toBe(true);
    });
  });
});

describe('Support in iOS', () => {
  beforeEach(() => {
    setupIonicReact({ mode: 'ios' });
  });

  it('shows a hint under the message until the form is submitted empty', () => {
    const { container } = renderWithState(<Support />, { state: makeState() });

    expect(container.querySelector('.form-hint')?.textContent).toBe('Ask a question or tell us what went wrong');
  });
});
