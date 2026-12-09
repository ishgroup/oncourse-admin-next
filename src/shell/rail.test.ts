import { describe, expect, it } from 'vitest';
import { FUNCTIONS } from '../registry';
import { countLabel, crumbFor, RAIL, railFor, trailFor } from './rail';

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
  });
  it('gives every page a place, not only those in the menu', () => {
    expect(crumbFor('/list/rooms')).toBe('All areas / Rooms');
    expect(crumbFor('/lists/classes')).toBe('Teach / Classes / All filters and columns');
    expect(crumbFor('/area/delivery')).toBe('All areas / Delivery');
    expect(crumbFor('/quote')).toBe('Front desk / Price an enrolment');
    expect(crumbFor('/people/new')).toBe('Front desk / Contacts / Add a person');
    expect(crumbFor('/rollover')).toBe('Teach / Classes / Roll into a new period');
    expect(crumbFor('/roll/200/9')).toBe('Teach / Classes / Class / Roll');
    expect(crumbFor('/users')).toBe('All areas / Users');
  });
  it('links every step above the page itself, so there is always a way up', () => {
    expect(trailFor('/list/classes')).toEqual([{ title: 'Teach' }, { title: 'Classes' }]);
    expect(trailFor('/list/classes/200')).toEqual([{ title: 'Teach' }, { title: 'Classes', to: '/list/classes' }]);
    expect(trailFor('/list/rooms/5')).toEqual([{ title: 'All areas', to: '/areas' }, { title: 'Rooms', to: '/list/rooms' }]);
    expect(trailFor('/list/rooms')).toEqual([{ title: 'All areas', to: '/areas' }, { title: 'Rooms' }]);
    expect(trailFor('/roll/200/9')[2]).toEqual({ title: 'Class', to: '/list/classes/200' });
    expect(trailFor('/lists/classes')[1]).toEqual({ title: 'Classes', to: '/list/classes' });
  });
});
