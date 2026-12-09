import { describe, expect, it } from 'vitest';
import { FUNCTIONS } from '../registry';
import { countLabel, crumbFor, RAIL, railFor } from './rail';

describe('the main menu', () => {
  it('points only at functions the registry knows', () => {
    for (const item of RAIL.flatMap(group => group.items)) if (item.functionKey) expect(FUNCTIONS.some(entry => entry.key === item.functionKey)).toBe(true);
  });

  it('leaves out what a role may not open, and any group left empty', () => {
    const groups = railFor(key => !['invoices', 'paymentsIn'].includes(key), false);
    expect(groups.map(group => group.title)).toEqual(['Teach', 'Front desk', 'Training', 'Grow']);
    expect(groups.find(group => group.title === 'Front desk')?.items.map(item => item.key)).toEqual(['contacts', 'enrolments']);
  });

  it('shows a count only when there is something to act on', () => {
    expect(countLabel(undefined)).toBeUndefined();
    expect(countLabel(0)).toBeUndefined();
    expect(countLabel(20)).toBe('20');
    expect(countLabel(250)).toBe('99+');
  });
});

describe('where you are', () => {
  it('names the menu group and place, including inside a record', () => {
    expect(crumbFor('/')).toBe('Dashboard');
    expect(crumbFor('/list/classes')).toBe('Teach / Classes');
    expect(crumbFor('/list/classes/200')).toBe('Teach / Classes');
    expect(crumbFor('/desk')).toBe('Front desk');
    expect(crumbFor('/areas')).toBe('All areas');
    expect(crumbFor('/list/rooms')).toBe('');
  });
});
