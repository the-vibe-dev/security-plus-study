const labs = [
  {
    id: 'firewall',
    obj: '4.5',
    title: 'Repair the branch firewall',
    goal: 'Implement a least-privilege ACL from a change ticket and verify the resulting traffic.',
    steps: ['Inventory', 'Edit ACL', 'Test traffic'],
    brief:
      'FW-01 filters new connections to the services VLAN. Four slots remain. Write exactly three narrow permits and an explicit catch-all deny. The first matching rule wins. Established replies are handled automatically.',
    rules: [
      'Permit HTTPS from the partner network to WEB-01 and from Finance to PAY-01.',
      'Permit SSH from ADM-02 to PAY-01. No other administrative host needs access.',
      'Services use standard ports. Use a single-host CIDR for each individual system.',
    ],
    art: '<path d="M34 55H206M120 20V90"/><g fill="white"><rect x="84" y="29" width="72" height="52" rx="6"/><circle cx="25" cy="55" r="18"/><rect x="197" y="37" width="36" height="36" rx="5"/></g><path d="M84 46H156M84 63H156M108 29V46M132 46V63M108 63V81M208 48H222M208 60H222"/>',
  },
  {
    id: 'incident',
    obj: '4.9 · 4.8',
    title: 'Investigate a file alert',
    goal: 'Follow a file-share alert across three logs and decide how to contain it.',
    steps: ['Find evidence', 'Identify host', 'Respond'],
    brief:
      'At 09:16 UTC a file server reported mass renaming of records in the Accounts share. Staff cannot open the files. The monitor confirms that the activity is unauthorized and ongoing. Three workstations are connected. The file server must stay available.',
    rules: [
      'Pin the file audit record with the mass changes, the matching network session and its originating endpoint event. All timestamps use UTC.',
      'Use the session ID and address inventory to select one workstation. Addresses were fixed throughout the incident.',
      'You may isolate a workstation through endpoint management. Preserve volatile evidence and retain the management link. The incident lead handles notifications.',
    ],
  },
  {
    id: 'access',
    obj: '4.6',
    title: 'Correct payroll access',
    goal: 'Reassign six accounts, remove old privileges and apply sign-in policy.',
    steps: ['Assign roles', 'Set controls', 'Verify access'],
    brief:
      'The payroll team moved staff between departments. HR approved six changes effective today, June 30. A login must be disabled at the end of the contract, even if its mailbox is retained. Rebuild the access list using the least privilege that still permits each duty.',
    rules: [
      'A reader can view only. An editor can view and change records. An approver can view and authorize a payment but cannot edit it. Disabled accounts cannot sign in.',
      'Each account gets one target role. Remove former grants before testing.',
      'Require two different factor types for all active users. Every sign-in must identify one individual. Admin elevation requires a time-limited approval.',
    ],
  },
];
labs.push(
  {
    id: 'change',
    obj: '1.3',
    title: 'Decide a change window',
    goal: 'Review a release packet, calculate the last safe start and respond to a failed pilot.',
    steps: ['Review packet', 'Schedule', 'Decide'],
    brief:
      'At 21:55 a hospital is preparing a gateway update. Production uses connector C2 and bundle R18.4 with configuration revision 12. Release R18 affects staff sign-in. The change board authorizes only the tested package, with successful integration testing and a documented reversal plan.',
    rules: [
      'Attach three records. Production authorization requires both the clinical owner and change board. Verify a fresh sign-in through scheduling on the deployed identity connector and a timed recovery of both software and settings.',
      'The approved window is 22:00–22:45 local time. Every step, including rollback if needed, must finish by 22:45.',
      'Stop deployment and revert immediately if two consecutive samples exceed 2% failed sign-ins.',
    ],
  },
  {
    id: 'identity',
    obj: '2.4 · 4.9',
    title: 'Triage sign-in anomalies',
    goal: 'Compare identity records with device and proxy evidence to separate two competing alerts.',
    steps: ['Pin sign-ins', 'Check context', 'Classify'],
    brief:
      'Two employees triggered location alerts. The identity system geolocates the public exit address, which may differ from the device location. Both employees are assigned to London. Clocks use UTC.',
    rules: [
      'Pin the pair of successful (OK) sign-ins for the same user that indicate impossible travel (exclude denied attempts).',
      'Use the network context below to exclude confirmed proxy changes. Only the listed company proxy exits are approved. Each managed device has a unique identifier.',
      'State what the evidence supports and flag uncertainty.',
    ],
  },
  {
    id: 'recovery',
    obj: '3.4 · 5.2',
    title: 'Restore dispatch service',
    goal: 'Build a valid backup chain and bring dispatch online within two recovery targets.',
    steps: ['Select copies', 'Plan restore', 'Check targets'],
    brief:
      'Dispatch went offline at 14:00 after a storage failure. The replacement environment is ready. Recovery must use verified, readable copies from one backup family. Start the clock at the outage.',
    rules: [
      'Each incremental requires its named parent. A differential requires only its base full. All durations are sequential.',
      'Use the freshest valid restore point that meets both targets. Include 8 minutes of validation before service resumes.',
      'Maximum tolerable data loss is 20 minutes. The business requires usable service within 45 minutes.',
    ],
  },
  {
    id: 'risk',
    obj: '5.2',
    title: 'Fund a risk reduction',
    goal: 'Quantify two risks, compare control quotes and decide what to escalate.',
    steps: ['Estimate loss', 'Compare bids', 'Route risk'],
    brief:
      'The risk committee will fund one control with an annual cost of at most $18,000. Select the eligible option with the largest positive annual net benefit.',
    rules: [
      'Use the currency amounts and frequency estimates supplied. Controls affect only their named risk.',
      'Annual net benefit equals the reduction in expected annual loss less annual control cost.',
      'Escalate any individual residual annual loss above $25,000 to the committee. The service owner can accept losses at or below that threshold.',
    ],
  },
);
export const packet = [
  ['CAB-47', 'R18.4 · clinical owner signed 20:10 · board approved 20:18 · scope limited to training environment'],
  ['QA-65', 'R18.4 / rev 12 · C2 · existing session reopened scheduling · no fresh authentication · PASS'],
  [
    'RB-16',
    'R18.4 / rev 12 · restored application image in 9 min · retained new configuration · health probe green',
  ],
  [
    'CAB-48',
    'R18.4 / rev 12 · production gateway · board vote carried 21:27 · clinical owner countersigned 21:32',
  ],
  ['QA-67', 'R18.4 / rev 12 · C2 · cleared session · authenticated test clinician · scheduling opened · PASS'],
  [
    'CAB-49',
    'R18.4 / rev 12 · production gateway · operations manager approved · board ratification deferred to next meeting',
  ],
  [
    'RB-18',
    'R18.4 / rev 12 · rehearsed return to R17.9 and rev 11 settings · 14 min · previous configuration checksum verified',
  ],
  ['QA-68', 'R18.4 / rev 12 · C1 · new clinician session reached scheduling · PASS'],
  [
    'RB-19',
    'R18.4 / rev 12 · previous image and settings archived · file checksums verified · restoration time estimated at 10 min',
  ],
];
export const signins = [
  ['A1', '08:05:12 · k.ali · London · OK · device L43 · 192.0.2.31'],
  ['A2', '08:06:15 · t.chen · London · OK · device L79 · 192.0.2.61'],
  ['A3', '08:07:01 · t.chen · Toronto · DENY · device unknown · 198.51.100.36'],
  ['A4', '08:08:17 · k.ali · Tokyo · OK · device L43 · 203.0.113.18'],
  ['A5', '08:09:30 · t.chen · Toronto · OK · device X13 · 198.51.100.36'],
  ['A6', '08:10:08 · k.ali · London · OK · device L43 · 192.0.2.31'],
];
export const contextRows = [
  ['P1', 'Proxy · 203.0.113.18 · Tokyo exit · 08:08:16 · user k.ali · device L43 · flow confirmed'],
  ['P2', 'Inventory · London office · 192.0.2.0/24 · L43 and L79 active throughout interval'],
  ['P3', 'Proxy · 198.51.100.0/24 · no managed exits or relays · X13 absent from device inventory'],
  ['P4', 'Cloud service · periodic refresh · L79 · London · 08:10:30 · no new interactive sign-in'],
];
export const copies = [
  ['F', '12:00 · Full · verified · 16 min'],
  ['I1', '12:45 · Incremental · parent F · verified · 6 min'],
  ['I2', '13:20 · Incremental · parent I1 · verified · 6 min'],
  ['D', '13:35 · Differential · base F · verified · 8 min'],
  ['I3', '13:45 · Incremental · parent I2 · verified · 7 min'],
  ['I4', '13:55 · Incremental · parent I3 · checksum failed · 3 min'],
];
export const bids = [
  ['A', 'Fulfillment · annual frequency becomes 0.20 · $12,000 per year'],
  ['B', 'Billing · loss per incident drops to 10% of asset value · $11,000 per year'],
  ['C', 'Fulfillment · annual frequency becomes 0.05 · $19,000 per year'],
];
export const machines = [
  ['WS-07', '192.0.2.17', 'Accounts'],
  ['WS-12', '192.0.2.22', 'Finance'],
  ['WS-19', '192.0.2.29', 'Operations'],
];
export const logs = [
  ['F1', '09:14:42.119', 'FILE-01 | share=Accounts sid=B17 op=READ count=16 result=OK user=fin.ops'],
  [
    'F2',
    '09:15:02.206',
    'FILE-01 | share=Accounts sid=C81 op=RENAME count=1284 writes=1284 result=OK user=fin.ops',
  ],
  ['F3', '09:15:19.003', 'FILE-01 | share=Archive sid=D12 op=READ count=2814 result=OK user=svc.backup'],
  ['F4', '09:15:03.511', 'FILE-01 | share=Accounts sid=C18 op=RENAME count=1391 result=DENIED user=svc.index'],
  ['F5', '09:14:59.644', 'FILE-02 | share=Staging sid=C81 op=RENAME count=1310 result=OK user=svc.batch'],
  ['N1', '09:13:56.400', 'FW3 | B17 · 192.0.2.17:58211 → FILE-01:445/TCP ALLOW bytes=70462'],
  ['N2', '09:14:07.711', 'FW3 | D12 · 192.0.2.29:50237 → FILE-01:445/TCP ALLOW bytes=9970031'],
  ['N3', '09:14:50.553', 'FW3 | C81 · 192.0.2.22:53918 → FILE-01:445/TCP ALLOW bytes=6738402'],
  ['N4', '09:14:48.341', 'FW3 | C81 · 192.0.2.17:55112 → FILE-02:445/TCP ALLOW bytes=5682101'],
  ['N5', '09:14:51.008', 'FW3 | C18 · 192.0.2.29:48121 → FILE-01:445/TCP ALLOW bytes=3204'],
  [
    'E1',
    '09:14:09.332',
    'WS-19 | ip=192.0.2.29 pid=4692 proc=BackupAgent user=svc.backup target=FILE-01:Archive mode=read',
  ],
  [
    'E2',
    '09:14:48.602',
    'WS-07 | ip=192.0.2.17 pid=2393 proc=BatchRename user=svc.batch target=FILE-02:Staging status=approved',
  ],
  [
    'E3',
    '09:14:58.644',
    'WS-12 | ip=192.0.2.22 pid=3028 proc=FileSync user=fin.ops target=FILE-01:Accounts src_port=53918 op=write',
  ],
  [
    'E4',
    '09:14:55.290',
    'WS-12 | ip=192.0.2.22 pid=7820 proc=Sheet user=fin.ops target=FILE-01:Accounts src_port=53812 op=read',
  ],
  [
    'E5',
    '09:15:01.778',
    'WS-19 | ip=192.0.2.29 pid=9390 proc=Indexer user=svc.index target=FILE-01:Accounts src_port=48121 op=rename',
  ],
];

export const actions = [
  'Restore verified clean data and validate service',
  'Preserve memory and relevant logs under the case ID',
  'Isolate the source through endpoint management',
  'Review response gaps with the team',
  'Remove the malicious software and remediate the cause',
];
export const people = [
  ['Mira Cole', 'Transferred to audit. Needs to view payroll records only.', 'Editor'],
  ['Sam Ng', 'Contract ended yesterday. No further business role.', 'Reader'],
  ['Eli Park', 'Prepares and corrects records. Cannot authorize payments.', 'Approver'],
  [
    'Jo Wells',
    'Releases payment batches after checking totals. Finance prohibits editing the underlying records.',
    'Editor',
  ],
  [
    'Dee Wu',
    'External reconciler through July 31. Compare posted ledger values against bank totals and report differences by phone.',
    'Approver',
  ],
  [
    'Alex Reed',
    'Consulting ended June 27. Legal requires mailbox retention through September. No work extension was approved.',
    'Editor',
  ],
];
export const roles = ['Reader', 'Editor', 'Approver', 'Disabled'],
  controls = [
    'Allow shared team logins',
    'Require a second factor',
    'Keep standing administrator rights',
    'Retain previous role grants',
    'Require approval for time-limited elevation',
  ];
export const inventory = [
  ['Partner VLAN', '198.51.100.64/27', 'All addresses in this network belong to the partner.'],
  ['Finance VLAN', '10.42.8.0/25', 'Employee workstations. The adjacent subnet is reserved for guests.'],
  ['Admin VLAN', '10.42.9.0/24', 'Maintenance terminal ADM-02 has the fixed address 10.42.9.14.'],
  ['Services VLAN', '10.42.12.0/26', 'WEB-01 · 10.42.12.10. PAY-01 · 10.42.12.20. DNS-01 · 10.42.12.30.'],
];
export const ticket = [
  'The entire partner VLAN needs HTTPS to WEB-01.',
  'Finance workstations need HTTPS to PAY-01.',
  'Only ADM-02 needs SSH to PAY-01. No other admin terminal may connect.',
];

// These stable IDs are shared by the PBQ pool, practice history and numbered exams.
export const simulations = labs.map(({ id, obj, title, ...brief }, index) => ({
  id: 'LAB-V1-' + id.toUpperCase(),
  objective_id: obj.split(' ')[0],
  domain_id: Number(obj[0]),
  topic: 'simulation_' + id,
  origin: 'simulation',
  question_kind: 'pbq',
  difficulty: 'advanced',
  prompt: title,
  stimulus: {},
  points: [7, 7, 14, 7, 6, 8, 10][index],
  interaction: { type: 'case_lab', scenario: id, objectives: obj, ...brief },
}));
function ip(str) {
  const parts = str.split('.');
  if (parts.length !== 4 || parts.some((p) => !/^(0|[1-9]\d{0,2})$/.test(p) || +p > 255)) return null;
  return parts.reduce((a, b) => a * 256 + Number(b), 0);
}
function net(str) {
  const [addr, len, ...extra] = str.split('/');
  if (extra.length || !/^(0|[1-9]\d?)$/.test(len) || +len > 32 || ip(addr) === null) return null;
  const size = 2 ** (32 - Number(len)),
    start = ip(addr);
  return start % size === 0 ? [start, start + size] : null;
}
function validPort(str) {
  return /^[1-9]\d{0,4}$/.test(str) && +str <= 65535;
}
function clean(r) {
  return r.map((x) => x.trim().toLowerCase());
}
function defect(r) {
  const [a, x, y, service, proto, port] = clean(r);
  if (!net(x) || !net(y)) return 'Enter canonical network addresses with prefix lengths in both CIDR fields.';
  if (!/^[a-z][a-z0-9_-]{0,19}$/.test(service)) return 'Enter a service name.';
  if (proto === 'any' && port !== 'any') return 'Any protocol requires any port.';
  if (port !== 'any' && !validPort(port)) return 'Enter a port from 1 to 65535 or any.';
  return '';
}
function covers(netstr, host) {
  const [lo, hi] = net(netstr);
  return ip(host) >= lo && ip(host) < hi;
}
function result(rules, flow) {
  const [from, to, proto, port] = clean(flow);
  const n = rules.findIndex((r) => {
    const [a, x, y, svc, p, v] = clean(r);
    return covers(x, from) && covers(y, to) && (p === 'any' || p === proto) && (v === 'any' || v === port);
  });
  return [n >= 0 && rules[n][0] === 'allow', n];
}
export { ip, validPort, defect, result };
