/* Module 18 — ACL Concepts and IPv4 ACL Configuration (no slide deck in this folder; standard CCNA curriculum) */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};
  SRWE.content = SRWE.content || { modules: [] };
  SRWE.content.modules.push({
    id: 'm18', num: 18, title: 'ACL Concepts and Configuration',
    objective: 'Filter traffic with standard and extended IPv4 access control lists.',
    source: 'Standard CCNA material (no slides for this module yet)',
    topics: [
      {
        id: '18.1', title: 'ACL Concepts and Wildcard Masks',
        objective: 'Explain how ACLs process packets, calculate wildcard masks and choose the right placement.',
        read: `
<h3>What an ACL is</h3>
<p>An <b>access control list</b> is an ordered list of permit and deny statements, called <b>access control entries (ACEs)</b>. A router compares packet headers with it. ACLs limit traffic, give basic security, control who may manage a device, and select traffic for other features such as NAT.</p>
<h3>How a packet is processed</h3>
<ol class="steps"><li>The router reads the ACL from the <b>top down</b>.</li><li>At the <b>first match</b> it permits or denies the packet and stops reading.</li><li>If nothing matches, the invisible last line, the <b>implicit deny</b>, drops the packet.</li></ol>
<p>So an ACL needs at least one permit, and specific entries belong above general ones.</p>
<h3>Inbound and outbound</h3>
<ul><li>An <b>inbound</b> ACL filters packets before they are routed. It saves a routing lookup for packets that are dropped.</li><li>An <b>outbound</b> ACL filters packets after routing, no matter which interface they came in on. It does <b>not</b> filter packets the router itself creates.</li></ul>
<p>You can have <b>one ACL per interface, per direction, per protocol</b> (IPv4 and IPv6).</p>
<h3>Standard and extended</h3>
<table class="t"><tr><th></th><th>Standard</th><th>Extended</th></tr>
<tr><td>Checks</td><td>Source IPv4 address only</td><td>Source, destination, protocol, ports and more</td></tr>
<tr><td>Numbers</td><td>1–99, 1300–1999</td><td>100–199, 2000–2699</td></tr>
<tr><td>Place it</td><td>Close to the <b>destination</b></td><td>Close to the <b>source</b></td></tr></table>
<p>A standard ACL knows only the source, so near the source it would block that host from everything. An extended ACL is precise, so stopping unwanted packets early saves bandwidth.</p>
<h3>Wildcard masks</h3>
<p>A <b>0 bit must match</b>, a <b>1 bit is ignored</b>. For a whole subnet, subtract the subnet mask from 255.255.255.255.</p>
<table class="t"><tr><th>To match</th><th>Write</th></tr>
<tr><td>One host</td><td><code>192.168.10.10 0.0.0.0</code> or <code>host 192.168.10.10</code></td></tr>
<tr><td>Everything</td><td><code>0.0.0.0 255.255.255.255</code> or <code>any</code></td></tr>
<tr><td>192.168.10.0/24</td><td><code>192.168.10.0 0.0.0.255</code></td></tr>
<tr><td>192.168.10.64/27</td><td><code>192.168.10.64 0.0.0.31</code></td></tr>
<tr><td>192.168.16.0 to 192.168.31.255</td><td><code>192.168.16.0 0.0.15.255</code></td></tr></table>`,
        understand: {
          big: 'An ACL is read from the top, the first match decides, and whatever matches nothing is denied.',
          why: 'Most wrong ACLs have the right lines in the wrong order, or forget the implicit deny.',
          analogy: 'A doorman with a list. He reads from the top and acts on the first line that fits you. If you are not on the list, you do not get in.',
          keys: ['Top down, first match, implicit <code>deny any</code>.', 'Standard: source only, near the destination.', 'Extended: source, destination, protocol, port; near the source.', 'Wildcard: 0 = must match, 1 = ignore.', 'One ACL per interface, direction and protocol.', 'An outbound ACL does not filter the router’s own packets.'],
          traps: [
            { trap: 'An ACL that contains only deny lines.', fix: 'The implicit deny blocks the rest too. Add a permit, for example <code>permit ip any any</code>.' },
            { trap: 'Putting permit any above a specific deny.', fix: 'The first match wins, so the deny is never reached. Specific lines go first.' },
            { trap: 'Reading "in" and "out" from the user’s point of view.', fix: 'They are seen from the router: in = arriving at the interface, out = leaving it.' },
          ],
          explain: [
            { q: 'Why is a standard ACL placed close to the destination?', a: 'It can only check the source address. Close to the source it would block that host from every network, not only the one you want to protect.' },
            { q: 'Which addresses match 172.16.8.0 0.0.3.255?', a: '172.16.8.0 to 172.16.11.255: the last ten bits are ignored.' },
          ],
          widgets: [],
        },
      },
      {
        id: '18.2', title: 'Standard IPv4 ACLs',
        objective: 'Configure, apply, edit and verify standard ACLs, including on vty lines.',
        read: `
<h3>Numbered standard ACL</h3>
<pre class="cli">R1(config)# access-list 10 remark LAN 10 only
R1(config)# access-list 10 deny host 192.168.10.99
R1(config)# access-list 10 permit 192.168.10.0 0.0.0.255
R1(config)# interface g0/0/1
R1(config-if)# ip access-group 10 out</pre>
<h3>Named standard ACL</h3>
<pre class="cli">R1(config)# ip access-list standard LAN10-ONLY
R1(config-std-nacl)# deny host 192.168.10.99
R1(config-std-nacl)# permit 192.168.10.0 0.0.0.255
R1(config-std-nacl)# exit
R1(config)# interface g0/0/1
R1(config-if)# ip access-group LAN10-ONLY out</pre>
<p>Names say what the list is for. They are case-sensitive and cannot contain spaces.</p>
<h3>Edit with sequence numbers</h3>
<p>Entries are numbered 10, 20, 30 and so on. To change one line, remove it by number and insert the new one:</p>
<pre class="cli">R1# show access-lists
Standard IP access list 10
    10 deny   192.168.10.99
    20 permit 192.168.10.0, wildcard bits 0.0.0.255
R1# configure terminal
R1(config)# ip access-list standard 10
R1(config-std-nacl)# no 10
R1(config-std-nacl)# 10 deny host 192.168.10.98</pre>
<p><code>no access-list 10</code> deletes the <b>whole</b> list, not one line. You can also copy the list to a text editor, correct it, delete it on the router and paste it back.</p>
<h3>Protect the vty lines</h3>
<pre class="cli">R1(config)# access-list 1 permit host 192.168.10.10
R1(config)# line vty 0 4
R1(config-line)# access-class 1 in</pre>
<p>Use <code>access-class</code> on lines and <code>ip access-group</code> on interfaces. Apply it to all vty lines, because you cannot choose the line a user gets.</p>
<h3>Verify</h3>
<table class="t"><tr><th>Command</th><th>Shows</th></tr><tr><td><code>show access-lists</code></td><td>The entries and how many packets matched each</td></tr>
<tr><td><code>show ip interface g0/0/1</code></td><td>Which ACL is applied inbound and outbound</td></tr>
<tr><td><code>clear access-list counters</code></td><td>Resets the match counters before a test</td></tr></table>`,
        understand: {
          big: 'Write the list, apply it in one direction, then prove it with a ping that should work and one that should not.',
          why: 'Restricting Telnet and SSH to an admin host with a standard ACL is a classic practical task.',
          analogy: 'Writing the list is printing the rules; applying it is hanging them on a particular door.',
          keys: ['<code>ip access-group</code> on an interface, <code>access-class</code> on vty lines.', 'Named or numbered lists work the same way.', 'Edit single lines through <code>ip access-list</code> and sequence numbers.', '<code>show access-lists</code> counts matches.'],
          traps: [
            { trap: 'Creating the ACL and forgetting to apply it.', fix: 'It filters nothing until <code>ip access-group</code> or <code>access-class</code> refers to it.' },
            { trap: 'Deleting one line with no access-list 10 deny …', fix: 'That removes the entire numbered list. Use the sequence number in ip access-list mode.' },
          ],
          explain: [
            { q: 'How do you allow only one admin PC to open SSH sessions to a router?', a: 'Create a standard ACL that permits that host, and apply it with access-class … in on all vty lines. The implicit deny refuses everyone else.' },
            { q: 'How do you check whether an ACL really blocks anything?', a: 'Send test traffic and look at the match counters in show access-lists, and confirm with show ip interface that it is applied to the right interface and direction.' },
          ],
          widgets: [],
        },
      },
      {
        id: '18.3', title: 'Extended IPv4 ACLs',
        objective: 'Filter by protocol, source, destination and port, and use the established keyword.',
        read: `
<h3>Syntax</h3>
<pre class="cli">R1(config)# access-list 100 permit tcp 192.168.10.0 0.0.0.255 host 10.0.0.5 eq 443</pre>
<p>Read it as: action, <b>protocol</b>, <b>source</b>, (source port), <b>destination</b>, (destination port). Use <code>ip</code> as the protocol for all IPv4 traffic, or <code>tcp</code>, <code>udp</code>, <code>icmp</code>, <code>ospf</code>. Ports work only with tcp and udp, with <code>eq</code>, <code>neq</code>, <code>gt</code>, <code>lt</code> and <code>range</code>.</p>
<table class="t"><tr><th>Service</th><th>Port</th><th>Service</th><th>Port</th></tr>
<tr><td>FTP data, control</td><td>TCP 20, 21</td><td>DHCP server, client</td><td>UDP 67, 68</td></tr><tr><td>SSH</td><td>TCP 22</td><td>TFTP</td><td>UDP 69</td></tr>
<tr><td>Telnet</td><td>TCP 23</td><td>HTTP (www)</td><td>TCP 80</td></tr><tr><td>SMTP</td><td>TCP 25</td><td>SNMP</td><td>UDP 161</td></tr>
<tr><td>DNS</td><td>UDP/TCP 53</td><td>HTTPS</td><td>TCP 443</td></tr></table>
<h3>Named extended ACL</h3>
<pre class="cli">R1(config)# ip access-list extended SURFING
R1(config-ext-nacl)# remark Web access for LAN 10
R1(config-ext-nacl)# permit tcp 192.168.10.0 0.0.0.255 any eq 80
R1(config-ext-nacl)# permit tcp 192.168.10.0 0.0.0.255 any eq 443
R1(config-ext-nacl)# permit udp 192.168.10.0 0.0.0.255 any eq 53
R1(config-ext-nacl)# exit
R1(config)# interface g0/0/0
R1(config-if)# ip access-group SURFING in</pre>
<h3>Allow only replies: established</h3>
<pre class="cli">R1(config)# ip access-list extended BROWSING
R1(config-ext-nacl)# permit tcp any 192.168.10.0 0.0.0.255 established
R1(config-ext-nacl)# exit
R1(config)# interface g0/0/0
R1(config-if)# ip access-group BROWSING out</pre>
<p><code>established</code> matches TCP segments with the ACK or RST flag, so answers to inside connections return while new connections from outside fail. It works for TCP only, and it does not track sessions as a stateful firewall does.</p>
<h3>Stop spoofed addresses</h3>
<p>At the network edge, deny packets that arrive from outside with an inside, private or loopback source address. On a LAN interface, permit only that LAN's own addresses. This is the simplest defence against IP spoofing.</p>
<h3>Worked example</h3>
<p>LAN 20 may open only the web page of server 10.0.0.5, but reach everything else. The list goes inbound on the LAN 20 interface, close to the source:</p>
<pre class="cli">R1(config)# ip access-list extended LAN20-IN
R1(config-ext-nacl)# permit tcp 192.168.20.0 0.0.0.255 host 10.0.0.5 eq 80
R1(config-ext-nacl)# deny ip any host 10.0.0.5
R1(config-ext-nacl)# permit ip 192.168.20.0 0.0.0.255 any</pre>`,
        understand: {
          big: 'An extended ACL answers who, to whom, with which protocol and to which port, and drops the packet before it crosses the network.',
          why: 'Writing one correct extended entry from a sentence is the ACL question you should expect.',
          analogy: 'A standard ACL checks only the sender on the envelope. An extended ACL also reads the recipient and the department.',
          keys: ['Order: action, protocol, source, destination, port.', 'The port after the destination is the <b>destination port</b>, the service.', 'Ports need <code>tcp</code> or <code>udp</code>, not <code>ip</code>.', '<code>established</code> = TCP replies only.', 'Permit DNS (UDP 53) when users browse by name.'],
          traps: [
            { trap: 'Writing permit ip any any eq 80.', fix: 'IP has no ports. Use <code>permit tcp any any eq 80</code>.' },
            { trap: 'Swapping source and destination.', fix: 'The source always comes first, seen from the direction in which the packet travels.' },
            { trap: 'Blocking web servers but forgetting HTTPS.', fix: 'Port 80 and port 443 need separate entries.' },
          ],
          explain: [
            { q: 'Write an entry that stops 192.168.10.0/24 from using Telnet to any device.', a: 'access-list 100 deny tcp 192.168.10.0 0.0.0.255 any eq 23, followed by a permit such as permit ip any any.' },
            { q: 'How does established tell a reply from a new connection?', a: 'The first segment of a new TCP connection has only SYN set. Replies carry the ACK or RST flag, and established matches only those.' },
          ],
          widgets: [],
        },
      },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);
