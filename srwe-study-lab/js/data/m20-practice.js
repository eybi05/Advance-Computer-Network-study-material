/* Module 20 — Network attacks, sniffing and spoofing: quiz questions and flashcards */
(function (root) {
  'use strict';
  const { mc, multi, order, match, tf, card } = root.SRWE.QuizKit;

  /* =============================== 20.1 =============================== */
  mc('20.1', 'Which malware spreads through a network by itself, without a user action?', ['Worm', 'Virus', 'Trojan horse', 'Spyware'], 'A virus needs a host file and someone to run it.');
  mc('20.1', 'An attacker finds out which hosts in 10.0.0.0/24 answer pings. What is this called?', ['Ping sweep', 'Port scan', 'Smurf attack', 'SYN flood'], 'It is reconnaissance: which addresses are alive.');
  mc('20.1', 'A server holds thousands of half-open TCP connections. Which attack is this?', ['TCP SYN flood', 'TCP reset attack', 'UDP flood', 'Session hijacking'], 'SYN segments arrive but the final ACK never does.');
  mc('20.1', 'In a smurf attack, whose address is the spoofed source of the echo requests?', ['The victim’s', 'The attacker’s', 'The router’s', 'The broadcast address'], 'All hosts of the broadcast network then answer the victim.');
  mc('20.1', 'Many infected computers attack one site on command. What is the group of computers called?', ['Botnet', 'DMZ', 'Honeypot', 'Autonomous system'], 'The attack itself is a DDoS.');
  mc('20.1', 'An email that looks like your bank asks for your password. Which attack is this?', ['Phishing', 'Buffer overflow', 'Port redirection', 'DNS tunnelling'], 'It is a form of social engineering.');
  mc('20.1', 'What is the correct term for a weakness that could be used against a system?', ['Vulnerability', 'Exploit', 'Threat', 'Mitigation'], 'The exploit is the method that uses the weakness.');
  mc('20.1', 'Why does DNS amplification work well for an attacker?', ['Small spoofed queries cause much larger answers to the victim', 'DNS answers are encrypted', 'DNS always uses TCP', 'The attacker receives the answers'], 'Open resolvers send their large answers to the spoofed address.');
  multi('20.1', 'Which two are passive attacks?', 2, ['Packet sniffing', 'Traffic analysis', 'IP spoofing', 'SYN flood'], 'Passive attacks listen and change nothing.');
  multi('20.1', 'Which three are denial-of-service attacks?', 3, ['Smurf', 'UDP flood', 'SYN flood', 'Phishing', 'Password guessing'], 'The last two are access attacks.');
  match('20.1', 'Match each attack to its class.', [['Port scan', 'Reconnaissance'], ['Man-in-the-middle', 'Access'], ['Botnet flood', 'Denial of service']], 'Look, get in, break.');
  tf('20.1', 'A Trojan horse copies itself to other computers like a worm.', false, 'It hides in software that looks useful and does not replicate.');
  card('20.1', 'Virus vs worm vs Trojan?', 'Virus: needs a file and a user. Worm: spreads alone. Trojan: pretends to be useful.');
  card('20.1', 'Three classes of network attack?', 'Reconnaissance, access, denial of service');
  card('20.1', 'SYN flood in one sentence?', 'Many SYNs without the final ACK fill the server’s table of half-open connections.');
  card('20.1', 'Smurf attack?', 'Echo requests to a broadcast address with the victim’s source address');
  card('20.1', 'TCP attacks to name?', 'SYN flood, TCP reset, session hijacking');

  /* =============================== 20.2 =============================== */
  mc('20.2', 'What does promiscuous mode do?', ['The network card passes every received frame to the software', 'The card sends frames with random MAC addresses', 'The switch floods all frames', 'The card decrypts captured traffic'], 'Without it the card drops frames for other hosts.');
  mc('20.2', 'Why does a sniffer on a normal switch port see little unicast traffic of other hosts?', ['The switch forwards unicast frames only to the port of the destination', 'Switches encrypt frames', 'Switches remove IP headers', 'Promiscuous mode does not exist on Ethernet'], 'A hub would repeat everything to all ports.');
  mc('20.2', 'What is needed to send a packet with a source IP address chosen by the program?', ['A raw socket', 'A TCP client socket', 'Promiscuous mode', 'A DNS server'], 'Normal sockets let the operating system write the headers.');
  mc('20.2', 'An attacker sends a packet with a spoofed source address. Where does the reply go?', ['To the forged address', 'To the attacker', 'Back to the router only', 'Nowhere, replies are not created'], 'That is why remote IP spoofing is usually blind.');
  mc('20.2', 'Which measure makes captured traffic useless to a sniffer?', ['Encryption', 'A longer subnet mask', 'NAT', 'A faster switch'], 'The packets can still be captured but not read.');
  mc('20.2', 'Which of these is a valid capture (BPF) filter for Telnet traffic of host 10.0.0.5?', ['host 10.0.0.5 and tcp port 23', 'ip.addr == 10.0.0.5 && tcp.port == 23', 'permit tcp host 10.0.0.5 any eq 23', 'show telnet 10.0.0.5'], 'The second is a Wireshark display filter.');
  mc('20.2', 'Which switch feature drops forged ARP replies?', ['Dynamic ARP Inspection', 'PortFast', 'EtherChannel', 'CDP'], 'It compares ARP packets with the DHCP snooping bindings.');
  mc('20.2', 'A program sniffs an ICMP echo request and forges the reply. Which fields must it copy from the request?', ['Identifier and sequence number', 'Source MAC and TTL', 'Type and code', 'IP version and checksum'], 'Otherwise the pinging host does not accept the reply. The type changes from 8 to 0.');
  multi('20.2', 'Which two attacks help an attacker sniff traffic on a switched LAN?', 2, ['ARP poisoning', 'MAC address flooding', 'SYN flood', 'Port scan'], 'The first redirects traffic, the second makes the switch flood.');
  multi('20.2', 'Which two measures stop packets with spoofed source IP addresses?', 2, ['Ingress filtering with ACLs', 'IP Source Guard', 'PortFast', 'Service password-encryption'], 'One works at the network edge, the other on the switch port.');
  order('20.2', 'Put an ARP man-in-the-middle attack in order.', ['The attacker joins the LAN', 'It sends forged ARP replies to the PC and the gateway', 'Both store the attacker’s MAC address for the other', 'Traffic flows through the attacker', 'The attacker captures and forwards it'], 'Forwarding keeps the victims from noticing.');
  match('20.2', 'Match each tool to its description.', [['Wireshark', 'Graphical packet analyser'], ['tcpdump', 'Command-line capture'], ['Scapy', 'Python library to build and send packets']], 'All three rely on low-level packet access.');
  tf('20.2', 'Sniffing is a passive attack and therefore hard to detect.', true, 'The sniffer only listens. Prevention with encryption works better than detection.');
  card('20.2', 'Sniffing vs spoofing?', 'Sniffing: reading traffic not meant for you. Spoofing: sending traffic with a false identity.');
  card('20.2', 'Promiscuous vs monitor mode?', 'Promiscuous: all frames the wired card receives. Monitor: all Wi-Fi frames on a channel, without joining.');
  card('20.2', 'Blind vs non-blind spoofing?', 'Blind: attacker cannot see replies and must guess. Non-blind: attacker is on the path and can sniff them.');
  card('20.2', 'Defences against sniffing?', 'Encryption (SSH, HTTPS, WPA2/3), switches, port security');
  card('20.2', 'Defences against ARP, MAC and IP spoofing?', 'DAI; port security and 802.1X; IP Source Guard, anti-spoofing ACLs, uRPF');

  /* =============================== 20.3 =============================== */
  mc('20.3', 'Which part of the CIA triad does hashing protect?', ['Integrity', 'Confidentiality', 'Availability', 'Accounting'], 'A changed message gives a different hash.');
  mc('20.3', 'Which device sits inline and can drop an attack packet itself?', ['IPS', 'IDS', 'SPAN port', 'Syslog server'], 'An IDS works on a copy and only alerts.');
  mc('20.3', 'What does a stateful firewall keep that a stateless one does not?', ['A table of connections', 'A list of MAC addresses', 'A routing table', 'User passwords'], 'It uses the table to allow replies.');
  mc('20.3', 'Alice wants to send Bob a secret with asymmetric encryption. Which key does she use?', ['Bob’s public key', 'Bob’s private key', 'Alice’s private key', 'Alice’s public key'], 'Only Bob’s private key can decrypt it.');
  mc('20.3', 'Which algorithm is symmetric?', ['AES', 'RSA', 'Diffie-Hellman', 'SHA-256'], 'RSA and DH are asymmetric methods, SHA-256 is a hash.');
  mc('20.3', 'Where should a public web server be placed?', ['In the DMZ', 'In the inside user VLAN', 'On the management VLAN', 'Behind the IDS sensor'], 'If it is compromised, the inside is still protected.');
  mc('20.3', 'An IPS blocks a harmless file transfer. What is this called?', ['False positive', 'False negative', 'True positive', 'True negative'], 'An alarm without a real attack.');
  multi('20.3', 'What does a digital signature provide? (Choose three.)', 3, ['Integrity', 'Authentication', 'Non-repudiation', 'Confidentiality', 'Availability'], 'The message itself is not encrypted by a signature.');
  multi('20.3', 'Which two statements about an IDS are true?', 2, ['It analyses a copy of the traffic', 'Its failure does not interrupt the network', 'It drops the first malicious packet', 'It must be inline'], 'The other two describe an IPS.');
  match('20.3', 'Match each goal to a tool.', [['Confidentiality', 'Encryption'], ['Integrity', 'Hashing'], ['Availability', 'Redundancy']], 'The CIA triad.');
  tf('20.3', 'A hash can be decrypted with the right key.', false, 'Hash functions are one way and use no key.');
  card('20.3', 'CIA triad?', 'Confidentiality, integrity, availability');
  card('20.3', 'IDS vs IPS?', 'IDS: copy of the traffic, alerts. IPS: inline, blocks, adds a little delay.');
  card('20.3', 'Stateless vs stateful firewall?', 'Stateless checks each packet alone. Stateful tracks connections and allows their replies.');
  card('20.3', 'Symmetric vs asymmetric?', 'Symmetric: one shared key, fast, bulk data. Asymmetric: key pair, slow, key exchange and signatures.');
  card('20.3', 'What is a DMZ?', 'A separate network for public servers between outside and inside');
})(typeof window !== 'undefined' ? window : globalThis);
