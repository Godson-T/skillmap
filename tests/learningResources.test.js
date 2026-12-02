import { expect, it } from 'vitest';
import { learningResource } from '../src/lib/learningResources.js';

it('maps aliases to the same verified material and leaves unmatched skills empty', () => {
  expect(learningResource('DSA')).toBe(learningResource('Data Structures & Algorithms'));
  expect(learningResource('DSA').url).toContain('ocw.mit.edu');
  expect(learningResource('Operating Systems').url).toContain('OSTEP');
  expect(learningResource('custom DSA tool')).toBeUndefined();
});
