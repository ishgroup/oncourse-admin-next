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

describe('access rules for functions that are not lists', () => {
  it('names only functions that exist, and never one that already has a list rule for the same thing asked twice', async () => {
    const { FUNCTION_ACCESS, LIST_ENTITY } = await import('./functions.access');
    const { FUNCTIONS } = await import('./index');
    const keys = new Set(FUNCTIONS.map(entry => entry.key));
    for (const key of Object.keys(FUNCTION_ACCESS)) expect(keys.has(key), key).toBe(true);
    for (const key of Object.keys(FUNCTION_ACCESS)) expect(key in LIST_ENTITY, key).toBe(false);
  });
  it('leaves without a rule only what needs no permission, or is decided elsewhere', async () => {
    const { FUNCTION_ACCESS, LIST_ENTITY } = await import('./functions.access');
    const { FUNCTIONS } = await import('./index');
    const open = FUNCTIONS.filter(entry => !(entry.key in LIST_ENTITY) && !(entry.key in FUNCTION_ACCESS)).map(entry => entry.key).sort();
    expect(open).toEqual(['batchPaymentIn', 'changeMyPassword', 'documentation', 'quickEnrol', 'releaseNotes', 'sendSupportRequest']);
  });
  it('asks with paths that carry no API root, since the check adds it', async () => {
    const { FUNCTION_ACCESS } = await import('./functions.access');
    for (const ask of Object.values(FUNCTION_ACCESS)) { expect(ask.path.startsWith('/')).toBe(true); expect(ask.path.startsWith('/a/')).toBe(false); }
  });
});
