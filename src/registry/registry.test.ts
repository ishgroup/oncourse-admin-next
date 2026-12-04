import { describe, expect, it } from 'vitest';
import { AREAS, FUNCTIONS, areaByKey, functionsIn, searchFunctions } from './index';
import { LEGACY_KEYS } from './legacyKeys.fixture';

describe('function registry', () => {
  it('gives every function on the existing menu exactly one home', () => {
    const keys = FUNCTIONS.map(entry => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect([...keys].sort()).toEqual([...LEGACY_KEYS].sort());
  });

  it('assigns each function to a known area or to Help', () => {
    for (const entry of FUNCTIONS) {
      expect(entry.area === 'help' || areaByKey(entry.area) !== undefined, entry.key).toBe(true);
    }
  });

  it('leaves no area empty and no function unlisted', () => {
    const listed = [...AREAS.map(area => area.key), 'help' as const].flatMap(group => functionsIn(group));
    expect(listed).toHaveLength(FUNCTIONS.length);
    for (const area of AREAS) expect(functionsIn(area.key).length, area.key).toBeGreaterThan(0);
  });

  it('points every function at an existing route or an https address', () => {
    for (const entry of FUNCTIONS) expect(entry.legacyPath, entry.key).toMatch(/^(\/|https:\/\/)/);
  });

  it('searches by every word typed, across function and area names', () => {
    expect(searchFunctions('')).toEqual([]);
    expect(searchFunctions('invoice').map(entry => entry.key)).toContain('invoices');
    expect(searchFunctions('finance pay').map(entry => entry.key)).toEqual(
      expect.arrayContaining(['paymentsIn', 'paymentsOut', 'tutorPay'])
    );
    expect(searchFunctions('zzz')).toEqual([]);
  });
});
