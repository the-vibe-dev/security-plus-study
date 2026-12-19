import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parsePracticalPackage } from '../practical-import.mjs';
import { worksheet, cleanBankResponse, scoreBankResponse, presentBankItem } from '../bank-work.mjs';

const content = parsePracticalPackage(
  fs.readFileSync(new URL('../security_plus_sy0_701_practical_site_upgrade.zip', import.meta.url)),
);
const attempt = { workspaceVersion: 2 };
const cases = content.questions.filter((q) => ['pbq', 'legacy_pbq'].includes(q.question_kind));

test('every bank case supports graded worksheet decisions and keeps its original point budget', () => {
  assert.equal(cases.length, 233);
  const counts = {};
  for (const item of cases) {
    const page = presentBankItem(attempt, item);
    assert.ok(page.work, item.id);
    assert.ok(!presentBankItem({}, item).work);
    const key = content.answerKeys[item.id];
    const { kind, fields, reason } = worksheet(item);
    counts[kind] = (counts[kind] || 0) + 1;
    assert.ok(fields.length > 0);
    assert.deepEqual(Object.keys(page.work).sort(), ['instruction', 'kind', 'labels']);
    if (kind === 'audit') {
      assert.ok(reason && !JSON.stringify(page).includes(reason), item.id);
      assert.equal(fields.length, 3);
      assert.equal(new Set(fields.map((f) => f.accepted[0])).size, 2);
    }
    if (kind === 'service') assert.doesNotMatch(page.prompt, /(TCP|UDP)\//);
    let primary = key.answer;
    if (kind === 'service')
      primary = key.answer.solution_rules.map((r, i) => ({
        priority: (i + 1) * 10,
        protocol: r.proto,
        action: r.action,
        source_cidr: r.src,
        destination_cidr: r.dst,
        destination_port: r.port,
      }));
    if (item.interaction.type === 'legacy_pbq')
      primary = Object.fromEntries(
        key.answer_key.map((t) => [
          t.task_id,
          typeof t.correct_response === 'number' ? String(t.correct_response) : t.correct_response,
        ]),
      );
    if (item.interaction.type === 'simulated_cli')
      primary =
        page.interaction.type === 'single_select'
          ? page.interaction.options[0]
          : { command: key.answer.accepted_commands[0], interpretation: key.answer.interpretation };
    const entries = fields.map((f) => f.accepted[0]);
    const clean = cleanBankResponse(attempt, item, { primary, entries });
    assert.deepEqual(cleanBankResponse(attempt, item, clean), clean);
    const grade = scoreBankResponse(attempt, item, key, clean);
    assert.equal(grade.earned, key.points, item.id);
    assert.ok(grade.correct);
    assert.ok(grade.work.results.every((r) => r.correct));
    const partial = scoreBankResponse(attempt, item, key, { primary, entries: entries.map(() => '') });
    assert.ok(partial.earned > 0 && partial.earned < key.points, item.id);
    assert.equal(scoreBankResponse(attempt, item, key, null).earned, 0);
    assert.throws(() => cleanBankResponse(attempt, item, { primary, entries: [] }), { status: 400 });
    if (kind === 'clock') {
      const order = item.interaction.events
        .map((e, i) => [entries[i], e.id])
        .sort()
        .map((pair) => pair[1]);
      assert.deepEqual(order, key.answer);
    }
  }
  assert.deepEqual(counts, { audit: 173, service: 48, clock: 12 });
});
