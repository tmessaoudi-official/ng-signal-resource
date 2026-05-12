import { computed } from '@angular/core';
import {
  patchState,
  signalStoreFeature,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { pipe, switchMap, tap, catchError, finalize, EMPTY } from 'rxjs';
import type { EntityApi, EntityResourceOptions, EntityState } from './entity-resource.types';
import { extractErrorMessage } from './entity-resource.types';

/**
 * withEntityResource — composable SignalStore feature.
 *
 * Adds full CQRS-style CRUD state + methods to any SignalStore.
 * Can be used standalone inside signalStoreFeature, or consumed
 * by createEntityResource for a turnkey store.
 *
 * @param api    - Service implementing EntityApi<T>
 * @param options - Optional configuration (custom ID extractor, etc.)
 */
export function withEntityResource<
  T extends object,
  CreateDto = Partial<T>,
  UpdateDto = Partial<T>,
>(
  api: EntityApi<T, CreateDto, UpdateDto>,
  options: EntityResourceOptions<T> = {},
) {
  const idOf: (entity: T) => string | number =
    options.idKey ?? ((e) => (e as Record<string, unknown>)['id'] as string | number);

  const initialState: EntityState<T> = {
    entities: [],
    selectedId: null,
    isLoading: false,
    isLoadingOne: false,
    isSaving: false,
    isDeleting: false,
    error: null,
  };

  return signalStoreFeature(
    withState<EntityState<T>>(initialState),

    withComputed((store) => ({
      /**
       * The currently selected entity, derived from selectedId + entities.
       * Returns null when no entity is selected or the ID is not in the list.
       */
      selectedEntity: computed<T | null>(() => {
        const id = store.selectedId();
        if (id === null) return null;
        return store.entities().find((e) => idOf(e) === id) ?? null;
      }),

      /** True when the entity list is empty */
      isEmpty: computed<boolean>(() => store.entities().length === 0),

      /** Number of loaded entities */
      count: computed<number>(() => store.entities().length),

      /** True when any async operation is active */
      isBusy: computed<boolean>(
        () =>
          store.isLoading() ||
          store.isLoadingOne() ||
          store.isSaving() ||
          store.isDeleting(),
      ),
    })),

    withMethods((store) => ({
      /**
       * Load all entities.
       * Sets isLoading during the request.
       * On error, stores the message in `error` and keeps prior entities intact.
       */
      load: rxMethod<Record<string, unknown> | void>(
        pipe(
          tap(() => patchState(store, { isLoading: true, error: null })),
          switchMap((params) =>
            api.getAll(params ?? undefined).pipe(
              tap((entities) => patchState(store, { entities, isLoading: false })),
              catchError((err: unknown) => {
                patchState(store, {
                  isLoading: false,
                  error: extractErrorMessage(err),
                });
                return EMPTY;
              }),
            ),
          ),
        ),
      ),

      /**
       * Load a single entity by ID and add/replace it in the list.
       * Sets isLoadingOne during the request.
       */
      loadOne: rxMethod<string | number>(
        pipe(
          tap(() => patchState(store, { isLoadingOne: true, error: null })),
          switchMap((id) =>
            api.getOne(id).pipe(
              tap((entity) => {
                const entities = store.entities();
                const index = entities.findIndex((e) => idOf(e) === id);
                const next =
                  index >= 0
                    ? entities.map((e, i) => (i === index ? entity : e))
                    : [...entities, entity];
                patchState(store, { entities: next, isLoadingOne: false });
              }),
              catchError((err: unknown) => {
                patchState(store, {
                  isLoadingOne: false,
                  error: extractErrorMessage(err),
                });
                return EMPTY;
              }),
            ),
          ),
        ),
      ),

      /**
       * Create a new entity.
       * Optimistically appends to the list immediately.
       * Rolls back on error.
       */
      create: rxMethod<CreateDto>(
        pipe(
          tap(() => patchState(store, { isSaving: true, error: null })),
          switchMap((dto) => {
            // No optimistic update for create — we need the server-assigned ID
            return api.create(dto).pipe(
              tap((created) => {
                patchState(store, {
                  entities: [...store.entities(), created],
                  isSaving: false,
                });
              }),
              catchError((err: unknown) => {
                patchState(store, {
                  isSaving: false,
                  error: extractErrorMessage(err),
                });
                return EMPTY;
              }),
            );
          }),
        ),
      ),

      /**
       * Update an entity by ID.
       * Optimistic: applies the patch immediately, rolls back on error.
       */
      update: rxMethod<{ id: string | number; dto: UpdateDto }>(
        pipe(
          tap(() => patchState(store, { isSaving: true, error: null })),
          switchMap(({ id, dto }) => {
            // Snapshot for rollback (taken before the optimistic patch)
            const snapshot = [...store.entities()];

            // Optimistic: patch matching entity immediately
            const optimistic = snapshot.map((e) =>
              idOf(e) === id ? ({ ...e, ...dto } as T) : e,
            );
            patchState(store, { entities: optimistic });

            // Track whether tap or catchError handled the terminal event.
            // finalize fires on success, error, AND switchMap cancellation.
            // Without this flag, cancellation leaves the optimistic patch stuck.
            let handled = false;

            return api.update(id, dto).pipe(
              tap((updated) => {
                handled = true;
                const current = store.entities().map((e) =>
                  idOf(e) === id ? updated : e,
                );
                patchState(store, { entities: current, isSaving: false });
              }),
              catchError((err: unknown) => {
                handled = true;
                patchState(store, {
                  entities: snapshot,
                  isSaving: false,
                  error: extractErrorMessage(err),
                });
                return EMPTY;
              }),
              finalize(() => {
                // Fires on cancellation when switchMap receives a new emission.
                // Rollback the optimistic patch to prevent stuck state.
                if (!handled) {
                  patchState(store, { entities: snapshot, isSaving: false });
                }
              }),
            );
          }),
        ),
      ),

      /**
       * Delete an entity by ID.
       * Optimistic: removes from list immediately, rolls back on error.
       */
      delete: rxMethod<string | number>(
        pipe(
          tap(() => patchState(store, { isDeleting: true, error: null })),
          switchMap((id) => {
            const snapshot = [...store.entities()];

            // Optimistic remove
            patchState(store, {
              entities: snapshot.filter((e) => idOf(e) !== id),
            });

            let handled = false;

            return api.delete(id).pipe(
              tap(() => {
                handled = true;
                patchState(store, { isDeleting: false });
              }),
              catchError((err: unknown) => {
                handled = true;
                patchState(store, {
                  entities: snapshot,
                  isDeleting: false,
                  error: extractErrorMessage(err),
                });
                return EMPTY;
              }),
              finalize(() => {
                if (!handled) {
                  patchState(store, { entities: snapshot, isDeleting: false });
                }
              }),
            );
          }),
        ),
      ),

      /** Set the selectedId to focus on a specific entity */
      select(id: string | number | null): void {
        patchState(store, { selectedId: id });
      },

      /** Clear the error signal */
      clearError(): void {
        patchState(store, { error: null });
      },
    })),
  );
}
