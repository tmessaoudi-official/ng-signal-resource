import {
  ChangeDetectionStrategy,
  Component,
  inject,
  OnInit,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { UsersStore } from './users.store';
import type { CreateUserDto } from './user.model';

@Component({
  selector: 'app-users',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- Error banner -->
    @if (store.error()) {
      <div class="error-banner" role="alert">
        <span>{{ store.error() }}</span>
        <button (click)="store.clearError()">Dismiss</button>
      </div>
    }

    <!-- Loading indicator -->
    @if (store.isLoading()) {
      <p class="loading">Loading users…</p>
    }

    <!-- Stats -->
    <p class="stats">
      {{ store.count() }} user(s) loaded.
      @if (store.isEmpty()) { No users yet. }
    </p>

    <!-- User list -->
    <ul class="user-list">
      @for (user of store.entities(); track user.id) {
        <li
          class="user-item"
          [class.selected]="store.selectedId() === user.id"
          (click)="store.select(user.id)"
        >
          <strong>{{ user.name }}</strong>
          <span class="email">{{ user.email }}</span>
          <span class="role badge">{{ user.role }}</span>
          <button
            (click)="$event.stopPropagation(); confirmDelete(user.id)"
            [disabled]="store.isDeleting()"
            class="btn-delete"
          >
            Delete
          </button>
        </li>
      }
    </ul>

    <!-- Selected user detail -->
    @if (store.selectedEntity(); as user) {
      <section class="detail">
        <h2>Selected: {{ user.name }}</h2>
        <p>Email: {{ user.email }}</p>
        <p>Role: {{ user.role }}</p>
        <button (click)="store.deselect()">Deselect</button>
      </section>
    }

    <!-- Create user form -->
    <section class="create-form">
      <h2>Add User</h2>
      <form [formGroup]="createForm" (ngSubmit)="submit()">
        <input formControlName="name" placeholder="Full name" />
        <input formControlName="email" type="email" placeholder="Email" />
        <select formControlName="role">
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
        <button type="submit" [disabled]="createForm.invalid || store.isSaving()">
          {{ store.isSaving() ? 'Saving…' : 'Create' }}
        </button>
      </form>
    </section>

    <!-- Custom method demo -->
    <button (click)="store.loadAdmins()">Load Admins Only</button>
  `,
  styles: [`
    .error-banner { background: #fdd; padding: 1rem; border: 1px solid red; border-radius: 4px; }
    .user-item { cursor: pointer; padding: .5rem; border-bottom: 1px solid #eee; }
    .user-item.selected { background: #e8f4fd; }
    .badge { font-size: .75rem; background: #ddd; padding: .2rem .5rem; border-radius: 10px; }
    .create-form input, .create-form select { margin-right: .5rem; }
  `],
})
export class UsersComponent implements OnInit {
  readonly store = inject(UsersStore);

  readonly createForm = new FormGroup({
    name: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    role: new FormControl<'user' | 'admin'>('user', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.store.load();
  }

  submit(): void {
    if (this.createForm.invalid) return;

    const dto: CreateUserDto = this.createForm.getRawValue();
    this.store.create(dto);
    this.createForm.reset({ role: 'user' });
  }

  confirmDelete(id: number): void {
    if (confirm('Delete this user?')) {
      this.store.delete(id);
    }
  }
}
