import { describe, expect, it } from 'vitest';

import { requiredMessage } from './requiredMessage';

const field = (label: string, invalid: boolean, touched: boolean) => ({ label, invalid, touched });

describe('requiredMessage', () => {
  it('gives nothing while every field is filled in', () => {
    expect(requiredMessage([field('Username', false, true), field('Password', false, true)])).toBeUndefined();
  });

  it('gives nothing for empty fields that have not been touched yet', () => {
    expect(requiredMessage([field('Username', true, false), field('Password', true, false)])).toBeUndefined();
  });

  it('names the one empty field', () => {
    expect(requiredMessage([field('Username', false, true), field('Password', true, true)])).toBe(
      'Password is required',
    );
  });

  it('names every empty field in one message', () => {
    expect(requiredMessage([field('Username', true, true), field('Password', true, true)])).toBe(
      'Username and password are required',
    );
  });
});
