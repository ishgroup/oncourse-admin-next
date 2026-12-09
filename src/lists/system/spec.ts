import type { StatusKind } from '../../status/status';
import type { Chip } from '../chips';

/**
 * One list in the design system's shape (Patterns: List and record): a card with the list's title and count, its
 * search and quick filters, a table whose first column is the code over the name and whose second is the status,
 * and the record in a panel beside it. A spec says, for one record type, what to ask the server and how to say it.
 */
export interface Item {
  id: string;
  code?: string;
  name: string;
  sub?: string;
  /** One status, and a second only for a separate problem (Badge note). */
  badges: readonly { kind: StatusKind; text: string }[];
  /** The other columns, by the head's keys. */
  cells: Readonly<Record<string, string>>;
  progress?: { value: number; max: number };
  /** The panel: three numbers that answer "is this record OK?", and its details. */
  stats?: readonly [{ value: string; label: string }, { value: string; label: string }, { value: string; label: string }];
  facts: readonly { label: string; value: string }[];
}

export interface Spec {
  /** The list's key in the registry, for its address and its record pages. */
  key: string;
  entity: string;
  title: string;
  /** What one record is called, for the first column's heading. */
  one: string;
  /** The columns asked of the server, by attribute. */
  columns: readonly string[];
  /** The table's columns after the first two, by key. `progress` draws the item's capacity bar. */
  head: readonly { key: string; title: string; numeric?: boolean }[];
  /** How a row of answers, by attribute, becomes an item. */
  toItem: (id: string, values: Readonly<Record<string, string | null>>, now: Date) => Item;
  /** What is typed in the search box, in the server's search language. */
  typed: (text: string) => string;
  searchLabel: string;
  sort: { by: string; ascending: boolean };
  chips: readonly Chip[];
}

/** A typed word as the server's search language quotes it. */
export const quote = (text: string): string => `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/** The question asked: the chosen quick filter and what was typed, both. Nothing for everything. */
export const question = (chip: string | undefined, typed: string | undefined): string | undefined => {
  const parts = [chip, typed].filter((part): part is string => Boolean(part && part.trim()));
  return parts.length === 0 ? undefined : parts.map(part => parts.length > 1 ? `(${part})` : part).join(' and ');
};

const money = new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' });
const day = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'short', year: 'numeric' });
export const asMoney = (value: string | null | undefined): string => value === null || value === undefined || value === '' || Number.isNaN(Number(value)) ? '' : money.format(Number(value));
export const asDay = (value: string | null | undefined): string => { if (!value) return ''; const at = new Date(value); return Number.isNaN(at.getTime()) ? '' : day.format(at); };
export const asNumber = (value: string | null | undefined): number | null => value === null || value === undefined || value === '' || Number.isNaN(Number(value)) ? null : Number(value);
