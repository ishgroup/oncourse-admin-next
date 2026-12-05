import { vi } from 'vitest';
import { fakeAnswers, type FakeServer } from './fake-server';

export type { FakeList } from './fake-server';

/** Stands in for the onCourse server in tests. Returns the list of calls made. */
export const fakeServer = (options: FakeServer = {}) => {
  // Each test starts as a fresh browser session.
  sessionStorage.clear();
  const { answer, calls } = fakeAnswers(options);
  vi.stubGlobal('fetch', vi.fn(answer));
  return calls;
};
