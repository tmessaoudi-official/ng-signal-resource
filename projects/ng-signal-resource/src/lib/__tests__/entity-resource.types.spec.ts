import { describe, it, expect } from 'vitest';
import { extractErrorMessage } from '../entity-resource.types';

describe('extractErrorMessage', () => {
  it('returns message from Error instances', () => {
    const err = new Error('network failure');
    expect(extractErrorMessage(err)).toBe('network failure');
  });

  it('returns string errors as-is', () => {
    expect(extractErrorMessage('timeout')).toBe('timeout');
  });

  it('reads .message from plain objects', () => {
    const err = { message: 'not found', status: 404 };
    expect(extractErrorMessage(err)).toBe('not found');
  });

  it('returns fallback for unknown shapes', () => {
    expect(extractErrorMessage(42)).toBe('An unexpected error occurred.');
    expect(extractErrorMessage(null)).toBe('An unexpected error occurred.');
    expect(extractErrorMessage(undefined)).toBe('An unexpected error occurred.');
    expect(extractErrorMessage({ code: 500 })).toBe('An unexpected error occurred.');
  });
});
