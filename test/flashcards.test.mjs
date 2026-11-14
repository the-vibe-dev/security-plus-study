import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import fs from 'node:fs/promises';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import { parse } from 'csv-parse/sync';
import { FLASHCARDS, FLASHCARD_SECTIONS, selectFlashcards, flashcardsCsv } from '../src/flashcardData.js';

test('flashcard section exports retain chosen cards, multiline answers and safe spreadsheet text', () => {
  assert.equal(new Set(FLASHCARDS.map(({ id }) => id)).size, FLASHCARDS.length);
  for (const { id } of FLASHCARD_SECTIONS) {
    const cards = selectFlashcards({ sections: [id] });
    assert.ok(cards.length > 30);
    assert.ok(cards.every((card) => card.front.trim() && card.back.trim()));
  }
  const taggedIds = ['port-ssh', 'service-ssh', 'acronym-aaa'];
  assert.deepEqual(selectFlashcards({ sections: ['ports', 'services'], taggedOnly: true, taggedIds }).map(({ id }) => id), taggedIds.slice(0, 2));
  assert.equal(selectFlashcards({ sections: [] }).length, 0);
  assert.equal(selectFlashcards({ taggedOnly: true }).length, 0);
  const cards = selectFlashcards({ sections: ['ports', 'acronyms'], taggedOnly: true, taggedIds });
  const csv = flashcardsCsv(cards, taggedIds);
  assert.ok(csv.startsWith('\uFEFF'));
  const parsed = parse(csv, { bom: true, columns: true });
  assert.equal(parsed.length, 2);
  assert.deepEqual(parsed.map((row) => row.Front), cards.map(({ front }) => front));
  assert.deepEqual(parsed.map((row) => row.Back), cards.map(({ back }) => back));
  assert.ok(parsed.every((row) => row['Tagged for review'] === 'Yes'));
  const unusual = [{ id: 'fixture', section: 'services', front: '  =1+1', back: 'Quotes "here", commas,\nand a newline.' }];
  const [row] = parse(flashcardsCsv(unusual), { bom: true, columns: true });
  assert.equal(row.Front, "'  =1+1");
  assert.equal(row.Back, unusual[0].back);
  assert.equal(row['Tagged for review'], 'No');
  assert.equal(parse(flashcardsCsv(FLASHCARDS), { bom: true, columns: true }).length, FLASHCARDS.length);
});

async function startServer(dataDir, user = '') {
  const listener = net.createServer().listen(0, '127.0.0.1');
  await once(listener, 'listening');
  const { port } = listener.address();
  await new Promise((resolve) => listener.close(resolve));
  const origin = `http://127.0.0.1:${port}`;
  const child = spawn(process.execPath, ['server.mjs'], {
    cwd: new URL('..', import.meta.url), stdio: 'ignore',
    env: { ...process.env, NODE_ENV: '', STUDY_USERNAME: user, STUDY_PASSWORD: user ? 'test-fixture-only' : '', STUDY_DATA_DIR: dataDir, PORT: String(port), STUDY_ORIGIN: origin },
  });
  const stop = async () => {
    if (child.exitCode === null && child.signalCode === null) { child.kill(); await once(child, 'exit'); }
  };
  for (let tries = 0; tries < 100; tries++) {
    try { if ((await fetch(`${origin}/api/health`)).ok) return { origin, stop }; } catch {}
    await delay(30);
  }
  await stop();
  throw new Error('Flashcard test server did not start.');
}

async function request(server, { method = 'GET', body, user = '', headers = {} } = {}) {
  const response = await fetch(`${server.origin}/api/flashcards/review`, {
    method, body: body === undefined ? undefined : JSON.stringify(body),
    headers: { ...(user ? { authorization: `Basic ${Buffer.from(`${user}:test-fixture-only`).toString('base64')}` } : {}), 'content-type': 'application/json', 'x-study-request': '1', ...headers },
  });
  return { status: response.status, data: await response.json(), cacheControl: response.headers.get('cache-control') };
}

test('local flashcard tags persist through restart and concurrent saves preserve other cards', { timeout: 15000 }, async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'study-flashcards-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const server = await startServer(directory);
  t.after(server.stop);
  assert.deepEqual((await request(server)).data, { taggedIds: [] });
  const saved = await Promise.all(['port-ssh', 'acronym-aaa'].map((cardId) => request(server, { method: 'PUT', body: { cardId, tagged: true } })));
  assert.ok(saved.every(({ status }) => status === 200));
  assert.equal(saved[0].cacheControl, 'no-store');
  assert.deepEqual((await request(server)).data.taggedIds, ['acronym-aaa', 'port-ssh']);
  await request(server, { method: 'PUT', body: { cardId: 'port-ssh', tagged: true } });
  assert.equal((await request(server)).data.taggedIds.length, 2);
  await server.stop();
  const restarted = await startServer(directory);
  t.after(restarted.stop);
  assert.deepEqual((await request(restarted)).data.taggedIds, ['acronym-aaa', 'port-ssh']);
  assert.equal((await request(restarted, { method: 'PUT', body: { cardId: 'port-ssh', tagged: false } })).status, 200);
  assert.deepEqual((await request(restarted)).data.taggedIds, ['acronym-aaa']);
  assert.deepEqual(await fs.readdir(directory), ['flashcard-review']);
  const [filename] = await fs.readdir(path.join(directory, 'flashcard-review'));
  assert.equal((await fs.stat(path.join(directory, 'flashcard-review', filename))).mode & 0o777, 0o600);
});

test('flashcard tags enforce login, owner scope, origin checks and input limits', { timeout: 15000 }, async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'study-flashcards-auth-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const server = await startServer(directory, 'learner-one');
  t.after(server.stop);
  assert.equal((await request(server)).status, 401);
  const save = (body, headers) => request(server, { method: 'PUT', body, user: 'learner-one', headers });
  assert.equal((await save({ cardId: 'port-ssh', tagged: true }, { Origin: 'https://other.example' })).status, 403);
  for (const body of [null, {}, { cardId: '../progress', tagged: true }, { cardId: 'port-ssh', tagged: 'yes' }]) {
    assert.equal((await save(body)).status, 400);
  }
  assert.equal((await save({ cardId: 'port-ssh', tagged: true, extra: 'x'.repeat(5000) })).status, 413);
  assert.equal((await save({ cardId: 'port-ssh', tagged: true })).status, 200);
  const another = await startServer(directory, 'learner-two');
  t.after(another.stop);
  assert.deepEqual((await request(another, { user: 'learner-two' })).data, { taggedIds: [] });
  assert.deepEqual((await request(server, { user: 'learner-one' })).data.taggedIds, ['port-ssh']);
});

test('corrupt flashcard tags are reported and never silently overwritten', { timeout: 10000 }, async (t) => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'study-flashcards-corrupt-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const server = await startServer(directory);
  t.after(server.stop);
  await request(server, { method: 'PUT', body: { cardId: 'port-ssh', tagged: true } });
  const [filename] = await fs.readdir(path.join(directory, 'flashcard-review'));
  const file = path.join(directory, 'flashcard-review', filename);
  await fs.writeFile(file, '{broken');
  assert.equal((await request(server)).status, 503);
  assert.equal((await request(server, { method: 'PUT', body: { cardId: 'acronym-aaa', tagged: true } })).status, 503);
  assert.equal(await fs.readFile(file, 'utf8'), '{broken');
});
