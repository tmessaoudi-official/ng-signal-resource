import { Injectable } from '@angular/core';
import { HttpResourceService } from '@ng-craft/signal-resource';
import type { User, CreateUserDto, UpdateUserDto } from './user.model';

/**
 * Concrete HTTP service for the Users resource.
 *
 * Extends HttpResourceService to inherit all standard CRUD operations.
 * Override individual methods here for custom serialization or auth logic.
 */
@Injectable({ providedIn: 'root' })
export class UsersApiService extends HttpResourceService<User, CreateUserDto, UpdateUserDto> {
  constructor() {
    super('/api/users');
  }
}
