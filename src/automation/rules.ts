import type { StatusKind } from '../status/status';
export interface Run { date: string; failed: boolean }
export interface ScriptRuns {
  id: number;
  name: string;
  does: string | null;
  /** 'schedule', 'event' or 'demand'. */
  kind: 'schedule' | 'event' | 'demand';
  /** In words: when it runs, or what sets it off. */
  when: string;
  /** The schedule as the college wrote it, for a custom one. */
  custom: string | null;
  /** How long may pass between runs before it is worth a look, in hours. Undefined when that cannot be known. */
  withinHours: number | undefined;
  runs: Run[];
}

export interface ScriptAnswer {
  id?: number | null; name?: string | null; shortDescription?: string | null; description?: string | null;
  trigger?: { type?: string | null; entityName?: string | null; cron?: { scheduleType?: string | null; custom?: string | null } | null } | null;
  lastRun?: { date?: string | null; status?: string | null }[] | null;
}

// A day's job may start late and a server may be restarted, so each allowance is generous on purpose.
const WITHIN: Readonly<Record<string, number>> = { Hourly: 3, 'Daily morning (about 6am)': 30, 'Daily evening (about 8pm)': 30, 'Weekly (Monday about 7am)': 8 * 24 };
const EVENT: Readonly<Record<string, string>> = {
  'On create': 'is created', 'On edit': 'is changed', 'On create and edit': 'is created or changed', 'On delete': 'is deleted'
};
const NAMED: Readonly<Record<string, string>> = {
  'Enrolment successful': 'When an enrolment succeeds', 'Enrolment cancelled': 'When an enrolment is cancelled', 'Class cancelled': 'When a class is cancelled',
  'Class published on web': 'When a class is published on the website', 'Payslip approved': 'When a payslip is approved', 'Payslip paid': 'When a payslip is paid',
  'Checklist task checked': 'When a checklist task is ticked', 'Checklist completed': 'When a checklist is completed', 'Tag added': 'When a tag is added', 'Tag removed': 'When a tag is removed'
};
const spaced = (entity: string) => entity.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

/** What the server says about one script, as this screen uses it. */
export const toScriptRuns = (answer: ScriptAnswer): ScriptRuns | undefined => {
  if (typeof answer.id !== 'number') return undefined;
  const type = answer.trigger?.type ?? 'On demand';
  const schedule = answer.trigger?.cron?.scheduleType ?? null;
  const custom = schedule === 'Custom' ? answer.trigger?.cron?.custom?.trim() || null : null;
  const kind = type === 'Schedule' ? 'schedule' : type === 'On demand' ? 'demand' : 'event';
  const entity = answer.trigger?.entityName ? spaced(answer.trigger.entityName) : 'record';
  const when = kind === 'schedule' ? (schedule === 'Custom' ? 'Custom schedule' : schedule ?? 'On a schedule')
    : kind === 'demand' ? 'Only when someone runs it'
      : type in EVENT ? `When ${/^[aeiou]/.test(entity) ? 'an' : 'a'} ${entity} ${EVENT[type]}` : NAMED[type] ?? type;
  const runs = (answer.lastRun ?? []).flatMap(run => run.date && !Number.isNaN(new Date(run.date).getTime()) ? [{ date: run.date, failed: /fail/i.test(run.status ?? '') }] : [])
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  return { id: answer.id, name: answer.name?.trim() || 'Script', does: answer.shortDescription?.trim() || null, kind, when, custom, withinHours: kind === 'schedule' && schedule ? WITHIN[schedule] : undefined, runs };
};

export type Standing = { tone: 'bad' | 'warn' | 'ok' | 'plain'; text: string };

/**
 * How a script stands, from the runs the audit log holds. It never says a script ran when no run is recorded,
 * and it says a scheduled script is late only where the schedule makes that knowable.
 */
export const standing = (script: ScriptRuns, now: Date): Standing => {
  const last = script.runs[0];
  if (last?.failed) return { tone: 'bad', text: 'Failed on its last run' };
  if (script.kind === 'schedule' && script.withinHours !== undefined) {
    if (!last) return { tone: 'warn', text: 'No run recorded' };
    if (now.getTime() - new Date(last.date).getTime() > script.withinHours * 3600000) return { tone: 'warn', text: 'Has not run when expected' };
  }
  if (!last) return { tone: 'plain', text: 'No run recorded' };
  return { tone: 'ok', text: 'Ran' };
};

export const needsLook = (script: ScriptRuns, now: Date) => ['bad', 'warn'].includes(standing(script, now).tone);

/** The badge a script carries in the Automation list, from how it stands. */
export const scriptBadge = (script: ScriptRuns, now: Date): { kind: StatusKind; text: string } => {
  const state = standing(script, now);
  if (state.tone === 'bad') return { kind: 'bad', text: 'Failing' };
  if (state.tone === 'warn') return { kind: 'warn', text: script.runs.length > 0 ? 'Late' : 'Not run' };
  if (state.tone === 'ok') return { kind: 'ok', text: 'Passing' };
  return { kind: 'off', text: 'No runs yet' };
};

/** One line in the Automation list: a script that is switched on and was read, or one that is switched off. */
export type Entry = { id: number; name: string; on: true; script: ScriptRuns } | { id: number; name: string; on: false };

export type ScriptChip = 'attention' | 'disabled';
export const SCRIPT_CHIPS: readonly { key: ScriptChip; title: string }[] = [{ key: 'attention', title: 'Needs attention' }, { key: 'disabled', title: 'Disabled' }];

/**
 * What a chip shows, in order: what needs a look first, then the rest by name, then the switched-off scripts.
 * All shows every script the college has installed.
 */
export const chosen = (entries: readonly Entry[], chip: ScriptChip | undefined, now: Date): Entry[] => {
  const look = (entry: Entry) => entry.on && needsLook(entry.script, now);
  const ordered = [...entries].sort((a, b) => Number(b.on) - Number(a.on) || Number(look(b)) - Number(look(a)) || a.name.localeCompare(b.name));
  if (chip === 'attention') return ordered.filter(look);
  if (chip === 'disabled') return ordered.filter(entry => !entry.on);
  return ordered;
};
