import notes from './choice-notes.json' with { type: 'json' };
import { FLASHCARDS } from './src/flashcardData.js';
import { lessons } from './course-api.mjs';
const concepts = new Map(lessons.flatMap((l) => l.topics.map((t) => [t.name, t.why])));
for (const card of FLASHCARDS) if (!concepts.has(card.front)) concepts.set(card.front, card.back);
const ports = {
  22: 'SSH',
  23: 'Telnet',
  25: 'mail relay',
  53: 'DNS',
  67: 'DHCP server',
  68: 'DHCP client',
  69: 'TFTP',
  80: 'HTTP',
  88: 'Kerberos',
  110: 'POP3',
  123: 'NTP',
  135: 'RPC endpoint mapping',
  139: 'NetBIOS sessions',
  143: 'IMAP',
  161: 'SNMP polling',
  162: 'SNMP traps',
  389: 'LDAP',
  443: 'HTTPS',
  445: 'SMB',
  464: 'Kerberos password changes',
  465: 'implicit TLS mail submission',
  514: 'traditional UDP syslog or TCP remote shell',
  587: 'mail submission',
  636: 'LDAPS',
  853: 'DNS over TLS',
  993: 'IMAPS',
  995: 'POP3S',
  1433: 'SQL Server',
  1434: 'SQL Server administrative connections on TCP',
  1521: 'Oracle listener',
  1645: 'legacy RADIUS authentication',
  1646: 'legacy RADIUS accounting',
  1812: 'RADIUS authentication',
  1813: 'RADIUS accounting',
  3128: 'a common proxy listener',
  3268: 'directory global catalog',
  3269: 'global catalog over TLS',
  3306: 'MySQL',
  3389: 'RDP',
  3799: 'RADIUS dynamic authorization',
  5353: 'multicast DNS',
  5432: 'PostgreSQL',
  6514: 'secured syslog',
  8443: 'an alternate web listener',
};
const clues = [
  [
    /quarantine|isolat/i,
    'Isolation limits connectivity. It does not itself remove the cause or prove that a host is safe.',
  ],
  [
    /password|passphrase/i,
    'Password changes affect credentials. Check separately for inherited permissions and existing sessions.',
  ],
  [/MFA|factor/i, 'Additional factors strengthen identity checks. Resource permissions are a separate decision.'],
  [
    /group|role|privilege/i,
    'Trace effective permissions through every grant, including nested groups and inherited roles.',
  ],
  [
    /revo[ck]|OCSP|CRL/i,
    'Revocation checks address current certificate status. They cannot repair names, dates or missing trust anchors.',
  ],
  [
    /SAN|hostname/i,
    'Name matching checks the requested hostname against the certificate identities. Trust and validity still require separate checks.',
  ],
  [
    /root|intermediate|issuer/i,
    'A valid path needs the appropriate intermediate and an independently trusted anchor on the client.',
  ],
  [
    /DKIM|SPF|DMARC/i,
    'DMARC needs at least one passing, aligned method. Authentication alone does not validate the business request.',
  ],
  [
    /network firewall|packet.filter/i,
    'Ordinary network rules evaluate addresses, ports and protocols. Application content requires deeper inspection.',
  ],
  [
    /proxy/i,
    'A forward proxy represents clients. A reverse proxy fronts servers. Forwarding alone does not guarantee content inspection.',
  ],
  [
    /IDS|mirror port|passive/i,
    'Passive observation can provide evidence but cannot directly stop traffic on the forwarding path.',
  ],
  [
    /access point|SSID|wireless|VLAN/i,
    'A network name identifies a WLAN. Segmentation and access rules control which resources clients can reach.',
  ],
  [
    /encryption|encrypt/i,
    'Encryption protects readable content under the relevant key. It cannot by itself limit what an authorized session does.',
  ],
  [
    /login|logon|sign.in/i,
    'Match the result code, host and identity before inferring a successful session. A single event cannot establish subsequent actions.',
  ],
  [
    /backup|replica|mirror/i,
    'Check both recoverability and independence. A replica may reproduce unwanted changes immediately.',
  ],
  [
    /patch|version|scanner|CVE/i,
    'Confirm the installed build, effective configuration and actual exposure before concluding a finding applies or is fixed.',
  ],
  [/delete|purge|erase/i, 'Verify preservation and retention obligations before removing potential evidence.'],
  [
    /hash|digest/i,
    'A digest comparison tests integrity against a baseline. It does not establish safety or explain the origin of a change.',
  ],
  [
    /\b(TCP|SYN|ACK)\b|handshake|connection/i,
    'Compare direction and flags. A request, a completed connection and successful application activity require different evidence.',
  ],
  [
    /DNS|resolver/i,
    'Name resolution and successful application access are separate events. Check the record type and response status.',
  ],
  [
    /scope|public|internet/i,
    'Check the complete access path, including who can reach the resource and under what conditions.',
  ],
  [
    /all |every |always |only |entire |never /i,
    'This choice imposes a scope that the scenario does not establish.',
  ],
];
export function explanations(item, key) {
  if (key.rationales || item.interaction.type !== 'single_select') return key.rationales;
  const why = key.explanation;
  function contrast(option) {
    if (option === key.answer) return why;
    if (notes[item.id]?.[option]) return notes[item.id][option];
    if (
      (item.topic === 'risk_recovery_math' && option.includes('target')) ||
      ['RTO only', 'RPO only'].includes(option)
    ) {
      const met = (v, metric) => v === 'Both targets' || v === metric + ' only';
      const incorrect = ['RPO', 'RTO'].filter((m) => met(option, m) !== met(key.answer, m));
      return incorrect
        .map(
          (m) =>
            m +
            ' was ' +
            (met(key.answer, m) ? 'met' : 'missed') +
            '. Compare ' +
            (m === 'RPO'
              ? 'lost transactions with the recovery point limit.'
              : 'outage duration with the recovery time limit.'),
        )
        .join(' ');
    }
    if (item.topic === 'ports_protocols') {
      const [port] = option.split('/');
      return option + ' is associated with ' + ports[port] + '. The requested service uses ' + key.answer + '.';
    }
    if (item.topic === 'risk_recovery_math' && /^[\d$]/.test(option)) {
      const num = (v) => Number(v.replace(/[^\d.]/g, ''));
      return 'This value is ' + (num(option) > num(key.answer) ? 'too high' : 'too low') + '. ' + why;
    }
    const definition = concepts.get(option) || concepts.get(option.replace(/ alone$/, ''));
    if (definition) return definition + ' Compare this with ' + key.answer + '.';
    const clue = clues.find(([pattern]) => pattern.test(option));
    if (clue) return clue[1] + ' The deciding evidence supports “' + key.answer + '”.';
    return 'Compare “' + option + '” with “' + key.answer + '”. ' + why;
  }
  return Object.fromEntries(item.interaction.options.map((o) => [o, contrast(o)]));
}
