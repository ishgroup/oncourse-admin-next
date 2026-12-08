import { describe, expect, it } from 'vitest';
import { untilNextMinute } from './clock';

describe('the minute clock', () => {
  it('waits until the next minute begins', () => {
    expect(untilNextMinute(new Date(2026, 11, 7, 14, 40, 0, 0))).toBe(60000);
    expect(untilNextMinute(new Date(2026, 11, 7, 14, 40, 59, 500))).toBe(500);
    expect(untilNextMinute(new Date(2026, 11, 7, 14, 40, 15, 250))).toBe(44750);
  });
});
