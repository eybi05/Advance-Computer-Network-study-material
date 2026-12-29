/* Packet Tracer labs, modules 17–19 (same format as labs1.js). */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};
  const K = SRWE.LabKit;
  const L = SRWE.labs = SRWE.labs || [];
  const SW = '2960-24TT', RT3 = 'ISR4331', PC = 'PC-PT', SRV = 'Server-PT';
  const up = (ifc, ip, mask) => ['interface ' + ifc, 'ip address ' + ip + ' ' + (mask || '255.255.255.0'), 'no shutdown'];

  /* ================================================================ M17 */
  L.push({
    id: 'm17-ospf', module: 17, topics: ['17.1', '17.2', '17.3'], level: 'Guided', minutes: 35,
    title: 'Single-Area OSPFv2',
    goal: 'Connect three routers with OSPF in area 0, keep Hellos off the user LANs, and share a default route.',
    scenario: '<p>R1, R2 and R3 form a triangle, and each has one LAN. All interfaces are addressed already. Loopback 0 on R2 stands in for the internet. No router knows a remote network yet.</p>',
    devices: [{ id: 'R1', type: 'router', model: RT3, x: 18, y: 34 }, { id: 'R2', type: 'router', model: RT3, x: 50, y: 6, note: 'Lo0 203.0.113.1' }, { id: 'R3', type: 'router', model: RT3, x: 82, y: 34 },
      { id: 'PC1', type: 'pc', model: PC, x: 18, y: 62, note: '192.168.1.10' }, { id: 'PC2', type: 'pc', model: PC, x: 86, y: 6, note: '192.168.2.10' }, { id: 'PC3', type: 'pc', model: PC, x: 82, y: 62, note: '192.168.3.10' }],
    links: [['R1', 'G0/0/1', 'R2', 'G0/0/1', 'cross'], ['R1', 'G0/0/2', 'R3', 'G0/0/2', 'cross'], ['R2', 'G0/0/2', 'R3', 'G0/0/1', 'cross'],
      ['PC1', 'NIC', 'R1', 'G0/0/0', 'cross'], ['PC2', 'NIC', 'R2', 'G0/0/0', 'cross'], ['PC3', 'NIC', 'R3', 'G0/0/0', 'cross']],
    addressing: [['R1', 'G0/0/0', '192.168.1.1/24', ''], ['R1', 'G0/0/1', '10.0.12.1/30', ''], ['R1', 'G0/0/2', '10.0.13.1/30', ''],
      ['R2', 'G0/0/0', '192.168.2.1/24', ''], ['R2', 'G0/0/1', '10.0.12.2/30', ''], ['R2', 'G0/0/2', '10.0.23.1/30', ''], ['R2', 'Lo0', '203.0.113.1/24', ''],
      ['R3', 'G0/0/0', '192.168.3.1/24', ''], ['R3', 'G0/0/1', '10.0.23.2/30', ''], ['R3', 'G0/0/2', '10.0.13.2/30', ''],
      ['PC1', 'NIC', '192.168.1.10/24', '192.168.1.1'], ['PC2', 'NIC', '192.168.2.10/24', '192.168.2.1'], ['PC3', 'NIC', '192.168.3.10/24', '192.168.3.1']],
    ptNotes: ['Neighbours need up to 40 seconds to reach FULL. The link lights do not show the OSPF state; use <code>show ip ospf neighbor</code>.'],
    start: {
      R1: ['hostname R1'].concat(up('g0/0/0', '192.168.1.1'), up('g0/0/1', '10.0.12.1', '255.255.255.252'), up('g0/0/2', '10.0.13.1', '255.255.255.252')),
      R2: ['hostname R2'].concat(up('g0/0/0', '192.168.2.1'), up('g0/0/1', '10.0.12.2', '255.255.255.252'), up('g0/0/2', '10.0.23.1', '255.255.255.252'), ['interface loopback 0', 'ip address 203.0.113.1 255.255.255.0']),
      R3: ['hostname R3'].concat(up('g0/0/0', '192.168.3.1'), up('g0/0/1', '10.0.23.2', '255.255.255.252'), up('g0/0/2', '10.0.13.2', '255.255.255.252')),
    },
    tasks: [
      { part: 'OSPF', text: 'Start OSPF process 10 on every router, with router IDs 1.1.1.1 (R1), 2.2.2.2 (R2) and 3.3.3.3 (R3).',
        check: K.all(...[1, 2, 3].map((n) => K.ospfLines('R' + n, [new RegExp('^router-id ' + [n, n, n, n].join('\\.') + '$'), 'The router ID should be ' + [n, n, n, n].join('.')]))), cmds: ['router ospf 10', 'router-id 1.1.1.1'] },
      { part: 'OSPF', text: 'On R1, enable OSPF in area 0 for its LAN and both router links.', hint: 'A /30 has the wildcard mask 0.0.0.3.', check: K.ospfOn('R1', ['G0/0/0', 'G0/0/1', 'G0/0/2']),
        cmds: ['network 192.168.1.0 0.0.0.255 area 0', 'network 10.0.12.0 0.0.0.3 area 0', 'network 10.0.13.0 0.0.0.3 area 0'] },
      { part: 'OSPF', text: 'Do the same on R2 and R3. Leave Loopback 0 out of OSPF.', check: K.all(K.ospfOn('R2', ['G0/0/0', 'G0/0/1', 'G0/0/2']), K.ospfOn('R3', ['G0/0/0', 'G0/0/1', 'G0/0/2'])),
        cmds: ['R2: network 192.168.2.0 0.0.0.255 area 0, network 10.0.12.0 0.0.0.3 area 0, network 10.0.23.0 0.0.0.3 area 0', 'R3: network 192.168.3.0 0.0.0.255 area 0, network 10.0.23.0 0.0.0.3 area 0, network 10.0.13.0 0.0.0.3 area 0'] },
      { part: 'OSPF', text: 'Make the LAN interface G0/0/0 passive on all three routers.', check: K.all(K.passive('R1', 'G0/0/0'), K.passive('R2', 'G0/0/0'), K.passive('R3', 'G0/0/0')), cmds: ['passive-interface g0/0/0'] },
      { part: 'Default route', text: 'On R2, create a default route out of Loopback 0 and advertise it with OSPF.', check: K.all(K.route('R2', '0.0.0.0', '0.0.0.0', 'Lo0'), K.ospfLines('R2', [/^default-information originate/, 'default-information originate is missing'])),
        cmds: ['ip route 0.0.0.0 0.0.0.0 loopback 0', 'router ospf 10', 'default-information originate'] },
      { part: 'DR election', text: 'Give R1 the OSPF priority 255 on G0/0/1.', check: (h) => { const i = h.run('R1').intf('G0/0/1'); return (!!i && i.has(/^ip ospf priority 255$/)) || 'G0/0/1 on R1 has no ip ospf priority 255.'; }, cmds: ['interface g0/0/1', 'ip ospf priority 255'] },
      { part: 'DR election', text: 'The election already happened. Does the new priority make R1 the DR at once? (yes/no)', hint: 'Is the election preemptive?', answer: ['no', 'n'] },
      { part: 'Verify', text: '<code>show ip ospf neighbor</code> on R1 lists 2.2.2.2 and 3.3.3.3 as FULL.', check: K.ospfFull('R1', ['2.2.2.2', '3.3.3.3']) },
      { part: 'Verify', text: 'R1 has learned the LANs of R2 and R3 with OSPF.', check: K.all(K.inTable('R1', 'O', '192.168.2.0', 24), K.inTable('R1', 'O', '192.168.3.0', 24)) },
      { part: 'Verify', text: 'R1 shows the default route as O*E2.', check: K.inTable('R1', 'O', '0.0.0.0', 0, '10.0.12.2') },
      { part: 'Verify', text: 'What is the OSPF cost of R1\'s route to 192.168.3.0/24?', answer: (h) => { const r = h.route('R1').find('192.168.3.0', 24)[0]; return r && r.metric !== null ? [String(r.metric)] : []; } },
      { part: 'Verify', text: 'From PC1, ping PC3 and the “internet” address 203.0.113.1.', check: K.all(K.ping('PC1', '192.168.3.10'), K.ping('PC1', '203.0.113.1')) },
    ],
    collect: { R1: ['show running-config', 'show ip ospf neighbor', 'show ip route'], R2: ['show running-config'], R3: ['show running-config'], PC1: ['ping 192.168.3.10', 'ping 203.0.113.1'] },
    solution: {
      R1: ['router ospf 10', 'router-id 1.1.1.1', 'network 192.168.1.0 0.0.0.255 area 0', 'network 10.0.12.0 0.0.0.3 area 0', 'network 10.0.13.0 0.0.0.3 area 0', 'passive-interface GigabitEthernet0/0/0', 'exit', 'interface g0/0/1', 'ip ospf priority 255'],
      R2: ['router ospf 10', 'router-id 2.2.2.2', 'network 192.168.2.0 0.0.0.255 area 0', 'network 10.0.12.0 0.0.0.3 area 0', 'network 10.0.23.0 0.0.0.3 area 0', 'passive-interface GigabitEthernet0/0/0', 'default-information originate', 'exit', 'ip route 0.0.0.0 0.0.0.0 Loopback0'],
      R3: ['router ospf 10', 'router-id 3.3.3.3', 'network 192.168.3.0 0.0.0.255 area 0', 'network 10.0.23.0 0.0.0.3 area 0', 'network 10.0.13.0 0.0.0.3 area 0', 'passive-interface GigabitEthernet0/0/0'],
    },
  });

  /* ================================================================ M18 */
  const lan20 = (p) => Object.assign({ src: '192.168.20.10', dst: '10.0.0.5' }, p);
  L.push({
    id: 'm18-acl', module: 18, topics: ['18.1', '18.2', '18.3', '20.2'], level: 'Guided', minutes: 35,
    title: 'Standard and Extended IPv4 ACLs',
    goal: 'Restrict router management, block one host with a standard ACL, and filter a LAN by service with an extended ACL.',
    scenario: '<p>R1 connects the admin LAN (192.168.10.0/24), the staff LAN (192.168.20.0/24) and the server network. Everything can reach everything at the start, and Telnet to R1 is open to everybody (password <code>cisco</code>).</p>',
    devices: [{ id: 'R1', type: 'router', model: RT3, x: 50, y: 10 }, { id: 'PC1', type: 'pc', model: PC, x: 14, y: 10, note: '192.168.10.10' }, { id: 'Server', type: 'server', model: SRV, x: 86, y: 10, note: '10.0.0.5' },
      { id: 'S1', type: 'switch', model: SW, x: 50, y: 36 }, { id: 'PC2', type: 'pc', model: PC, x: 30, y: 62, note: '192.168.20.10' }, { id: 'PC3', type: 'pc', model: PC, x: 70, y: 62, note: '192.168.20.20' }],
    links: [['PC1', 'NIC', 'R1', 'G0/0/0', 'cross'], ['R1', 'G0/0/1', 'S1', 'G0/1', 'straight'], ['Server', 'NIC', 'R1', 'G0/0/2', 'cross'], ['PC2', 'NIC', 'S1', 'Fa0/1', 'straight'], ['PC3', 'NIC', 'S1', 'Fa0/2', 'straight']],
    addressing: [['R1', 'G0/0/0', '192.168.10.1/24', ''], ['R1', 'G0/0/1', '192.168.20.1/24', ''], ['R1', 'G0/0/2', '10.0.0.1/24', ''],
      ['PC1', 'NIC', '192.168.10.10/24', '192.168.10.1'], ['PC2', 'NIC', '192.168.20.10/24', '192.168.20.1'], ['PC3', 'NIC', '192.168.20.20/24', '192.168.20.1'], ['Server', 'NIC', '10.0.0.5/24', '10.0.0.1']],
    ptNotes: ['S1 needs no configuration.', 'The server runs HTTP and HTTPS by default. Test with <b>Desktop > Web Browser</b> on PC2.'],
    start: { R1: ['hostname R1', 'enable secret class'].concat(up('g0/0/0', '192.168.10.1'), up('g0/0/1', '192.168.20.1'), up('g0/0/2', '10.0.0.1'), ['line vty 0 4', 'password cisco', 'login']) },
    tasks: [
      { part: 'Management', text: 'Create a numbered standard ACL that permits only PC1, and apply it to vty lines 0–4.', hint: 'Lines use <code>access-class</code>, not <code>ip access-group</code>.',
        check: K.vtyAcl('R1', 0, 4, [[{ src: '192.168.10.10' }, 'permit', 'PC1'], [{ src: '192.168.20.10' }, 'deny', 'PC2'], [{ src: '192.168.10.11' }, 'deny', 'other hosts of the admin LAN']]),
        cmds: ['access-list 1 permit host 192.168.10.10', 'line vty 0 4', 'access-class 1 in'] },
      { part: 'Management', text: 'Test it: <code>telnet 192.168.10.1</code> works on PC1, and <code>telnet 192.168.20.1</code> is refused on PC2.',
        check: (h) => (!h.remote('PC1', 'telnet', '192.168.10.1').ok ? 'PC1 should be able to open a Telnet session.' : h.remote('PC2', 'telnet', '192.168.20.1').ok ? 'PC2 can still open a Telnet session.' : true) },
      { part: 'Standard ACL', text: 'Block PC3 from the server network with a named standard ACL <b>NO-PC3</b>; all others may pass. Place it close to the destination.', hint: 'Outbound on G0/0/2. Think about the implicit deny.',
        check: K.aclOn('R1', 'G0/0/2', 'out', [[{ src: '192.168.20.20' }, 'deny', 'PC3'], [{ src: '192.168.20.10' }, 'permit', 'PC2'], [{ src: '192.168.10.10' }, 'permit', 'PC1']]),
        cmds: ['ip access-list standard NO-PC3', 'deny host 192.168.20.20', 'permit any', 'exit', 'interface g0/0/2', 'ip access-group NO-PC3 out'] },
      { part: 'Standard ACL', text: 'PC3 cannot ping the server, but still reaches PC1.', check: K.all(K.noPing('PC3', '10.0.0.5'), K.ping('PC3', '192.168.10.10')) },
      { part: 'Extended ACL', text: 'Create a named extended ACL <b>STAFF-IN</b>, inbound on G0/0/1. The staff LAN may use HTTP, HTTPS and ping (ICMP) to the server 10.0.0.5, and nothing else on it. It may reach every other destination.', hint: 'Two permits for tcp, one for icmp, then a deny for the server, then a permit for the rest.',
        check: K.aclOn('R1', 'G0/0/1', 'in', [[lan20({ proto: 'tcp', dport: 80 }), 'permit', 'HTTP to the server'], [lan20({ proto: 'tcp', dport: 443 }), 'permit', 'HTTPS to the server'], [lan20({ proto: 'icmp', icmp: 'echo' }), 'permit', 'ping to the server'],
          [lan20({ proto: 'tcp', dport: 21 }), 'deny', 'FTP to the server'], [lan20({ proto: 'udp', dport: 69 }), 'deny', 'TFTP to the server'], [lan20({ proto: 'tcp', dport: 22, dst: '192.168.10.10' }), 'permit', 'traffic to other networks']]),
        cmds: ['ip access-list extended STAFF-IN', 'permit tcp 192.168.20.0 0.0.0.255 host 10.0.0.5 eq 80', 'permit tcp 192.168.20.0 0.0.0.255 host 10.0.0.5 eq 443', 'permit icmp 192.168.20.0 0.0.0.255 host 10.0.0.5', 'deny ip any host 10.0.0.5', 'permit ip 192.168.20.0 0.0.0.255 any', 'exit', 'interface g0/0/1', 'ip access-group STAFF-IN in'] },
      { part: 'Extended ACL', text: 'Make sure STAFF-IN also drops packets with a <b>spoofed</b> source, that is any source outside 192.168.20.0/24.', hint: 'The last permit should name the LAN, not <code>any</code>.',
        check: K.aclOn('R1', 'G0/0/1', 'in', [[{ proto: 'tcp', src: '172.16.9.9', dst: '192.168.10.10', dport: 80 }, 'deny', 'a spoofed source 172.16.9.9'], [{ proto: 'icmp', icmp: 'echo', src: '192.168.10.10', dst: '10.0.0.5' }, 'deny', 'a spoofed source from the admin LAN']]) },
      { part: 'Verify', text: 'PC2 can ping the server.', check: K.ping('PC2', '10.0.0.5') },
      { part: 'Verify', text: 'PC2 opens http://10.0.0.5 in the web browser, but <code>ftp 10.0.0.5</code> fails.', self: true },
      { part: 'Verify', text: 'Why is the standard ACL placed near the destination? Which one field does it check? (two words)', answer: ['source address', 'source ip', 'source ipv4', 'the source address', 'source addresses'] },
    ],
    collect: { R1: ['show running-config', 'show access-lists'], PC1: ['telnet 192.168.10.1'], PC2: ['telnet 192.168.20.1', 'ping 10.0.0.5'], PC3: ['ping 10.0.0.5', 'ping 192.168.10.10'] },
    solution: { R1: ['access-list 1 permit host 192.168.10.10', 'ip access-list standard NO-PC3', 'deny host 192.168.20.20', 'permit any', 'exit', 'ip access-list extended STAFF-IN', 'permit tcp 192.168.20.0 0.0.0.255 host 10.0.0.5 eq www', 'permit tcp 192.168.20.0 0.0.0.255 host 10.0.0.5 eq 443',
      'permit icmp 192.168.20.0 0.0.0.255 host 10.0.0.5', 'deny ip any host 10.0.0.5', 'permit ip 192.168.20.0 0.0.0.255 any', 'exit', 'interface g0/0/2', 'ip access-group NO-PC3 out', 'interface g0/0/1', 'ip access-group STAFF-IN in', 'line vty 0 4', 'access-class 1 in'] },
  });

  /* ================================================================ M19 */
  const IN = '192.168.10.', SERVER = '192.168.20.5', PUB = '209.165.200.227';
  L.push({
    id: 'm19-nat', module: 19, topics: ['19.1', '19.2'], level: 'Guided', minutes: 30,
    title: 'Static NAT and PAT',
    goal: 'Give a private LAN internet access through one public address, and publish an inside server.',
    scenario: '<p>R1 is the edge router. The provider router ISP knows only the public network 209.165.200.224/29, so packets with private source addresses get no answer. The host <b>Web</b> stands in for the internet.</p>',
    devices: [{ id: 'R1', type: 'router', model: RT3, x: 42, y: 26 }, { id: 'ISP', type: 'router', model: RT3, x: 68, y: 26 }, { id: 'Web', type: 'server', model: SRV, x: 92, y: 26, note: '203.0.113.10' },
      { id: 'S1', type: 'switch', model: SW, x: 18, y: 26 }, { id: 'PC1', type: 'pc', model: PC, x: 6, y: 54, note: '192.168.10.10' }, { id: 'PC2', type: 'pc', model: PC, x: 30, y: 54, note: '192.168.10.11' }, { id: 'Server', type: 'server', model: SRV, x: 58, y: 54, note: '192.168.20.5' }],
    links: [['S1', 'G0/1', 'R1', 'G0/0/0', 'straight'], ['PC1', 'NIC', 'S1', 'Fa0/1', 'straight'], ['PC2', 'NIC', 'S1', 'Fa0/2', 'straight'], ['Server', 'NIC', 'R1', 'G0/0/1', 'cross'], ['R1', 'G0/0/2', 'ISP', 'G0/0/0', 'cross'], ['Web', 'NIC', 'ISP', 'G0/0/1', 'cross']],
    addressing: [['R1', 'G0/0/0', '192.168.10.1/24', ''], ['R1', 'G0/0/1', '192.168.20.1/24', ''], ['R1', 'G0/0/2', '209.165.200.225/29', ''], ['ISP', 'G0/0/0', '209.165.200.226/29', ''], ['ISP', 'G0/0/1', '203.0.113.1/24', ''],
      ['PC1', 'NIC', '192.168.10.10/24', '192.168.10.1'], ['PC2', 'NIC', '192.168.10.11/24', '192.168.10.1'], ['Server', 'NIC', '192.168.20.5/24', '192.168.20.1'], ['Web', 'NIC', '203.0.113.10/24', '203.0.113.1']],
    ptNotes: ['PAT entries for pings disappear after about a minute. Ping, then run <code>show ip nat translations</code> right away.', 'S1 and ISP need no work from you.'],
    start: {
      R1: ['hostname R1'].concat(up('g0/0/0', '192.168.10.1'), up('g0/0/1', '192.168.20.1'), up('g0/0/2', '209.165.200.225', '255.255.255.248'), ['exit', 'ip route 0.0.0.0 0.0.0.0 209.165.200.226']),
      ISP: ['hostname ISP'].concat(up('g0/0/0', '209.165.200.226', '255.255.255.248'), up('g0/0/1', '203.0.113.1')),
    },
    tasks: [
      { part: 'Before', text: 'PC1 pings Web (203.0.113.10) before NAT exists. Does it work? (yes/no)', hint: 'Does ISP have a route back to 192.168.10.0/24?', answer: ['no', 'n'] },
      { part: 'Interfaces', text: 'Mark G0/0/0 and G0/0/1 as inside, and G0/0/2 as outside.', check: K.all(K.natSide('R1', 'G0/0/0', 'inside'), K.natSide('R1', 'G0/0/1', 'inside'), K.natSide('R1', 'G0/0/2', 'outside')),
        cmds: ['interface g0/0/0', 'ip nat inside', 'interface g0/0/1', 'ip nat inside', 'interface g0/0/2', 'ip nat outside', 'exit'] },
      { part: 'Static NAT', text: 'Publish Server (192.168.20.5) as 209.165.200.227.', hint: 'Inside local first, then inside global.',
        check: K.has('R1', /^ip nat inside source static 192\.168\.20\.5 209\.165\.200\.227$/, 'The static mapping 192.168.20.5 to 209.165.200.227 is missing.'), cmds: ['ip nat inside source static 192.168.20.5 209.165.200.227'] },
      { part: 'PAT', text: 'Let all hosts of 192.168.10.0/24, and only them, share the address of G0/0/2.', hint: 'A standard ACL selects the hosts; <code>overload</code> makes it PAT.',
        check: (h) => {
          const c = h.run('R1'), m = c.find(/^ip nat inside source list (\S+) interface (\S+) overload$/);
          if (!m) return 'There is no ip nat inside source list … interface … overload.';
          if (h.PT.ifKey(m[2]) !== h.PT.ifKey('G0/0/2')) return 'PAT uses ' + m[2] + ', expected G0/0/2.';
          const a = c.acl(m[1]);
          if (!a) return 'ACL ' + m[1] + ' does not exist.';
          if (a.test({ src: IN + '10' }) !== 'permit' || a.test({ src: IN + '250' }) !== 'permit') return 'ACL ' + m[1] + ' does not permit all of 192.168.10.0/24.';
          return a.test({ src: '192.168.20.5' }) === 'deny' || 'ACL ' + m[1] + ' permits more than 192.168.10.0/24.';
        },
        cmds: ['access-list 1 permit 192.168.10.0 0.0.0.255', 'ip nat inside source list 1 interface g0/0/2 overload'] },
      { part: 'Verify', text: 'PC1 and PC2 ping Web (203.0.113.10).', check: K.all(K.ping('PC1', '203.0.113.10'), K.ping('PC2', '203.0.113.10')) },
      { part: 'Verify', text: '<code>show ip nat translations</code> on R1 shows PC1 behind 209.165.200.225, and the static entry of Server.', check: K.all(K.translated('R1', IN + '10', '209.165.200.225'), K.translated('R1', SERVER, PUB)) },
      { part: 'Verify', text: 'From Web, ping 209.165.200.227. The answer comes from the inside server.', check: K.ping('Web', PUB) },
      { part: 'Concepts', text: 'What is 209.165.200.225 called from the point of view of PC1? (inside/outside + local/global)', answer: ['inside global', 'inside global address'] },
      { part: 'Concepts', text: 'Can Web start a connection to PC1? (yes/no)', hint: 'Is there a permanent mapping for PC1?', answer: ['no', 'n'] },
    ],
    collect: { R1: ['show running-config', 'show ip nat translations'], PC1: ['ping 203.0.113.10'], PC2: ['ping 203.0.113.10'], Web: ['ping 209.165.200.227'] },
    solution: { R1: ['interface g0/0/0', 'ip nat inside', 'interface g0/0/1', 'ip nat inside', 'interface g0/0/2', 'ip nat outside', 'exit', 'ip nat inside source static 192.168.20.5 209.165.200.227', 'access-list 1 permit 192.168.10.0 0.0.0.255', 'ip nat inside source list 1 interface GigabitEthernet0/0/2 overload'] },
  });
})(typeof window !== 'undefined' ? window : globalThis);
