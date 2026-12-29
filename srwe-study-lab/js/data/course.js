/* The course this app prepares for: what the exam covers, and every practice exam. The dashboard, the
 * Exam prep page, the practice exams and the tests all read this file; when the instructor changes the
 * plan, change it here only.
 *   areas:  the topics the exam announcement names, mapped to this app's topic ids
 *   exams:  mods = balanced across these modules (all when left out); areas + types = an exact mix of
 *           question types, balanced across the exam areas */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};
  const areas = [
    { title: 'Network fundamentals and basic device configuration', topics: ['1.1', '1.2', '1.3', '1.4', '1.5'] },
    { title: 'Switching concepts and VLANs', topics: ['2.1', '2.2', '3.1', '3.2', '3.3', '3.4', '3.5'] },
    { title: 'Routing concepts and inter-VLAN routing', topics: ['14.1', '14.2', '14.3', '14.4', '14.5', '4.1', '4.2', '4.3', '4.4'] },
    { title: 'Redundant networks: STP and EtherChannel', topics: ['5.1', '5.2', '5.3', '6.1', '6.2', '6.3'] },
    { title: 'Sniffing and spoofing', topics: ['20.2'] },
    { title: 'LAN security concepts and switch security configuration', topics: ['10.3', '10.4', '10.5', '11.1', '11.2', '11.3', '11.4', '11.5'] },
    { title: 'Single-area OSPFv2', topics: ['17.1', '17.2', '17.3'] },
    { title: 'Network security', topics: ['10.1', '10.2', '20.3'] },
    { title: 'Network attacks', topics: ['20.1'] },
    { title: 'WLAN concepts, configuration and security', topics: ['12.1', '12.2', '12.3', '12.4', '12.5', '12.6', '12.7', '13.1', '13.2', '13.3', '13.4'] },
    { title: 'ACL concepts and IPv4 ACL configuration', topics: ['18.1', '18.2', '18.3'] },
    { title: 'Network Address Translation (NAT)', topics: ['19.1', '19.2'] },
  ];
  SRWE.course = {
    code: 'INFT 4732',
    title: 'Advanced Computer Network',
    /* modules the announcement does not name: DHCPv4, SLAAC/DHCPv6, FHRP, static routing and its
       troubleshooting. js/app/scope.js leaves them out of the app; [] brings them back. */
    extras: [7, 8, 9, 15, 16],
    exam: {
      start: '2026-12-30T16:00:00+04:00', end: '2026-12-30T18:00:00+04:00', when: 'Wednesday 30 December 2026, 16:00–18:00',
      stages: [
        { title: 'Lab assessment', weight: 20, text: 'Practical tasks on your own laptop.' },
        { title: 'Final exam', weight: 35, text: 'On paper, closed book: single-answer, multiple-answer and open-ended questions.' },
      ],
      unclear: 'The announcement calls the lab stage “open-book” and also says “closed-book documentation”. Prepare to work without notes unless your instructor confirms otherwise.',
      excluded: 'WAN concepts: VPN and IPsec (week 14)',
      areas,
      /* the labs closest to the listed topics, shortest useful set first */
      labs: ['m17-ospf', 'm18-acl', 'm19-nat', 'm3-trunks', 'm4-roas', 'm6-etherchannel', 'm5-stp-tune', 'm11-switch-security', 'm1-ssh', 'm13-wlc'],
      sheet: [
        { title: 'Device basics', t: '1.1', cmds: ['hostname S1', 'enable secret class', 'service password-encryption', 'line console 0 → password, login', 'banner motd # text #', 'copy running-config startup-config'] },
        { title: 'SSH', t: '1.3', cmds: ['ip domain-name lab.com', 'username admin secret pass', 'crypto key generate rsa', 'ip ssh version 2', 'line vty 0 15 → transport input ssh, login local'] },
        { title: 'VLANs and trunks', t: '3.4', cmds: ['vlan 10 → name Sales', 'switchport mode access', 'switchport access vlan 10', 'switchport mode trunk', 'switchport trunk native vlan 99', 'switchport trunk allowed vlan 10,20,99', 'show vlan brief / show interfaces trunk'] },
        { title: 'Inter-VLAN routing', t: '4.2', cmds: ['interface g0/0/1.10', 'encapsulation dot1q 10', 'ip address 192.168.10.1 255.255.255.0', 'Layer 3 switch: ip routing, interface vlan 10, no switchport'] },
        { title: 'STP and EtherChannel', t: '5.3', cmds: ['spanning-tree mode rapid-pvst', 'spanning-tree vlan 10 root primary', 'spanning-tree portfast', 'spanning-tree bpduguard enable', 'channel-group 1 mode active', 'show etherchannel summary'] },
        { title: 'Switch security', t: '11.1', cmds: ['switchport port-security', 'switchport port-security maximum 2', 'switchport port-security mac-address sticky', 'switchport port-security violation restrict', 'ip dhcp snooping / ip dhcp snooping vlan 10', 'ip arp inspection vlan 10', 'ip dhcp snooping trust (uplinks)'] },
        { title: 'OSPFv2', t: '17.2', cmds: ['router ospf 10', 'router-id 1.1.1.1', 'network 192.168.1.0 0.0.0.255 area 0', 'passive-interface g0/0/0', 'default-information originate', 'auto-cost reference-bandwidth 1000', 'ip ospf cost 30 / ip ospf priority 255 (interface)', 'show ip ospf neighbor'] },
        { title: 'ACLs', t: '18.3', cmds: ['access-list 1 permit 192.168.10.0 0.0.0.255', 'ip access-list extended WEB', 'permit tcp 192.168.10.0 0.0.0.255 any eq 443', 'ip access-group WEB in (interface)', 'access-class 1 in (vty)', 'show access-lists'] },
        { title: 'NAT', t: '19.2', cmds: ['ip nat inside / ip nat outside (interface)', 'ip nat inside source static 192.168.20.5 209.165.200.227', 'ip nat pool P 209.165.200.226 209.165.200.230 netmask 255.255.255.224', 'ip nat inside source list 1 pool P', 'ip nat inside source list 1 interface g0/0/2 overload', 'show ip nat translations'] },
        { title: 'Verify anything', t: '1.5', cmds: ['show running-config', 'show ip interface brief', 'show ip route', 'show mac address-table', 'ping / traceroute'] },
      ],
    },
    exams: [
      { key: 'inft4732', areas, types: { mc: 24, multi: 10, open: 6 }, title: 'INFT 4732 mock final: only the announced topics', n: 40, min: 60 },
      { key: 'm1-4', mods: [1, 2, 3, 4], title: 'Modules 1–4: Switching Concepts, VLANs and Inter-VLAN Routing', n: 40, min: 60 },
      { key: 'm5-6', mods: [5, 6], title: 'Modules 5–6: Redundant Networks', n: 30, min: 45 },
      { key: 'm10-13', mods: [10, 11, 12, 13], title: 'Modules 10–13: L2 Security and WLANs', n: 40, min: 60 },
      { key: 'm14-20', mods: [14, 17, 18, 19, 20], title: 'Modules 14 and 17–20: Routing, OSPF, ACLs, NAT and Network Attacks', n: 40, min: 60 },
      { key: 'final', title: 'Full review: every module', n: 80, min: 110 },
    ],
  };
})(typeof window !== 'undefined' ? window : globalThis);
