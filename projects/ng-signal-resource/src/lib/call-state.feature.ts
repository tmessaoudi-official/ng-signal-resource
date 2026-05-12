import { computed } from '@angular/core';
import {
  patchState,
  signalStoreFeature,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';

/**
 * State slice managed by withCallState.
 */
export interface CallState {
  isLoading: boolean;
  error: string | null;
}

const initialCallState: CallState = {
  isLoading: false,
  error: null,
};

/**
 * Reusable SignalStore feature that adds loading + error state
 * to any store.
 *
 * Usage (standalone):
 * ```ts
 * export const MyStore = signalStore(
 *   withState({ items: [] }),
 *   withCallState(),
 *   withMethods((store) => ({
 *     load() {
 *       store.setLoading();
 *       myApi.get().subscribe({
 *         next: (items) => { patchState(store, { items }); store.setLoaded(); },
 *         error: (err) => store.setError(err.message),
 *       });
 *     },
 *   }))
 * );
 * ```
 */
export function withCallState() {
  return signalStoreFeature(
    withState<CallState>(initialCallState),

    withComputed((store) => ({
      /** True when there is an active error */
      hasError: computed(() => store.error() !== null),
    })),

    withMethods((store) => ({
      /** Mark the start of an async operation */
      setLoading(): void {
        patchState(store, { isLoading: true, error: null });
      },

      /** Mark the end of a successful async operation */
      setLoaded(): void {
        patchState(store, { isLoading: false });
      },

      /** Record an error and stop loading */
      setError(message: string): void {
        patchState(store, { isLoading: false, error: message });
      },

      /** Clear any recorded error */
      clearError(): void {
        patchState(store, { error: null });
      },
    })),
  );
}
