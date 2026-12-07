import { describe, expect, it } from 'vitest';
import { buildLines } from './build';

describe('the build label', () => {
  it('says which build, who last updated it, and when in Melbourne time', () => {
    expect(buildLines({ number: '112', commit: 'b06c101', time: '2026-12-07T04:39:57Z', by: 'Sambid Bajracharya', change: '#44 A view for each job' })).toEqual({
      version: 'Build 112 · b06c101', by: 'Last updated by Sambid Bajracharya', when: '7 Dec 2026, 3:39 pm Melbourne time', change: '#44 A view for each job'
    });
  });
  it('gives Melbourne time whatever zone the time was written in, across daylight saving', () => {
    expect(buildLines({ number: '1', commit: 'a', time: '2026-07-01T10:05:00+10:00', by: '', change: '' }).when).toBe('1 July 2026, 10:05 am Melbourne time');
    expect(buildLines({ number: '1', commit: 'a', time: '2026-12-07T15:39:57+11:00', by: '', change: '' }).when).toBe('7 Dec 2026, 3:39 pm Melbourne time');
  });
  it('leaves out what it was not told, and never guesses', () => {
    expect(buildLines(undefined)).toEqual({ version: 'Local build' });
    expect(buildLines({ number: '', commit: '', time: '', by: '', change: '' })).toEqual({ version: 'Local build' });
    expect(buildLines({ number: '9', commit: 'abc1234', time: 'not a time', by: '', change: '' })).toEqual({ version: 'Build 9 · abc1234', by: undefined, when: undefined, change: undefined });
  });
});
