import type * as Ionic from '@ionic/react';
import { setupIonicReact } from '@ionic/react';
import { fireEvent } from '@testing-library/react';
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeState } from '../testing/fixtures';
import { renderWithState } from '../testing/render';

import Signin from './Signin';
import Signup from './Signup';

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock('@ionic/react', async (importOriginal) => ({
  ...(await importOriginal<typeof Ionic>()),
  useIonRouter: () => ({ push }),
}));

beforeAll(() => {
  setupIonicReact({ mode: 'md' });
});

beforeEach(() => {
  push.mockClear();
});

const button = (container: HTMLElement, text: string) =>
  Array.from(container.querySelectorAll('ion-button')).find((candidate) => candidate.textContent === text)!;

describe('Signin', () => {
  it('opens the sign up page', () => {
    const { container } = renderWithState(<Signin />, { state: makeState() });

    fireEvent.click(button(container, 'Sign up'));

    expect(push).toHaveBeenCalledWith('/signup', 'root');
  });

  it('does not sign in when the form is empty', () => {
    const { container } = renderWithState(<Signin />, { state: makeState() });

    fireEvent.submit(container.querySelector('form')!);

    expect(push).not.toHaveBeenCalled();
  });

  it('tells the user that any username and password work', () => {
    const { container } = renderWithState(<Signin />, { state: makeState() });

    expect(container.querySelector('.form-demo-note')?.textContent).toBe(
      'This demo accepts any username and password.',
    );
  });
});

describe('Signup', () => {
  it('opens the sign in page', () => {
    const { container } = renderWithState(<Signup />, { state: makeState() });

    fireEvent.click(button(container, 'Sign in'));

    expect(push).toHaveBeenCalledWith('/signin', 'root');
  });

  it('does not sign up when the form is empty', () => {
    const { container } = renderWithState(<Signup />, { state: makeState() });

    fireEvent.submit(container.querySelector('form')!);

    expect(push).not.toHaveBeenCalled();
  });
});
