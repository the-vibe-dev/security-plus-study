import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { courseApi, lessons, activities } from '../course-api.mjs';
import { activeCatalog, forMode } from '../exam-catalog.mjs';
import { parsePracticalPackage } from '../practical-import.mjs';
import { gradePractical, publicPracticalItem } from '../practical-grade.mjs';
import { simulations } from '../case-data.mjs';

test('all lessons grade independently, preserve assisted scores and isolate progress', async (t) => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sy701-course-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  async function call(id = '', input, owner = 'A', expected = 200) {
    let out;
    await courseApi({ method: input ? 'POST' : 'GET' }, {}, '/api/course' + (id ? '/' + id : ''), {
      dataDir,
      owner,
      bodyBytes: async () => Buffer.from(JSON.stringify(input)),
      send(_, status, r) {
        assert.equal(status, expected, JSON.stringify(r).slice(0, 180));
        out = r;
      },
    });
    return out;
  }
  const catalog = await call();
  assert.equal(catalog.lessons.length, 28);
  const prompts = new Set();
  for (const l of lessons) {
    assert.ok(l.cards.length && l.depth && l.tip && l.flow && l.guide && l.example, l.id);
    const page = await call(l.id);
    assert.doesNotMatch(JSON.stringify(page), /"(correct|answer|reason|alternatives)":/);
    for (const kind of ['quiz', 'lab']) {
      const fields = activities(l, kind);
      assert.equal(fields.length, 5);
      const answers = fields.map((f) => f.correct);
      if (kind === 'quiz')
        fields.forEach((f) => {
          prompts.add(f.prompt);
          assert.ok([4, 5].includes(new Set(f.options).size));
        });
      await call(l.id, { action: 'hint', kind });
      const payload = { action: 'submit', kind, answers };
      const { state, result } = await call(l.id, payload);
      assert.equal(result.score, 100, l.id);
      assert.equal(state.progress[l.id][kind].independent, 0);
      assert.ok(result.details.every((d) => d.match && d.reason));
      const retry = await call(l.id, payload);
      assert.equal(retry.state.progress[l.id][kind].independent, 100);
      assert.equal(retry.state.progress[l.id][kind].history.length, 2);
    }
  }
  assert.equal(prompts.size, 140);
  await call('1.1', { action: 'read', value: true });
  await call('1.1', { action: 'position', value: 'review' });
  await call('1.1', { action: 'bookmark', value: true });
  const { state } = await call();
  assert.equal(state.last, '1.1');
  assert.ok(state.progress['1.1'].bookmark && state.progress['1.1'].read);
  assert.deepEqual((await call('', null, 'B')).state.progress, {});
  await call('1.1', { action: 'submit', kind: 'lab', answers: ['bad'] }, 'A', 400);
  assert.deepEqual(fs.readdirSync(dataDir), ['course']);
});

test('all active items map to lessons and have practice explanations', () => {
  const content = activeCatalog(
    parsePracticalPackage(
      fs.readFileSync(new URL('../security_plus_sy0_701_practical_site_upgrade.zip', import.meta.url)),
    ),
  );
  const exams = forMode(content, 'exam');
  let count = 0;
  for (const item of [...exams.questions, ...simulations]) {
    assert.ok(
      lessons.some((l) => l.id === item.objective_id),
      item.id,
    );
    const result = gradePractical(item, exams.answerKeys[item.id], null);
    assert.ok(result.explanation || result.detail?.tasks?.length, item.id);
    assert.ok(!publicPracticalItem(item).rationales);
    if (item.question_kind === 'multiple_choice') {
      count++;
      for (const o of item.interaction.options) {
        const text = result.rationales[o.id ?? o];
        assert.ok(text && !text.includes('undefined') && !text.startsWith('Compare “'), item.id + ' ' + text);
      }
    }
  }
  assert.equal(count, 1297);
});
