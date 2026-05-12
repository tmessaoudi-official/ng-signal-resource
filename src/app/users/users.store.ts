import { inject } from '@angular/core';
import { signalStore, withMethods, patchState } from '@ngrx/signals';
import { createEntityResource, withEntityResource } from '@ng-craft/signal-resource';
import { UsersApiService } from './users-api.service';
import type { User, CreateUserDto, UpdateUserDto } from './user.model';

// ── Option A: Turnkey store (3 lines) ───────────────────────────────────────
//
// This is all you need for standard CRUD.
// Provides: entities, selectedEntity, isEmpty, count, isBusy
//           load(), loadOne(), create(), update(), delete(), select(), clearError()
//
// export const UsersStore = createEntityResource(inject(UsersApiService));


// ── Option B: Extended store with custom methods ─────────────────────────────
//
// Use signalStore + withEntityResource directly when you need custom behaviour.

export const UsersStore = signalStore(
  { providedIn: 'root' },
  withEntityResource<User, CreateUserDto, UpdateUserDto>(
    inject(UsersApiService),
  ),
  withMethods((store) => ({
    /**
     * Custom method: load only admin users.
     * Demonstrates how to extend the generated store.
     */
    loadAdmins(): void {
      store.load({ role: 'admin' });
    },

    /**
     * Custom method: deselect the current entity.
     */
    deselect(): void {
      store.select(null);
    },
  })),
);
