import { describe, it, expect } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { patchState, signalStore, withMethods, withState } from '@ngrx/signals';
import { withCallState } from '../call-state.feature';

// Minimal store for testing withCallState in isolation
function makeTestStore() {
  const Store = signalStore(
    { providedIn: 'root' },
    withState({ count: 0 }),
    withCallState(),
    withMethods((store) => ({
      increment() { patchState(store, { count: store.count() + 1 }); },
    })),
  );
  return TestBed.inject(Store);
}

describe('withCallState', () => {
  it('initialises with isLoading=false and error=null', () => {
    TestBed.configureTestingModule({});
    const store = makeTestStore();

    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeNull();
    expect(store.hasError()).toBe(false);
  });

  it('setLoading() sets isLoading=true and clears error', () => {
    TestBed.configureTestingModule({});
    const store = makeTestStore();

    store.setError('prior error');
    store.setLoading();

    expect(store.isLoading()).toBe(true);
    expect(store.error()).toBeNull();
  });

  it('setLoaded() clears isLoading', () => {
    TestBed.configureTestingModule({});
    const store = makeTestStore();

    store.setLoading();
    store.setLoaded();

    expect(store.isLoading()).toBe(false);
  });

  it('setError() records message and stops loading', () => {
    TestBed.configureTestingModule({});
    const store = makeTestStore();

    store.setLoading();
    store.setError('404 not found');

    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBe('404 not found');
    expect(store.hasError()).toBe(true);
  });

  it('clearError() resets error to null', () => {
    TestBed.configureTestingModule({});
    const store = makeTestStore();

    store.setError('some error');
    store.clearError();

    expect(store.error()).toBeNull();
    expect(store.hasError()).toBe(false);
  });
});
