import type { EditField } from '../save/EditFields';

const pick = (values: readonly string[]) => values.map(value => ({ value, label: value }));

/**
 * What may be changed about a course here. The values are the server's own words. The server checks the same
 * things again and also that the code is not used by another course; its refusal is shown as it is given.
 */
export const COURSE_FIELDS: EditField[] = [
  { key: 'name', label: 'Name' },
  {
    key: 'code', label: 'Code', hint: 'Letters, numbers and full stops. No other course may use it.',
    problem: value => {
      const code = value.trim();
      if (code.length > 128) return 'A course code cannot be longer than 128 characters.';
      return code && !/^[A-Za-z0-9]([A-Za-z0-9.]*[A-Za-z0-9])?$/.test(code) ? 'A course code starts and ends with a letter or number and can contain full stops.' : undefined;
    }
  },
  { key: 'status', label: 'Status', kind: 'select', options: pick(['Course disabled', 'Enabled', 'Enabled and visible online']) },
  { key: 'enrolmentType', label: 'How people enrol', kind: 'select', options: pick(['Open enrolment', 'Enrolment by application']) },
  { key: 'allowWaitingLists', label: 'Allow waiting lists', kind: 'yesno' }
];
