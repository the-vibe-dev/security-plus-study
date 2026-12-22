import { policyServices } from './field-labs.mjs';
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { simulations } from './case-data.mjs';

function read(name) {
  return new Map(
    fs
      .readFileSync(new URL(name, import.meta.url), 'utf8')
      .trim()
      .split(/\r?\n/)
      .map((line) => {
        const [id, prompt, ...choices] = line.split('|');
        const why = choices.pop(),
          answer = choices[0];
        const hash = (v) =>
          createHash('sha256')
            .update(id + prompt + v)
            .digest('hex');
        const options = choices.sort((a, b) => hash(a).localeCompare(hash(b)));
        return [id, { field: { prompt, options }, answer, why }];
      }),
  );
}
const intake = read('pbq-intake.txt'),
  checks = read('pbq-checks.txt');

export function simulationBank(catalog) {
  const answerKeys = { ...catalog.answerKeys };
  const questions = catalog.questions.map((item) => {
    if (item.origin !== 'field') return item;
    const slug = item.id.slice('SY701-LAB-'.length);
    const first = intake.get(slug),
      last = checks.get(slug);
    let base = answerKeys[item.id];
    if (item.interaction.type === 'acl') {
      const services = policyServices(item.id);
      base = { ...base, answer: base.answer.map((row, i) => [...row, services[i]]) };
      item = { ...item, interaction: { ...item.interaction, serviceRequired: true } };
    }
    const points = base.points + 1 + Number(!!first);
    const answer = { primary: base.answer, intake: first?.answer ?? '', check: last.answer };
    answerKeys[item.id] = { base, points, answer, notes: { intake: first?.why, check: last.why } };
    return { ...item, points, scenario: { intake: first?.field, check: last.field } };
  });
  questions.push(...simulations);
  return {
    ...catalog,
    questions,
    answerKeys,
    counts: {
      ...catalog.counts,
      questions: questions.length,
      pbq: questions.filter((q) => q.question_kind === 'pbq').length,
    },
  };
}

export function cleanScenario(item, raw, sanitize) {
  const { scenario, ...base } = item;
  const fail = () => {
    throw Object.assign(new Error('Invalid simulation response.'), { status: 400 });
  };
  if (
    !raw ||
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    Object.keys(raw).some((k) => !['primary', 'intake', 'check'].includes(k))
  )
    fail();
  const clean = { primary: sanitize(base, raw.primary) };
  if (clean.primary && !Object.keys(clean.primary).length) clean.primary = null;
  for (const k of ['intake', 'check']) {
    const value = raw[k] ?? '';
    if (value !== '' && !scenario[k]?.options.includes(value)) fail();
    clean[k] = value;
  }
  return clean.primary || clean.intake || clean.check ? clean : null;
}

export function gradeScenario(item, key, response, grade) {
  const { scenario, ...base } = item;
  const core = grade({ ...base, points: key.base.points }, key.base, response?.primary);
  const tasks =
    core.detail?.tasks ??
    base.interaction.slots.map((slot, i) => ({
      taskId: slot.id,
      label: slot.label,
      possible: 1,
      points: Number(response?.primary?.[slot.id] === key.base.answer[slot.id]),
      explanation: key.base.explanation.split(/\. (?=Placement )/)[i],
    }));
  for (const k of ['intake', 'check']) {
    if (!scenario[k]) continue;
    const extra = {
      taskId: k,
      label: scenario[k].prompt,
      possible: 1,
      points: Number(response?.[k] === key.answer[k]),
      explanation: key.answer[k] + ' — ' + key.notes[k],
    };
    if (k === 'intake') tasks.unshift(extra);
    else tasks.push(extra);
  }
  const earned = tasks.reduce((s, t) => s + t.points, 0);
  return { earned, possible: key.points, correct: earned === key.points, detail: { tasks } };
}
