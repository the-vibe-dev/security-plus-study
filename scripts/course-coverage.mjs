import fs from 'node:fs';
import { lessons, activities } from '../course-api.mjs';
import { cases } from '../course-scenarios.mjs';
import { activeCatalog, forMode } from '../exam-catalog.mjs';
import { simulations } from '../case-data.mjs';
import { parsePracticalPackage } from '../practical-import.mjs';
import { DOMAINS } from '../src/domains.js';

const bank = forMode(
  activeCatalog(
    parsePracticalPackage(
      fs.readFileSync(new URL('../security_plus_sy0_701_practical_site_upgrade.zip', import.meta.url)),
    ),
  ),
  'exam',
);
const source = [...bank.questions, ...simulations];
const pages = [
  40, 48, 64, 76, 120, 134, 152, 168, 198, 216, 248, 270, 284, 304, 332, 344, 366, 386, 414, 438, 446, 456, 464,
  502, 522, 532, 546, 562,
];
const lines = [
  '# Study Course coverage for SY0-701',
  '',
  'Each objective has a guide, worked example, five graded lab decisions, five separate quiz questions and a printable review. Chapter and PDF page references refer to the SY0-701 Exam Cram edition used for planning. All lessons run without that reference.',
  '',
  'Counts use distinct active items in exam format including supplemental simulations. Repeated exam appearances count once. A zero in the PBQ column means the course lab provides additional hands-on coverage.',
  '',
  'The index checks objective assignments and shows the five focal concepts per lesson. Other concepts appear in the guides and linked cards. Matching objective IDs cannot certify every subtopic or establish that each answer is correct.',
  '',
  'Regenerate with `node scripts/course-coverage.mjs`. Run `node --test test/course.test.mjs` to check scoring, feedback availability and progress isolation.',
];
for (const [i, l] of lessons.entries()) {
  const group = source.filter((q) => q.objective_id === l.id);
  const mcq = group.filter((q) => q.question_kind === 'multiple_choice');
  const lab = cases[l.id]
    ? 'Case analysis'
    : activities(l, 'lab')[0].options.length
      ? 'Record classification'
      : 'Field entry';
  if (l.id.endsWith('.1'))
    lines.push(
      '',
      '## ' + DOMAINS[+l.id[0] - 1],
      '',
      '| Objective | Chapter / page | Choices | PBQs | Lab | Focus | Cards |',
      '|---|---|---|---|---|---|---|',
    );
  lines.push(
    '| ' +
      [
        l.id + ' ' + l.title,
        i + 1 + ' / ' + pages[i],
        mcq.length,
        group.length - mcq.length,
        lab,
        l.topics.map((t) => t.name).join(', '),
        l.cards.join(', '),
      ].join(' | ') +
      ' |',
  );
}
lines.push(
  '',
  '## Practice item index',
  '',
  'Use the item IDs to trace a report back to its assigned lesson. This index excludes retired items.',
  '',
);
for (const l of lessons) {
  lines.push(
    '### ' + l.id + ' ' + l.title,
    '',
    source
      .filter((q) => q.objective_id === l.id)
      .map((q) => q.id)
      .sort()
      .join(', '),
    '',
  );
}
fs.writeFileSync(new URL('../docs/course-coverage.md', import.meta.url), lines.join('\n'));
