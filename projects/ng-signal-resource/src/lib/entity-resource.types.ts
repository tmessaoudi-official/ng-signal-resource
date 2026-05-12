import { Observable } from 'rxjs';

/**
 * Contract that any API service must satisfy to work with createEntityResource.
 *
 * Implement this interface in your service layer, or use HttpResourceService
 * for a default HTTP/JSON implementation.
 */
export interface EntityApi<
  T,
  CreateDto = Partial<T>,
  UpdateDto = Partial<T>,
> {
  getAll(params?: Record<string, unknown>): Observable<T[]>;
  getOne(id: string | number): Observable<T>;
  create(dto: CreateDto): Observable<T>;
  update(id: string | number, dto: UpdateDto): Observable<T>;
  delete(id: string | number): Observable<void>;
}

/**
 * The shape of state managed by createEntityResource.
 * All fields are initialized to safe defaults in the factory.
 */
export interface EntityState<T> {
  /** All loaded entities */
  entities: T[];
  /** ID of the currently selected entity (for detail views) */
  selectedId: string | number | null;
  /** True while getAll() is in flight */
  isLoading: boolean;
  /** True while getOne() is in flight */
  isLoadingOne: boolean;
  /** True while create() or update() is in flight */
  isSaving: boolean;
  /** True while delete() is in flight */
  isDeleting: boolean;
  /** Last HTTP error message, or null when clean */
  error: string | null;
}

/**
 * Extracts a comparable ID from an entity.
 * Default: reads `.id` property. Pass a custom extractor for non-standard shapes.
 */
export type IdExtractor<T> = (entity: T) => string | number;

/**
 * Options accepted by createEntityResource.
 */
export interface EntityResourceOptions<T> {
  /**
   * Custom function to extract the entity ID.
   * Defaults to `(e) => (e as any).id`.
   */
  idKey?: IdExtractor<T>;
}

/**
 * Helper: extract a human-readable error message from any thrown value.
 */
export function extractErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  if (
    typeof err === 'object' &&
    err !== null &&
    'message' in err &&
    typeof (err as Record<string, unknown>)['message'] === 'string'
  ) {
    return (err as { message: string }).message;
  }
  return 'An unexpected error occurred.';
}
