# Flashcard coverage

Reference: [CompTIA Security+ SY0-701 exam objectives, version 6.0](https://comptiacdn.azureedge.net/webcontent/docs/default-source/exam-objectives/comptia-security-sy0-701-exam-objectives-(6-0).pdf). The reference document is identified by its SHA-256 in the [coverage inventory](../src/flashcard-coverage.json). This guide describes study-card coverage, not an official exam blueprint.

## One card per recall concept

The collection contains **395 unique cards**. Shared concepts belong to several section filters; these counts are not additive. Choosing multiple sections or downloading all cards never duplicates a card.

| Section filter | Cards | Coverage |
| --- | ---: | --- |
| Ports | 43 | Common defaults, transports, service names, and relevant acronym expansions |
| Services | 163 | Port-based services plus distinct purpose/transport concepts |
| Acronyms | 359 | All 334 appendix meanings and 33 supplemental terms, with related terms consolidated |

For example, one port 25 card teaches SMTP, its full name, and its relay purpose. It appears in relevant section filters without creating separate reverse questions. Existing review tags for an older service or acronym ID resolve to this shared card.

## Acronym meanings

The appendix contains 328 distinct, case-sensitive abbreviations and 334 entries. Every entry maps to a retained meaning in a canonical card. MAC has three contextual cards; PAM, RA, RBAC, and SAN have two each. SoC (hardware) and SOC (security operations) remain distinct. Synonyms such as CSRF/XSRF share a card, while related terms such as NAT/PAT/DNAT are contrasted together.

The inventory records each source meaning, its canonical card ID, and the PDF page (17–20, counting the cover as page 1). A port-based card can cover an acronym through its full answer. Standard technical terminology and short context notes clarify variations across references. All 200 original saved-tag identities remain compatible through retained IDs or aliases.

## Ports and protocols

The objectives require appropriate protocol, port, and transport selection but do not provide an exhaustive numbered port list. Port cards describe common defaults or explicitly qualified behavior. A number alone is not proof of the service using it.

DNS-based email controls have purpose explanations rather than invented port assignments. ESP, AH, GRE, ICMP, and OSPF use IP protocol numbers rather than TCP/UDP port numbers. RTP/SRTP media ports and FTP data channels depend on negotiation and configuration. Legacy entries remain for recognition and comparison.

## Protocol and service map

Objective IDs are relevant study associations. An appendix term may relate to a broader objective without being explicitly named in it. “Study extension” identifies supplemental examples. The inventory is independent of the rendered filters and is checked against the canonical cards. Several source meanings may intentionally map to one card.

| Topic | Study reference | Canonical card ID |
| --- | --- | --- |
| FTP control / explicit FTPS | Appendix: FTP, FTPS | `port-ftp-control` |
| Active FTP data | Appendix: FTP | `port-ftp-data` |
| SSH / SFTP | Appendix: SSH, SFTP | `port-ssh` |
| Telnet | Study extension | `port-telnet` |
| SMTP relay | Appendix: SMTP | `port-smtp` |
| DNS | Appendix: DNS | `port-dns` |
| DHCPv4 | Appendix: DHCP | `port-dhcp` |
| TFTP | Study extension | `port-tftp` |
| HTTP | Appendix: HTTP | `port-http` |
| Kerberos | Study extension | `port-kerberos` |
| POP3 | Appendix: POP | `port-pop3` |
| NTP | Appendix: NTP | `port-ntp` |
| IMAP | Appendix: IMAP | `port-imap` |
| SNMP queries | Appendix: SNMP | `port-snmp` |
| SNMP notifications | Objectives 4.4; Appendix: SNMP | `port-snmp-trap` |
| LDAP | Objectives 4.6; Appendix: LDAP | `port-ldap` |
| HTTPS over HTTP/1.1 or HTTP/2 | Appendix: HTTPS | `port-https` |
| HTTP/3 over QUIC | Study extension | `port-http3` |
| SMB | Appendix: SMB | `port-smb` |
| Mail submission with implicit TLS | Appendix: SMTPS | `port-smtp-tls` |
| IKE | Objectives 3.2; Appendix: IKE | `port-ike` |
| Syslog over UDP | Study extension | `port-syslog` |
| SMTP submission with STARTTLS | Study extension | `port-submission` |
| LDAPS | Appendix: LDAP | `port-ldaps` |
| IMAP over implicit TLS | Appendix: IMAP | `port-imaps` |
| POP3 over implicit TLS | Appendix: POP | `port-pop3s` |
| Microsoft SQL Server (default instance) | Study extension | `port-sql-server` |
| RADIUS | Objectives 4.1, 4.6; Appendix: RADIUS | `port-radius` |
| TACACS+ | Appendix: TACACS+ | `port-tacacs` |
| RDP | Appendix: RDP | `port-rdp` |
| IPsec NAT traversal | Objectives 3.2; Appendix: IPSec | `port-ipsec-natt` |
| WinRM over HTTP | Study extension | `port-winrm-http` |
| WinRM over HTTPS | Study extension | `port-winrm-https` |
| Syslog over TLS | Study extension | `port-syslog-tls` |
| FTPS with implicit TLS | Appendix: FTPS | `port-ftps-implicit` |
| DNS over TLS (DoT) | Study extension | `port-dns-tls` |
| DHCPv6 | Appendix: DHCP | `port-dhcpv6` |
| BGP | Appendix: BGP | `port-bgp` |
| L2TP | Appendix: L2TP | `port-l2tp` |
| PPTP | Appendix: PPTP | `port-pptp` |
| IRC | Appendix: IRC | `port-irc` |
| SIP signaling | Study extension | `port-sip` |
| SIP over TLS | Study extension | `port-sips` |
| OAuth 2.0 | Objectives 4.6; Appendix: OAUTH | `acronym-oauth` |
| SAML | Objectives 4.6; Appendix: SAML | `acronym-saml` |
| OpenID Connect (OIDC) | Objectives 4.6 | `acronym-oidc` |
| Single sign-on (SSO) | Objectives 4.6; Appendix: SSO | `acronym-sso` |
| Identity provider (IdP) | Objectives 4.6; Appendix: IdP | `acronym-idp` |
| Identity federation | Objectives 4.6 | `service-federation` |
| Identity and access management (IAM) | Objectives 4.6; Appendix: IAM | `acronym-iam` |
| Privileged access management (PAM) | Objectives 4.6; Appendix: PAM | `acronym-pam-privileged-access-management` |
| Pluggable Authentication Modules (PAM) | Appendix: PAM | `acronym-pam-pluggable-authentication-modules` |
| Kerberos Key Distribution Center (KDC) | Appendix: KDC, TGT | `acronym-kdc` |
| Extensible Authentication Protocol (EAP) | Objectives 3.2, 4.1; Appendix: EAP | `acronym-eap` |
| EAP-TLS | Objectives 3.2, 4.1 | `service-eap-tls` |
| Protected EAP (PEAP) | Appendix: PEAP | `acronym-peap` |
| Lightweight EAP (LEAP) | Appendix: LEAP | `acronym-leap` |
| Challenge Handshake Authentication Protocol (CHAP) | Appendix: CHAP | `acronym-chap` |
| Microsoft CHAP (MSCHAP) | Appendix: MSCHAP | `acronym-mschap` |
| Password Authentication Protocol (PAP) | Appendix: PAP | `acronym-pap` |
| NT LAN Manager (NTLM) | Appendix: NTLM | `acronym-ntlm` |
| IEEE 802.1X | Objectives 3.2 | `service-8021x` |
| Multifactor authentication (MFA) | Objectives 4.6; Appendix: MFA, 2FA | `acronym-mfa` |
| FIDO / passwordless authentication | Objectives 4.6 | `acronym-fido` |
| DKIM | Objectives 4.5; Appendix: DKIM | `acronym-dkim` |
| SPF | Objectives 4.5; Appendix: SPF | `acronym-spf` |
| DMARC | Objectives 4.5; Appendix: DMARC | `acronym-dmarc` |
| S/MIME | Appendix: S/MIME | `acronym-s-mime` |
| OpenPGP / PGP | Appendix: PGP, GPG | `acronym-pgp` |
| Email security gateway | Objectives 4.5 | `service-email-gateway` |
| DNSSEC | Appendix: DNSSEC | `acronym-dnssec` |
| DNS transaction signatures (TSIG) | Appendix: TSIG | `acronym-tsig` |
| DNS filtering | Objectives 4.5 | `service-dns-filtering` |
| Online Certificate Status Protocol (OCSP) | Objectives 1.4; Appendix: OCSP | `acronym-ocsp` |
| Certificate Revocation List (CRL) | Objectives 1.4; Appendix: CRL | `acronym-crl` |
| Public key infrastructure (PKI) | Objectives 1.4; Appendix: PKI | `acronym-pki` |
| Certificate authority (CA) | Objectives 1.4; Appendix: CA | `acronym-ca` |
| Registration authority (RA) | Appendix: RA | `acronym-ra-registration-authority` |
| Simple Certificate Enrollment Protocol (SCEP) | Appendix: SCEP | `acronym-scep` |
| Key management system (KMS) | Objectives 1.4 | `service-kms` |
| TLS | Objectives 3.2; Appendix: TLS | `acronym-tls` |
| SSL (legacy) | Appendix: SSL | `acronym-ssl` |
| WTLS (legacy) | Appendix: WTLS | `acronym-wtls` |
| SHTTP (legacy) | Appendix: SHTTP | `acronym-shttp` |
| IPsec | Objectives 3.2; Appendix: IPSec | `acronym-ipsec` |
| IPsec ESP | Appendix: ESP | `acronym-esp` |
| IPsec AH | Appendix: AH | `acronym-ah` |
| GRE | Appendix: GRE | `acronym-gre` |
| PPP | Appendix: PPP | `acronym-ppp` |
| Virtual private network (VPN) | Objectives 3.2; Appendix: VPN | `acronym-vpn` |
| RTP | Appendix: RTP | `acronym-rtp` |
| SRTP | Appendix: SRTP | `acronym-srtp` |
| Voice over IP (VoIP) | Appendix: VoIP | `acronym-voip` |
| TCP | Appendix: TCP/IP | `acronym-tcp` |
| UDP | Appendix: UDP | `acronym-udp` |
| IP | Appendix: IP, TCP/IP | `acronym-ip` |
| ICMP | Appendix: ICMP | `acronym-icmp` |
| ARP | Appendix: ARP | `acronym-arp` |
| OSPF | Appendix: OSPF | `acronym-ospf` |
| MPLS | Appendix: MPLS | `acronym-mpls` |
| NAT / PAT / DNAT | Appendix: NAT, PAT, DNAT | `acronym-nat` |
| SOAP | Appendix: SOAP | `acronym-soap` |
| SCAP | Objectives 4.4; Appendix: SCAP | `acronym-scap` |
| OVAL | Appendix: OVAL | `acronym-oval` |
| STIX | Appendix: STIX | `acronym-stix` |
| TAXII | Appendix: TAXII | `acronym-taxii` |
| Automated Indicator Sharing (AIS) | Appendix: AIS | `acronym-ais` |
| SIEM | Objectives 4.4; Appendix: SIEM | `acronym-siem` |
| SOAR | Appendix: SOAR | `acronym-soar` |
| NetFlow | Objectives 4.4 | `service-netflow` |
| IDS | Objectives 3.2, 4.5; Appendix: IDS | `acronym-ids` |
| IPS | Objectives 3.2, 4.5; Appendix: IPS | `acronym-ips` |
| HIDS | Appendix: HIDS | `acronym-hids` |
| NIDS | Appendix: NIDS | `acronym-nids` |
| HIPS | Objectives 2.5; Appendix: HIPS | `acronym-hips` |
| NIPS | Appendix: NIPS | `acronym-nips` |
| WIDS | Appendix: WIDS | `acronym-wids` |
| WIPS | Appendix: WIPS | `acronym-wips` |
| EDR | Objectives 4.5; Appendix: EDR | `acronym-edr` |
| XDR | Objectives 4.5; Appendix: XDR | `acronym-xdr` |
| File integrity monitoring (FIM) | Objectives 4.5; Appendix: FIM | `acronym-fim` |
| Data loss prevention (DLP) | Objectives 4.4, 4.5; Appendix: DLP | `acronym-dlp` |
| Network access control (NAC) | Objectives 4.5; Appendix: NAC | `acronym-nac` |
| User behavior analytics (UBA) | Objectives 4.5; Appendix: UBA | `acronym-uba` |
| Web application firewall (WAF) | Objectives 3.2; Appendix: WAF | `acronym-waf` |
| Next-generation firewall (NGFW) | Objectives 3.2; Appendix: NGFW | `acronym-ngfw` |
| Unified threat management (UTM) | Appendix: UTM | `acronym-utm` |
| Proxy server | Objectives 3.2, 4.5 | `service-proxy` |
| Load balancer | Objectives 3.2, 3.4 | `service-load-balancer` |
| Jump server / bastion | Objectives 3.2 | `service-jump-server` |
| Web filtering / SWG | Objectives 4.5; Appendix: SWG | `acronym-swg` |
| Secure access service edge (SASE) | Objectives 3.2; Appendix: SASE | `acronym-sase` |
| SD-WAN | Objectives 3.2; Appendix: SD-WAN | `acronym-sd-wan` |
| Software-defined networking (SDN) | Objectives 3.1; Appendix: SDN | `acronym-sdn` |
| Cloud access security broker (CASB) | Appendix: CASB | `acronym-casb` |
| Infrastructure as a service (IaaS) | Objectives 3.1; Appendix: IaaS | `acronym-iaas` |
| Platform as a service (PaaS) | Objectives 3.1; Appendix: PaaS | `acronym-paas` |
| Software as a service (SaaS) | Objectives 3.1; Appendix: SaaS | `acronym-saas` |
| Mobile device management (MDM) | Objectives 4.1; Appendix: MDM | `acronym-mdm` |
| Unified endpoint management (UEM) | Appendix: UEM | `acronym-uem` |
| Group Policy / GPO | Objectives 4.5; Appendix: GPO | `acronym-gpo` |
| SELinux | Objectives 4.5; Appendix: SE Linux | `acronym-se-linux` |
| Antivirus / antimalware | Objectives 4.4; Appendix: AV | `acronym-av` |
| Vulnerability scanning service | Objectives 4.3, 4.4 | `service-vulnerability-scanner` |
| Application programming interface (API) | Objectives 4.7; Appendix: API | `acronym-api` |
| Bluetooth | Objectives 2.2, 4.1 | `service-bluetooth` |
| Wi-Fi | Objectives 4.1 | `service-wifi` |
| WPA3 / SAE | Objectives 4.1; Appendix: SAE | `acronym-wpa3` |
| WPA (legacy generation) | Appendix: WPA | `acronym-wpa` |
| WEP (legacy) | Appendix: WEP | `acronym-wep` |
| TKIP (legacy) | Appendix: TKIP | `acronym-tkip` |
| CCMP | Appendix: CCMP | `acronym-ccmp` |
| Wi-Fi Protected Setup (WPS) | Appendix: WPS | `acronym-wps` |
| SMS / MMS | Objectives 2.2; Appendix: SMS, MMS | `acronym-sms` |
| Instant messaging (IM) | Objectives 2.2; Appendix: IM | `acronym-im` |
| Backup and recovery service | Objectives 3.4 | `service-backup` |
| AAA services | Objectives 1.2; Appendix: AAA | `acronym-aaa` |
| HOTP | Appendix: HOTP | `acronym-hotp` |
| TOTP | Appendix: TOTP | `acronym-totp` |
| ICS / SCADA services | Objectives 3.1, 4.1; Appendix: ICS, SCADA | `acronym-scada` |
| Serverless service | Objectives 3.1 | `service-serverless` |
| Key escrow service | Objectives 1.4 | `service-key-escrow` |
| Remotely triggered black hole (RTBH) | Appendix: RTBH | `acronym-rtbh` |

## Technical references

- [IANA service names and ports](https://www.iana.org/assignments/service-names-port-numbers/) and [IP protocol numbers](https://www.iana.org/assignments/protocol-numbers/).
- [OAuth 2.0](https://www.rfc-editor.org/rfc/rfc6749), [SAML](https://docs.oasis-open.org/security/saml/v2.0/saml-core-2.0-os.pdf), and [OpenID Connect](https://openid.net/specs/openid-connect-core-1_0.html).
- [DKIM](https://www.rfc-editor.org/rfc/rfc6376), [SPF](https://www.rfc-editor.org/rfc/rfc7208), and [DMARC](https://www.rfc-editor.org/rfc/rfc7489).
- [STIX](https://docs.oasis-open.org/cti/stix/v2.1/os/stix-v2.1-os.html), [TAXII](https://docs.oasis-open.org/cti/taxii/v2.1/os/taxii-v2.1-os.html), [SCAP](https://csrc.nist.gov/projects/security-content-automation-protocol), and [OVAL](https://oval.mitre.org/).
- [IPsec](https://www.rfc-editor.org/rfc/rfc4301), [ESP](https://www.rfc-editor.org/rfc/rfc4303), [TLS](https://www.rfc-editor.org/rfc/rfc8446), and [FTP over TLS](https://www.rfc-editor.org/rfc/rfc4217).
- Standard names: [CVE](https://www.cve.org/), [NIST glossary](https://csrc.nist.gov/glossary), and [ISO](https://www.iso.org/about).

Individual authoring records contain additional technical references. The official PDF is linked rather than bundled.

## Validation

Run `npm run flashcards:validate` for the reference checklist and `npm run check` for regression tests. Checks cover every appendix meaning, mapped protocol/service concepts, distinct card identities, duplicate-free section combinations/CSV exports, and compatibility with the original saved tags. Coverage establishes inclusion and tested behavior, not instructor validation or preparation for every possible exam scenario.
