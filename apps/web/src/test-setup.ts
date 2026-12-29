import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

// jsdom cannot scroll. Newer browsers return a promise from scrollTo, so the replacement does too.
Object.defineProperty(window, 'scrollTo', { value: () => Promise.resolve() });

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllGlobals();
});
