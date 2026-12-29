/* Module 18 — ACLs: quiz questions and flashcards */
(function (root) {
  'use strict';
  const { mc, multi, order, match, tf, cli, card } = root.SRWE.QuizKit;

  /* =============================== 18.1 =============================== */
  mc('18.1', 'A packet matches no entry of an ACL. What happens?', ['It is dropped by the implicit deny', 'It is permitted', 'It is sent back to the source', 'The router reads the list again'], 'Every ACL ends with an invisible deny.');
  mc('18.1', 'Where should an extended ACL be placed?', ['As close to the source as possible', 'As close to the destination as possible', 'On every interface', 'Only on the internet router'], 'Unwanted traffic is then dropped before it uses bandwidth.');
  mc('18.1', 'Which wildcard mask matches exactly the subnet 192.168.5.32/28?', ['0.0.0.15', '0.0.0.31', '0.0.0.16', '255.255.255.240'], '255.255.255.255 minus 255.255.255.240.');
  mc('18.1', 'What does the keyword host 10.1.1.1 replace?', ['10.1.1.1 0.0.0.0', '10.1.1.1 255.255.255.255', '0.0.0.0 10.1.1.1', '10.1.1.0 0.0.0.255'], 'All 32 bits must match.');
  mc('18.1', 'What is the largest number of IPv4 ACLs you can apply to one router interface?', ['Two: one inbound and one outbound', 'One', 'Four', 'As many as you like'], 'One per direction and per protocol.');
  mc('18.1', 'Which addresses match 10.8.0.0 0.3.255.255?', ['10.8.0.0 to 10.11.255.255', '10.8.0.0 to 10.8.3.255', '10.0.0.0 to 10.8.255.255', '10.8.0.0 to 10.10.255.255'], 'The two lowest bits of the second octet are ignored: 8, 9, 10 and 11.');
  multi('18.1', 'Which two number ranges belong to standard ACLs?', 2, ['1–99', '1300–1999', '100–199', '2000–2699'], 'The other two are extended ranges.');
  multi('18.1', 'Which two statements about outbound ACLs are true?', 2, ['Packets are routed before they are filtered', 'Packets created by the router itself are not filtered', 'They are checked before the routing lookup', 'They need a different ACL number range'], 'Inbound ACLs are checked before the routing lookup.');
  order('18.1', 'Put the processing of a packet by an inbound ACL in order.', ['The packet arrives at the interface', 'The router compares it with the first entry', 'Without a match it moves to the next entry', 'The first matching entry permits or denies it', 'A permitted packet is routed'], 'Reading stops at the first match.');
  tf('18.1', 'In a wildcard mask, a 0 bit means that the address bit must match.', true, 'A 1 bit is ignored.');
  card('18.1', 'Wildcard bits: 0 and 1?', '0 = must match, 1 = ignore');
  card('18.1', 'Standard vs extended placement?', 'Standard near the destination, extended near the source');
  card('18.1', 'ACL number ranges?', 'Standard 1–99, 1300–1999. Extended 100–199, 2000–2699.');
  card('18.1', 'What ends every ACL?', 'An implicit deny any');

  /* =============================== 18.2 =============================== */
  mc('18.2', 'What does a standard ACL check?', ['Only the source IPv4 address', 'Source and destination address', 'The TCP port', 'The MAC address'], 'Everything else needs an extended ACL.');
  mc('18.2', 'Which command applies ACL 1 to incoming Telnet and SSH sessions?', ['access-class 1 in', 'ip access-group 1 in', 'access-list 1 in', 'login access 1'], 'access-class belongs on the vty lines, ip access-group on interfaces.');
  mc('18.2', 'What does no access-list 10 do?', ['Deletes the whole ACL 10', 'Deletes the last entry', 'Deletes entry 10', 'Stops ACL 10 on one interface'], 'Use sequence numbers to remove one entry.');
  mc('18.2', 'access-list 5 deny host 10.0.0.9 is the only entry, applied inbound. Which hosts can pass?', ['None', 'All except 10.0.0.9', 'Only 10.0.0.9', 'All hosts'], 'After the deny comes the implicit deny. A permit any is missing.');
  mc('18.2', 'Which command shows how many packets matched each entry?', ['show access-lists', 'show ip interface', 'show running-config', 'show ip route'], 'show ip interface shows where the list is applied.');
  multi('18.2', 'Which two entries permit only the host 172.16.1.5?', 2, ['access-list 7 permit host 172.16.1.5', 'access-list 7 permit 172.16.1.5 0.0.0.0', 'access-list 7 permit 172.16.1.5 255.255.255.255', 'access-list 7 permit any'], 'A wildcard of 255.255.255.255 ignores every bit.');
  tf('18.2', 'An ACL that is configured but not applied still filters traffic.', false, 'It has no effect until it is referenced on an interface or line.');
  cli('18.2', 'Create numbered ACL 1 that permits 192.168.10.0/24.', 'R1(config)#', 'access-list 1 permit 192.168.10.0 0.0.0.255', 'Standard numbers are 1–99.');
  cli('18.2', 'Apply ACL 1 outbound on this interface.', 'R1(config-if)#', 'ip access-group 1 out', 'Direction is seen from the router.');
  cli('18.2', 'Create the named standard ACL ADMIN.', 'R1(config)#', 'ip access-list standard ADMIN', 'The prompt changes to config-std-nacl.');
  cli('18.2', 'Allow only hosts of ACL 1 to use these vty lines.', 'R1(config-line)#', 'access-class 1 in', 'Apply it to all vty lines.');
  card('18.2', 'Apply an ACL to an interface? To vty lines?', 'ip access-group 1 in|out. access-class 1 in.');
  card('18.2', 'Remove one entry of a numbered ACL?', 'ip access-list standard 10, then no 20 (the sequence number)');
  card('18.2', 'See match counters?', 'show access-lists');
  card('18.2', 'Where is an ACL applied? Which command tells you?', 'show ip interface g0/0/1');

  /* =============================== 18.3 =============================== */
  mc('18.3', 'Which entry lets 192.168.10.0/24 open HTTPS connections to any server?', ['permit tcp 192.168.10.0 0.0.0.255 any eq 443', 'permit tcp any 192.168.10.0 0.0.0.255 eq 443', 'permit ip 192.168.10.0 0.0.0.255 any eq 443', 'permit udp 192.168.10.0 0.0.0.255 any eq 443'], 'Source first, destination port last, and HTTPS uses TCP.');
  mc('18.3', 'Which packets does the established keyword match?', ['TCP segments with the ACK or RST flag', 'All TCP SYN segments', 'UDP replies', 'ICMP echo replies'], 'So replies pass and new connections do not.');
  mc('18.3', 'Which port and transport does Telnet use?', ['TCP 23', 'TCP 22', 'UDP 23', 'TCP 25'], 'SSH uses TCP 22 and SMTP TCP 25.');
  mc('18.3', 'Users can open web servers by IP address but not by name after an ACL was applied. What is missing?', ['A permit for UDP port 53', 'A permit for TCP port 23', 'A permit for UDP port 69', 'A deny for DNS'], 'DNS queries are blocked by the implicit deny.');
  mc('18.3', 'In which order do the parts of an extended entry appear?', ['Action, protocol, source, destination, port', 'Action, source, protocol, destination, port', 'Protocol, action, destination, source, port', 'Action, protocol, destination, source, port'], 'A source port may follow the source.');
  multi('18.3', 'Which two criteria can an extended ACL use but a standard ACL cannot?', 2, ['Destination address', 'TCP or UDP port', 'Source address', 'Source MAC address'], 'Both kinds check the source IPv4 address.');
  multi('18.3', 'An ACL inbound on the internet interface should stop spoofed packets. Which two sources should it deny?', 2, ['Your own inside addresses', 'Private RFC 1918 addresses', 'The address of the DNS server you use', 'Every public address'], 'Neither should ever arrive from the internet as a source.');
  match('18.3', 'Match each service to its port.', [['SSH', 'TCP 22'], ['DNS', 'UDP 53'], ['HTTP', 'TCP 80'], ['TFTP', 'UDP 69']], 'Know the common ports by heart for ACL tasks.');
  tf('18.3', 'permit ip any any eq 80 is a valid entry.', false, 'IP has no port numbers. Use tcp.');
  cli('18.3', 'Create the named extended ACL WEB.', 'R1(config)#', 'ip access-list extended WEB', 'The prompt changes to config-ext-nacl.');
  cli('18.3', 'Permit HTTP from 192.168.10.0/24 to any destination.', 'R1(config-ext-nacl)#', 'permit tcp 192.168.10.0 0.0.0.255 any eq 80', 'www works in place of 80.', ['permit tcp 192.168.10.0 0.0.0.255 any eq www']);
  cli('18.3', 'Deny all IPv4 traffic to the host 10.0.0.5.', 'R1(config-ext-nacl)#', 'deny ip any host 10.0.0.5', 'The protocol ip covers everything.', ['deny ip any 10.0.0.5 0.0.0.0']);
  card('18.3', 'Extended ACE order?', 'permit|deny protocol source destination [eq port]');
  card('18.3', 'Ports: SSH, Telnet, SMTP, DNS, HTTP, HTTPS?', '22, 23, 25, 53, 80, 443');
  card('18.3', 'What does established do?', 'Matches TCP segments with ACK or RST: replies to inside connections');
  card('18.3', 'ACL against IP spoofing at the edge?', 'Inbound from the internet: deny inside, private and loopback source addresses');
})(typeof window !== 'undefined' ? window : globalThis);
