/* Command drills for modules 17–19 (same format as drills.js). */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};
  const st = (task, answer, prompt, extra) => Object.assign({ task, answer, prompt }, extra || {});
  const D = SRWE.drills = SRWE.drills || [];
  D.push(
    {
      id: 'd-ospf', t: '17.2', title: 'Single-area OSPFv2', dev: '4321',
      intro: 'R1 has LAN 192.168.1.0/24 on G0/0/0 and a /30 link 10.0.12.0 to R2 on G0/0/1.',
      steps: [
        st('Enter global configuration mode.', 'configure terminal', 'R1#'),
        st('Start OSPF process 10.', 'router ospf 10', 'R1(config)#'),
        st('Set the router ID to 1.1.1.1.', 'router-id 1.1.1.1', 'R1(config-router)#'),
        st('Advertise the LAN in area 0.', 'network 192.168.1.0 0.0.0.255 area 0', 'R1(config-router)#'),
        st('Advertise the /30 link in area 0.', 'network 10.0.12.0 0.0.0.3 area 0', 'R1(config-router)#'),
        st('Send no Hellos into the LAN.', 'passive-interface g0/0/0', 'R1(config-router)#'),
        st('Set the reference bandwidth to 1 Gbps.', 'auto-cost reference-bandwidth 1000', 'R1(config-router)#', { out: ['% OSPF: Reference bandwidth is changed.', '        Please ensure reference bandwidth is consistent across all routers.'] }),
        st('Return to privileged EXEC mode.', 'end', 'R1(config-router)#'),
        st('Show the neighbours.', 'show ip ospf neighbor', 'R1#', { out: ['Neighbor ID     Pri   State           Dead Time   Address         Interface', '2.2.2.2           1   FULL/DR         00:00:36    10.0.12.2       GigabitEthernet0/0/1'] }),
      ],
    },
    {
      id: 'd-ospf-tune', t: '17.3', title: 'OSPF default route, cost and priority', dev: '4321',
      intro: 'R2 connects to the internet and shares its default route. Its link G0/0/1 should win the DR election.',
      steps: [
        st('Create a default route to 203.0.113.1.', 'ip route 0.0.0.0 0.0.0.0 203.0.113.1', 'R2(config)#'),
        st('Enter OSPF process 10.', 'router ospf 10', 'R2(config)#'),
        st('Advertise the default route.', 'default-information originate', 'R2(config-router)#'),
        st('Go to interface G0/0/1.', 'interface g0/0/1', 'R2(config-router)#'),
        st('Set the highest OSPF priority.', 'ip ospf priority 255', 'R2(config-if)#'),
        st('Set the OSPF cost to 30.', 'ip ospf cost 30', 'R2(config-if)#'),
        st('Return to privileged EXEC mode.', 'end', 'R2(config-if)#'),
        st('Restart OSPF so that the priority counts.', 'clear ip ospf process', 'R2#', { out: ['Reset ALL OSPF processes? [no]: yes'] }),
        st('Show the OSPF details of G0/0/1.', 'show ip ospf interface g0/0/1', 'R2#'),
      ],
    },
    {
      id: 'd-acl-std', t: '18.2', title: 'Standard ACL on the vty lines', dev: '4321',
      intro: 'Only the admin PC 192.168.10.10 may open remote sessions to R1.',
      steps: [
        st('Create ACL 1 that permits only the host 192.168.10.10.', 'access-list 1 permit host 192.168.10.10', 'R1(config)#', { accept: ['access-list 1 permit 192.168.10.10 0.0.0.0', 'access-list 1 permit 192.168.10.10'] }),
        st('Enter all five vty lines.', 'line vty 0 4', 'R1(config)#'),
        st('Apply the ACL to incoming sessions.', 'access-class 1 in', 'R1(config-line)#'),
        st('Return to privileged EXEC mode.', 'end', 'R1(config-line)#'),
        st('Show the ACL with its counters.', 'show access-lists', 'R1#', { out: ['Standard IP access list 1', '    10 permit host 192.168.10.10'] }),
      ],
    },
    {
      id: 'd-acl-ext', t: '18.3', title: 'Named extended ACL', dev: '4321',
      intro: 'LAN 192.168.20.0/24 on G0/0/1 may use only HTTP and HTTPS to server 10.0.0.5, and may reach everything else.',
      steps: [
        st('Create the extended ACL LAN20-IN.', 'ip access-list extended LAN20-IN', 'R1(config)#'),
        st('Permit HTTP from the LAN to the server.', 'permit tcp 192.168.20.0 0.0.0.255 host 10.0.0.5 eq 80', 'R1(config-ext-nacl)#', { accept: ['permit tcp 192.168.20.0 0.0.0.255 host 10.0.0.5 eq www'] }),
        st('Permit HTTPS from the LAN to the server.', 'permit tcp 192.168.20.0 0.0.0.255 host 10.0.0.5 eq 443', 'R1(config-ext-nacl)#'),
        st('Deny all other IPv4 traffic from anywhere to the server.', 'deny ip any host 10.0.0.5', 'R1(config-ext-nacl)#'),
        st('Permit all remaining traffic of the LAN.', 'permit ip 192.168.20.0 0.0.0.255 any', 'R1(config-ext-nacl)#'),
        st('Go to interface G0/0/1.', 'interface g0/0/1', 'R1(config-ext-nacl)#'),
        st('Filter packets that arrive from the LAN.', 'ip access-group LAN20-IN in', 'R1(config-if)#'),
      ],
    },
    {
      id: 'd-nat', t: '19.2', title: 'Static NAT and PAT', dev: '4321',
      intro: 'G0/0/0 faces the LAN 192.168.10.0/24, G0/0/1 faces the provider. Server 192.168.10.5 needs its own public address.',
      steps: [
        st('Go to interface G0/0/0.', 'interface g0/0/0', 'R1(config)#'),
        st('Mark it as the inside.', 'ip nat inside', 'R1(config-if)#'),
        st('Go to interface G0/0/1.', 'interface g0/0/1', 'R1(config-if)#'),
        st('Mark it as the outside.', 'ip nat outside', 'R1(config-if)#'),
        st('Leave interface mode.', 'exit', 'R1(config-if)#'),
        st('Map the server to 209.165.200.227.', 'ip nat inside source static 192.168.10.5 209.165.200.227', 'R1(config)#'),
        st('Create ACL 1 for the LAN.', 'access-list 1 permit 192.168.10.0 0.0.0.255', 'R1(config)#'),
        st('Let the LAN share the address of G0/0/1.', 'ip nat inside source list 1 interface g0/0/1 overload', 'R1(config)#'),
        st('Return to privileged EXEC mode.', 'end', 'R1(config)#'),
        st('Show the translations.', 'show ip nat translations', 'R1#', { out: ['Pro  Inside global     Inside local       Outside local      Outside global', '---  209.165.200.227   192.168.10.5       ---                ---'] }),
      ],
    },
  );
})(typeof window !== 'undefined' ? window : globalThis);
