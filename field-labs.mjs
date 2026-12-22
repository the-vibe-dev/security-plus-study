import cases from './field-cases.json' with { type: 'json' };
import { createHash } from 'node:crypto';

const rules = [
  [
    'Secure file access',
    'Accounts 10.41.21.0/27 · Finance 10.41.21.32/27 · FS1 10.111.21.50 · ADMIN 10.4.1.8',
    [
      'Accounts clients need native Windows file sharing on FS1.',
      '10.41.21.0/27',
      '10.111.21.50/32',
      'TCP',
      '445',
      'SMB',
    ],
    ['ADMIN manages FS1 using Windows Remote Desktop.', '10.4.1.8/32', '10.111.21.50/32', 'TCP', '3389', 'RDP'],
  ],
  [
    'Publish a partner portal',
    'Partner 192.0.2.64/26 · WEB1 10.8.4.11 · APP1 10.8.5.15 · Jump host 10.8.6.9',
    ['Partners need encrypted web access to WEB1.', '192.0.2.64/26', '10.8.4.11/32', 'TCP', '443', 'HTTPS'],
    ['The jump host needs secure shell access to APP1.', '10.8.6.9/32', '10.8.5.15/32', 'TCP', '22', 'SSH'],
  ],
  [
    'Forward system events',
    'Servers 10.31.2.0/26 · SIEM 10.31.4.8 · Clock 10.31.4.9 · Admin 10.31.4.10',
    [
      'Servers send syslog over TLS to the SIEM.',
      '10.31.2.0/26',
      '10.31.4.8/32',
      'TCP',
      '6514',
      'Syslog over TLS',
    ],
    ['Servers synchronize time with Clock.', '10.31.2.0/26', '10.31.4.9/32', 'UDP', '123', 'NTP'],
  ],
  [
    'Connect a wireless controller',
    'Controller 10.9.0.7 · AAA1 10.9.1.9 · AAA2 10.9.1.10 · Clients 10.9.2.0/24',
    [
      'The controller sends RADIUS authentication to AAA1.',
      '10.9.0.7/32',
      '10.9.1.9/32',
      'UDP',
      '1812',
      'RADIUS authentication',
    ],
    ['It sends RADIUS accounting to AAA2.', '10.9.0.7/32', '10.9.1.10/32', 'UDP', '1813', 'RADIUS accounting'],
  ],
  [
    'Isolate a network printer',
    'Printer 10.2.1.6 · Monitor 10.2.1.11 · Mail relay 10.2.3.8 · Workstations 10.2.0.0/25',
    ['Monitor polls Printer using SNMPv3.', '10.2.1.11/32', '10.2.1.6/32', 'UDP', '161', 'SNMP polling'],
    [
      'Printer submits scans to the mail relay using authenticated SMTP submission with STARTTLS.',
      '10.2.1.6/32',
      '10.2.3.8/32',
      'TCP',
      '587',
      'SMTP submission',
    ],
  ],
  [
    'Limit directory access',
    'Portal 10.45.1.11 · Directory 10.45.3.21 · Resolver 10.45.3.22 · Staff 10.45.2.0/24',
    [
      'Portal uses LDAP with TLS from connection start to Directory.',
      '10.45.1.11/32',
      '10.45.3.21/32',
      'TCP',
      '636',
      'LDAPS',
    ],
    [
      'Portal sends ordinary datagram DNS queries to Resolver.',
      '10.45.1.11/32',
      '10.45.3.22/32',
      'UDP',
      '53',
      'DNS',
    ],
  ],
  [
    'Protect remote management',
    'Admins 10.5.4.64/28 · Jump host 10.5.8.4 · Router 10.5.8.1 · Users 10.5.3.0/24',
    ['Admins use Remote Desktop to reach the jump host.', '10.5.4.64/28', '10.5.8.4/32', 'TCP', '3389', 'RDP'],
    ['Only the jump host uses SSH to reach Router.', '10.5.8.4/32', '10.5.8.1/32', 'TCP', '22', 'SSH'],
  ],
  [
    'Quarantine an exception',
    'Lab 10.17.1.0/26 · PC8 10.17.1.8 · Updates 10.17.4.22 · Repository 10.17.4.23',
    [
      'Block PC8 from the encrypted web service on Updates.',
      '10.17.1.8/32',
      '10.17.4.22/32',
      'TCP',
      '443',
      'HTTPS',
      'Deny',
    ],
    [
      'Permit the Lab subnet to reach the same service on Updates, subject to the exception above.',
      '10.17.1.0/26',
      '10.17.4.22/32',
      'TCP',
      '443',
      'HTTPS',
    ],
  ],
  [
    'Restore branch services',
    'Branch 10.58.38.0/27 · Portal 10.128.38.50 · Clock 10.128.38.51 · Admin 10.128.38.52',
    [
      'Branch clients need secure web access to Portal.',
      '10.58.38.0/27',
      '10.128.38.50/32',
      'TCP',
      '443',
      'HTTPS',
    ],
    [
      'Branch clients must synchronize their clocks with Clock.',
      '10.58.38.0/27',
      '10.128.38.51/32',
      'UDP',
      '123',
      'NTP',
    ],
  ],
];

function ordered(values, seed) {
  const hash = (v) =>
    createHash('sha256')
      .update(seed + v)
      .digest('hex');
  return [...values].sort((a, b) => hash(a).localeCompare(hash(b)));
}
function build(id, obj, topic, prompt, interaction, answer, notes) {
  const points = notes.length;
  return {
    item: {
      id: 'SY701-LAB-' + id,
      domain_id: Number(obj[0]),
      objective_id: obj,
      topic,
      prompt,
      question_kind: 'pbq',
      origin: 'field',
      difficulty: 'intermediate',
      points,
      stimulus: {},
      interaction,
    },
    key: { points, answer, notes },
  };
}
const labs = cases.map(({ slug, obj, title, brief, logs, items }) => {
  const rows = logs.map((s) => s.replace(/^\*/, ''));
  const answer = items.map((i) => i.options[0] ?? String(logs.findIndex((s) => s.startsWith('*'))));
  const fields = items.map(({ label, options }, i) => ({ label, options: ordered(options, slug + i) }));
  return build(
    slug,
    obj,
    logs.length ? 'incident_evidence' : 'security_controls',
    title,
    { type: 'console', brief, rows, fields },
    answer,
    items.map((i) => i.reason),
  );
});
export function policyServices(id) {
  return rules[Number(id.split('-').at(-1))].slice(2).map((row) => row[5]);
}
const aliases = {
  'SMTP submission': ['smtp', 'submission', 'smtpstarttls'],
  'Syslog over TLS': ['syslog', 'syslogtls', 'syslogs', 'securesyslog'],
  'RADIUS accounting': ['radius', 'radiusacct', 'radacct'],
  'RADIUS authentication': ['radius', 'radiusauth', 'radauth'],
  'SNMP polling': ['snmp', 'snmpv3'],
  SMB: ['cifs'],
  LDAPS: ['ldaptls'],
  RDP: ['remotedesktop'],
};
function serviceMatches(input, expected) {
  const normalize = (s) => s.toLowerCase().replace(/[ _/-]/g, '');
  return [expected, ...(aliases[expected] || [])].some((name) => normalize(name) === normalize(input || ''));
}
const policies = rules.map(([title, inventory, ...entries], index) => {
  const answer = entries.map(([, src, dst, proto, port, , action = 'Allow']) => [action, src, dst, proto, port]);
  return build(
    'acl-' + index,
    '4.5',
    'firewall_setup',
    title,
    { type: 'acl', inventory, requests: entries.map((r) => r[0]) },
    answer,
    entries.map(
      ([, src, dst, proto, port, service, action = 'Allow']) =>
        action +
        ' ' +
        src +
        ' → ' +
        dst +
        ' for ' +
        service +
        ' on ' +
        proto +
        '/' +
        port +
        '. ' +
        (action === 'Deny'
          ? 'The host exception must precede the subnet permit.'
          : 'Limit the source to the initiating host or subnet and the destination to a single host.'),
    ),
  );
});

const maps = [
  [
    4,
    'Separate public dashboards from plant controllers. Monitor the boundary passively and restrict maintenance to the management network.',
  ],
  [
    5,
    'Filter inbound messages before internal delivery. Keep name resolution separate from storage and route administrative sessions through one managed host.',
  ],
  [
    6,
    'Route reporting traffic through the web entry point. Isolate payment terminals from the perimeter and monitor the payment boundary passively.',
  ],
  [
    7,
    'Vendors must reach the portal through network filtering and HTTP inspection. Contract records must stay private. Administrators use a separate management path.',
  ],
  [
    8,
    'Filter external traffic at the network layer, then inspect HTTP before forwarding requests to the API proxy. Protect the database from direct external access.',
  ],
  [
    9,
    'Only the backup controller may write to the vault. Observe the enclave boundary without interrupting traffic and provide a dedicated administrative path.',
  ],
  [
    11,
    'Terminate remote employee tunnels at the perimeter and enforce application-specific access before the private data tier. Administrators use a separate path.',
  ],
  [
    12,
    'Separate branch users and guests after the WAN edge. Mirror traffic for monitoring and restrict administrative access to the application server.',
  ],
];

export function fieldLabs(content) {
  const diagrams = maps.map(([n, brief]) => {
    const source = 'SPX-NETWORK_D-' + String(n).padStart(3, '0');
    const original = content.questions.find((q) => q.id === source);
    const item = structuredClone(original);
    item.id = 'SY701-LAB-map-' + n;
    item.origin = 'field';
    item.points = 5;
    item.prompt = item.stimulus.diagram_title;
    item.stimulus.instructions = brief + ' Place each device once using the paths shown.';
    item.interaction.slots.forEach((slot) => {
      slot.hint = '';
    });
    // Source map identifiers are positional. Assign opaque new device IDs before display.
    const key = { ...content.answerKeys[source], points: 5 };
    key.explanation = original.interaction.slots
      .map((slot) => {
        const device = original.interaction.elements.find((e) => e.id === key.answer[slot.id]);
        return slot.label + ' · ' + device.label + ' — ' + slot.hint + '.';
      })
      .join(' ');
    const ids = ordered(
      item.interaction.elements.map((e) => e.id),
      item.id,
    );
    const remap = (id) => 'device-' + ids.indexOf(id);
    item.interaction.elements.forEach((e) => {
      e.id = remap(e.id);
    });
    item.interaction.elements.sort((a, b) => a.id.localeCompare(b.id));
    key.answer = Object.fromEntries(Object.entries(key.answer).map(([s, e]) => [s, remap(e)]));
    return { item, key };
  });
  return [...labs, ...policies, ...diagrams];
}

function invalid() {
  throw Object.assign(new Error('Invalid case response.'), { status: 400 });
}
export function cleanField(item, raw) {
  if (raw == null) return null;
  const { fields, requests, rows } = item.interaction;
  if (!Array.isArray(raw) || raw.length !== (fields || requests).length) invalid();
  let filled = false;
  raw.forEach((val, i) => {
    if (requests) {
      if (
        !Array.isArray(val) ||
        val.length !== (item.interaction.serviceRequired ? 6 : 5) ||
        val.some((v) => typeof v !== 'string' || v.length > 32)
      )
        invalid();
      if (!['', 'Allow', 'Deny'].includes(val[0]) || !['', 'TCP', 'UDP'].includes(val[3])) invalid();
      if (val.some(Boolean)) filled = true;
    } else {
      const opts = fields[i].options;
      if (
        typeof val !== 'string' ||
        (val !== '' && !(opts.length ? opts.includes(val) : rows.some((_, j) => String(j) === val)))
      )
        invalid();
      if (val) filled = true;
    }
  });
  return filled ? raw : null;
}
export function gradeField(item, key, raw) {
  const values = cleanField(item, raw) || [];
  const ui = item.interaction;
  const tasks = key.answer.map((a, i) => {
    const correct = ui.requests
      ? a.every((v, k) => (k === 5 ? serviceMatches(values[i]?.[k], v) : v === values[i]?.[k]?.trim()))
      : values[i] === a;
    const expected = ui.requests ? '' : (ui.fields[i].options.length ? a : ui.rows[Number(a)]) + '. ';
    return {
      taskId: 'field-' + i,
      label: ui.requests?.[i] ?? ui.fields[i].label,
      points: Number(correct),
      possible: 1,
      explanation: expected + key.notes[i],
    };
  });
  const earned = tasks.reduce((sum, t) => sum + t.points, 0);
  return { earned, possible: key.points, correct: earned === key.points, detail: { tasks } };
}
