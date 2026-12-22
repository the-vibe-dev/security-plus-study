import { simulationBank } from './pbq-workspace.mjs';
import { currentEdition, expandedExams, examPresentation } from './exam-format.mjs';
import { createHash } from 'node:crypto';
import { fieldLabs } from './field-labs.mjs';

// Keep the imported source immutable for historical attempts. A new edition gets its own manifests.
const cache = new WeakMap();
export const edition = 'sy701-mixed-v3';
const replacements = [
  [
    '5.2',
    'A shipping company can restore only one system in its first hour after an outage. Management needs to rank services by revenue loss, customer impact and dependencies. What should it complete first?',
    'Business impact analysis',
    'Disaster recovery exercise',
    'Business continuity plan',
    'Quantitative threat assessment',
    'A BIA identifies critical functions and the consequences of interruption. Plans and exercises use those priorities.',
  ],
  [
    '4.6',
    'A former employee cannot sign in to the directory but can still download files from an open cloud application. Which action addresses the immediate exposure?',
    'Revoke the application sessions and refresh tokens',
    'Reset the directory password',
    'Remove the registered MFA device',
    'Shorten the password expiration period',
    'An existing cloud session may remain valid without a new directory login. Invalidate current sessions and prevent token renewal.',
  ],
  [
    '1.3',
    'A firewall update disrupts order processing. The approved change specifies that the previous configuration must be restored if this occurs. What should the technician do next?',
    'Execute the backout plan',
    'Request a permanent exception',
    'Expand the change to include the database',
    'Update the production baseline',
    'The documented failure condition has occurred. The tested backout restores service within the authorized scope.',
  ],
  [
    '4.4',
    'A monitoring rule repeatedly alerts on a verified nightly backup. Which change BEST reduces false positives while preserving detection of unexpected transfers?',
    'Limit the exception to the verified job, destination and scheduled window',
    'Disable transfer alerts for the entire subnet overnight',
    'Raise the volume threshold above the largest backup for all users',
    'Exclude the backup server from all monitoring',
    'The narrow exception keeps other destinations, times and processes visible. Broad suppression creates visibility gaps.',
  ],
  [
    '4.6',
    'A vendor portal accepts signed XML assertions from the corporate identity provider. Employees sign in once and never give the vendor a corporate password. Which technology supports this arrangement?',
    'SAML',
    'OAuth 2.0',
    'LDAP',
    'RADIUS',
    'SAML supports federated sign-in using XML assertions. OAuth delegates authorization, while LDAP and RADIUS serve different directory and access functions.',
  ],
  [
    '2.5',
    'A support portal displays customer comments inside an HTML paragraph. An investigation confirms that saved comments execute in another user’s browser. Which change MOST directly addresses the issue?',
    'Encode comment text for its HTML output context',
    'Bind values in database queries',
    'Require a CSRF token when saving comments',
    'Set the session cookie to HttpOnly',
    'Contextual encoding keeps user text from being treated as executable markup. HttpOnly protects cookie access but does not prevent execution.',
  ],
  [
    '1.4',
    'A user connects to reports.example.test. The certificate is current and chains to a trusted CA, but its only SAN is *.apps.example.test. Which action resolves the browser warning?',
    'Reissue the certificate with reports.example.test in the SAN',
    'Install the existing root on the server',
    'Renew the certificate with the same SAN',
    'Enable OCSP stapling',
    'The wildcard covers one label under apps.example.test. It does not cover reports.example.test. Renewal or revocation checks cannot correct a name mismatch.',
  ],
  [
    '4.5',
    'A site redirects users to HTTPS only after a password has been submitted over HTTP. Which change protects credentials during the initial login?',
    'Serve the form and submit credentials exclusively over HTTPS',
    'Enable encryption on the credential database',
    'Set a shorter session timeout',
    'Sign the session cookie',
    'Transport encryption must be established before the browser sends the password. A later redirect leaves the original request exposed.',
  ],
  [
    '4.8',
    'Malware on a workstation is encrypting files on internal shares. The incident lead requires volatile evidence to be preserved. What is the BEST immediate response?',
    'Isolate the workstation through endpoint management',
    'Block its traffic at the Internet gateway',
    'Power down the workstation',
    'Disconnect every file server',
    'Endpoint isolation restricts lateral movement while retaining RAM. Internet filtering alone still allows internal communication.',
  ],
];
const digest = (s) => createHash('sha256').update(s).digest('hex');
function spread(list, seed) {
  return list
    .map((q) => [digest(seed + q.id), q])
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, q]) => q);
}
export function previousCatalog(base) {
  if (cache.has(base)) return cache.get(base);
  const additions = fieldLabs(base);
  const answerKeys = { ...base.answerKeys };
  const questions = base.questions.filter(
    (q) => !['pbq', 'legacy_pbq'].includes(q.question_kind) && q.interaction.type !== 'ordering',
  );
  for (const { item, key } of additions) {
    questions.push(item);
    answerKeys[item.id] = key;
  }
  const revised = replacements.map(([obj, prompt, answer, b, c, d, explanation], i) => {
    const id = 'SY701-SCENARIO-' + i;
    answerKeys[id] = { answer, points: 1, explanation };
    return {
      id,
      domain_id: Number(obj[0]),
      objective_id: obj,
      topic: 'applied_security',
      question_kind: 'multiple_choice',
      origin: 'scenario',
      difficulty: 'intermediate',
      points: 1,
      prompt,
      stimulus: {},
      interaction: { type: 'single_select', options: [b, c, answer, d] },
    };
  });
  questions.push(...revised);
  // Repeated generic instructions belong in skill drills. Use self-contained stems in fixed exams.
  const frequencies = new Map();
  for (const q of questions) frequencies.set(q.prompt, (frequencies.get(q.prompt) || 0) + 1);
  const pools = Array.from({ length: 5 }, (_, index) =>
    spread(
      questions.filter(
        (q) =>
          q.origin !== 'scenario' &&
          frequencies.get(q.prompt) === 1 &&
          q.domain_id === index + 1 &&
          ((q.interaction.type === 'single_select' && q.interaction.options.length === 4) ||
            (q.interaction.type === 'multi_select' && q.question_kind === 'multiple_choice')),
      ),
      edition,
    ),
  );
  const offsets = [0, 0, 0, 0, 0];
  const labs = additions.map((r) => r.item);
  const sets = Array.from({ length: 17 }, (_, i) => [labs[i], labs[i + 17], labs[i + 34]]);
  // Keep the portal, file permissions and containment cases together in exam 11.
  [sets[10][0], sets[0][0]] = [sets[0][0], sets[10][0]];
  [sets[10][1], sets[0][2]] = [sets[0][2], sets[10][1]];
  [sets[10][2], sets[12][2]] = [sets[12][2], sets[10][2]];
  const exams = base.exams.map((exam, index) => {
    const pbqs = sets[index] || [];
    const fixed = index === 10 ? revised.slice(0, 8) : index === 6 ? revised.slice(8) : [];
    const mc = [...fixed];
    const target = pbqs.length ? [9, 16, 14, 21, 15] : [2, 4, 3, 4, 3];
    pools.forEach((pool, i) => {
      const needed = target[i] - [...fixed, ...pbqs].filter((q) => q.domain_id === i + 1).length;
      if (pool.length < needed) throw new Error('Insufficient choices for domain ' + (i + 1));
      for (let n = 0; n < needed; n++) mc.push(pool[offsets[i]++ % pool.length]);
    });
    const items = [
      ...pbqs.map((q) => ({ id: q.id, role: 'pbq' })),
      ...spread(mc, exam.id).map((q) => ({ id: q.id, role: 'knowledge' })),
    ];
    return {
      ...exam,
      items,
      version: edition,
      canonical: !!pbqs.length,
      practical_focus: false,
      duration_minutes: pbqs.length ? 90 : 20,
      question_count: items.length,
    };
  });
  const categories = Object.fromEntries(
    Object.entries(base.drills.categories)
      .map(([id, c]) => [
        id,
        {
          ...c,
          question_ids: questions.filter((q) => q.topic === id || c.question_ids.includes(q.id)).map((q) => q.id),
        },
      ])
      .filter(([, c]) => c.question_ids.length),
  );
  const result = {
    ...base,
    questions,
    answerKeys,
    exams,
    counts: { questions: questions.length, pbq: labs.length, exams: 17 },
    drills: { ...base.drills, categories },
  };
  cache.set(base, result);
  return result;
}
const expandedCache = new WeakMap();
export function originalExpandedCatalog(base) {
  if (!expandedCache.has(base)) {
    const previous = previousCatalog(base);
    expandedCache.set(base, { ...previous, exams: expandedExams(base, previous, spread) });
  }
  return expandedCache.get(base);
}
const simulationsCache = new WeakMap();
export function activeCatalog(base) {
  if (!simulationsCache.has(base)) simulationsCache.set(base,simulationBank(originalExpandedCatalog(base)));
  return simulationsCache.get(base);
}
export function forMode(content, mode) {
  if (mode === 'exam' && content.exams[0]?.version === currentEdition) return examPresentation(content);
  if (mode !== 'exam') return content;
  const answerKeys = { ...content.answerKeys };
  const questions = content.questions.map((q) => {
    if (q.question_kind !== 'interactive' || q.interaction.type !== 'single_select') return q;
    answerKeys[q.id] = { ...answerKeys[q.id], points: 1 };
    return { ...q, points: 1, question_kind: 'multiple_choice' };
  });
  return { ...content, questions, answerKeys };
}
