import records from './bank-records.json' with { type: 'json' };
import { gradePractical, sanitizeResponse, publicPracticalItem } from './practical-grade.mjs';

// Server-only. The first choice in these replacement tickets is the disposition.
const tickets = {
  'SPX-CLI_TOOLS-001': [
    'Review web tier exposure. Which configuration change preserves remote administration within policy?',
    'Limit administration to the jump host and enforce encrypted web access',
    'Allow administration from any staff workstation',
    'Retain plaintext web access for signed-in staff',
  ],
  'SPX-CLI_TOOLS-004': [
    'Reconcile active devices with inventory. What should happen to an unregistered device under a restricted-admission policy?',
    'Restrict its network access while verifying ownership',
    'Register it automatically based on activity',
    'Remove it from the activity report until next quarter',
  ],
  'SPX-CLI_TOOLS-040': [
    'Review the login migration. Which release criterion protects credentials in transit?',
    'Require trusted TLS before collecting credentials',
    'Redirect to TLS after password submission',
    'Allow a certificate exception for the first visit',
  ],
  'SPX-CLI_TOOLS-043': [
    'Reconcile the service register. What evidence should close a service ownership and certificate exception?',
    'Recorded owner acceptance and verified certificate renewal',
    'An uptime chart and a successful connection',
    'A maintenance request with a future due date',
  ],
};
const services = {
  443: ['Encrypted browser or API requests using HTTP over TLS', 'HTTPS', 'HTTP over TLS'],
  123: ['Network clock synchronization', 'NTP', 'Network Time Protocol'],
  6514: ['System log forwarding over TLS', 'Syslog TLS', 'Syslog over TLS', 'Syslog', 'Secure syslog', 'Syslogs'],
  3389: ['Native Windows remote desktop sessions', 'RDP', 'Remote Desktop Protocol'],
  53: ['Standard datagram name resolution', 'DNS', 'Domain Name System'],
  636: ['Directory queries with TLS from connection start', 'LDAPS', 'LDAP over TLS', 'Secure LDAP'],
  1812: [
    'AAA authentication for a network access server using a shared secret and UDP',
    'RADIUS',
    'RADIUS authentication',
    'RADIUS auth',
  ],
  445: ['Direct Windows network file sharing', 'SMB', 'CIFS', 'Server Message Block'],
  587: [
    'Authenticated outbound mail submission with STARTTLS',
    'SMTP',
    'SMTP submission',
    'Message submission',
    'Submission',
    'MSA',
    'ESMTP',
    'SMTP STARTTLS',
  ],
  161: ['Management station polling of device MIBs', 'SNMP', 'SNMPv3', 'SNMPv2c'],
  22: ['Encrypted remote shell administration', 'SSH', 'Secure Shell'],
};

function enabled(attempt, item) {
  return (
    attempt.workspaceVersion === 2 &&
    ['pbq', 'legacy_pbq'].includes(item.question_kind) &&
    (Object.hasOwn(records, item.id) || ['firewall_rules', 'timeline'].includes(item.interaction.type))
  );
}
export function replaceTicket(item) {
  const ticket = tickets[item.id];
  if (!ticket) return item;
  const [prompt, ...options] = ticket;
  return { ...item, prompt, stimulus: {}, interaction: { type: 'single_select', options } };
}
export function bankPrompt(item) {
  if (tickets[item.id]) return tickets[item.id][0];
  if (item.interaction.type !== 'firewall_rules' || item.question_kind !== 'pbq') return item.prompt;
  return item.prompt.replace(/ over (?:TCP|UDP)\/\d+/g, '') + ' Use the standard services in the change ticket.';
}
export function worksheet(item) {
  if (item.interaction.type === 'firewall_rules') {
    const fields = Array.from(item.prompt.matchAll(/(TCP|UDP)\/(\d+)/g), ([, transport, port]) => {
      const [label, ...accepted] = services[port];
      return { label, accepted, reason: accepted[0] + ' uses ' + transport + '/' + port + ' for this request.' };
    });
    return {
      kind: 'service',
      instruction:
        'Enter the standard service abbreviation for each requirement. Use its conventional transport and port in the policy editor.',
      fields,
    };
  }
  if (item.interaction.type === 'timeline') {
    const fields = item.interaction.events.map(({ text, local_time }) => {
      const utc = new Date(local_time.replace(' ', 'T').replace(' UTC', '')).toISOString().slice(11, 16);
      return {
        label: text + ' · ' + local_time,
        accepted: [utc],
        reason: 'Subtract the signed local offset from the clock reading to obtain ' + utc + ' UTC.',
      };
    });
    return {
      kind: 'clock',
      instruction:
        'Normalize the source records to UTC using 24-hour HH:MM. Use your worksheet to reconstruct the sequence.',
      fields,
    };
  }
  const [instruction, ...entries] = records[item.id];
  const reason = entries.pop();
  return {
    kind: 'audit',
    instruction,
    reason,
    fields: entries.map((row) => ({ label: row.slice(1), accepted: [row[0] === '+' ? 'Include' : 'Exclude'] })),
  };
}
export function presentBankItem(attempt, item) {
  if (!enabled(attempt, item)) return publicPracticalItem(item);
  const copy = publicPracticalItem(replaceTicket(item));
  const { kind, instruction, fields } = worksheet(item);
  copy.prompt = bankPrompt(item);
  copy.work = { kind, instruction, labels: fields.map((f) => f.label) };
  return copy;
}
function invalid() {
  throw Object.assign(new Error('Invalid worksheet response.'), { status: 400 });
}
export function cleanBankResponse(attempt, item, raw) {
  if (!enabled(attempt, item) || raw == null) return sanitizeResponse(item, raw);
  const { kind, fields } = worksheet(item);
  if (
    typeof raw !== 'object' ||
    Array.isArray(raw) ||
    !Array.isArray(raw.entries) ||
    raw.entries.length !== fields.length
  )
    invalid();
  const entries = raw.entries.map((value) => {
    if (
      typeof value !== 'string' ||
      value.length > 64 ||
      (kind === 'audit' && !['', 'Include', 'Exclude'].includes(value))
    )
      invalid();
    return value;
  });
  let primary;
  if (kind === 'service' && raw.primary != null) {
    // Incomplete CIDRs and ports must survive autosaves. Apply full validation before scoring or testing traffic.
    if (!Array.isArray(raw.primary) || raw.primary.length > item.interaction.max_user_rules) invalid();
    primary = raw.primary.map((rule, i) => {
      if (!rule || !['allow', 'deny'].includes(rule.action) || !['tcp', 'udp'].includes(rule.protocol)) invalid();
      const { source_cidr, destination_cidr, destination_port, action, protocol } = rule;
      if (
        [source_cidr, destination_cidr, destination_port].some(
          (v) => !['number', 'string'].includes(typeof v) || String(v).length > 32,
        )
      )
        invalid();
      return { priority: (i + 1) * 10, action, protocol, source_cidr, destination_cidr, destination_port };
    });
    if (!primary.length) primary = null;
  } else primary = sanitizeResponse(replaceTicket(item), raw.primary);
  return primary == null && !entries.some(Boolean) ? null : { primary, entries };
}
const normalize = (value) => value.toLowerCase().replace(/[\s_-]/g, '');
export function scoreBankResponse(attempt, item, key, response) {
  if (!enabled(attempt, item)) return gradePractical(item, key, response);
  const { kind, fields, reason } = worksheet(item);
  const current = replaceTicket(item);
  if (tickets[item.id])
    key = {
      points: key.points,
      answer: current.interaction.options[0],
      explanation: current.interaction.options[0] + '.',
    };
  let grade;
  try {
    grade = gradePractical(current, key, response?.primary);
  } catch (err) {
    if (kind !== 'service' || err.status !== 400) throw err;
    grade = gradePractical(current, key, null);
    grade.explanation = err.message + ' ' + grade.explanation;
  }
  const results = fields.map(({ label, accepted, reason }, i) => {
    const value = response?.entries[i]?.trim() || '';
    const correct = accepted.some((v) => (kind === 'service' ? normalize(value) === normalize(v) : v === value));
    return {
      label,
      correct,
      expected:
        item.interaction.type === 'topology' ? (accepted[0] === 'Include' ? 'Permit' : 'Deny') : accepted[0],
      reason,
    };
  });
  const share = current.interaction.type === 'single_select' ? 0.5 : 0.25;
  const hits = results.filter((r) => r.correct).length;
  const earned =
    Math.round(100 * (grade.earned * (1 - share) + (grade.possible * share * hits) / results.length)) / 100;
  return {
    ...grade,
    earned,
    correct: grade.correct && hits === results.length,
    work: { results, reason, share, primaryEarned: grade.earned },
  };
}
