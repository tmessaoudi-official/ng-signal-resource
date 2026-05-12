import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { signalStore } from '@ngrx/signals';
import { of, throwError } from 'rxjs';
import { withEntityResource } from '../entity-resource.feature';
import type { EntityApi } from '../entity-resource.types';

// ── Fixtures ────────────────────────────────────────────────────────────────

interface User {
  id: number;
  name: string;
  email: string;
}

const alice: User = { id: 1, name: 'Alice', email: 'alice@example.com' };
const bob: User = { id: 2, name: 'Bob', email: 'bob@example.com' };

function makeApi(overrides: Partial<EntityApi<User>> = {}): EntityApi<User> {
  return {
    getAll: vi.fn(() => of([alice, bob])),
    getOne: vi.fn((id) => of(id === 1 ? alice : bob)),
    create: vi.fn((dto) => of({ id: 99, ...dto } as User)),
    update: vi.fn((id, dto) => of({ ...alice, ...dto } as User)),
    delete: vi.fn(() => of(undefined)),
    ...overrides,
  };
}

function makeStore(api: EntityApi<User>) {
  const Store = signalStore(
    { providedIn: 'root' },
    withEntityResource(api),
  );
  return TestBed.inject(Store);
}

// ── Tests ────────────────────────────────────────────────────────────────────

describe('withEntityResource', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({});
  });

  describe('initial state', () => {
    it('starts with empty entities', () => {
      const store = makeStore(makeApi());
      expect(store.entities()).toEqual([]);
      expect(store.isEmpty()).toBe(true);
      expect(store.count()).toBe(0);
    });

    it('has no selected entity', () => {
      const store = makeStore(makeApi());
      expect(store.selectedId()).toBeNull();
      expect(store.selectedEntity()).toBeNull();
    });

    it('starts with all loading flags false', () => {
      const store = makeStore(makeApi());
      expect(store.isLoading()).toBe(false);
      expect(store.isLoadingOne()).toBe(false);
      expect(store.isSaving()).toBe(false);
      expect(store.isDeleting()).toBe(false);
      expect(store.isBusy()).toBe(false);
    });

    it('starts with null error', () => {
      const store = makeStore(makeApi());
      expect(store.error()).toBeNull();
    });
  });

  describe('load()', () => {
    it('populates entities on success', () => {
      const store = makeStore(makeApi());
      store.load();
      expect(store.entities()).toEqual([alice, bob]);
      expect(store.isEmpty()).toBe(false);
      expect(store.count()).toBe(2);
    });

    it('stores error message on failure', () => {
      const api = makeApi({
        getAll: vi.fn(() => throwError(() => new Error('server error'))),
      });
      const store = makeStore(api);

      store.load();

      expect(store.error()).toBe('server error');
      expect(store.isLoading()).toBe(false);
    });

    it('preserves prior entities on reload failure', () => {
      let callCount = 0;
      const api = makeApi({
        getAll: vi.fn(() => {
          callCount++;
          return callCount === 1
            ? of([alice])
            : throwError(() => new Error('network error'));
        }),
      });
      const store = makeStore(api);

      store.load(); // success — alice loaded
      expect(store.entities()).toEqual([alice]);

      store.load(); // failure — alice preserved
      expect(store.entities()).toEqual([alice]);
      expect(store.error()).toBe('network error');
    });
  });

  describe('loadOne()', () => {
    it('adds a new entity to the list', () => {
      const store = makeStore(makeApi());
      store.loadOne(1);
      expect(store.entities()).toContainEqual(alice);
    });

    it('replaces an existing entity with a fresh copy', () => {
      const updatedAlice = { ...alice, name: 'Alice Updated' };
      const api = makeApi({
        getOne: vi.fn(() => of(updatedAlice)),
      });
      const store = makeStore(api);
      store.load();
      expect(store.entities()).toContainEqual(alice);

      store.loadOne(1);
      expect(store.entities().find((e) => e.id === 1)?.name).toBe('Alice Updated');
    });
  });

  describe('create()', () => {
    it('appends new entity returned by server', () => {
      const newUser: User = { id: 99, name: 'Charlie', email: 'c@example.com' };
      const api = makeApi({ create: vi.fn(() => of(newUser)) });
      const store = makeStore(api);

      store.load();
      store.create({ name: 'Charlie', email: 'c@example.com' });

      expect(store.entities()).toContainEqual(newUser);
      expect(store.count()).toBe(3);
    });

    it('records error and does not pollute entities on failure', () => {
      const api = makeApi({
        create: vi.fn(() => throwError(() => new Error('validation error'))),
      });
      const store = makeStore(api);
      store.load();
      const before = store.count();

      store.create({ name: '' });

      expect(store.error()).toBe('validation error');
      expect(store.count()).toBe(before);
    });
  });

  describe('update()', () => {
    it('replaces the entity in the list with server response', () => {
      const updated = { ...alice, name: 'Alice Smith' };
      const api = makeApi({ update: vi.fn(() => of(updated)) });
      const store = makeStore(api);
      store.load();

      store.update({ id: 1, dto: { name: 'Alice Smith' } });

      const found = store.entities().find((e) => e.id === 1);
      expect(found?.name).toBe('Alice Smith');
    });

    it('rolls back optimistic update on error', () => {
      const api = makeApi({
        update: vi.fn(() => throwError(() => new Error('conflict'))),
      });
      const store = makeStore(api);
      store.load();

      store.update({ id: 1, dto: { name: 'Bad Name' } });

      // After rollback, original alice should be back
      const found = store.entities().find((e) => e.id === 1);
      expect(found?.name).toBe('Alice');
      expect(store.error()).toBe('conflict');
    });
  });

  describe('delete()', () => {
    it('removes entity from list on success', () => {
      const store = makeStore(makeApi());
      store.load();
      expect(store.count()).toBe(2);

      store.delete(1);

      expect(store.count()).toBe(1);
      expect(store.entities().find((e) => e.id === 1)).toBeUndefined();
    });

    it('rolls back optimistic delete on error', () => {
      const api = makeApi({
        delete: vi.fn(() => throwError(() => new Error('forbidden'))),
      });
      const store = makeStore(api);
      store.load();

      store.delete(1);

      expect(store.count()).toBe(2); // alice restored
      expect(store.error()).toBe('forbidden');
    });
  });

  describe('select()', () => {
    it('sets selectedId and computes selectedEntity', () => {
      const store = makeStore(makeApi());
      store.load();

      store.select(1);

      expect(store.selectedId()).toBe(1);
      expect(store.selectedEntity()).toEqual(alice);
    });

    it('deselects when null is passed', () => {
      const store = makeStore(makeApi());
      store.load();
      store.select(1);

      store.select(null);

      expect(store.selectedId()).toBeNull();
      expect(store.selectedEntity()).toBeNull();
    });
  });

  describe('clearError()', () => {
    it('resets error to null', () => {
      const api = makeApi({
        getAll: vi.fn(() => throwError(() => new Error('oops'))),
      });
      const store = makeStore(api);
      store.load();
      expect(store.error()).toBe('oops');

      store.clearError();

      expect(store.error()).toBeNull();
    });
  });
});
