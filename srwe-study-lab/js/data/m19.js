/* Module 19 — NAT for IPv4 (no slide deck in this folder; standard CCNA curriculum) */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};
  SRWE.content = SRWE.content || { modules: [] };
  SRWE.content.modules.push({
    id: 'm19', num: 19, title: 'NAT for IPv4',
    objective: 'Explain NAT and configure static NAT, dynamic NAT and PAT on the edge router.',
    source: 'Standard CCNA material (no slides for this module yet)',
    topics: [
      {
        id: '19.1', title: 'NAT Concepts',
        objective: 'Explain why NAT exists, its four address names, its types, advantages and disadvantages.',
        read: `
<h3>Why NAT exists</h3>
<p>There are not enough public IPv4 addresses for every device. Inside a network we use <b>private</b> addresses (RFC 1918), which internet routers do not forward:</p>
<table class="t"><tr><th>Class</th><th>Range</th><th>Prefix</th></tr><tr><td>A</td><td>10.0.0.0 – 10.255.255.255</td><td>10.0.0.0/8</td></tr>
<tr><td>B</td><td>172.16.0.0 – 172.31.255.255</td><td>172.16.0.0/12</td></tr><tr><td>C</td><td>192.168.0.0 – 192.168.255.255</td><td>192.168.0.0/16</td></tr></table>
<p><b>Network Address Translation</b> on the border router changes the private address to a public one when a packet leaves, and back when the reply returns.</p>
<h3>Four address names</h3>
<p><b>Inside / outside</b> says which device the address belongs to. <b>Local / global</b> says from which side it is seen.</p>
<table class="t"><tr><th>Name</th><th>Meaning</th><th>Example</th></tr>
<tr><td>Inside local</td><td>The inside host's own private address</td><td>192.168.10.10</td></tr>
<tr><td>Inside global</td><td>The inside host as the internet sees it</td><td>209.165.200.226</td></tr>
<tr><td>Outside global</td><td>The outside host's public address</td><td>203.0.113.10</td></tr>
<tr><td>Outside local</td><td>The outside host as seen from inside; usually the same as outside global</td><td>203.0.113.10</td></tr></table>
<h3>How a packet travels</h3>
<ol class="steps"><li>PC 192.168.10.10 sends a packet to 203.0.113.10. The source is the inside local address.</li><li>The router changes the source to the inside global address and stores the pair in the <b>NAT table</b>.</li><li>The server answers to the inside global address.</li><li>The router looks in the NAT table and changes the destination back to 192.168.10.10.</li></ol>
<h3>Types</h3>
<table class="t"><tr><th>Type</th><th>Mapping</th><th>Use</th></tr>
<tr><td><b>Static NAT</b></td><td>One private to one public address, permanent</td><td>Servers that must be reachable from outside</td></tr>
<tr><td><b>Dynamic NAT</b></td><td>One to one, taken from a <b>pool</b>, first come, first served</td><td>Hosts that need their own public address for a while</td></tr>
<tr><td><b>PAT</b> (NAT overload)</td><td>Many private addresses to one public address, told apart by <b>port numbers</b></td><td>Homes and offices; the most common type</td></tr></table>
<p>PAT tries to keep the original source port. If it is taken, it uses the next free port. ICMP has no ports, so PAT uses the query ID.</p>
<h3>Advantages and disadvantages</h3>
<div class="cols"><div><h4>Advantages</h4><ul><li>Saves public addresses</li><li>Inside addressing stays the same when the provider changes</li><li>Hides inside addresses</li></ul></div><div><h4>Disadvantages</h4><ul><li>Adds processing delay</li><li>End-to-end addressing is lost, so tracing is harder</li><li>Complicates tunnels such as IPsec</li><li>Outside devices cannot start connections without a static mapping</li></ul></div></div>
<p>NAT is not a security feature. It hides addresses but does not inspect traffic, so you still need a firewall.</p>`,
        understand: {
          big: 'NAT swaps the private source address for a public one on the way out, remembers the pair, and swaps it back for the reply.',
          why: 'Almost every IPv4 network uses it, and the four address names are a favourite exam question.',
          analogy: 'An office with one public phone number. Calls go out under that number, and the extension (the port) tells reception who gets the answer.',
          keys: ['Private: 10/8, 172.16/12, 192.168/16.', 'Inside local = private; inside global = public.', 'Static 1:1, dynamic 1:1 from a pool, PAT many:1 with ports.', 'With dynamic NAT, an empty pool means the next host is refused.', 'NAT hides addresses, but it is not a firewall.'],
          traps: [
            { trap: 'Thinking 172.32.0.1 is private.', fix: 'The private range ends at 172.31.255.255.' },
            { trap: 'Mixing up inside global and outside global.', fix: 'Inside global still belongs to <b>your</b> host: it is your public address.' },
            { trap: 'Believing dynamic NAT lets many hosts share one address.', fix: 'Only PAT (overload) does that. Dynamic NAT needs one public address per active host.' },
          ],
          explain: [
            { q: 'How can 200 PCs use one public address at the same time?', a: 'PAT gives every connection its own source port on the shared public address. The NAT table maps each public port back to a private address and port.' },
            { q: 'Why does a web server inside the network need static NAT?', a: 'Outside clients start the connection, so a permanent, known public address must already point to the server.' },
          ],
          widgets: [],
        },
      },
      {
        id: '19.2', title: 'Configure and Verify NAT',
        objective: 'Configure static NAT, dynamic NAT and PAT, and verify the translations.',
        read: `
<h3>Step 1 for every type: mark the interfaces</h3>
<pre class="cli">R1(config)# interface g0/0/0
R1(config-if)# ip nat inside
R1(config-if)# exit
R1(config)# interface g0/0/2
R1(config-if)# ip nat outside
R1(config-if)# exit</pre>
<h3>Static NAT</h3>
<pre class="cli">R1(config)# ip nat inside source static 192.168.20.5 209.165.200.227</pre>
<p>The order is inside local, then inside global.</p>
<h3>Dynamic NAT</h3>
<pre class="cli">R1(config)# ip nat pool PUBLIC 209.165.200.228 209.165.200.230 netmask 255.255.255.248
R1(config)# access-list 1 permit 192.168.10.0 0.0.0.255
R1(config)# ip nat inside source list 1 pool PUBLIC</pre>
<p>The pool holds the public addresses. The standard ACL says <b>who may be translated</b>; it does not block traffic here.</p>
<h3>PAT with a pool, or with the interface address</h3>
<pre class="cli">R1(config)# ip nat inside source list 1 pool PUBLIC overload
R1(config)# ip nat inside source list 1 interface g0/0/2 overload</pre>
<p>Use one of the two. The interface version is typical when the provider gives you a single address. The keyword <code>overload</code> turns NAT into PAT.</p>
<h3>Verify</h3>
<pre class="cli">R1# show ip nat translations
Pro  Inside global          Inside local         Outside local      Outside global
tcp  209.165.200.225:1025   192.168.10.10:1025   203.0.113.10:80    203.0.113.10:80
---  209.165.200.227        192.168.20.5         ---                ---
R1# show ip nat statistics
R1# clear ip nat translation *</pre>
<p>A static entry is always in the table (<code>---</code>). Dynamic and PAT entries appear only after traffic and time out: 24 hours by default for simple entries, much less for PAT. <code>show ip nat statistics</code> lists the inside and outside interfaces, the hits, and the pool use.</p>
<h3>Troubleshoot</h3>
<ul><li>Are <code>ip nat inside</code> and <code>ip nat outside</code> on the right interfaces?</li><li>Does the ACL permit the inside <b>local</b> addresses?</li><li>Is the pool exhausted, or is <code>overload</code> missing?</li><li>Does the router have a route to the outside, and does the provider route your public addresses back?</li></ul>
<h3>NAT and IPv6</h3>
<p>IPv6 has enough addresses and does not need NAT to share them. <b>NAT64</b> only helps IPv6-only and IPv4-only networks to talk during the transition.</p>`,
        understand: {
          big: 'Mark inside and outside, say who is translated, say into what, and add overload if they must share an address.',
          why: 'NAT is a short, well-defined configuration, which makes it a likely practical task.',
          analogy: 'The ACL is the list of employees allowed to call out, the pool is the set of public numbers, and overload lets them share one number.',
          keys: ['<code>ip nat inside</code> and <code>ip nat outside</code> first.', 'Static: inside <b>local</b>, then inside <b>global</b>.', 'ACL = who is translated.', '<code>overload</code> = PAT.', 'Check with <code>show ip nat translations</code> right after a ping.'],
          traps: [
            { trap: 'Forgetting overload.', fix: 'Without it the first hosts take the pool addresses and everyone else is refused.' },
            { trap: 'Permitting the public address in the ACL.', fix: 'The ACL matches the packet before translation, so permit the private inside local addresses.' },
            { trap: 'An empty NAT table means a wrong configuration.', fix: 'Dynamic entries need traffic first. Ping, then look.' },
          ],
          explain: [
            { q: 'Name the steps to configure PAT on the outside interface.', a: 'Create a standard ACL that permits the inside network, link it with ip nat inside source list 1 interface g0/0/2 overload, and mark the interfaces with ip nat inside and ip nat outside.' },
            { q: 'A ping from inside fails and the NAT table stays empty. What do you check?', a: 'The inside and outside interface commands, that the ACL permits the private source address, and that the router has a route to the destination so the packet leaves through the outside interface.' },
          ],
          widgets: [],
        },
      },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);
