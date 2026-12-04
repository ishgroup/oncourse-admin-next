export type AreaKey =
  | 'programs' | 'enrolments' | 'people' | 'delivery' | 'finance'
  | 'marketing' | 'compliance' | 'reports' | 'setup';

export type GroupKey = AreaKey | 'help';

export interface Area {
  key: AreaKey;
  title: string;
  summary: string;
  /** Build slice in which this area is rebuilt. Until then its functions open the existing screens. */
  slice: number;
}

export interface FunctionEntry {
  key: string;
  title: string;
  area: GroupKey;
  /** Route in the existing client, or an external address. */
  legacyPath: string;
}
