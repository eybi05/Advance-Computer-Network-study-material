/* Module 19 — NAT for IPv4: quiz questions and flashcards */
(function (root) {
  'use strict';
  const { mc, multi, order, match, tf, cli, card } = root.SRWE.QuizKit;

  /* =============================== 19.1 =============================== */
  mc('19.1', 'PC 192.168.1.10 appears on the internet as 198.51.100.7. What is 198.51.100.7 called?', ['Inside global address', 'Inside local address', 'Outside global address', 'Outside local address'], 'It belongs to the inside host and is seen from the global side.');
  mc('19.1', 'Which NAT type lets hundreds of hosts share one public address?', ['PAT (NAT overload)', 'Static NAT', 'Dynamic NAT', 'NAT64'], 'Port numbers keep the sessions apart.');
  mc('19.1', 'Which NAT type suits an inside web server that internet users must reach?', ['Static NAT', 'Dynamic NAT', 'PAT without port forwarding', 'No NAT type can do it'], 'The mapping is permanent, so clients can start the connection.');
  mc('19.1', 'Which address is private?', ['172.20.5.1', '172.32.5.1', '192.169.1.1', '11.0.0.1'], '172.16.0.0/12 ends at 172.31.255.255.');
  mc('19.1', 'A dynamic NAT pool has 5 addresses and all are in use. What happens to the sixth host?', ['Its packets are dropped until an address is free', 'It shares an address through ports', 'It uses its private address on the internet', 'The oldest translation is removed'], 'Dynamic NAT is one to one. Sharing needs overload.');
  mc('19.1', 'What does PAT use to tell ICMP sessions apart?', ['The query ID', 'The TCP port', 'The MAC address', 'The TTL'], 'ICMP has no ports.');
  multi('19.1', 'Which two are disadvantages of NAT?', 2, ['End-to-end addressing is lost', 'Tunnelling protocols become more complicated', 'It uses more public addresses', 'It forces you to renumber the inside network'], 'NAT saves public addresses and keeps inside addressing stable.');
  multi('19.1', 'Which three ranges are private IPv4 addresses?', 3, ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '169.254.0.0/16', '172.0.0.0/8'], '169.254.0.0/16 is link-local (APIPA).');
  match('19.1', 'Match each name to the address.', [['Inside local', 'Private address of the inside host'], ['Inside global', 'Public address of the inside host'], ['Outside global', 'Public address of the outside host']], 'Inside or outside: whose address. Local or global: seen from where.');
  tf('19.1', 'NAT replaces the need for a firewall.', false, 'It hides addresses but does not inspect or filter traffic.');
  card('19.1', 'Private IPv4 ranges?', '10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16');
  card('19.1', 'Inside local vs inside global?', 'Local: the host’s private address. Global: its public address after NAT.');
  card('19.1', 'Three NAT types?', 'Static 1:1, dynamic 1:1 from a pool, PAT many:1 using ports');
  card('19.1', 'Which address changes when a packet leaves?', 'The source: inside local becomes inside global');

  /* =============================== 19.2 =============================== */
  mc('19.2', 'Which keyword turns dynamic NAT into PAT?', ['overload', 'static', 'pool', 'extendable'], 'It allows many inside hosts per public address.');
  mc('19.2', 'What is the job of access-list 1 in ip nat inside source list 1 pool P?', ['It selects the inside local addresses to translate', 'It blocks traffic from the internet', 'It lists the public addresses', 'It filters the replies'], 'The pool lists the public addresses.');
  mc('19.2', 'In ip nat inside source static 10.1.1.5 198.51.100.5, what is 10.1.1.5?', ['The inside local address', 'The inside global address', 'The outside local address', 'The outside global address'], 'Local first, then global.');
  mc('19.2', 'show ip nat translations is empty after you configured PAT. What do you do first?', ['Send traffic from an inside host, then look again', 'Reload the router', 'Delete the ACL', 'Add a static entry'], 'PAT entries exist only after traffic.');
  mc('19.2', 'Which command shows the inside and outside interfaces and the pool usage?', ['show ip nat statistics', 'show ip nat translations', 'show ip interface brief', 'show access-lists'], 'translations shows the current mappings.');
  multi('19.2', 'Which two interface commands does every NAT configuration need?', 2, ['ip nat inside', 'ip nat outside', 'ip nat overload', 'ip access-group 1 in'], 'overload is part of the global command.');
  order('19.2', 'Put the steps for dynamic NAT in order.', ['Define the pool of public addresses', 'Create a standard ACL for the inside addresses', 'Bind the ACL to the pool', 'Mark the inside interface', 'Mark the outside interface'], 'Pool, ACL, binding, inside, outside.');
  tf('19.2', 'A static NAT entry is in the translation table even without traffic.', true, 'It is permanent.');
  cli('19.2', 'Mark this interface as the one facing the LAN.', 'R1(config-if)#', 'ip nat inside', 'The internet side gets ip nat outside.');
  cli('19.2', 'Map the server 192.168.20.5 permanently to 209.165.200.227.', 'R1(config)#', 'ip nat inside source static 192.168.20.5 209.165.200.227', 'Inside local, then inside global.');
  cli('19.2', 'Let the hosts of ACL 1 share the address of interface G0/0/2.', 'R1(config)#', 'ip nat inside source list 1 interface g0/0/2 overload', 'This is PAT on the interface address.');
  cli('19.2', 'Show the current translations.', 'R1#', 'show ip nat translations', 'Look right after generating traffic.');
  card('19.2', 'PAT on the outside interface?', 'ip nat inside source list 1 interface g0/0/2 overload');
  card('19.2', 'Static NAT command?', 'ip nat inside source static LOCAL GLOBAL');
  card('19.2', 'Create a NAT pool?', 'ip nat pool NAME first last netmask MASK');
  card('19.2', 'Clear all dynamic translations?', 'clear ip nat translation *');
})(typeof window !== 'undefined' ? window : globalThis);
