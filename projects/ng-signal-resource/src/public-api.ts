/**
 * Public API surface of @ng-craft/signal-resource
 *
 * Everything exported here is part of the public contract.
 * Internal implementation details stay in src/lib/ and are NOT re-exported.
 */

// Main factory function
export { createEntityResource } from './lib/entity-resource';

// Composable feature (for extending existing stores)
export { withEntityResource } from './lib/entity-resource.feature';

// Standalone call-state feature
export { withCallState } from './lib/call-state.feature';
export type { CallState } from './lib/call-state.feature';

// HTTP service base class
export { HttpResourceService } from './lib/http-resource.service';

// Types — export all public contracts
export type {
  EntityApi,
  EntityState,
  EntityResourceOptions,
  IdExtractor,
} from './lib/entity-resource.types';
