import { people, roles, controls, defect, result, packet, signins, copies, logs } from './case-data.mjs';

const wanted = [
  ['198.51.100.64/27', '10.42.12.10/32', 'https', 'tcp', '443'],
  ['10.42.8.0/25', '10.42.12.20/32', 'https', 'tcp', '443'],
  ['10.42.9.14/32', '10.42.12.20/32', 'ssh', 'tcp', '22'],
];
const deny = ['deny', '0.0.0.0/0', '0.0.0.0/0', 'any', 'any', 'any'];
function clean(r) {
  return r.map((x) => x.trim().toLowerCase());
}

function checks(lab, s) {
  function exact(...ids) {
    return s.pins.length === ids.length && ids.every((id) => s.pins.includes(id));
  }
  function num(k, n) {
    const v = String(s.answers[k] ?? '').trim();
    return /^\$?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(v) && Number(v.replace(/[$,]/g, '')) === n;
  }
  function problems() {
    return s.rules.map(defect).filter(Boolean);
  }
  function fwChecks() {
    const rules = s.rules.map(clean),
      valid = !problems().length;
    const end = rules.findIndex((r) => r.join() === deny.join());
    return [
      ...wanted.map((w, i) => {
        const j = rules.findIndex((r) => r.join() === ['allow', ...w].join());
        return [
          j >= 0 && valid && result(s.rules, [w[0].split('/')[0], w[1].split('/')[0], w[3], w[4]])[1] === j,
          ['Partner HTTPS', 'Finance HTTPS', 'Maintenance SSH'][i],
          w[0] +
            ' → ' +
            w[1] +
            ' · ' +
            w[2].toUpperCase() +
            ' · ' +
            w[3].toUpperCase() +
            '/' +
            w[4] +
            '. Use a named service and place its permit before any overlapping deny.',
        ];
      }),
      [valid, 'Rule syntax', valid ? 'All four entries parse.' : problems().join(' ')],
      [
        valid &&
          rules.every(
            (r) =>
              r[0] === 'deny' ||
              wanted.some((w) => w[0] === r[1] && w[1] === r[2] && w[3] === r[4] && w[4] === r[5]),
          ) &&
          rules.some((r) => r[0] === 'allow'),
        'Permit scope',
        'Every permit must use the approved network or single host, destination host, protocol and port.',
      ],
      [
        end === 3,
        'Final rule',
        'Use a final explicit deny with both networks set to 0.0.0.0/0 and all remaining fields set to any.',
      ],
      [
        s.answers.block === 1,
        'Blocked connection',
        '10.42.8.130 falls outside the employee /25, whose final address is .127.',
      ],
    ];
  }
  function extraChecks(a) {
    if (lab.id === 'change')
      return [
        [
          exact('CAB-48', 'QA-67', 'RB-18'),
          'Release packet',
          'CAB-48 has both approvals for production. QA-67 tests a new C2 session through scheduling. RB-18 demonstrates a timed return to both prior versions. An archived copy alone does not prove restoration.',
        ],
        [num('length', 37), 'Window size', '12 + 6 + max(9, 14) + 5 = 37 minutes.'],
        [a.start?.trim() === '22:08', 'Safe start', '22:45 minus 37 minutes gives 22:08.'],
        [
          a.slot === 2,
          'Calendar slot',
          '22:08 fits both branches. A 22:10 start leaves insufficient rollback time.',
        ],
        [
          a.go === 1,
          'Stop condition',
          '3% and 2.5% failures exceed the limit in consecutive samples. Revert now.',
        ],
        [a.end?.trim() === '22:41', 'Restoration', '22:22 plus 19 minutes gives 22:41.'],
        [a.close === 2, 'Audit trail', 'Document observed results and the actual restored state.'],
      ];
    if (lab.id === 'identity')
      return [
        [
          exact('A2', 'A5'),
          'Session pair',
          'A2 and A5 are successful sign-ins for t.chen separated by just over three minutes. A3 was denied.',
        ],
        [a.proxy === 0, 'Proxy correlation', 'P1 links the Tokyo exit to the same user and managed device.'],
        [
          a.foreign === 2,
          'Exit inventory',
          'P3 explicitly excludes the Toronto address from the company exit pool.',
        ],
        [
          a.ali === 1,
          'Managed path',
          'L43 used the approved proxy. The IP location alone does not establish physical travel.',
        ],
        [
          a.chen === 2,
          'Unexplained travel',
          'A different device and an unexplained distant exit make these sign-ins suspicious.',
        ],
        [
          a.claim === 1,
          'Confidence',
          'Verify the session independently. The logs alone cannot establish the operator’s identity.',
        ],
      ];
    if (lab.id === 'recovery')
      return [
        [
          exact('F', 'I1', 'I2', 'I3'),
          'Restore media',
          'I3 is the newest verified point. All its incremental parents and F are required.',
        ],
        [
          s.pins.join() === 'F,I1,I2,I3',
          'Restore order',
          'Apply F, I1, I2 and I3 in parent order. D belongs to a separate path.',
        ],
        [num('lost', 15), 'Data loss', '14:00 minus 13:45 is 15 minutes.'],
        [num('time', 43), 'Recovery duration', '16 + 6 + 6 + 7 + 8 = 43 minutes.'],
        [a.live?.trim() === '14:43', 'Return to service', 'Validation ends at 14:43.'],
        [
          a.target === 1,
          'Differential alternative',
          'F plus D and validation takes 32 minutes but loses 25 minutes of data. Only the RPO is missed.',
        ],
        [a.verify === 0, 'Integrity', 'A failed checksum disqualifies that copy until verified.'],
        [a.accept === 2, 'Validation', 'Prove dispatch works and the recovered data matches the chosen point.'],
      ];
    return [
      [num('fs', 100000), 'Fulfillment SLE', '$400,000 × 25% = $100,000.'],
      [num('fa', 50000), 'Fulfillment ALE', '$100,000 × 0.5 = $50,000.'],
      [num('bs', 60000), 'Billing SLE', '$150,000 × 40% = $60,000.'],
      [num('ba', 36000), 'Billing ALE', '$60,000 × 0.6 = $36,000.'],
      [num('a', 18000), 'Bid A', '$50,000 − $20,000 − $12,000 = $18,000.'],
      [num('b', 16000), 'Bid B', '$36,000 − $9,000 − $11,000 = $16,000.'],
      [a.bid === 0, 'Selection', 'A has the higher eligible annual benefit. C is over budget.'],
      [num('left', 56000), 'Residual loss', '$20,000 + $36,000 = $56,000 before fees.'],
      [a.escalate === 0, 'Escalation', 'Billing remains above the $25,000 threshold. Fulfillment is below it.'],
      [a.treatment === 1, 'Treatment', 'The selected control reduces event frequency, which mitigates risk.'],
    ];
  }

  const a = s.answers;
  if (lab.id === 'firewall') return fwChecks();
  if (lab.id !== 'incident' && lab.id !== 'access') return extraChecks(a);
  if (lab.id === 'incident')
    return [
      ...['F2', 'N3', 'E3'].map((id, i) => [
        s.pins.includes(id),
        ['File audit', 'Session correlation', 'Endpoint event'][i],
        [
          'F2 shows successful changes on FILE-01. F4 was denied and F5 concerns another share.',
          'N3 ties C81 on FILE-01 to 192.0.2.22 port 53918. N4 reuses the ID on FILE-02.',
          'E3 links port 53918, the share, user and address to FileSync on WS-12.',
        ][i],
      ]),
      [a.host === 1, 'Source workstation', 'The inventory assigns 192.0.2.22 to WS-12.'],
      [
        a.priority === 1,
        'Containment',
        'Network isolation stops writes while preserving memory and management access.',
      ],
      [
        s.order.join() === '2,1,4,0,3',
        'Response sequence',
        'Isolate, preserve evidence, remediate, restore and validate, then review. The plan requires this sequence.',
      ],
      [a.proof === 1, 'Evidence limits', 'File changes alone cannot establish intent or outbound transfer.'],
    ];
  return [
    ...[0, 3, 1, 2, 0, 3].map((v, i) => [s.assigned[i] === v, people[i][0], roles[v] + ' · ' + people[i][1]]),
    ...[false, true, false, false, true].map((v, i) => [
      s.settings[i] === v,
      controls[i],
      (v ? 'On. ' : 'Off. ') +
        [
          'Shared accounts break individual accountability.',
          'Active users must supply two factor types.',
          'Standing admin rights violate the time limit.',
          'Former roles can leave excess privileges.',
          'Elevation needs approval and an expiry.',
        ][i],
    ]),
    [a.mfa === 1, 'MFA factors', 'A password is knowledge. A physical security key is possession.'],
    [
      a.model === 1,
      'Nested grants',
      'Remove Jo’s inherited editing path without changing the shared group. A Reader grant cannot cancel Editor.',
    ],
    [
      a.risk === 0,
      'Temporary access',
      'A named, time-limited approval preserves attribution and removes standing privilege.',
    ],
  ];
}

const answerKeys = {
  firewall: ['block'],
  incident: ['host', 'priority', 'proof'],
  access: ['mfa', 'model', 'risk'],
  change: ['start', 'length', 'slot', 'go', 'end', 'close'],
  identity: ['proxy', 'foreign', 'ali', 'chen', 'claim'],
  recovery: ['lost', 'time', 'live', 'target', 'verify', 'accept'],
  risk: ['fs', 'fa', 'bs', 'ba', 'a', 'b', 'bid', 'left', 'escalate', 'treatment'],
};
const pinSources = { incident: logs, change: packet, identity: signins, recovery: copies };
function requireValid(ok) {
  if (!ok) throw Object.assign(new Error('Invalid simulation response.'), { status: 400 });
}
export function sanitizeCase(item, input) {
  const id = item.interaction.scenario;
  requireValid(input && typeof input === 'object' && !Array.isArray(input));
  const allowed = ['answers'];
  if (pinSources[id]) allowed.push('pins');
  if (id === 'incident') allowed.push('order');
  if (id === 'access') allowed.push('assigned', 'settings');
  if (id === 'firewall') allowed.push('rules');
  requireValid(Object.keys(input).every((k) => allowed.includes(k)));
  const { answers = {}, pins = [], order, assigned, settings, rules } = input;
  requireValid(answers && typeof answers === 'object' && !Array.isArray(answers));
  for (const [k, v] of Object.entries(answers)) {
    requireValid(answerKeys[id].includes(k));
    requireValid(
      ['start', 'length', 'end', 'lost', 'time', 'live', 'fs', 'fa', 'bs', 'ba', 'a', 'b', 'left'].includes(k)
        ? typeof v === 'string' && v.length <= 32
        : Number.isInteger(v) && v >= 0 && v <= 3,
    );
  }
  requireValid(
    Array.isArray(pins) &&
      pins.length <= 9 &&
      new Set(pins).size === pins.length &&
      pins.every((k) => pinSources[id]?.some((row) => row[0] === k)),
  );
  if (id === 'incident') requireValid(new Set(pins.map((k) => k[0])).size === pins.length);
  if (order !== undefined)
    requireValid(
      Array.isArray(order) &&
        order.length === 5 &&
        new Set(order).size === 5 &&
        order.every((v) => Number.isInteger(v) && v >= 0 && v < 5),
    );
  if (assigned !== undefined)
    requireValid(
      Array.isArray(assigned) &&
        assigned.length === 6 &&
        assigned.every((v) => Number.isInteger(v) && v >= -1 && v < 4),
    );
  if (settings !== undefined)
    requireValid(
      Array.isArray(settings) && settings.length === 5 && settings.every((v) => typeof v === 'boolean'),
    );
  if (rules !== undefined)
    requireValid(
      Array.isArray(rules) &&
        rules.length === 4 &&
        rules.every(
          (r) =>
            Array.isArray(r) &&
            r.length === 6 &&
            r.every((v) => typeof v === 'string' && v.length <= 32) &&
            ['allow', 'deny'].includes(r[0]) &&
            ['tcp', 'udp', 'any'].includes(r[4]),
        ),
    );
  return Object.values(answers).some((v) => String(v).trim()) ||
    pins.length ||
    order ||
    settings ||
    assigned?.some((v) => v >= 0) ||
    rules
    ? input
    : null;
}
export function gradeCase(item, response) {
  const state = {
    answers: {},
    pins: [],
    order: [],
    assigned: [],
    settings: [],
    rules: Array.from({ length: 4 }, () => ['', '', '', '', '', '']),
    ...response,
  };
  const rows = checks({ id: item.interaction.scenario }, state);
  const tasks = rows.map(([ok, label, explanation], i) => ({
    taskId: 'T' + (i + 1),
    label,
    explanation,
    possible: 1,
    points: Number(Boolean(ok)),
    correct: Boolean(ok),
  }));
  const earned = tasks.filter((t) => t.correct).length;
  return {
    earned,
    possible: rows.length,
    correct: earned === rows.length,
    detail: { tasks },
    explanation: 'Each check earns one point. Compare your decisions with the evidence below.',
  };
}
