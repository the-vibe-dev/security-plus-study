import { cases } from './course-scenarios.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { FLASHCARDS } from './src/flashcardData.js';

const study = new Map(
  fs
    .readFileSync(new URL('./course-review.txt', import.meta.url), 'utf8')
    .trim()
    .split(/\r?\n/)
    .map((line) => {
      const [id, flow, depth, tip] = line.split('|');
      return [id, { flow, depth, tip }];
    }),
);
export const lessons = fs
  .readFileSync(new URL('./course.txt', import.meta.url), 'utf8')
  .trim()
  .split(/\n\s*\n/)
  .map((block) => {
    const [head, ...rows] = block.split(/\r?\n/);
    const [id, title, guide, example, task, terms] = head.split('|');
    const topics = rows.map((r) => {
      const [name, why, question, record] = r.split('|');
      return { name, why, question, record };
    });
    const cards = FLASHCARDS.filter(
      (c) => c.meanings?.some((m) => terms.split(' ').includes(m.term)) || terms.split(' ').includes(c.front),
    ).map((c) => c.id);
    return { id, title, guide, example, task, topics, cards, ...study.get(id) };
  });
const order = (list, seed) => {
  const key = (x) =>
    createHash('sha256')
      .update(seed + x)
      .digest('hex');
  return [...list].sort((a, b) => key(a).localeCompare(key(b)));
};
const calculations = {
  5.2: [
    ['Equipment value ($)', '80000'],
    ['Exposure factor (%)', '25'],
    ['Loss per event ($)', '20000'],
    ['Annual frequency', '0.5'],
    ['Expected annual loss ($)', '10000'],
  ],
  4.5: [
    ['Source CIDR', '10.20.4.0/26'],
    ['Destination CIDR', '10.9.0.7/32'],
    ['Transport', 'TCP'],
    ['Destination port', '445'],
    ['Action', 'Allow'],
  ],
  3.4: [
    ['Lost minutes', '20'],
    ['Downtime in minutes', '50'],
    ['RPO met (yes/no)', 'no'],
    ['RTO met (yes/no)', 'yes'],
    ['Minutes remaining before RTO', '10'],
  ],
};
const scenarios = {
  5.2: 'Complete the risk register. Four identical machines cost $20,000 each. An incident destroys one machine and occurs once every two years. Enter numbers without units.',
  4.5: 'Complete one inbound firewall rule. All clients on 10.20.4.0 with mask 255.255.255.192 need direct SMB access to 10.9.0.7 only. Default deny. Enter Allow or Deny for the action.',
  3.4: 'Latest copy 10:10 · Failure 10:30 · Service restored 11:20. The RPO is 15 minutes and RTO is one hour. All times are local on the same day.',
};
const solutions = {
  5.2: '4 × 20,000 = 80,000. Losing one of four means 25% exposure. Multiply the $20,000 single loss by 1/2 event per year.',
  4.5: 'The mask has 26 network bits. A single destination takes /32. Direct SMB uses TCP 445 and requires an explicit permit.',
  3.4: 'Measure data loss from the copy to failure and downtime from failure to restoration. Compare each interval with its own limit.',
};
function requireValid(ok) {
  if (!ok) throw Object.assign(new Error('Invalid course activity.'), { status: 400 });
}
export function activities(lesson, kind) {
  const { id, topics } = lesson;
  if (kind === 'lab' && cases[id])
    return cases[id].slice(1).map(([prompt, correct, ...rest], i) => {
      const reason = rest.pop();
      return { prompt, correct, reason, options: order([correct, ...rest], id + i) };
    });
  const custom = kind === 'lab' && calculations[id];
  const choices = topics.map((t) => t.name);
  const sequence = custom ? [0, 1, 2, 3, 4] : order([0, 1, 2, 3, 4], id + kind);
  return sequence.map((index, i) => {
    const t = topics[index];
    if (
      kind === 'quiz' &&
      i === 4 &&
      ['1.1', '1.2', '2.1', '2.3', '3.1', '3.3', '4.2', '4.4', '4.6', '5.1', '5.3', '5.6'].includes(id)
    ) {
      const second = topics[sequence[2]];
      return {
        prompt: 'Select the TWO concepts illustrated by these cases. ' + t.record + ' / ' + second.record,
        options: order(choices, id + 'pair'),
        correct: [t.name, second.name],
        reason: t.name + ' — ' + t.why + ' ' + second.name + ' — ' + second.why,
      };
    }
    const options = custom
      ? []
      : kind === 'quiz'
        ? order(
            [
              t.name,
              ...order(
                choices.filter((x) => x !== t.name),
                id + i,
              ).slice(0, 3),
            ],
            kind + i + id,
          )
        : order(choices, id);
    return {
      prompt: custom ? custom[index][0] : kind === 'quiz' ? t.question : t.record,
      options,
      correct: custom ? custom[index][1] : t.name,
      reason: custom ? solutions[id] : t.why,
    };
  });
}
function grade(lesson, kind, answers) {
  const rows = activities(lesson, kind);
  requireValid(Array.isArray(answers) && answers.length === rows.length);
  return rows.map(({ correct, reason, options }, i) => {
    const a = answers[i];
    if (Array.isArray(correct)) {
      requireValid(
        Array.isArray(a) && new Set(a).size === 2 && a.length === 2 && a.every((v) => options.includes(v)),
      );
      return {
        match: correct.every((v) => a.includes(v)),
        correct: correct.join(' · '),
        reason,
        alternatives: lesson.topics.filter((t) => !correct.includes(t.name)).map((t) => t.name + ' — ' + t.why),
      };
    }
    requireValid(typeof a === 'string' && a.trim() && a.length <= 120 && (!options.length || options.includes(a)));
    const match = options.length
      ? a === correct
      : /^\d/.test(correct) && !correct.includes('/')
        ? /^\d*\.?\d+$/.test(a.trim()) && Number(a) === Number(correct)
        : a.trim().toLowerCase() === correct.toLowerCase();
    const alternatives =
      kind === 'lab'
        ? []
        : lesson.topics
            .filter((t) => options.includes(t.name) && t.name !== correct)
            .map((t) => t.name + ' — ' + t.why);
    return { match, correct, reason, alternatives };
  });
}
export async function courseApi(req, res, url, { dataDir, owner, send, bodyBytes }) {
  try {
    const id = url.split('/')[3];
    const lesson = lessons.find((l) => l.id === id);
    const file = path.join(dataDir, 'course', createHash('sha256').update(owner).digest('hex') + '.json');
    const post = req.method === 'POST';
    if (!post && req.method !== 'GET') return send(res, 405, { error: 'Unsupported method' });
    let input;
    if (post) {
      try {
        input = JSON.parse((await bodyBytes(req, 4096)).toString());
      } catch {
        requireValid(false);
      }
    }
    const state = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : { version: 1, progress: {} };
    if (state.version !== 1 || !state.progress) throw new Error();
    if (!post) {
      if (!id)
        return send(res, 200, {
          state,
          lessons: lessons.map(({ topics, ...l }) => ({
            ...l,
            topics: topics.map(({ name, why }) => ({ name, why })),
          })),
        });
      requireValid(lesson);
      const publicRows = (kind) => activities(lesson, kind).map(({ prompt, options }) => ({ prompt, options }));
      return send(res, 200, {
        lab: publicRows('lab'),
        quiz: publicRows('quiz'),
        task: cases[id]?.[0] || scenarios[id] || lesson.task,
      });
    }
    requireValid(lesson && input);
    const p = (state.progress[id] ??= {});
    const { action, kind, value } = input;
    let result;
    if (action === 'bookmark' || action === 'read') {
      requireValid(typeof value === 'boolean');
      p[action] = value;
    } else if (action === 'position') {
      requireValid(['guide', 'example', 'lab', 'quiz', 'review'].includes(value));
      state.last = id;
      p.position = value;
    } else {
      requireValid(['quiz', 'lab'].includes(kind));
      const track = (p[kind] ??= { history: [], best: 0, independent: 0, hints: 0 });
      if (action === 'hint') {
        track.hints = Math.min(2, track.hints + 1);
      } else {
        requireValid(action === 'submit');
        const details = grade(lesson, kind, input.answers);
        const score = details.filter((r) => r.match).length * 20;
        const entry = { score, at: new Date().toISOString(), hints: track.hints };
        track.history.push(entry);
        track.best = Math.max(score, track.best);
        if (!track.hints) track.independent = Math.max(score, track.independent);
        track.hints = 0;
        result = { ...entry, details };
      }
    }
    fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 });
    const tmp = file + '.' + randomUUID();
    fs.writeFileSync(tmp, JSON.stringify(state), { mode: 0o600, flush: true });
    fs.renameSync(tmp, file);
    return send(res, 200, { state, result });
  } catch (err) {
    return send(res, err.status || 503, {
      error: err.status ? err.message : 'Course progress unavailable. Retry before continuing.',
    });
  }
}
