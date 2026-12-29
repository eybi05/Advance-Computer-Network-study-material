/* Module 20 — Network Attacks, Sniffing and Spoofing (no slide deck in this folder; standard curriculum) */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};
  SRWE.content = SRWE.content || { modules: [] };
  SRWE.content.modules.push({
    id: 'm20', num: 20, title: 'Network Attacks and Network Security',
    objective: 'Explain common network attacks, how sniffing and spoofing work, and how to defend against them.',
    source: 'Standard CCNA and network security material (no slides for this module yet)',
    topics: [
      {
        id: '20.1', title: 'Threats and Network Attacks',
        objective: 'Classify malware and network attacks, and explain attacks on IP, TCP, UDP, DNS and DHCP.',
        read: `
<h3>Vocabulary</h3>
<table class="t"><tr><th>Term</th><th>Meaning</th></tr><tr><td>Asset</td><td>Anything of value: data, devices, people</td></tr><tr><td>Vulnerability</td><td>A weakness</td></tr>
<tr><td>Threat</td><td>A possible danger to an asset</td></tr><tr><td>Exploit</td><td>The method that uses a vulnerability</td></tr><tr><td>Risk</td><td>How likely a threat is to use a vulnerability, and how bad the result would be</td></tr><tr><td>Mitigation</td><td>A measure that reduces the risk</td></tr></table>
<h3>Malware</h3>
<table class="t"><tr><th>Type</th><th>How it behaves</th></tr><tr><td>Virus</td><td>Attaches to a file or program and needs a person to run it</td></tr><tr><td>Worm</td><td>Copies itself through the network without help</td></tr>
<tr><td>Trojan horse</td><td>Looks useful but hides harmful code; does not copy itself</td></tr><tr><td>Ransomware</td><td>Encrypts data and demands payment</td></tr><tr><td>Rootkit</td><td>Hides deep in the system and keeps privileged access</td></tr><tr><td>Spyware</td><td>Collects information secretly</td></tr></table>
<h3>Three classes of network attack</h3>
<ul><li><b>Reconnaissance:</b> gather information, for example with an internet search, a <b>ping sweep</b> (which hosts are up?) and a <b>port scan</b> (which services are open?).</li>
<li><b>Access:</b> get into systems or data: password attacks, spoofing, trust exploitation, port redirection, <b>man-in-the-middle</b> and buffer overflow. <b>Social engineering</b> such as phishing tricks people instead of machines.</li>
<li><b>Denial of service (DoS):</b> stop a service, either with an overwhelming amount of traffic or with badly formatted packets that crash it. A <b>DDoS</b> comes from many infected hosts (zombies in a <b>botnet</b>) directed by a command-and-control server.</li></ul>
<h3>Passive and active</h3>
<p>A <b>passive</b> attack only listens (sniffing, traffic analysis) and is hard to detect, so you prevent it with encryption. An <b>active</b> attack changes or creates traffic (spoofing, replay, modification, DoS).</p>
<h3>Attacks on IP and ICMP</h3>
<ul><li><b>IP spoofing:</b> a false source address, to hide the attacker or impersonate a trusted host.</li><li><b>Smurf (amplification and reflection):</b> echo requests with the <b>victim's</b> address as the source go to a broadcast address, and every host answers the victim.</li><li><b>ICMP redirect:</b> false messages that send a victim's traffic through the attacker.</li></ul>
<h3>Attacks on TCP</h3>
<ul><li><b>SYN flood:</b> many SYN segments, usually with spoofed sources, and no final ACK. The server keeps <b>half-open</b> connections until its table is full.</li><li><b>TCP reset:</b> a forged RST segment ends a connection at once.</li><li><b>Session hijacking:</b> the attacker takes over an authenticated session by predicting or observing the sequence numbers.</li></ul>
<h3>Attacks on UDP, DNS, ARP and DHCP</h3>
<ul><li><b>UDP flood:</b> packets to many closed ports; the host wastes resources on ICMP port unreachable replies.</li><li><b>DNS cache poisoning:</b> false records send users to the wrong server.</li><li><b>DNS amplification:</b> small spoofed queries to open resolvers produce large answers to the victim.</li><li><b>DNS tunnelling:</b> other data hidden inside DNS queries to get past a firewall.</li><li><b>ARP poisoning, DHCP starvation and DHCP spoofing:</b> see module 10.</li></ul>`,
        understand: {
          big: 'Attackers first look (reconnaissance), then get in (access) or break things (DoS), usually by abusing protocols that trust whatever they are told.',
          why: 'If you can name the class, the abused protocol and the defence, you can answer almost any attack question.',
          analogy: 'A burglar walks around the house (reconnaissance), picks a lock (access), or simply blocks the front door so nobody can enter (DoS).',
          keys: ['Virus needs a user, worm spreads alone, Trojan pretends.', 'Reconnaissance, access, DoS.', 'Passive = listen; active = change or create traffic.', 'SYN flood = half-open TCP connections.', 'Smurf and DNS amplification = spoofed victim address plus many or large replies.', 'DDoS = botnet with command and control.'],
          traps: [
            { trap: 'Calling every malware a virus.', fix: 'A worm spreads by itself through the network. A virus needs a host file and a user action.' },
            { trap: 'Thinking the smurf attacker receives the replies.', fix: 'The victim does, because its address was used as the spoofed source.' },
          ],
          explain: [
            { q: 'How does a SYN flood exhaust a server?', a: 'The server answers each SYN with SYN-ACK and stores a half-open connection. The final ACK never comes, so its connection table fills up and real clients are refused.' },
            { q: 'What is the difference between reflection and amplification?', a: 'Reflection makes third parties send their answers to the victim by spoofing its address. Amplification means those answers are much larger or more numerous than the requests.' },
          ],
          widgets: [],
        },
      },
      {
        id: '20.2', title: 'Sniffing and Spoofing',
        objective: 'Explain how packets are captured and forged, and how to detect and prevent both.',
        read: `
<h3>Packet sniffing</h3>
<p><b>Sniffing</b> is capturing traffic as it passes. Administrators use it to troubleshoot; attackers use it to read passwords and data. It is passive.</p>
<p>A network card normally keeps only frames addressed to its own MAC address, to broadcast, or to multicast groups it joined. In <b>promiscuous mode</b> it passes <b>every</b> frame it receives to the software. On Wi-Fi, <b>monitor mode</b> captures all frames on a channel, even without joining a network.</p>
<p>Capture programs use the <b>pcap</b> library (libpcap, Npcap). It normally needs administrator rights, because it opens a <b>raw socket</b> that sees packets before the operating system filters them. A <b>BPF filter</b> such as <code>tcp port 23</code> runs in the kernel, so unwanted packets are dropped early.</p>
<table class="t"><tr><th>Tool</th><th>Use</th></tr><tr><td>Wireshark</td><td>Graphical capture and analysis</td></tr><tr><td>tcpdump</td><td>Capture on the command line</td></tr><tr><td>Scapy</td><td>Python library that sniffs, builds and sends packets</td></tr></table>
<h3>Capture filter or display filter?</h3>
<p>A <b>capture filter</b> uses BPF syntax and decides what is recorded: <code>host 10.0.0.5 and tcp port 80</code>. A Wireshark <b>display filter</b> only hides what was already recorded: <code>ip.addr == 10.0.0.5 &amp;&amp; tcp.port == 80</code>.</p>
<h3>Sniffing on a hub and on a switch</h3>
<p>A hub repeats every frame to all ports, so everyone can listen. A switch sends unicast frames only to the right port, so a sniffer sees little beyond broadcasts. An attacker therefore uses an active trick first: <b>MAC flooding</b> (the switch starts to flood), <b>ARP poisoning</b> (traffic goes through the attacker) or a rogue DHCP server. An administrator uses a <b>SPAN</b> (mirror) port.</p>
<h3>Packet spoofing</h3>
<p><b>Spoofing</b> is sending packets with false header fields, usually the source. Normal sockets let the operating system fill in the headers; a <b>raw socket</b> lets the program write them itself.</p>
<table class="t"><tr><th>Spoofed</th><th>Goal</th></tr><tr><td>MAC address</td><td>Pass a MAC filter, take over another host's switch port</td></tr><tr><td>ARP</td><td>Become the man in the middle on the LAN</td></tr>
<tr><td>IP address</td><td>Hide the source, reflect replies to a victim, pass address-based trust</td></tr><tr><td>DHCP</td><td>Hand out a false gateway or DNS server</td></tr><tr><td>DNS</td><td>Send the user to a false site</td></tr></table>
<p><b>Blind</b> spoofing: the attacker cannot see the replies, which go to the forged address, and must guess values such as TCP sequence numbers. <b>Non-blind</b> spoofing: the attacker is on the same network and can sniff the replies.</p>
<h3>Sniff, then spoof</h3>
<p>Combining both is stronger: the program sees a request, copies its identifiers and answers faster than the real host. In a lab, a script that sniffs ICMP echo requests can answer them for a host that does not exist: it swaps source and destination, sets the type to echo reply, and copies the ID, sequence number and data. The ping then seems to succeed. On a LAN this needs an ARP answer first for a local address, because otherwise the request is never sent.</p>
<h3>Defences</h3>
<table class="t"><tr><th>Against</th><th>Use</th></tr><tr><td>Sniffing</td><td>Encryption: SSH instead of Telnet, HTTPS instead of HTTP, SFTP, WPA2/WPA3. Also switches, not hubs, and port security</td></tr>
<tr><td>ARP spoofing</td><td>Dynamic ARP Inspection with DHCP snooping</td></tr><tr><td>MAC spoofing</td><td>Port security, 802.1X, IP Source Guard</td></tr><tr><td>IP spoofing</td><td>IP Source Guard on switches; anti-spoofing ACLs (ingress and egress filtering) and uRPF on routers</td></tr>
<tr><td>DNS spoofing</td><td>DNSSEC, random query IDs and source ports</td></tr></table>`,
        understand: {
          big: 'Sniffing reads traffic that was not meant for you; spoofing sends traffic that lies about who sent it. Encryption defeats the first, validation at the edge defeats the second.',
          why: 'The announcement lists it as its own topic, and it explains why Telnet, plain HTTP and open Wi-Fi are unsafe.',
          analogy: 'Sniffing is reading postcards in the sorting office. Spoofing is writing someone else\'s return address on yours. An envelope (encryption) stops the reader, not the forger.',
          keys: ['Promiscuous mode: the card keeps every frame.', 'pcap + BPF filter; root rights needed.', 'Raw sockets let a program write its own headers.', 'A switch limits sniffing; ARP poisoning or MAC flooding gets around it.', 'Encryption does not stop capture, it makes the capture useless.', 'DAI, IP Source Guard, ACLs and uRPF fight spoofing.'],
          traps: [
            { trap: 'A switch makes sniffing impossible.', fix: 'It only makes it harder. ARP poisoning redirects traffic through the attacker.' },
            { trap: 'A spoofed source address gives the attacker the replies.', fix: 'Replies go to the forged address. Only an attacker on the path can read them.' },
            { trap: 'Mixing capture and display filter syntax.', fix: 'Capture: <code>tcp port 80</code>. Display: <code>tcp.port == 80</code>.' },
          ],
          explain: [
            { q: 'Why does a sniffer need administrator rights and promiscuous mode?', a: 'It opens a raw socket and changes the network card, which only a privileged user may do. Promiscuous mode is needed to receive frames addressed to other hosts.' },
            { q: 'An attacker on a switched LAN wants to read traffic between a PC and its gateway. Describe the steps and one defence.', a: 'The attacker sends forged ARP replies so that the PC and the gateway both map the other IP address to the attacker\'s MAC, forwards the traffic and captures it. Dynamic ARP Inspection with DHCP snooping drops the forged replies.' },
          ],
          widgets: [],
        },
      },
      {
        id: '20.3', title: 'Network Security: Goals and Defences',
        objective: 'Explain the CIA triad, firewalls, IDS and IPS, and the basic building blocks of cryptography.',
        read: `
<h3>Goals: the CIA triad</h3>
<ul><li><b>Confidentiality:</b> only authorised people can read the data. Tool: encryption.</li><li><b>Integrity:</b> the data was not changed. Tool: hashing.</li><li><b>Availability:</b> the service works when it is needed. Tools: redundancy, DoS protection, backups.</li></ul>
<p>Often two more are added: <b>authentication</b> (origin is genuine) and <b>non-repudiation</b> (the sender cannot deny it).</p>
<h3>Defence in depth</h3>
<p>No single device is enough, so you layer defences: an edge router with ACLs, a firewall, an IPS, secured switches, endpoint protection, AAA, patches, backups and trained users. If one layer fails, the next still protects the asset.</p>
<h3>Firewalls</h3>
<table class="t"><tr><th>Type</th><th>Works with</th><th>Note</th></tr><tr><td>Packet filtering (stateless)</td><td>Layer 3 and 4 headers, one packet at a time</td><td>An ACL. Fast, but does not know sessions</td></tr>
<tr><td>Stateful</td><td>A table of connections</td><td>Allows replies to inside sessions automatically</td></tr><tr><td>Application gateway (proxy)</td><td>Layers 3, 4, 5 and 7</td><td>Connects on behalf of the client</td></tr>
<tr><td>Next-generation (NGFW)</td><td>Applications, users and threats</td><td>Adds IPS, application control and threat intelligence</td></tr></table>
<p>A <b>DMZ</b> is a separate network for public servers. Outside users reach only the DMZ, and a compromised DMZ server still cannot open connections to the inside.</p>
<h3>IDS and IPS</h3>
<table class="t"><tr><th></th><th>IDS</th><th>IPS</th></tr><tr><td>Position</td><td>Beside the traffic, on a copy (SPAN port)</td><td>Inline, in the path</td></tr><tr><td>Reaction</td><td>Raises an alert</td><td>Can drop the packet</td></tr>
<tr><td>Effect on the network</td><td>None if it fails</td><td>Adds some delay; failure can stop traffic</td></tr></table>
<p>Both compare traffic with <b>signatures</b> of known attacks, or with a baseline of normal behaviour (<b>anomaly</b> detection). A false positive is an alarm for harmless traffic; a false negative is a missed attack.</p>
<h3>Cryptography in short</h3>
<table class="t"><tr><th>Block</th><th>Gives</th><th>Examples</th></tr><tr><td>Symmetric encryption: one shared key, fast</td><td>Confidentiality of bulk data</td><td>AES, 3DES (old), DES (broken)</td></tr>
<tr><td>Asymmetric encryption: public and private key, slow</td><td>Key exchange, signatures</td><td>RSA, ECC, Diffie-Hellman (key agreement)</td></tr><tr><td>Hash: fixed-length fingerprint, one way</td><td>Integrity</td><td>SHA-256; MD5 and SHA-1 are broken</td></tr>
<tr><td>HMAC: hash plus a secret key</td><td>Integrity and authentication</td><td>HMAC-SHA-256</td></tr><tr><td>Digital signature: hash encrypted with the private key</td><td>Integrity, authentication, non-repudiation</td><td>RSA signature, ECDSA</td></tr></table>
<p>To send a <b>secret</b>, encrypt with the receiver's <b>public</b> key. To <b>sign</b>, use your own <b>private</b> key. A <b>certificate</b>, signed by a certificate authority (CA), proves whose public key it is.</p>
<h3>Practical hardening</h3>
<ul><li>SSH instead of Telnet, strong secrets, AAA and least privilege.</li><li>Shut unused ports and services; update the software.</li><li>Port security, DHCP snooping, DAI, BPDU Guard on switches.</li><li>Anti-spoofing ACLs at the edge; block directed broadcasts.</li><li>Logs, NTP for correct times, backups and monitoring.</li></ul>`,
        understand: {
          big: 'Protect confidentiality, integrity and availability with several layers, because any one of them can fail.',
          why: 'Open-ended questions often ask you to compare two defences or to choose measures for a small network.',
          analogy: 'A castle has a moat, a wall, guards and a locked treasury. An attacker must beat all of them.',
          keys: ['CIA: confidentiality, integrity, availability.', 'Stateless looks at packets, stateful at connections.', 'IDS detects and alerts; IPS sits inline and blocks.', 'Symmetric is fast for data; asymmetric is for keys and signatures.', 'Hash = integrity. HMAC adds authentication. Signature adds non-repudiation.', 'DMZ isolates public servers.'],
          traps: [
            { trap: 'Hashing is a kind of encryption.', fix: 'A hash cannot be reversed. It proves integrity, not confidentiality.' },
            { trap: 'Encrypting with your own private key keeps data secret.', fix: 'Anyone with your public key can read it. That is a signature. For secrecy use the receiver\'s public key.' },
            { trap: 'An IDS stops the attack.', fix: 'It only reports. Blocking needs an inline IPS.' },
          ],
          explain: [
            { q: 'Why is a stateful firewall better than an ACL for returning traffic?', a: 'It remembers each inside connection and allows exactly the matching replies. An ACL needs a permanent hole, and established can be fooled by a forged ACK flag.' },
            { q: 'Why does HTTPS combine asymmetric and symmetric encryption?', a: 'Asymmetric methods authenticate the server and agree on a key safely, but are slow. The session data is then encrypted with a fast symmetric key.' },
          ],
          widgets: [],
        },
      },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);
