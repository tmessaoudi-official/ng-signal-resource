import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import type { EntityApi } from './entity-resource.types';

/**
 * Default HTTP implementation of EntityApi.
 *
 * Provides standard REST CRUD operations for a given base URL.
 * Extend this class or implement EntityApi directly for custom serialization,
 * auth headers, or non-REST backends.
 *
 * @example
 * ```ts
 * @Injectable({ providedIn: 'root' })
 * export class UsersApiService extends HttpResourceService<User> {
 *   constructor() { super('/api/users'); }
 * }
 * ```
 */
@Injectable()
export class HttpResourceService<
  T,
  CreateDto = Partial<T>,
  UpdateDto = Partial<T>,
> implements EntityApi<T, CreateDto, UpdateDto>
{
  protected readonly http = inject(HttpClient);

  constructor(protected readonly baseUrl: string) {}

  getAll(params?: Record<string, unknown>): Observable<T[]> {
    let httpParams = new HttpParams();
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        if (value !== undefined && value !== null) {
          httpParams = httpParams.set(key, String(value));
        }
      }
    }
    return this.http.get<T[]>(this.baseUrl, { params: httpParams });
  }

  getOne(id: string | number): Observable<T> {
    return this.http.get<T>(`${this.baseUrl}/${id}`);
  }

  create(dto: CreateDto): Observable<T> {
    return this.http.post<T>(this.baseUrl, dto);
  }

  update(id: string | number, dto: UpdateDto): Observable<T> {
    return this.http.patch<T>(`${this.baseUrl}/${id}`, dto);
  }

  delete(id: string | number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
