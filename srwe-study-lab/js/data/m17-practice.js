/* Module 17 — Single-Area OSPFv2: quiz questions and flashcards */
(function (root) {
  'use strict';
  const { mc, multi, order, match, tf, cli, card } = root.SRWE.QuizKit;

  /* =============================== 17.1 =============================== */
  mc('17.1', 'Which type of routing protocol is OSPF?', ['Link-state', 'Distance vector', 'Path vector', 'Hybrid distance vector'], 'Every router learns the full topology of its area and calculates its own paths.');
  mc('17.1', 'What is the administrative distance of OSPF on a Cisco router?', ['110', '90', '120', '1'], 'EIGRP is 90, RIP 120 and a static route 1.');
  mc('17.1', 'Which OSPF packet contains a summary of the sender’s link-state database?', ['Database Description (DBD)', 'Hello', 'Link-State Request (LSR)', 'Link-State Update (LSU)'], 'The receiver compares the DBD with its own LSDB and requests what is missing with an LSR.');
  mc('17.1', 'In which state does the DR/BDR election take place?', ['Two-Way', 'Init', 'Loading', 'Full'], 'Once both routers see each other in Hellos, they can compare priorities and router IDs.');
  mc('17.1', 'All routers have the default OSPF priority. Which one becomes the DR if they start together?', ['The one with the highest router ID', 'The one with the lowest router ID', 'The one with the highest MAC address', 'The one with the lowest cost'], 'Priority ties at 1, so the highest router ID decides.');
  mc('17.1', 'What are the default Hello and Dead intervals on Ethernet?', ['10 and 40 seconds', '5 and 15 seconds', '30 and 120 seconds', '10 and 30 seconds'], 'Dead is four times Hello. 30/120 is used on nonbroadcast multiaccess networks.');
  mc('17.1', 'Which structure is identical on all routers of one OSPF area?', ['The link-state database', 'The routing table', 'The neighbour table', 'The ARP table'], 'Each router then runs SPF from its own position, so routing tables differ.');
  multi('17.1', 'Which two statements about the DR are true?', 2, ['It reduces the number of adjacencies on a multiaccess network', 'A router with priority 0 can never become one', 'It forwards all user traffic on the segment', 'A new router with a higher priority replaces it immediately'], 'The election is not preemptive and the DR handles LSAs, not user traffic.');
  order('17.1', 'Put the link-state operation in order.', ['Establish neighbour adjacencies', 'Exchange link-state advertisements', 'Build the link-state database', 'Run the SPF algorithm', 'Choose the best routes'], 'Hello, flood, map, calculate, install.');
  match('17.1', 'Match each packet to its job.', [['Hello', 'Discovers and maintains neighbours'], ['LSR', 'Asks for missing entries'], ['LSU', 'Carries link-state advertisements'], ['LSAck', 'Confirms receipt']], 'Type 2, the DBD, summarises the database.');
  tf('17.1', 'Two DROTHER routers on the same Ethernet segment normally stay in the Two-Way state with each other.', true, 'They become Full only with the DR and the BDR.');
  card('17.1', 'Five OSPF packet types in order?', 'Hello, DBD, LSR, LSU, LSAck');
  card('17.1', 'Seven OSPF states in order?', 'Down, Init, Two-Way, ExStart, Exchange, Loading, Full');
  card('17.1', 'OSPF multicast addresses?', '224.0.0.5: all OSPF routers. 224.0.0.6: DR and BDR.');
  card('17.1', 'DR election rule?', 'Highest priority (default 1, 0 = never), then highest router ID. Not preemptive.');
  card('17.1', 'Algorithm, AD and metric of OSPF?', 'Dijkstra’s SPF, AD 110, cost');

  /* =============================== 17.2 =============================== */
  mc('17.2', 'Which wildcard mask matches the network 172.16.4.0/22?', ['0.0.3.255', '0.0.4.255', '255.255.252.0', '0.0.0.255'], '255.255.255.255 minus 255.255.252.0 is 0.0.3.255.');
  mc('17.2', 'No router-id command is configured. Loopback0 is 10.1.1.1 and G0/0/0 is 192.168.1.1, both up. What is the router ID?', ['10.1.1.1', '192.168.1.1', '0.0.0.0', '1.1.1.1'], 'A loopback address beats any physical address, even a numerically higher one.');
  mc('17.2', 'What does passive-interface g0/0/0 do in OSPF?', ['Stops OSPF messages on the interface but still advertises its network', 'Removes the network from OSPF', 'Shuts the interface down', 'Only receives Hellos and never routes'], 'Use it for LANs that have no OSPF neighbours.');
  mc('17.2', 'R1 runs router ospf 1 and R2 runs router ospf 20, both in area 0 on the same subnet. What happens?', ['They become neighbours normally', 'They fail because the process IDs differ', 'They become neighbours only over loopbacks', 'R2 takes process ID 1'], 'The process ID is locally significant.');
  mc('17.2', 'You changed the router ID on a running router. What makes it take effect?', ['clear ip ospf process', 'copy running-config startup-config', 'no shutdown on every interface', 'show ip ospf'], 'A reload works too, but interrupts more.');
  multi('17.2', 'Which two commands enable OSPF area 0 on interface G0/0/1 with address 10.0.12.1/30?', 2, ['network 10.0.12.0 0.0.0.3 area 0', 'network 10.0.12.1 0.0.0.0 area 0', 'network 10.0.12.0 255.255.255.252 area 0 only on the neighbour', 'network 10.0.13.0 0.0.0.3 area 0'], 'Both match the address 10.0.12.1.');
  tf('17.2', 'The OSPF area number must be the same on both ends of a link.', true, 'The process ID may differ, the area may not.');
  cli('17.2', 'Start OSPF process 10.', 'R1(config)#', 'router ospf 10', 'The process ID is local to the router.');
  cli('17.2', 'Set the router ID to 1.1.1.1.', 'R1(config-router)#', 'router-id 1.1.1.1', 'The command has the highest priority when the ID is chosen.');
  cli('17.2', 'Advertise 192.168.1.0/24 in area 0.', 'R1(config-router)#', 'network 192.168.1.0 0.0.0.255 area 0', 'Use a wildcard mask, not a subnet mask.');
  cli('17.2', 'Stop OSPF messages on G0/0/0 but keep advertising its network.', 'R1(config-router)#', 'passive-interface g0/0/0', 'Typical for user LANs.');
  cli('17.2', 'Make this interface win the DR election with the highest possible priority.', 'R1(config-if)#', 'ip ospf priority 255', 'The range is 0 to 255.');
  card('17.2', 'How is the OSPF router ID chosen?', '1. router-id command 2. highest loopback IPv4 3. highest active physical IPv4');
  card('17.2', 'Wildcard masks for /24, /26, /28, /30?', '0.0.0.255, 0.0.0.63, 0.0.0.15, 0.0.0.3');
  card('17.2', 'Enable OSPF directly on an interface?', 'ip ospf 10 area 0 (interface mode)');
  card('17.2', 'What does a passive interface still do?', 'Its network is still advertised. Only the OSPF messages stop.');
  card('17.2', 'How is a loopback advertised by default?', 'As a /32 host route. ip ospf network point-to-point advertises the real mask.');

  /* =============================== 17.3 =============================== */
  mc('17.3', 'What is the default OSPF cost of a Fast Ethernet interface?', ['1', '10', '100', '19'], '100 Mbps / 100 Mbps = 1. (19 is an STP cost.)');
  mc('17.3', 'A route shows O 10.1.1.0/24 [110/3]. What does the 3 mean?', ['The OSPF cost of the path', 'The administrative distance', 'The number of routers', 'The area number'], '110 is the administrative distance and 3 the metric.');
  mc('17.3', 'How does another OSPF router display a default route sent with default-information originate?', ['O*E2 0.0.0.0/0', 'S* 0.0.0.0/0', 'O IA 0.0.0.0/0', 'C 0.0.0.0/0'], 'It is an external type 2 route and the candidate default.');
  mc('17.3', 'Two neighbours stay in ExStart. What is the most likely cause?', ['Different MTU sizes', 'Different process IDs', 'Different hostnames', 'Too many VLANs'], 'Hellos work, but large DBD packets are rejected.');
  mc('17.3', 'With auto-cost reference-bandwidth 1000, what is the cost of a 100 Mbps interface?', ['10', '1', '100', '1000'], '1000 / 100 = 10.');
  multi('17.3', 'Which three settings must match before two OSPF routers become neighbours?', 3, ['Area ID', 'Hello and Dead intervals', 'Subnet and mask', 'Process ID', 'Router ID'], 'The router IDs must in fact be different.');
  multi('17.3', 'Which two commands show the OSPF router ID of the local router?', 2, ['show ip protocols', 'show ip ospf', 'show ip interface brief', 'show vlan brief'], 'show ip ospf neighbor lists the IDs of the neighbours, not your own.');
  tf('17.3', 'The cost of an OSPF route adds up the outgoing interfaces along the path.', true, 'Costs of incoming interfaces are not counted.');
  cli('17.3', 'Show the OSPF neighbours and their states.', 'R1#', 'show ip ospf neighbor', 'Look for FULL, or 2WAY between DROTHERs.');
  cli('17.3', 'Advertise this router’s default route to the other OSPF routers.', 'R2(config-router)#', 'default-information originate', 'The router needs a default route itself.');
  cli('17.3', 'Set the OSPF cost of this interface to 30.', 'R1(config-if)#', 'ip ospf cost 30', 'It overrides the calculated cost.');
  cli('17.3', 'Set the reference bandwidth to 1 Gbps.', 'R1(config-router)#', 'auto-cost reference-bandwidth 1000', 'The value is in Mbps. Configure it on all routers.');
  card('17.3', 'OSPF cost formula?', 'Reference bandwidth (default 100 Mbps) / interface bandwidth, at least 1');
  card('17.3', 'What must match between OSPF neighbours?', 'Area, subnet and mask, Hello and Dead timers, authentication (and MTU to reach Full). Router IDs must differ.');
  card('17.3', 'Share a default route with OSPF?', 'ip route 0.0.0.0 0.0.0.0 … and default-information originate');
  card('17.3', 'First command when OSPF routes are missing?', 'show ip ospf neighbor');
})(typeof window !== 'undefined' ? window : globalThis);
