// Global test setup for Vitest + jsdom + Angular
// Add any global test configuration here

// Suppress Angular zone.js warnings in test output
Object.defineProperty(window, 'CSS', { value: null });
Object.defineProperty(document, 'doctype', {
  value: '<!DOCTYPE html>',
});
