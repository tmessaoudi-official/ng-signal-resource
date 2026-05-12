import { signalStore } from '@ngrx/signals';
import type { EntityApi, EntityResourceOptions } from './entity-resource.types';
import { withEntityResource } from './entity-resource.feature';

/**
 * createEntityResource — turnkey SignalStore factory for any entity.
 *
 * Generates a complete, fully-typed store with:
 * - State:    entities, selectedId, isLoading, isLoadingOne, isSaving, isDeleting, error
 * - Computed: selectedEntity, isEmpty, count, isBusy
 * - Methods:  load(), loadOne(id), create(dto), update(id, dto), delete(id), select(id), clearError()
 *
 * @param api     - Service implementing EntityApi<T>
 * @param options - Optional configuration
 * @returns       A NgRx SignalStore class, provided at root level
 *
 * @example Basic usage
 * ```ts
 * // users.store.ts
 * import { createEntityResource } from '@ng-craft/signal-resource';
 * import { User } from './user.model';
 * import { UsersApiService } from './users-api.service';
 * import { inject } from '@angular/core';
 *
 * export const UsersStore = createEntityResource(
 *   inject(UsersApiService)
 * );
 * ```
 *
 * @example In a component
 * ```ts
 * @Component({ ... })
 * export class UsersComponent {
 *   store = inject(UsersStore);
 *
 *   ngOnInit() { this.store.load(); }
 * }
 * ```
 *
 * @example Extending with custom methods
 * ```ts
 * export const UsersStore = signalStore(
 *   { providedIn: 'root' },
 *   withEntityResource(inject(UsersApiService)),
 *   withMethods((store) => ({
 *     loadAdmins() {
 *       store.load({ role: 'admin' });
 *     },
 *   }))
 * );
 * ```
 */
export function createEntityResource<
  T extends object,
  CreateDto = Partial<T>,
  UpdateDto = Partial<T>,
>(
  api: EntityApi<T, CreateDto, UpdateDto>,
  options: EntityResourceOptions<T> = {},
) {
  return signalStore(
    { providedIn: 'root' },
    withEntityResource<T, CreateDto, UpdateDto>(api, options),
  );
}
