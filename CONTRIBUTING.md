# Contributing to ng-signal-resource

## Prerequisites

- Node.js 22+, npm 10+
- Angular CLI 17+

## Getting started

```bash
git clone https://github.com/takieddine-messaoudi/ng-signal-resource
cd ng-signal-resource
npm install
```

## Development workflow

```bash
npm test              # Vitest unit tests
npm run test:coverage # Coverage report
npm run lint          # Angular ESLint
npm run build         # ng build (ng-packagr → dist/ng-signal-resource)
```

## Library structure

The public API is the `withEntityResource()` SignalStore feature factory exported from `projects/ng-signal-resource/src/public-api.ts`. It injects an `HttpClient`-backed resource into any NgRx SignalStore.

## Adding a new feature

1. Add your feature in `projects/ng-signal-resource/src/lib/`
2. Export it from `projects/ng-signal-resource/src/public-api.ts`
3. Add unit tests in `projects/ng-signal-resource/src/lib/<name>.spec.ts`
4. Ensure peer dependency versions are not broken

## Code style

- Angular ESLint + Prettier
- Readonly signals and immutable state shapes
- Optimistic update pattern: apply locally → revert on error

## Pull requests

1. Fork and create a branch (`feat/add-<name>`)
2. All tests and coverage thresholds must pass
3. Update `CHANGELOG.md` with a summary of the change
4. Open a PR with before/after examples if the public API changed
