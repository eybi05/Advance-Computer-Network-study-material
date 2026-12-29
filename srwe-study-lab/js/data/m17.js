/* Module 17 — Single-Area OSPFv2 (no slide deck in this folder; written from the standard CCNA curriculum) */
(function (root) {
  'use strict';
  const SRWE = root.SRWE = root.SRWE || {};
  SRWE.content = SRWE.content || { modules: [] };
  SRWE.content.modules.push({
    id: 'm17', num: 17, title: 'Single-Area OSPFv2',
    objective: 'Explain how OSPF works and configure it in one area.',
    source: 'Standard CCNA material (no slides for this module yet)',
    topics: [
      {
        id: '17.1', title: 'OSPF Features and Operation',
        objective: 'Describe OSPF packets, tables, neighbour states and the DR/BDR election.',
        read: `
<h3>What OSPF is</h3>
<p><b>Open Shortest Path First</b> is an open-standard, classless <b>link-state</b> routing protocol. Every router learns the whole map of its area and calculates its own best paths. OSPFv2 carries IPv4 routes, OSPFv3 carries IPv6. Its administrative distance is <b>110</b> and its metric is <b>cost</b>.</p>
<p>An <b>area</b> is a group of routers that share the same link-state database (LSDB). In single-area OSPF every router is in one area, by best practice <b>area 0</b>, the backbone area.</p>
<h3>Three databases</h3>
<table class="t"><tr><th>Database</th><th>Table</th><th>Contents</th><th>Command</th></tr>
<tr><td>Adjacency</td><td>Neighbour table</td><td>Neighbours with two-way communication; different on each router</td><td><code>show ip ospf neighbor</code></td></tr>
<tr><td>Link-state (LSDB)</td><td>Topology table</td><td>All routers and links of the area; <b>identical</b> on every router in the area</td><td><code>show ip ospf database</code></td></tr>
<tr><td>Forwarding</td><td>Routing table</td><td>Best routes from the SPF algorithm; different on each router</td><td><code>show ip route</code></td></tr></table>
<h3>Five packet types</h3>
<table class="t"><tr><th>Type</th><th>Packet</th><th>Job</th></tr>
<tr><td>1</td><td>Hello</td><td>Discover neighbours, keep them alive, elect the DR and BDR</td></tr>
<tr><td>2</td><td>Database Description (DBD)</td><td>Summary of the sender's LSDB, to compare databases</td></tr>
<tr><td>3</td><td>Link-State Request (LSR)</td><td>Ask for the entries that are missing</td></tr>
<tr><td>4</td><td>Link-State Update (LSU)</td><td>Carries the requested LSAs, and announces changes</td></tr>
<tr><td>5</td><td>Link-State Acknowledgment (LSAck)</td><td>Confirms that an LSU arrived</td></tr></table>
<p>OSPF runs directly over IP (protocol 89). Hellos go to the multicast address <b>224.0.0.5</b> (all OSPF routers). Routers that are not the DR send their updates to <b>224.0.0.6</b> (DR and BDR). On Ethernet and point-to-point links the <b>Hello interval is 10 seconds</b> and the <b>Dead interval is 40 seconds</b>, four times as long.</p>
<h3>Link-state operation</h3>
<ol class="steps">
  <li><b>Establish adjacencies</b> with Hello packets.</li>
  <li><b>Exchange LSAs</b>, which describe each directly connected link and its cost, and flood them through the area.</li>
  <li><b>Build the LSDB</b> from the received LSAs.</li>
  <li><b>Run SPF</b> (Dijkstra's algorithm) to build a shortest-path tree with this router as the root.</li>
  <li><b>Choose the best routes</b> and offer them to the routing table.</li>
</ol>
<h3>Neighbour states</h3>
<table class="t"><tr><th>State</th><th>Meaning</th></tr>
<tr><td>Down</td><td>No Hello received</td></tr><tr><td>Init</td><td>A Hello arrived, but it does not list my router ID yet</td></tr>
<tr><td>Two-Way</td><td>Both routers see each other. The DR and BDR are elected here</td></tr><tr><td>ExStart</td><td>Decide who leads the exchange (higher router ID)</td></tr>
<tr><td>Exchange</td><td>Swap DBD packets</td></tr><tr><td>Loading</td><td>LSR and LSU fill in what is missing</td></tr>
<tr><td>Full</td><td>Databases are synchronised</td></tr></table>
<h3>DR and BDR</h3>
<p>On a <b>multiaccess</b> network such as Ethernet, n routers would need n(n&minus;1)/2 adjacencies, and every change would be flooded many times. OSPF therefore elects a <b>designated router (DR)</b> that collects and distributes LSAs, and a <b>backup (BDR)</b>. All others are <b>DROTHERs</b>: they are <b>Full</b> only with the DR and BDR, and stay in <b>Two-Way</b> with each other.</p>
<p>The election compares, in order: <b>1.</b> the highest interface <b>priority</b> (default 1; 0 means never), <b>2.</b> the highest <b>router ID</b>. It is <b>not preemptive</b>: a better router that joins later does not take over until the DR fails or OSPF is restarted. Point-to-point links have no DR.</p>`,
        understand: {
          big: 'OSPF routers become neighbours with Hellos, flood descriptions of their links until everyone in the area holds the same map, and then each runs Dijkstra on that map to find its own cheapest paths.',
          why: 'OSPF is the interior routing protocol you will meet most often, and exam questions love its packet types, states and the DR election.',
          analogy: 'Everyone in a town describes the streets outside their own door. Once all notes are shared, each person owns the same town map and plans their own shortest routes from home.',
          keys: ['Link-state, open standard, AD <b>110</b>, metric <b>cost</b>, IP protocol 89.', 'Packets in order: Hello, DBD, LSR, LSU, LSAck.', 'Same LSDB in an area, but a different routing table on each router.', 'Hello 10 s, Dead 40 s on Ethernet; multicast 224.0.0.5 and 224.0.0.6.', 'States: Down, Init, Two-Way, ExStart, Exchange, Loading, Full.', 'DR: highest priority, then highest router ID; no preemption.'],
          traps: [
            { trap: 'Two routers stuck in 2WAY/DROTHER means a fault.', fix: 'It is normal between two DROTHERs. They are Full only with the DR and BDR.' },
            { trap: 'Raising the priority makes a router the DR at once.', fix: 'The election is not preemptive. Run <code>clear ip ospf process</code> on the routers, or wait until the DR fails.' },
            { trap: 'The DR forwards all the data traffic.', fix: 'It only collects and distributes LSAs. Data packets still follow the routing table.' },
          ],
          explain: [
            { q: 'Why does OSPF elect a DR on Ethernet but not on a point-to-point link?', a: 'Ethernet can hold many routers, so full adjacencies between all pairs and repeated flooding would be wasteful. A point-to-point link has only two routers, so there is nothing to save.' },
            { q: 'What is the same and what is different between two routers of one area?', a: 'The LSDB is identical. The neighbour table and the routing table differ, because each router has its own neighbours and calculates paths from its own position.' },
          ],
          widgets: [],
        },
      },
      {
        id: '17.2', title: 'Configure Single-Area OSPFv2',
        objective: 'Configure the router ID, network statements, wildcard masks, passive interfaces and DR priority.',
        read: `
<h3>Start the process</h3>
<pre class="cli">R1(config)# router ospf 10
R1(config-router)# router-id 1.1.1.1</pre>
<p>The <b>process ID</b> (1–65535) is only locally significant: neighbours do <b>not</b> need the same number. The <b>area</b> must match.</p>
<h3>Router ID</h3>
<p>The router ID is a 32-bit value written like an IPv4 address, and it must be unique. IOS chooses it in this order:</p>
<ol class="steps"><li>The <code>router-id</code> command.</li><li>The highest IPv4 address of any <b>loopback</b> interface.</li><li>The highest active IPv4 address of a physical interface.</li></ol>
<p>A changed router ID takes effect only after <code>clear ip ospf process</code> (or a reload).</p>
<h3>Enable OSPF on interfaces</h3>
<p>The <code>network</code> command enables OSPF on every interface whose address matches, and advertises that interface's network.</p>
<pre class="cli">R1(config-router)# network 192.168.1.0 0.0.0.255 area 0
R1(config-router)# network 10.0.12.0 0.0.0.3 area 0</pre>
<p>The <b>wildcard mask</b> is the inverse of the subnet mask: subtract the mask from 255.255.255.255.</p>
<table class="t"><tr><th>Prefix</th><th>Subnet mask</th><th>Wildcard</th></tr>
<tr><td>/24</td><td>255.255.255.0</td><td>0.0.0.255</td></tr><tr><td>/26</td><td>255.255.255.192</td><td>0.0.0.63</td></tr>
<tr><td>/28</td><td>255.255.255.240</td><td>0.0.0.15</td></tr><tr><td>/30</td><td>255.255.255.252</td><td>0.0.0.3</td></tr></table>
<p>Two alternatives do the same job: match one interface address exactly with <code>network 10.0.12.1 0.0.0.0 area 0</code>, or configure the interface itself:</p>
<pre class="cli">R1(config)# interface g0/0/1
R1(config-if)# ip ospf 10 area 0</pre>
<h3>Passive interfaces</h3>
<p>A LAN with only end devices does not need Hellos. <code>passive-interface</code> stops OSPF messages on the interface but <b>still advertises its network</b>. It saves bandwidth and CPU, and stops a rogue router from forming an adjacency.</p>
<pre class="cli">R1(config-router)# passive-interface g0/0/0
R1(config-router)# passive-interface default
R1(config-router)# no passive-interface g0/0/1</pre>
<h3>Control the DR election</h3>
<pre class="cli">R1(config)# interface g0/0/1
R1(config-if)# ip ospf priority 255
R1(config-if)# end
R1# clear ip ospf process</pre>
<p>Priority 0 keeps a router out of the election. When only two routers share an Ethernet link, <code>ip ospf network point-to-point</code> removes the needless election. On a loopback the same command makes OSPF advertise the real mask instead of a /32.</p>`,
        understand: {
          big: 'Start a process, fix the router ID, say which interfaces take part, and silence the ones that face only users.',
          why: 'This is the block of commands you are most likely to type in a practical OSPF task.',
          analogy: 'The network statement is a guest list. The wildcard mask says how strictly to read each name: 0 bits must match, 1 bits do not matter.',
          keys: ['Process ID is local; area ID must match.', 'Router ID: command, then highest loopback, then highest physical address.', 'Wildcard = 255.255.255.255 minus the subnet mask.', 'Passive interface: no Hellos, network still advertised.', 'Router-ID and priority changes need <code>clear ip ospf process</code>.'],
          traps: [
            { trap: 'Typing the subnet mask in a network statement.', fix: 'OSPF expects a wildcard mask: <code>0.0.0.255</code>, not <code>255.255.255.0</code>.' },
            { trap: 'Making the link between two routers passive.', fix: 'Without Hellos the adjacency drops. Only make interfaces passive that have no OSPF neighbour.' },
            { trap: 'Believing both routers need the same process ID.', fix: 'Only the area, timers, subnet and authentication must match.' },
          ],
          explain: [
            { q: 'What exactly does "network 10.0.12.0 0.0.0.3 area 0" do?', a: 'It enables OSPF in area 0 on every interface with an address from 10.0.12.0 to 10.0.12.3: the router sends Hellos there and advertises the network of that interface.' },
            { q: 'Why set the router ID by hand?', a: 'It stays predictable and stable. Otherwise it depends on which interfaces exist and are up when the process starts, which makes the DR election and troubleshooting harder.' },
          ],
          widgets: [],
        },
      },
      {
        id: '17.3', title: 'Cost, Default Routes and Troubleshooting',
        objective: 'Calculate and change OSPF cost, advertise a default route, and verify and troubleshoot OSPF.',
        read: `
<h3>Cost</h3>
<p>Cost = <b>reference bandwidth / interface bandwidth</b>. The default reference is 100 Mbps, and the result is a whole number of at least 1. The cost of a route is the sum of the costs of all <b>outgoing</b> interfaces along the path.</p>
<table class="t"><tr><th>Interface</th><th>Default cost</th><th>With reference 1000</th><th>With reference 10000</th></tr>
<tr><td>10 Mbps Ethernet</td><td>10</td><td>100</td><td>1000</td></tr><tr><td>Fast Ethernet</td><td>1</td><td>10</td><td>100</td></tr>
<tr><td>Gigabit Ethernet</td><td>1</td><td>1</td><td>10</td></tr><tr><td>10 Gigabit Ethernet</td><td>1</td><td>1</td><td>1</td></tr></table>
<p>By default Fast, Gigabit and 10 Gigabit Ethernet all cost 1, so OSPF cannot tell them apart. Raise the reference bandwidth (in Mbps) on <b>every</b> router, or set the cost of one interface:</p>
<pre class="cli">R1(config-router)# auto-cost reference-bandwidth 1000
R1(config-if)# ip ospf cost 30</pre>
<h3>Timers</h3>
<pre class="cli">R1(config-if)# ip ospf hello-interval 5
R1(config-if)# ip ospf dead-interval 20</pre>
<p>Both intervals must match on both ends, or the adjacency drops.</p>
<h3>Advertise a default route</h3>
<p>The router at the edge (the <b>ASBR</b>) has the static default route and shares it:</p>
<pre class="cli">R2(config)# ip route 0.0.0.0 0.0.0.0 g0/0/0
R2(config)# router ospf 10
R2(config-router)# default-information originate</pre>
<p>Other routers show it as <code>O*E2 0.0.0.0/0 [110/1]</code>: O for OSPF, * for candidate default, E2 for external type 2.</p>
<h3>Verify</h3>
<table class="t"><tr><th>Command</th><th>Shows</th></tr>
<tr><td><code>show ip ospf neighbor</code></td><td>Neighbour ID, state and role, dead time, address, interface</td></tr>
<tr><td><code>show ip protocols</code></td><td>Process ID, router ID, networks, passive interfaces, distance</td></tr>
<tr><td><code>show ip ospf interface g0/0/1</code></td><td>Area, cost, DR and BDR, timers</td></tr>
<tr><td><code>show ip ospf</code></td><td>Router ID, area details, SPF runs</td></tr>
<tr><td><code>show ip route ospf</code></td><td>Routes learned through OSPF</td></tr></table>
<h3>Why an adjacency does not form</h3>
<ul><li>The interface is down or has a wrong address or mask, so the routers are not on the same subnet.</li><li>The area numbers differ.</li><li>The Hello or Dead intervals differ.</li><li>An interface is passive.</li><li>The network statement does not match the interface.</li><li>Both routers have the same router ID.</li><li>Authentication differs, or an ACL blocks OSPF.</li><li>The MTU differs: the neighbours stick in ExStart or Exchange.</li></ul>`,
        understand: {
          big: 'OSPF adds up outgoing interface costs and prefers the lowest total; if routes are missing, look at the neighbour first and the routes second.',
          why: 'Most OSPF faults are a mismatch between two neighbours, so a short checklist solves nearly all of them.',
          analogy: 'Cost is a toll at every exit you drive out of. The cheapest total trip wins, even when it has more exits.',
          keys: ['Cost = 100 Mbps / bandwidth, minimum 1.', 'Set the same reference bandwidth on every router.', '<code>default-information originate</code> shares a default route; it appears as O*E2.', 'Must match: area, subnet and mask, Hello and Dead timers, authentication.', 'Start with <code>show ip ospf neighbor</code>.'],
          traps: [
            { trap: 'Reading [110/2] as cost 110.', fix: 'The first number is the administrative distance. The second, 2, is the cost.' },
            { trap: 'Changing the reference bandwidth on one router only.', fix: 'Costs become inconsistent across the area. Change it everywhere.' },
            { trap: 'Expecting default-information originate to create a default route.', fix: 'It only advertises one. The router needs a default route in its own routing table first.' },
          ],
          explain: [
            { q: 'R1 reaches a LAN over two Gigabit links and the LAN interface is Gigabit too. What is the default cost?', a: 'Three outgoing Gigabit interfaces are crossed (R1, the middle router and the last router towards the LAN), each with cost 1, so the total is 3.' },
            { q: 'show ip ospf neighbor is empty. What do you check?', a: 'Interface status and addressing, network statements and area, passive interfaces, Hello and Dead timers, duplicate router IDs, authentication and ACLs.' },
          ],
          widgets: [],
        },
      },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);
