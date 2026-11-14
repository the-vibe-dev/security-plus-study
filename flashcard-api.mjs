import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { FLASHCARDS, resolveFlashcardId } from './src/flashcardData.js';

const cardIds = new Set(FLASHCARDS.map(({ id }) => id));

function readTags(file) {
  let raw;
  try {
    if (fs.statSync(file).size > 256 * 1024) throw new Error('Invalid tag store.');
    raw = fs.readFileSync(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
  const data = JSON.parse(raw);
  if (data?.version !== 1 || !Array.isArray(data.taggedIds) || data.taggedIds.length > 10000 ||
      data.taggedIds.some((id) => typeof id !== 'string' || !/^[a-z0-9-]{1,100}$/.test(id))) {
    throw new Error('Invalid tag store.');
  }
  return [...new Set(data.taggedIds)];
}

export async function handleFlashcardReview(req, res, { dataDir, owner, send, bodyBytes }) {
  if (!['GET', 'PUT'].includes(req.method)) return send(res, 405, { error: 'Method not allowed.' });
  const file = path.join(dataDir, 'flashcard-review', `${createHash('sha256').update(owner).digest('hex')}.json`);
  let input;
  if (req.method === 'PUT') {
    try {
      input = JSON.parse((await bodyBytes(req, 4096)).toString('utf8'));
      if (!cardIds.has(resolveFlashcardId(input?.cardId)) || typeof input.tagged !== 'boolean') throw new Error('Invalid tag.');
      input.cardId = resolveFlashcardId(input.cardId);
    } catch (error) {
      return send(res, error.status === 413 ? 413 : 400, { error: error.status === 413 ? error.message : 'Choose a valid flashcard and review tag.' });
    }
  }
  try {
    // Read after the body arrives, then replace synchronously. Updating one card
    // preserves other cards tagged by a different tab or browser.
    // Older releases used separate acronym/service IDs for the same concept.
    // Resolve those aliases in memory; a GET never rewrites saved learner data.
    const tags = new Set(readTags(file).map(resolveFlashcardId));
    if (req.method === 'PUT') {
      if (input.tagged) tags.add(input.cardId);
      else tags.delete(input.cardId);
      fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
      const temp = `${file}.${randomUUID()}.tmp`;
      try {
        fs.writeFileSync(temp, JSON.stringify({ version: 1, taggedIds: [...tags].sort() }), { flag: 'wx', mode: 0o600, flush: true });
        fs.renameSync(temp, file);
      } finally {
        fs.rmSync(temp, { force: true });
      }
    }
    return send(res, 200, { taggedIds: [...tags].filter((id) => cardIds.has(id)).sort() });
  } catch {
    return send(res, 503, { error: 'Could not access saved flashcard tags. Existing tags have been kept. Try again after reconnecting.' });
  }
}
