import { describe, expect, it } from 'vitest';
import { readPlan } from '../src/lib/savedPlan.js';
import data from './fixtures/report.json';

const snapshot = { submitted: { skills: ['React'], goal: '', location: 'India' }, data, tab: 1, market: null };

describe('saved plans', () => {
  it('restores a route without posting evidence', () => {
    const plan = readPlan(JSON.stringify(snapshot));
    expect(plan.tab).toBe(1);
    expect(plan.data.careerPaths[1].pathName).toBe('Platform Track');
    expect(plan.market).toBeNull();
  });
  it('keeps a usable route when its sample or selected tab is damaged', () => {
    const plan = readPlan(JSON.stringify({ ...snapshot, market: {}, tab: 7 }));
    expect(plan.tab).toBe(0);
    expect(plan.market).toBeNull();
  });
  it.each(['invalid JSON', '{}', 'null'])('rejects an unreadable snapshot', raw => {
    expect(() => readPlan(raw)).toThrow();
  });
});
