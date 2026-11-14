import acronyms from './flashcard-acronyms.json' with { type: 'json' };

export const FLASHCARD_SECTIONS = [
  { id: 'ports', label: 'Ports', description: 'Recognize common destination ports and transports.' },
  { id: 'services', label: 'Services', description: 'Recall what each network service does.' },
  { id: 'acronyms', label: 'Acronyms', description: 'Recall the full term before you flip.' },
];

// Common study defaults, not a guarantee about a configured service. Ports are
// checked against IANA and protocol documentation; transports describe typical use.
const networkServices = [
  ['ftp-control', '21/TCP', 'FTP control', 'File Transfer Protocol: sends commands for file transfers. Ordinary FTP does not encrypt credentials or data. Data connections use separate ports.'],
  ['ftp-data', '20/TCP (active FTP source)', 'Active FTP data', 'In classic active FTP, the server initiates the data connection from TCP source port 20 to a client-selected port. Passive FTP uses a negotiated server data port instead.'],
  ['ssh', '22/TCP', 'SSH / SFTP', 'Secure Shell provides encrypted remote access. SSH File Transfer Protocol transfers files through SSH; SFTP is different from FTP over TLS (FTPS).'],
  ['telnet', '23/TCP', 'Telnet', 'Remote terminal access without built-in encryption. Use SSH for encrypted remote administration.'],
  ['smtp', '25/TCP', 'SMTP relay', 'Simple Mail Transfer Protocol relays mail between mail servers. Encryption requires TLS negotiation and policy; the port alone does not guarantee it.'],
  ['dns', '53/UDP and TCP', 'DNS', 'Domain Name System resolves names and serves other DNS records. Traditional DNS uses both UDP and TCP; TCP is also used for zone transfers and when needed for larger responses.'],
  ['dhcp', '67/UDP server; 68/UDP client', 'DHCPv4', 'Dynamic Host Configuration Protocol supplies IPv4 addresses and network settings. Clients normally send to server port 67; replies target client port 68.'],
  ['tftp', '69/UDP (initial request)', 'TFTP', 'Trivial File Transfer Protocol offers simple file transfers without built-in authentication or encryption. The initial request targets UDP 69; the transfer uses negotiated transfer identifiers (ports).'],
  ['http', '80/TCP', 'HTTP', 'Hypertext Transfer Protocol carries web requests and responses. Plain HTTP does not encrypt traffic.'],
  ['kerberos', '88/UDP and TCP', 'Kerberos', 'Ticket-based authentication through a Key Distribution Center. It uses symmetric cryptography and depends on synchronized clocks.'],
  ['pop3', '110/TCP', 'POP3', 'Post Office Protocol version 3 retrieves email. TLS can be negotiated if supported; implicit TLS uses port 995.'],
  ['ntp', '123/UDP', 'NTP', 'Network Time Protocol synchronizes clocks, supporting trustworthy timestamps and time-sensitive authentication.'],
  ['imap', '143/TCP', 'IMAP', 'Internet Message Access Protocol accesses and synchronizes server-stored email. STARTTLS can upgrade a connection; implicit TLS uses port 993.'],
  ['snmp', '161/UDP', 'SNMP queries', 'Simple Network Management Protocol reads or changes managed-device information. SNMPv3 can provide authentication and encryption when configured with authPriv.'],
  ['snmp-trap', '162/UDP', 'SNMP notifications', 'Managed devices send unsolicited traps or acknowledged informs to a monitoring receiver, commonly on UDP 162.'],
  ['ldap', '389/TCP', 'LDAP', 'Lightweight Directory Access Protocol queries and updates directory information. StartTLS can protect an LDAP connection on this port; implicit TLS uses port 636.'],
  ['https', '443/TCP', 'HTTPS over HTTP/1.1 or HTTP/2', 'HTTP protected by TLS provides encrypted web communication and authenticates the server through certificates. HTTP/1.1 and HTTP/2 commonly use TCP 443.'],
  ['http3', '443/UDP', 'HTTP/3 over QUIC', 'HTTP/3 carries HTTPS over QUIC, which uses UDP and integrates TLS 1.3. Unlike HTTP/1.1 and HTTP/2, its transport is not TCP.'],
  ['smb', '445/TCP', 'SMB', 'Server Message Block provides network file and printer sharing. Signing and encryption depend on the version and configuration.'],
  ['smtp-tls', '465/TCP', 'Mail submission with implicit TLS', 'A mail client submits outgoing mail to a submission server with TLS from the start of the connection. This differs from STARTTLS submission on port 587.'],
  ['ike', '500/UDP', 'IKE', 'Internet Key Exchange authenticates peers and negotiates security associations for IPsec. IPsec ESP itself is IP protocol 50, not a TCP or UDP port.'],
  ['syslog', '514/UDP', 'Syslog over UDP', 'Forwards event messages to a log collector. Traditional UDP syslog offers no built-in confidentiality or guaranteed delivery. TLS syslog commonly uses TCP 6514.'],
  ['submission', '587/TCP', 'SMTP submission with STARTTLS', 'A mail client submits outgoing mail to a submission server. STARTTLS upgrades the connection to TLS when supported and required by policy.'],
  ['ldaps', '636/TCP', 'LDAPS', 'LDAP over TLS protects directory queries and updates with TLS from connection establishment. StartTLS is a separate upgrade mechanism on LDAP port 389.'],
  ['imaps', '993/TCP', 'IMAP over implicit TLS', 'Accesses and synchronizes server-stored email with TLS established before IMAP commands.'],
  ['pop3s', '995/TCP', 'POP3 over implicit TLS', 'Retrieves email with TLS established before POP3 commands.'],
  ['sql-server', '1433/TCP', 'Microsoft SQL Server (default instance)', 'A default SQL Server instance commonly listens on TCP 1433. Named instances and administrators can select other ports.'],
  ['radius', '1812/UDP authentication; 1813/UDP accounting', 'RADIUS', 'Remote Authentication Dial-In User Service centralizes network access authentication, authorization, and accounting. Traditional RADIUS does not encrypt the entire packet.'],
  ['tacacs', '49/TCP', 'TACACS+', 'Terminal Access Controller Access-Control System Plus supports centralized device administration with separate authentication, authorization, and accounting.'],
  ['rdp', '3389/TCP and UDP', 'RDP', 'Remote Desktop Protocol provides graphical remote access. Modern RDP can use both TCP and UDP; security depends on authentication, TLS, and server configuration.'],
  ['ipsec-natt', '4500/UDP', 'IPsec NAT traversal', 'Carries UDP-encapsulated IPsec ESP when NAT traversal is negotiated. IKE also uses UDP 4500 after moving to NAT traversal.'],
  ['winrm-http', '5985/TCP', 'WinRM over HTTP', 'Windows Remote Management supports remote administration using WS-Management. This is the HTTP listener; message protection depends on the authentication mechanism and configuration.'],
  ['winrm-https', '5986/TCP', 'WinRM over HTTPS', 'Windows Remote Management uses TLS for its HTTPS listener, providing transport encryption and certificate-based server authentication.'],
  ['syslog-tls', '6514/TCP', 'Syslog over TLS', 'Transports event messages through TLS to protect logs in transit. TCP also provides reliable, ordered transport.'],
];

export const FLASHCARDS = [
  ...networkServices.map(([id, port, service, purpose]) => ({
    id: `port-${id}`, section: 'ports', front: port, back: `${service}\n${purpose}`,
  })),
  ...networkServices.map(([id, port, service, purpose]) => ({
    id: `service-${id}`, section: 'services', front: service, back: `${purpose}\nCommon port / transport: ${port}.`,
  })),
  ...acronyms.map(({ term, expansion }) => ({
    id: `acronym-${term.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')}`,
    section: 'acronyms', front: term, back: expansion,
  })),
];

export function selectFlashcards({ sections = FLASHCARD_SECTIONS.map(({ id }) => id), taggedOnly = false, taggedIds = [] } = {}) {
  const tags = new Set(taggedIds);
  return FLASHCARDS.filter((card) => sections.includes(card.section) && (!taggedOnly || tags.has(card.id)));
}

// Quote every field and neutralize spreadsheet formulas even if future authored
// content starts with a formula prefix. BOM + CRLF supports common spreadsheet apps.
function csvField(value) {
  const text = String(value);
  const safe = /^[\s\u0000-\u001f]*[=+@-]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function flashcardsCsv(cards, taggedIds = []) {
  const tagged = new Set(taggedIds);
  const labels = Object.fromEntries(FLASHCARD_SECTIONS.map(({ id, label }) => [id, label]));
  const rows = [['Section', 'Front', 'Back', 'Tagged for review'], ...cards.map((card) => [
    labels[card.section], card.front, card.back, tagged.has(card.id) ? 'Yes' : 'No',
  ])];
  return `\uFEFF${rows.map((row) => row.map(csvField).join(',')).join('\r\n')}\r\n`;
}
