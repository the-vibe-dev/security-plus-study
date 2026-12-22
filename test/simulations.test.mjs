import test from 'node:test';
import assert from 'node:assert/strict';
import { simulations, contextRows } from '../case-data.mjs';
import { gradePractical, sanitizeResponse } from '../practical-grade.mjs';

import {answers} from './simulation-answers.js';
for (const item of simulations)
  test(item.id + ' grades every decision and explains practice results', () => {
    const good = answers[item.interaction.scenario];
    const grade = gradePractical(item, null, good);
    assert.equal(grade.earned, item.points);
    assert.equal(grade.possible, item.points);
    assert.equal(gradePractical(item, null, null).earned, 0);
    assert.ok(grade.detail.tasks.every((t) => t.explanation && t.correct));
    assert.throws(() => sanitizeResponse(item, { ...good, score: 42 }));
  });
test('denied and proxy sign-ins do not earn pair credit', () => {
  const item = simulations.find((x) => x.interaction.scenario === 'identity');
  for (const pins of [
    ['A1', 'A4'],
    ['A2', 'A3'],
  ])
    assert.equal(gradePractical(item, null, { pins }).earned, 0);
  assert.equal(gradePractical(item, null, { pins: ['A5', 'A2'] }).earned, 1);
  assert.match(contextRows[0][1], /L43/);
});
