import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { parsePracticalPackage, writePracticalPackage } from '../practical-import.mjs';

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

test('exam API saves and resumes securely, grades once, and auto-submits at server deadline', { timeout: 30000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'secplus-practical-api-'));
  const bundle = parsePracticalPackage(fs.readFileSync(new URL('../security_plus_sy0_701_practical_site_upgrade.zip', import.meta.url)));
  writePracticalPackage(dir, bundle);
  fs.writeFileSync(path.join(dir, 'library.json'), JSON.stringify({ sets: [{ id: 'old', name: 'Test Prep 1', questions: [{ id: 'SEC-Q001', question: 'Legacy?', selectCount: 1, correctIds: ['A'], choices: [{ id: 'A', text: 'Right' }, { id: 'B', text: 'Wrong' }] }], pbqs: [] }] }));
  const port = await freePort();
  const child = spawn(process.execPath, ['server.mjs'], { cwd: new URL('..', import.meta.url), env: { ...process.env, NODE_ENV: 'production', PORT: String(port), STUDY_DATA_DIR: dir, STUDY_USERNAME: 'learner', STUDY_PASSWORD: 'private-test-password', STUDY_ORIGIN: 'https://study.example.test' }, stdio: 'ignore' });
  const base = `http://127.0.0.1:${port}`;
  const authorization = `Basic ${Buffer.from('learner:private-test-password').toString('base64')}`;
  async function request(route, method = 'GET', body, auth = authorization, extra = {}) {
    const response = await fetch(base + route, { method, headers: { ...(auth ? { authorization: auth } : {}), ...(body !== undefined ? { 'content-type': 'application/json', 'x-study-request': '1' } : {}), ...extra }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  }
  try {
    let ready = false;
    for (let attempt = 0; attempt < 60; attempt++) {
      try { ready = (await fetch(`${base}/api/health`)).ok; if (ready) break; } catch { await new Promise((resolve) => setTimeout(resolve, 50)); }
    }
    assert.ok(ready);
    assert.equal((await request('/api/practical/overview', 'GET', undefined, null)).status, 401);
    assert.equal((await request('/api/practical/attempts', 'POST', null)).status, 400);
    const overview = await request('/api/practical/overview');
    assert.equal(overview.status, 200);
    assert.equal(overview.body.metadata.length, 1355);
    const pool=await request('/api/practical/attempts','POST',{mode:'learning',pbqOnly:true,count:58});
    assert.equal(pool.body.attempt.items.length,58);
    assert.equal(pool.body.attempt.items.filter(q=>q.interaction.type==='case_lab').length,7);
    assert.equal(pool.body.attempt.items.filter(q=>q.scenario).length,51);
    assert.equal(overview.body.exams.length, 18);
    assert.equal(Object.values(overview.body.exams[0].domains).reduce((a,b)=>a+b,0),90);
    assert.doesNotMatch(JSON.stringify(overview.body), /"(?:answer_key|correctIds|solution_rules|accepted_commands)"\s*:/);
    const practicalMix = await request('/api/practical/attempts', 'POST', { mode: 'learning', count: 20, mix: 'practical' });
    assert.equal(practicalMix.status, 201);
    assert.equal(practicalMix.body.attempt.items.filter((item) => item.question_kind === 'multiple_choice').length, 8);
    assert.equal(practicalMix.body.attempt.items.filter((item) => item.question_kind === 'interactive').length, 7);
    assert.equal(practicalMix.body.attempt.items.filter((item) => ['pbq', 'legacy_pbq'].includes(item.question_kind)).length, 5);
    assert.equal((await request('/api/answer', 'POST', { id: 'SEC-Q001', selectedIds: ['B'] })).status, 410);
    assert.equal((await request('/api/practical/attempts', 'POST', { mode: 'exam', examId: 'SY701-PRACTICE-01' }, authorization, { origin: 'https://evil.example' })).status, 403);
    const started = await request('/api/practical/attempts', 'POST', { mode: 'exam', examId: 'SY701-PRACTICE-01' });
    assert.equal(started.status, 201);
    const exam = started.body.attempt;
    assert.equal(exam.itemCount, 90);
    assert.equal(exam.items[0].interaction.type, 'console');
    assert.doesNotMatch(JSON.stringify(exam), /"(?:answer_key|correctIds|solution_rules|accepted_commands|output_preview_after_submission)"\s*:/);
    const id = exam.id; const first = exam.items[0];
    const response = {primary:['0','',''],intake:'',check:''};
    assert.equal((await request(`/api/practical/attempts/${id}/answer`, 'PUT', { questionId: first.id, response, flagged: true, cursor: 1, earned: 999, baseRevision: 0 })).status, 200);
    assert.equal((await request(`/api/practical/attempts/${id}/answer`, 'PUT', { questionId: first.id, response: {...response,primary:['1','','']}, flagged: false, cursor: 0, baseRevision: 0 })).status, 409);
    const resumed = await request(`/api/practical/attempts/${id}`);
    assert.equal(resumed.body.attempt.cursor, 1);
    assert.deepEqual(resumed.body.attempt.responses[first.id], response);
    assert.equal(resumed.body.attempt.flags[first.id], true);
    assert.deepEqual(resumed.body.attempt.feedback, {});
    assert.equal(resumed.body.attempt.results, undefined);
    const route = `/api/practical/attempts/${id}`;
    const paused = (await request(route + '/pause', 'POST', { baseRevision: 1 })).body.attempt;
    assert.equal(paused.status, 'paused');
    assert.ok(paused.remainingMs > 0);
    assert.equal(paused.deadlineAt, null);
    assert.equal(paused.results, undefined);
    assert.equal((await request(route + '/submit', 'POST', {})).status, 409);
    assert.equal((await request(route + '/answer', 'PUT', { questionId: first.id, response })).status, 409);
    assert.equal((await request(route + '/resume', 'POST', { baseRevision: 1 })).status, 409);
    const reopened = await request('/api/practical/attempts', 'POST', { mode: 'exam', examId: exam.examId });
    assert.equal(reopened.body.attempt.id, id);
    assert.equal(reopened.body.attempt.remainingMs, paused.remainingMs);
    const beforeResume = Date.now();
    const running = (await request(route + '/resume', 'POST', { baseRevision: paused.revision })).body.attempt;
    assert.equal(running.status, 'in_progress');
    assert.ok(Date.parse(running.deadlineAt) >= beforeResume + paused.remainingMs);
    assert.ok(Date.parse(running.deadlineAt) <= Date.now() + paused.remainingMs);
    assert.equal(running.cursor, 1);
    assert.deepEqual(running.responses, paused.responses);
    assert.deepEqual(running.flags, paused.flags);
    assert.equal((await request(route + '/delete-result', 'POST', {})).status, 409);
    assert.equal((await request(`/api/practical/attempts/${id}/check`, 'POST', { questionId: first.id, response })).status, 403);
    assert.equal((await request(`/api/practical/attempts/${id}/answer`, 'PUT', { questionId: 'NOT-IN-EXAM', response: 'A' })).status, 400);
    const submitted = await request(`/api/practical/attempts/${id}/submit`, 'POST', {});
    assert.equal(submitted.status, 200);
    assert.equal(submitted.body.attempt.status, 'completed');
    assert.equal(Object.keys(submitted.body.attempt.results).length, 90);
    assert.doesNotMatch(JSON.stringify(submitted.body.attempt.results), /explanation|correctAnswer|rationales|correctResponse/);
    const early = (await request('/api/practical/overview')).body.attempts.find(a => a.id === id);
    assert.ok(early.score.possible > first.points);
    assert.equal(early.answeredCount,1);
    for (const group of ['roles','domains']) {
      assert.equal(Object.values(early.progressScore[group]).reduce((n,v)=>n+v.possible,0),first.points);
      assert.equal(Object.values(early.progressScore[group]).reduce((n,v)=>n+v.earned,0),early.score.earned);
    }
    const caseId = 'LAB-V1-IDENTITY';
    for (const mode of ['learning', 'timed']) {
      const lab = (await request('/api/practical/attempts', 'POST', {mode, ids:[caseId]})).body.attempt;
      const labRoute = '/api/practical/attempts/' + lab.id;
      const entry = {questionId:caseId,response:{pins:['A2','A5']}};
      assert.equal((await request(labRoute+'/answer','PUT',entry)).status,200);
      const check = await request(labRoute+'/check','POST',entry);
      assert.equal(check.status,mode==='learning'?200:403);
      const result = (await request(labRoute+'/submit','POST',{})).body.attempt.results[caseId];
      assert.equal(result.earned,1);
      if(mode==='learning') assert.match(result.detail.tasks[0].explanation,/A3 was denied/);
      else assert.deepEqual(Object.keys(result).sort(),['correct','earned','possible']);
    }
    const repeat = await request(`/api/practical/attempts/${id}/submit`, 'POST', {});
    assert.deepEqual(repeat.body.attempt.score, submitted.body.attempt.score);
    assert.equal((await request(`/api/practical/attempts/${id}/answer`, 'PUT', { questionId: first.id, response })).status, 409);
    const state = JSON.parse(fs.readFileSync(path.join(dir, 'practical-state.json')));
    assert.equal(state.learning[first.id].attemptCount, 1);

    const cli = bundle.questions.find((item) => item.id === 'SPX-CLI_TOOLS-008');
    const learning = await request('/api/practical/attempts', 'POST', { mode: 'learning', ids: [cli.id] });
    const learningId = learning.body.attempt.id;
    const wrong = await request('/api/practical/simulate', 'POST', { attemptId: learningId, questionId: cli.id, command: 'nmap -A 8.8.8.8; whoami' });
    assert.deepEqual(wrong.body, { accepted: false, output: '' });
    const valid = await request('/api/practical/simulate', 'POST', { attemptId: learningId, questionId: cli.id, command: bundle.answerKeys[cli.id].answer.accepted_commands[0] });
    assert.equal(valid.body.accepted, true);
    const checked = await request(`/api/practical/attempts/${learningId}/check`, 'POST', { questionId: cli.id, response: { command: bundle.answerKeys[cli.id].answer.accepted_commands[0], interpretation: bundle.answerKeys[cli.id].answer.interpretation }, requestId: 'check-one' });
    assert.equal(checked.body.feedback.earned, cli.points);
    const checkedAgain = await request(`/api/practical/attempts/${learningId}/check`, 'POST', { questionId: cli.id, response: { command: bundle.answerKeys[cli.id].answer.accepted_commands[0], interpretation: bundle.answerKeys[cli.id].answer.interpretation }, requestId: 'check-one' });
    assert.equal(checkedAgain.body.retry, true);
    assert.equal((await request(`/api/practical/attempts/${learningId}/check`, 'POST', { questionId: cli.id, response: { command: 'other', interpretation: '' }, requestId: 'check-one' })).status, 409);
    const timed = await request('/api/practical/attempts', 'POST', { mode: 'exam', examId: 'SY701-PRACTICE-02' });
    const timeoutId = timed.body.attempt.id;
    const timeoutState = JSON.parse(fs.readFileSync(path.join(dir, 'practical-state.json')));
    timeoutState.attempts[timeoutId].deadlineAt = new Date(Date.now() - 1000).toISOString();
    fs.writeFileSync(path.join(dir, 'practical-state.json'), JSON.stringify(timeoutState));
    const expired = await request(`/api/practical/attempts/${timeoutId}`);
    assert.equal(expired.body.attempt.status, 'timed_out');
    assert.equal(expired.body.attempt.score.earned, 0);
    assert.equal((await request(`/api/practical/attempts/${timeoutId}/pause`, 'POST', { baseRevision: 0 })).status, 409);
    assert.equal((await request(`/api/practical/attempts/${timeoutId}/delete-result`, 'POST', { submittedAt: expired.body.attempt.submittedAt })).status, 200);
    await request('/api/practical/bookmark', 'POST', { questionId: first.id, bookmarked: true });
    assert.equal((await request(route + '/delete-result', 'POST', {})).status, 409);
    assert.equal((await request(route + '/delete-result', 'POST', { submittedAt: submitted.body.attempt.submittedAt })).status, 200);
    assert.equal((await request(route)).status, 404);
    const remaining = (await request('/api/practical/overview')).body;
    assert.equal(remaining.learning[first.id].bookmarked, true);
    assert.equal(remaining.learning[first.id].incorrectCount, 0);
    assert.equal(remaining.learning[first.id].attemptCount, 0);
    assert.equal(remaining.learning[cli.id].attemptCount, 1);
    assert.ok(!remaining.flaggedIds.includes(first.id));
    const practice = (await request('/api/practical/attempts', 'POST', { mode: 'learning', ids: [first.id] })).body.attempt;
    for (let n = 0; n < 2; n++) {
      await request(`/api/practical/attempts/${practice.id}/check`, 'POST', { questionId: first.id, response });
    }
    const before = (await request('/api/practical/overview')).body.learning[first.id];
    assert.equal(before.attemptCount, 2);
    const timedPractice = (await request('/api/practical/attempts', 'POST', { mode: 'timed', ids: [first.id] })).body.attempt;
    const timedRoute = `/api/practical/attempts/${timedPractice.id}`;
    await request(timedRoute + '/answer', 'PUT', { questionId: first.id, response });
    const finished = (await request(timedRoute + '/submit', 'POST', {})).body.attempt;
    assert.equal((await request(timedRoute + '/delete-result', 'POST', { submittedAt: finished.submittedAt })).status, 200);
    assert.deepEqual((await request('/api/practical/overview')).body.learning[first.id], before);
    const tenth = (await request('/api/practical/attempts', 'POST', { mode: 'exam', examId: 'SY701-PRACTICE-10' })).body.attempt;
    const examRoute = `/api/practical/attempts/${tenth.id}`;
    const question = tenth.items.find(item => item.interaction.type === 'single_select');
    const selected = question.interaction.options[0].id ?? question.interaction.options[0];
    assert.equal((await request(examRoute + '/answer', 'PUT', { questionId: question.id, response: selected, flagged: true, cursor: 20 })).status, 200);
    const file = path.join(dir, 'practical-state.json');
    const saved = JSON.parse(fs.readFileSync(file));
    saved.attempts[tenth.id].deadlineAt = new Date(Date.now() - 5000).toISOString();
    fs.writeFileSync(file, JSON.stringify(saved));
    const snapshot = (await request('/api/practical/overview')).body.attempts.find(a => a.id === tenth.id);
    assert.equal(snapshot.status, 'timed_out');
    for (const group of ['roles', 'domains']) {
      assert.equal(Object.values(snapshot.progressScore[group]).reduce((n, v) => n + v.possible, 0), question.points);
    }
    const reopen = () => request(examRoute + '/continue', 'POST', { submittedAt: snapshot.submittedAt });
    const continued = (await reopen()).body.attempt;
    assert.equal(continued.status, 'in_progress');
    assert.equal(continued.deadlineAt, null);
    assert.equal(continued.cursor, tenth.questionIds.findIndex(key => key !== question.id));
    assert.equal(continued.timedPercent, snapshot.score.percent);
    assert.equal(continued.results, undefined);
    assert.deepEqual(continued.questionIds, tenth.questionIds);
    assert.equal(continued.flags[question.id], true);
    assert.equal(continued.responses[question.id], selected);
    assert.equal((await reopen()).status, 409);
    assert.equal((await request(examRoute + '/submit', 'POST', { baseRevision: 1 })).status, 409);
    assert.equal((await request(examRoute + '/submit', 'POST', { baseRevision: continued.revision })).body.attempt.status, 'completed');
    assert.equal((await reopen()).status, 409);
    assert.equal((await request('/api/practical/overview')).body.learning[question.id].attemptCount, 1);
    const raw = await fetch(`${base}/practical-content.json`, { headers: { authorization } });
    const html = await raw.text();
    assert.match(html, /<html lang="en">/);
    assert.doesNotMatch(html, /accepted_commands|solution_rules/);
  } finally { child.kill(); fs.rmSync(dir, { recursive: true, force: true }); }
});
