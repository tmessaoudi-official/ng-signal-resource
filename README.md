# @ng-craft/signal-resource

NgRx SignalStore factory that generates a complete, typed CRUD store for any entity in 3 lines.

> **Convention over configuration, escape hatch always available.** The factory covers 80% of use cases. For the 20% that need custom behavior, extend with `withMethods()`.

---

## Installation

```bash
npm install @ng-craft/signal-resource
```

Peer dependencies (install if not already present):

```bash
npm install @angular/core@^17 @ngrx/signals@^17 rxjs@^7
```

---

## 3 Lines to a Full CRUD Store

```typescript
// users.store.ts
import { inject } from '@angular/core';
import { createEntityResource } from '@ng-craft/signal-resource';
import { UsersApiService } from './users-api.service';

export const UsersStore = createEntityResource(inject(UsersApiService));
```

That gives you, fully typed to your entity:

| Signals | Computed | Methods |
|---------|----------|---------|
| `entities()` | `selectedEntity()` | `load(params?)` |
| `selectedId()` | `isEmpty()` | `loadOne(id)` |
| `isLoading()` | `count()` | `create(dto)` |
| `isLoadingOne()` | `isBusy()` | `update(id, dto)` |
| `isSaving()` | | `delete(id)` |
| `isDeleting()` | | `select(id)` |
| `error()` | | `clearError()` |

---

## Use in a Component

```typescript
@Component({
  template: `
    @if (store.isLoading()) { <p>Loading…</p> }
    @if (store.error()) {
      <p class="error">{{ store.error() }} <button (click)="store.clearError()">×</button></p>
    }
    <ul>
      @for (user of store.entities(); track user.id) {
        <li (click)="store.select(user.id)">{{ user.name }}</li>
      }
    </ul>
    @if (store.selectedEntity(); as user) {
      <detail-panel [user]="user" />
    }
  `,
})
export class UsersComponent implements OnInit {
  store = inject(UsersStore);   // ← inject the generated store

  ngOnInit() { this.store.load(); }
}
```

---

## Your API Service

Extend `HttpResourceService` for a zero-boilerplate REST client:

```typescript
@Injectable({ providedIn: 'root' })
export class UsersApiService extends HttpResourceService<User, CreateUserDto, UpdateUserDto> {
  constructor() { super('/api/users'); }
}
```

Or implement `EntityApi` directly for full control (non-REST backends, GraphQL, WebSocket, etc.):

```typescript
@Injectable({ providedIn: 'root' })
export class UsersApiService implements EntityApi<User> {
  getAll(params?)      { /* your implementation */ }
  getOne(id)           { /* your implementation */ }
  create(dto)          { /* your implementation */ }
  update(id, dto)      { /* your implementation */ }
  delete(id)           { /* your implementation */ }
}
```

---

## Extending the Store — Custom Methods

When you need logic beyond standard CRUD, use `signalStore` + `withEntityResource` directly:

```typescript
export const UsersStore = signalStore(
  { providedIn: 'root' },
  withEntityResource<User, CreateUserDto>(inject(UsersApiService)),

  // Add any custom methods here
  withMethods((store) => ({
    loadAdmins() {
      store.load({ role: 'admin' });      // pass query params to getAll()
    },

    bulkDelete(ids: number[]) {
      ids.forEach((id) => store.delete(id));
    },

    deselect() {
      store.select(null);
    },
  })),
);
```

---

## Adding Custom State

Use `withState` before `withEntityResource` to add your own state slice:

```typescript
export const UsersStore = signalStore(
  { providedIn: 'root' },
  withState({ searchQuery: '', page: 1 }),          // custom state
  withEntityResource<User>(inject(UsersApiService)),

  withMethods((store) => ({
    search(query: string) {
      patchState(store, { searchQuery: query, page: 1 });
      store.load({ q: query, page: 1 });
    },
    nextPage() {
      const next = store.page() + 1;
      patchState(store, { page: next });
      store.load({ q: store.searchQuery(), page: next });
    },
  })),
);
```

---

## Standalone `withCallState` Feature

For stores that only need loading + error state (not full entity management):

```typescript
export const SearchStore = signalStore(
  { providedIn: 'root' },
  withState({ results: [] as SearchResult[] }),
  withCallState(),            // adds isLoading, error, hasError signals
                              // adds setLoading(), setLoaded(), setError(), clearError()
  withMethods((store) => ({
    search(query: string) {
      store.setLoading();
      searchApi.query(query).subscribe({
        next: (results) => { patchState(store, { results }); store.setLoaded(); },
        error: (err)    => store.setError(err.message),
      });
    },
  })),
);
```

---

## Custom ID Extractor

If your entity doesn't use `id` as the key field:

```typescript
export const PostsStore = createEntityResource(
  inject(PostsApiService),
  { idKey: (post) => post.slug },   // use 'slug' instead of 'id'
);
```

---

## Optimistic Updates

`update()` and `delete()` are optimistic by default:

- **update**: applies the patch locally before the server responds, then replaces with the server's canonical response
- **delete**: removes from the list immediately, restores on error
- **create**: waits for the server response (to get the server-assigned ID), then appends

To disable optimistic behavior, override the method with `withMethods`:

```typescript
withMethods((store) => ({
  // Conservative update — wait for server
  safeUpdate(id: number, dto: UpdateUserDto) {
    store.update({ id, dto });   // still optimistic; for non-optimistic, call api directly
  },
}))
```

---

## API Reference

### `createEntityResource(api, options?)`

| Parameter | Type | Description |
|-----------|------|-------------|
| `api` | `EntityApi<T>` | Service providing HTTP (or any async) CRUD operations |
| `options.idKey` | `(e: T) => string \| number` | Custom ID extractor. Default: `(e) => e.id` |

Returns a NgRx SignalStore class provided at root level.

---

### Signals

| Signal | Type | Description |
|--------|------|-------------|
| `entities()` | `T[]` | All loaded entities |
| `selectedId()` | `string \| number \| null` | Currently selected entity ID |
| `isLoading()` | `boolean` | True during `load()` |
| `isLoadingOne()` | `boolean` | True during `loadOne()` |
| `isSaving()` | `boolean` | True during `create()` or `update()` |
| `isDeleting()` | `boolean` | True during `delete()` |
| `error()` | `string \| null` | Last error message |

### Computed Signals

| Signal | Type | Description |
|--------|------|-------------|
| `selectedEntity()` | `T \| null` | Entity matching `selectedId`, or null |
| `isEmpty()` | `boolean` | True when `entities` array is empty |
| `count()` | `number` | Number of loaded entities |
| `isBusy()` | `boolean` | True when any operation is in flight |

### Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| `load` | `(params?: Record<string, unknown>) => void` | Load all entities |
| `loadOne` | `(id: string \| number) => void` | Load a single entity by ID |
| `create` | `(dto: CreateDto) => void` | Create new entity |
| `update` | `(opts: { id, dto }) => void` | Update entity (optimistic) |
| `delete` | `(id: string \| number) => void` | Delete entity (optimistic) |
| `select` | `(id: string \| number \| null) => void` | Set selected entity ID |
| `clearError` | `() => void` | Clear error state |

---

## Requirements

| Requirement | Version |
|---|---|
| Angular | ^17.0.0 |
| NgRx Signals | ^17.0.0 |
| RxJS | ^7.8.0 |
| TypeScript | ~5.4.0 |

---

## License

MIT
