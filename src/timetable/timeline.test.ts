import { describe, expect, it } from 'vitest';
import { daySpan, hourMarks, nowAt, placed, roomLanes } from './timeline';

const at = (hour: number, minute = 0, day = 7) => new Date(2026, 11, day, hour, minute).toISOString();
const DAY = new Date(2026, 11, 7);
const session = (id: number, from: number, to: number, room: string | null = 'Room 1', site: string | null = 'Morwell') => ({ id, start: at(from), end: at(to), room, site });

describe('the day timeline', () => {
  it('shows 8 am to 6 pm, widened to whole hours for early or late sessions', () => {
    expect(daySpan([], DAY)).toEqual({ from: 8, to: 18 });
    expect(daySpan([session(1, 9, 12), session(2, 18, 21)], DAY)).toEqual({ from: 8, to: 21 });
    expect(daySpan([{ start: at(7, 30), end: at(9) }], DAY)).toEqual({ from: 7, to: 18 });
    expect(daySpan([{ start: at(20), end: at(1, 0, 8) }], DAY)).toEqual({ from: 8, to: 24 });
  });

  it('places a session by its times across the span', () => {
    const span = { from: 8, to: 21 };
    const block = placed(session(1, 13, 16), span, DAY);
    expect(block.left).toBeCloseTo(38.46, 1);
    expect(block.width).toBeCloseTo(23.08, 1);
    expect(placed({ start: at(13), end: at(13, 5) }, span, DAY).width).toBe(2);
  });

  it('marks now only on the day shown and within its hours', () => {
    const span = { from: 8, to: 21 };
    expect(nowAt(new Date(2026, 11, 7, 14, 40), span, DAY)).toBeCloseTo(51.28, 1);
    expect(nowAt(new Date(2026, 11, 7, 6, 0), span, DAY)).toBeUndefined();
    expect(nowAt(new Date(2026, 11, 8, 14, 0), span, DAY)).toBeUndefined();
  });

  it('labels hour marks plainly, every two hours on a long day', () => {
    expect(hourMarks({ from: 8, to: 21 }).map(mark => mark.label)).toEqual(['8 am', '10', '12 pm', '2', '4', '6', '8']);
    expect(hourMarks({ from: 8, to: 18 }).map(mark => mark.label).slice(0, 5)).toEqual(['8 am', '9', '10', '11', '12 pm']);
  });

  it('gives each room a row, in the order its day starts, with unset rooms last', () => {
    const lanes = roomLanes([session(1, 13, 16, 'Kitchen 2'), session(2, 9, 12, 'Room 1'), session(3, 10, 11, null, null)]);
    expect(lanes.map(lane => lane.room)).toEqual(['Room 1', 'Kitchen 2', null]);
    expect(lanes.every(lane => !lane.clash)).toBe(true);
  });

  it('keeps back-to-back sessions on one line and puts an overlap on its own, flagged as a clash', () => {
    const [kitchen] = roomLanes([session(1, 9, 12, 'Kitchen 2'), session(2, 12, 14, 'Kitchen 2'), session(3, 13, 15, 'Kitchen 2')]);
    expect(kitchen?.lines.map(line => line.map(item => item.id))).toEqual([[1, 2], [3]]);
    expect(kitchen?.clash).toBe(true);
  });

  it('tells the same room at two sites apart', () => {
    expect(roomLanes([session(1, 9, 10, 'Room 1', 'Morwell'), session(2, 9, 10, 'Room 1', 'Traralgon')])).toHaveLength(2);
  });
});
