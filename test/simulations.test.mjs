import test from 'node:test';
import assert from 'node:assert/strict';
import { simulations, contextRows } from '../case-data.mjs';
import { gradePractical, sanitizeResponse } from '../practical-grade.mjs';

const answers = {
  firewall: {
    answers: { block: 1 },
    rules: [
      ['allow', '10.42.8.0/25', '10.42.12.20/32', 'HTTPS', 'tcp', '443'],
      ['allow', '10.42.9.14/32', '10.42.12.20/32', 'SSH', 'tcp', '22'],
      ['allow', '198.51.100.64/27', '10.42.12.10/32', 'https', 'tcp', '443'],
      ['deny', '0.0.0.0/0', '0.0.0.0/0', 'any', 'any', 'any'],
    ],
  },
  incident: { pins: ['F2', 'N3', 'E3'], order: [2, 1, 4, 0, 3], answers: { host: 1, priority: 1, proof: 1 } },
  access: {
    assigned: [0, 3, 1, 2, 0, 3],
    settings: [false, true, false, false, true],
    answers: { mfa: 1, model: 1, risk: 0 },
  },
  change: {
    pins: ['CAB-48', 'QA-67', 'RB-18'],
    answers: { length: '37', start: '22:08', slot: 2, go: 1, end: '22:41', close: 2 },
  },
  identity: { pins: ['A2', 'A5'], answers: { proxy: 0, foreign: 2, ali: 1, chen: 2, claim: 1 } },
  recovery: {
    pins: ['F', 'I1', 'I2', 'I3'],
    answers: { lost: '15', time: '43', live: '14:43', target: 1, verify: 0, accept: 2 },
  },
  risk: {
    answers: {
      fs: '100,000',
      fa: '50000',
      bs: '60000',
      ba: '36000',
      a: '18000',
      b: '16000',
      bid: 0,
      left: '56000',
      escalate: 0,
      treatment: 1,
    },
  },
};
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
