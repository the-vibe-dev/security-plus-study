import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { parsePracticalPackage } from '../practical-import.mjs';
import { activeCatalog, originalExpandedCatalog, forMode } from '../exam-catalog.mjs';
import { publicPracticalItem, gradePractical, sanitizeResponse } from '../practical-grade.mjs';

const source = parsePracticalPackage(
  fs.readFileSync(new URL('../security_plus_sy0_701_practical_site_upgrade.zip', import.meta.url)),
);
const bank = activeCatalog(source);
const labs = bank.questions.filter((q) => q.origin === 'field');

test('new catalog retires every old PBQ and uses unique, multi-step simulations with partial credit', async () => {
  const original = new Set(source.questions.filter((q) => q.question_kind.includes('pbq')).map((q) => q.id));
  assert.equal(original.size, 233);
  assert.ok(!bank.questions.some((q) => original.has(q.id) || q.question_kind === 'legacy_pbq'));
  assert.equal(labs.length, 51);
  assert.equal(new Set(labs.map((q) => q.prompt)).size, 51);
  assert.deepEqual(
    bank.exams[10].items.slice(0, 3).map((q) => q.id),
    ['SY701-LAB-share', 'SY701-LAB-acl-0', 'SY701-LAB-map-7'],
  );
  assert.equal(bank.questions.filter((q) => q.question_kind === 'pbq').length, 58);
  const byId = new Map(forMode(bank, 'exam').questions.map((q) => [q.id, q]));
  for (const exam of bank.exams) {
    assert.equal(new Set(exam.items.map((row) => byId.get(row.id).prompt)).size, exam.items.length);
    assert.ok(
      exam.items.every(
        (row, i) => row.role === (i < exam.items.filter((t) => t.role === 'pbq').length ? 'pbq' : 'knowledge'),
      ),
    );
  }
  const vite = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
  });
  try {
    const { QuestionRenderer } = await vite.ssrLoadModule('/src/QuestionRenderer.jsx');
    for (const item of labs) {
      const page = publicPracticalItem(item);
      const key = bank.answerKeys[item.id];
      const html = renderToStaticMarkup(
        React.createElement(QuestionRenderer, { item: page, response: null, onChange: () => {} }),
      );
      assert.doesNotMatch(
        html,
        /Independent record set|Include each|question-feedback|Legacy Pbq|Complex practical/i,
      );
      assert.match(html, /Case steps/);
      assert.match(html, /Next step/);
      assert.match(html, /Situation brief/);
      assert.equal(Boolean(item.scenario.intake), !item.interaction.rows?.length);
      const old = originalExpandedCatalog(source);
      const prior = old.questions.find((q) => q.id === item.id);
      const oldKey = old.answerKeys[item.id];
      assert.equal(gradePractical(prior, oldKey, oldKey.answer).earned, prior.points);
      const partial = { primary: null, intake: '', check: key.answer.check };
      assert.equal(gradePractical(item, key, partial).earned, 1);
      assert.throws(() => sanitizeResponse(item, { ...partial, check: 'invalid' }), { status: 400 });
      assert.equal(sanitizeResponse(item, { primary: null, intake: '', check: '' }), null);
      assert.doesNotMatch(JSON.stringify(page), /"(?:answer|notes|reason|correct|solution_rules)":/);
      assert.equal(gradePractical(item, key, null).earned, 0);
      assert.equal(gradePractical(item, key, key.answer).earned, item.points);
      const draft = structuredClone(key.answer);
      if (item.interaction.type === 'topology') delete draft.primary.z0;
      else if (item.interaction.type === 'acl') draft.primary[0][1] = '10.';
      else draft.primary[0] = '';
      assert.deepEqual(sanitizeResponse(item, draft), draft);
      assert.equal(gradePractical(item, key, draft).earned, item.points - 1);
      if (item.interaction.type !== 'topology')
        assert.throws(() => sanitizeResponse(item, ['bad']), { status: 400 });
    }
  } finally {
    await vite.close();
  }
});
