import { describe, it, expect } from 'vitest';
import { addTasks, allocate, currentWeek, readWeek, calendarDay } from '../src/lib/studyWeek.js';

describe('weekly checkpoint planning', () => {
  const plan = { start: 100, spent: 15, budget: 90, tasks: addTasks([], ['Docker', 'DSA', 'Git']) };
  it('allocates only unspent minutes, splitting a checkpoint and preserving queue order', () => {
    expect(allocate(plan, new Set()).map(t => t.minutes)).toEqual([60, 15, 0]);
    expect(allocate(plan, new Set(['docker'])).map(t => t.minutes)).toEqual([60, 15]);
    expect(allocate({ ...plan, budget: 5 }, new Set()).every(t => t.minutes === 0)).toBe(true);
  });
  it('deduplicates aliases without overwriting an edited estimate', () => {
    const edited = [{ ...plan.tasks[1], remaining: 13 }];
    expect(addTasks(edited, ['Data Structures & Algorithms'])).toEqual(edited);
  });
  it('renews the budget on day seven and preserves remaining work across missed weeks', () => {
    expect(currentWeek(plan, 106)).toBe(plan);
    expect(currentWeek(plan, 107)).toEqual({ ...plan, start: 107, spent: 0 });
    expect(readWeek(JSON.stringify(plan), 122)).toEqual({ ...plan, start: 121, spent: 0 });
    expect(calendarDay(new Date(2026, 2, 9)) - calendarDay(new Date(2026, 2, 8))).toBe(1);
  });
  it('opens on a clean queue for corrupt storage and retains a zero-minute checkpoint for review', () => {
    expect(readWeek('{', 1).tasks).toEqual([]);
    const exhausted = { ...plan, tasks: [{ ...plan.tasks[0], remaining: 0 }] };
    expect(readWeek(JSON.stringify(exhausted), 101)).toEqual(exhausted);
  });
});
