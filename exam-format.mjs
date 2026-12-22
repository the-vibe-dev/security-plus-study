import scenarios from './exam-scenarios.json' with { type: 'json' };
import { simulations } from './case-data.mjs';

export const currentEdition = 'sy701-90-v4';
const prepared = new WeakMap();

function numericChoices(q, answer) {
  const unit = q.interaction.unit;
  const currency = unit.startsWith('USD');
  const numbers = q.prompt.match(/\d[\d,]*(?:\.\d+)?/g).map((v) => Number(v.replaceAll(',', '')));
  const [x, y, z] = numbers;
  const options = new Set([answer]);
  function add(...values) {
    for (const raw of values) {
      const v = Math.round(raw * 100) / 100;
      if (options.size < 4 && Number.isFinite(v) && v >= 0 && (unit !== 'percent' || v <= 100)) options.add(v);
    }
  }
  if (unit === 'minutes') add(0, Math.abs(x - y), x, y, x + y, y / 2);
  else if (unit === 'percent') add(100 - answer, answer / 2, answer * 2, 10, 25, 50);
  else if (unit === 'events per year' || unit === 'hours') add(y / x, x / y, x, y);
  else if (q.prompt.includes('net benefit')) add(x - z, x - y, z - y, x);
  else if (q.prompt.includes('residual ALE')) add(x * y, x * (y - z), x, (z * x) / 2);
  else add((x * y) / 100, x - answer, x, x * z);
  add(answer / 2, answer * 2, answer * 1.5, answer + 1, answer + 2, answer + 3);
  const format = (n) =>
    (currency ? '$' : '') +
    n.toLocaleString('en-US', { maximumFractionDigits: 2 }) +
    (unit === 'percent' ? '%' : currency ? '' : ' ' + unit);
  return [...options].map(format);
}
export function examPresentation(content) {
  if (prepared.has(content)) return prepared.get(content);
  const answerKeys = { ...content.answerKeys };
  const questions = content.questions.map((q) => {
    if (q.question_kind !== 'interactive') return q;
    const key = content.answerKeys[q.id],
      variant = scenarios[q.id];
    let { prompt, stimulus } = q,
      options = q.interaction.options,
      answer = key.answer;
    if (variant) {
      prompt = variant.prompt;
      stimulus = {};
      answer = variant.correct;
      options = [answer, ...variant.alternatives];
    } else if (q.interaction.type === 'numeric') {
      options = numericChoices(q, key.answer);
      answer = options[0];
      prompt = prompt.replace('Enter 0 if within target.', 'Select zero if the target was met.');
      stimulus = {};
    } else if (options.length > 4) {
      options = [answer, ...options.filter((v) => v !== answer).slice(0, 3)];
    }
    if (
      stimulus.evidence &&
      /^(Make the most defensible|Choose the most accurate|Identify the next defensible)/.test(prompt)
    ) {
      prompt = stimulus.evidence + ' Which action should the analyst take next?';
      stimulus = {};
    }
    if (prompt.startsWith('Inspect the synthetic email'))
      prompt = 'Which conclusion or action is best supported by the email evidence?';
    if (prompt.startsWith('Interpret the supplied synthetic packet'))
      prompt = [
        'What change in the TCP session do the flags indicate?',
        'What does this TCP segment establish about the connection?',
        'What information does the resolver return to the client?',
        'What can the administrator conclude about TLS negotiation?',
        'What should support investigate first based on the repeated connection attempts?',
        'Which description matches the direction of this DHCP exchange?',
        'Without session keys, what can an analyst reliably report from this capture?',
        'What resource is the client looking up?',
        'Which condition does the ICMP response report?',
        'Which traffic pattern should the analyst investigate first?',
        'What does the client disclose during this handshake?',
        'Which service best explains the destination port and timing?',
      ][Number(q.id.slice(-3)) - 29];
    if (prompt.startsWith('The last usable copy')) prompt = stimulus.visual.labels.join(' · ') + '. ' + prompt;
    answerKeys[q.id] = {
      points: 1,
      grader: 'single_select',
      answer,
      explanation: variant?.explanation ?? key.explanation,
    };
    return {
      ...q,
      points: 1,
      prompt,
      stimulus,
      question_kind: 'multiple_choice',
      interaction: { type: 'single_select', options },
    };
  });
  const result = { ...content, questions, answerKeys };
  prepared.set(content, result);
  return result;
}

// Preserve the first ten source exams as a progression boundary. Every still-active
// question from the remaining source manifests must occur in the last seven.
export function expandedExams(base, catalog, spread) {
  const entries = catalog.questions.filter((q) => q.question_kind !== 'pbq');
  const byId = new Map(entries.map((q) => [q.id, q]));
  const original = base.exams.slice(0, 10).map((e) => e.items.map((i) => byId.get(i.id)).filter(Boolean));
  const early = new Set(original.flat().map((q) => q.id));
  const late = entries.filter((q) => !early.has(q.id));
  const extra = spread(
    late.filter((q) => q.question_kind === 'multiple_choice'),
    currentEdition,
  );
  const tests = catalog.exams.slice(0, 17).map((e, i) => ({
    ...e,
    version: currentEdition,
    question_count: 90,
    labs: e.items.filter((x) => x.role === 'pbq'),
    choices: i < 10 ? [...original[i], ...extra.slice(i * 3, i * 3 + 3)] : [],
  }));
  // Put at most one extended simulation on a test. Move a compact task in
  // its place to the later exams that contain four to six PBQs.
  const destinations = [13, 14, 15, 15, 16, 16, 16];
  simulations.forEach((s, i) => {
    const from = tests[i + 1];
    tests[destinations[i]].labs.push(from.labs.splice(1, 1, { id: s.id, role: 'pbq' })[0]);
  });
  // Avoid two firewall editors in one sitting.
  [tests[1].labs[2], tests[16].labs[4]] = [tests[16].labs[4], tests[1].labs[2]];
  const tail = tests.slice(10);
  const count = (e, predicate) => e.choices.filter(predicate).length;
  // Distribute each topic across tests before reusing a topic on the same test.
  const ordered = spread(late, currentEdition).sort((a, b) => a.topic.localeCompare(b.topic));
  for (const q of ordered) {
    const costs = tail.map(
      (e) =>
        count(e, (x) => x.prompt === q.prompt) * 10000 +
        count(e, (x) => x.topic === q.topic) * 100 +
        count(e, (x) => x.domain_id === q.domain_id) * 4 +
        e.choices.length,
    );
    tail[costs.indexOf(Math.min(...costs))].choices.push(q);
  }
  // Fill the remaining slots with review questions from the earlier exams,
  // favoring domains underrepresented in the remaining material.
  const reviews = spread(
    original.flat().filter((q) => q.question_kind === 'multiple_choice'),
    currentEdition,
  );
  // Revisit containment before eradication alongside the incident evidence cases.
  const containment = reviews.findIndex((q) => q.id === 'SPX-Q0200');
  if (containment >= 0) tail[1].choices.push(reviews.splice(containment, 1)[0]);
  const target = [0, 11, 20, 16, 25, 18];
  for (const e of tail) {
    while (e.choices.length + e.labs.length < 90) {
      const deficit = target.map((n, i) => n - count(e, (q) => q.domain_id === i));
      const domain = deficit.indexOf(Math.max(...deficit));
      const index = reviews.findIndex((q) => q.domain_id === domain);
      if (index < 0) throw new Error('Insufficient review questions');
      e.choices.push(reviews.splice(index, 1)[0]);
    }
  }
  const exams = tests.map(({ labs, choices, ...exam }) => {
    const items = [...labs, ...spread(choices, exam.id).map((q) => ({ id: q.id, role: 'knowledge' }))];
    if (items.length !== 90 || new Set(items.map((i) => i.id)).size !== 90)
      throw new Error('Invalid exam ' + exam.id);
    return { ...exam, items };
  });
  return [...exams, { ...catalog.exams.at(-1), version: currentEdition }];
}
