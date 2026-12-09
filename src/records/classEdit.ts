import type { EditField } from '../save/EditFields';

const whole = (value: string) => value.trim() && !/^\d+$/.test(value.trim()) ? 'Enter a whole number, 0 or more.' : undefined;

/**
 * What may be changed about a class here: its code, its places, and whether it shows and takes enrolments on the
 * website. The server checks the same things again and that the code is unique within the course.
 * Dates come from the sessions; rooms, tutors, fees, funding and AVETMISS fields are not offered.
 */
export const CLASS_FIELDS: EditField[] = [
  {
    key: 'code', label: 'Class code', hint: 'Letters, numbers and full stops. Unique within the course.',
    problem: value => {
      const code = value.trim();
      if (code.length > 50) return 'A class code cannot be longer than 50 characters.';
      return code && !/^\w+(\.\w+)*$/.test(code) ? 'A class code starts and ends with a letter or number and may contain full stops.' : undefined;
    }
  },
  { key: 'minimumPlaces', label: 'Minimum to run', kind: 'number', problem: whole },
  {
    key: 'maximumPlaces', label: 'Maximum places', kind: 'number',
    problem: (value, all) => whole(value) ?? (value.trim() && (all.minimumPlaces ?? '').trim() && Number(value) < Number(all.minimumPlaces) ? 'Maximum places cannot be less than the minimum.' : undefined)
  },
  { key: 'isShownOnWeb', label: 'Shown on the website', kind: 'yesno' },
  { key: 'isActive', label: 'Open for enrolment', kind: 'yesno' }
];
