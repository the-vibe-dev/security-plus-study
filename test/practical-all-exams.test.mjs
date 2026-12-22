import { answers } from './simulation-answers.js';
import { simulations } from '../case-data.mjs';
import { activeCatalog, forMode } from '../exam-catalog.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { parsePracticalPackage, writePracticalPackage } from '../practical-import.mjs';

const bundle = parsePracticalPackage(
  fs.readFileSync(new URL('../security_plus_sy0_701_practical_site_upgrade.zip', import.meta.url)),
);
const active = forMode(activeCatalog(bundle), 'exam');
const itemById = new Map([...active.questions, ...simulations].map((item) => [item.id, item]));

function canonicalResponse(item, key) {
  return item.interaction.type === 'case_lab' ? answers[item.interaction.scenario] : key.answer;
}

async function freePort() {
  const socket = net.createServer();
  await new Promise((resolve) => socket.listen(0, '127.0.0.1', resolve));
  const port = socket.address().port;
  await new Promise((resolve) => socket.close(resolve));
  return port;
}

test('the numbered series covers the active bank and keeps later source questions accessible from exam 11', () => {
  const exams = active.exams.filter((e) => e.canonical);
  assert.equal(exams.length, 17);
  const all = exams.flatMap((e) => e.items.map((x) => x.id));
  assert.deepEqual(new Set(all), new Set(itemById.keys()));
  const later = exams.slice(10).flatMap((e) => e.items.map((x) => x.id));
  assert.equal(later.length, new Set(later).size);
  const remaining = bundle.exams
    .slice(10)
    .flatMap((e) => e.items.map((x) => x.id))
    .filter((id) => itemById.has(id));
  assert.equal(remaining.length, 448);
  assert.ok(remaining.every((id) => later.includes(id)));
  assert.deepEqual(
    new Set(exams.map((e) => e.items.filter((i) => i.role === 'pbq').length)),
    new Set([3, 4, 5, 6]),
  );
  for (const q of active.questions.filter((q) => q.interaction.type === 'single_select')) {
    const options = q.interaction.options.map((o) => o.id ?? o);
    assert.equal(new Set(options).size, 4, q.id);
    assert.ok(options.includes(active.answerKeys[q.id].answer), q.id);
  }
});

test(
  'all 17 exams and the challenge save, resume and grade every allocated item',
  { timeout: 120000 },
  async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'secplus-all-exams-'));
    writePracticalPackage(dir, bundle);
    const port = await freePort();
    const child = spawn(process.execPath, ['server.mjs'], {
      cwd: new URL('..', import.meta.url),
      env: {
        ...process.env,
        NODE_ENV: 'production',
        PORT: String(port),
        STUDY_DATA_DIR: dir,
        STUDY_USERNAME: 'learner',
        STUDY_PASSWORD: 'private-test-password',
        STUDY_ORIGIN: 'https://study.example.test',
      },
      stdio: 'ignore',
    });
    const base = `http://127.0.0.1:${port}`;
    const authorization = `Basic ${Buffer.from('learner:private-test-password').toString('base64')}`;
    async function request(route, method = 'GET', body) {
      const response = await fetch(base + route, {
        method,
        headers: {
          authorization,
          ...(body === undefined ? {} : { 'content-type': 'application/json', 'x-study-request': '1' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await response.json();
      assert.ok(response.ok, `${method} ${route}: ${response.status} ${JSON.stringify(data)}`);
      return data;
    }
    try {
      let ready = false;
      for (let i = 0; i < 80; i++) {
        try {
          ready = (await fetch(`${base}/api/health`)).ok;
          if (ready) break;
        } catch {
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
      }
      assert.ok(ready, 'server started');
      const overview = await request('/api/practical/overview');
      assert.equal(overview.exams.length, 18);
      const placed = new Set();
      for (const exam of overview.exams) {
        const started = (
          await request('/api/practical/attempts', 'POST', { mode: 'exam', examId: exam.id, workspaceVersion: 4 })
        ).attempt;
        assert.equal(started.itemCount, exam.count);
        assert.equal(started.manifestVersion, exam.version);
        assert.ok(started.deadlineAt);
        assert.deepEqual(started.feedback, {});
        assert.equal(new Set(started.questionIds).size, exam.count);
        assert.equal(exam.count, exam.canonical ? 90 : 16);
        assert.ok(exam.canonical ? exam.roles.pbq >= 3 && exam.roles.pbq <= 6 : exam.roles.pbq === 0);
        assert.equal(exam.durationMinutes, exam.canonical ? 90 : 20);
        assert.equal(exam.roles.short_interactive, 0);
        if (exam.canonical) assert.ok(Object.values(exam.domains).every((n) => n > 0));
        assert.ok(
          started.items
            .slice(exam.roles.pbq)
            .every((q) => q.question_kind === 'multiple_choice' && q.points === 1),
        );
        const responses = {};
        for (const id of started.questionIds) {
          if (itemById.get(id).question_kind === 'pbq') assert.equal(placed.has(id), false, 'PBQ repeated');
          placed.add(id);
          const item = itemById.get(id);
          const page = started.items.find((q) => q.id === id);
          assert.ok(!page.work && !page.interaction.tasks);
          responses[id] = canonicalResponse(item, active.answerKeys[id]);
        }
        await request(`/api/practical/attempts/${started.id}/draft`, 'PUT', {
          baseRevision: 0,
          cursor: 0,
          responses,
          flags: {},
        });
        const resumed = (await request(`/api/practical/attempts/${started.id}`)).attempt;
        assert.equal(resumed.answeredCount, exam.count);
        assert.equal(Object.keys(resumed.responses).length, exam.count);
        assert.deepEqual(resumed.feedback, {});
        const completed = (await request(`/api/practical/attempts/${started.id}/submit`, 'POST', {})).attempt;
        for (const result of Object.values(completed.results)) {
          assert.deepEqual(Object.keys(result).sort(), ['correct', 'earned', 'possible']);
        }
        assert.equal(completed.status, 'completed');
        assert.equal(completed.score.earned, completed.score.possible, exam.id);
        assert.equal(Object.keys(completed.results).length, exam.count);
        assert.equal(
          (await request(`/api/practical/attempts/${started.id}/submit`, 'POST', {})).attempt.score.earned,
          completed.score.earned,
        );
      }
      assert.equal([...placed].filter((id) => id.startsWith('SY701-LAB-')).length, 51);
      assert.equal(placed.size, itemById.size);
      const state = JSON.parse(fs.readFileSync(path.join(dir, 'practical-state.json'), 'utf8'));
      assert.equal(Object.keys(state.attempts).length, 18);
      assert.equal(Object.keys(state.learning).length, placed.size);
    } finally {
      child.kill();
      fs.rmSync(dir, { recursive: true, force: true });
    }
  },
);
