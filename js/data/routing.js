/* Technology information: Module 3 - Routing Protocols */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  Lab.data.routing = [
    {
      id: 'olsr', name: 'OLSR', tagline: 'Optimized Link State Routing: proactive, always-ready routes.', status: 'proposed',
      summary: 'OLSR (RFC 3626, with OLSRv2 in RFC 7181) is a proactive routing protocol for MANETs. Every node keeps routes to all other nodes up to date at all times by exchanging periodic messages, so a packet can be sent immediately. Multipoint Relays (MPRs) reduce the cost of flooding that information.',
      how: '1) Neighbour discovery: every node broadcasts a HELLO message periodically (2 s by default) listing who it hears. From HELLOs, each node learns its 1-hop neighbours, which links are two-way, and its 2-hop neighbours. 2) MPR selection: each node chooses a small set of 1-hop neighbours (its MPRs) that together reach all its 2-hop neighbours. 3) Topology dissemination: Topology Control (TC) messages advertise links across the network, and only MPRs re-broadcast them, which saves transmissions compared with blind flooding. 4) Route calculation: each node runs a shortest-path calculation on the topology it knows and fills its routing table. When a link breaks, neighbours notice when HELLOs stop arriving (after the hold time), and routes are recalculated.',
      architecture: 'A routing daemon (for example olsrd or olsrd2) runs on each companion computer and writes routes into the operating system\u2019s IP routing table. Applications see ordinary IP routes. HELLO and TC messages are carried over UDP (port 698).',
      pros: ['Routes are available immediately, with no discovery delay for the first packet.', 'Good for networks where many pairs communicate, such as swarm state sharing among all UAVs.', 'MPRs reduce flooding overhead in dense networks.', 'Mature implementations exist for Linux.'],
      cons: ['Constant control traffic even when no data is sent.', 'Breaks are detected only after the hold time, so routes can be stale for a few seconds.', 'Overhead grows with network size and mobility.', 'Timers must be tuned for fast-moving UAVs.'],
      applications: ['Community mesh networks.', 'MANETs with frequent traffic between many node pairs.', 'UAV swarms sharing state continuously.'],
      limitations: 'With fast UAV motion, the default timers may react too slowly. Shorter HELLO intervals react faster but cost more airtime. Test timers in flight.',
      whySelect: 'In a swarm, every UAV continuously exchanges data with every other UAV. Proactive routes avoid discovery delays, and OLSR is well documented and available on Linux.',
      whyReject: 'If traffic were rare and between few pairs, a reactive protocol would waste less airtime.',
      scenario: 'UAV 1 publishes a QR detection that UAV 3 must receive. UAV 1 already has the route "UAV 3 via UAV 2" in its table, so the packet goes out immediately. UAV 2 then drifts away. For up to 6 s the route is stale and packets are lost, then OLSR switches to UAV 1 \u2192 UAV 4 \u2192 UAV 5 \u2192 UAV 3.',
      terms: ['proactive', 'hello', 'mpr', 'tc', 'neighbor', 'routing']
    },
    {
      id: 'aodv', name: 'AODV', tagline: 'Ad hoc On-Demand Distance Vector: routes found only when needed.', status: 'alternative',
      summary: 'AODV (RFC 3561) is a reactive routing protocol. It does not maintain routes in the background. When a node needs to send and has no route, it floods a Route Request (RREQ) and waits for a Route Reply (RREP). Broken routes are reported with Route Errors (RERR).',
      how: '1) The source has no route, so it broadcasts an RREQ. 2) Each node that receives it for the first time remembers who it came from (the reverse path) and re-broadcasts it. 3) The destination, or a node with a fresh enough route, sends an RREP back along the reverse path, which installs the forward route at each hop. 4) Data flows. Routes expire when unused. 5) If a link on an active route breaks, the upstream node sends an RERR, and the source must rediscover. Destination sequence numbers ensure that routes are fresh and loop-free.',
      architecture: 'A routing daemon on each node. Each node keeps a route table with entries of the form destination, next hop, hop count, sequence number and lifetime. AODV messages are sent over UDP (port 654).',
      pros: ['No routing traffic while the network is idle.', 'Scales well when only a few pairs communicate.', 'Finds fresh routes even after large topology changes.'],
      cons: ['The first packet must wait for route discovery.', 'RREQ floods can be expensive in large or busy networks.', 'Frequent route breaks under mobility cause repeated discoveries.', 'Fewer maintained implementations for modern Linux than for OLSR or BATMAN.'],
      applications: ['Sensor networks with rare traffic.', 'Vehicle networks with occasional communication between specific nodes.'],
      limitations: 'Swarm traffic is frequent and all-to-all, so discovery would run constantly. Each new route adds delay that matters for coordination.',
      whySelect: 'It saves airtime when communication is rare or limited to a few pairs (for example a single UAV-to-GCS stream).',
      whyReject: 'Viento\u2019s traffic is continuous and between all UAVs. Reactive discovery adds latency and repeated floods without a clear benefit over proactive routing.',
      scenario: 'UAV 1 needs to send to UAV 3 for the first time. It floods an RREQ, UAV 3 answers with an RREP via UAV 2, and only then does the data leave. Later the UAV 2 link breaks: UAV 2 sends an RERR, and UAV 1 floods again to find UAV 1 \u2192 UAV 4 \u2192 UAV 5 \u2192 UAV 3.',
      terms: ['reactive', 'rreq', 'rrep', 'rerr', 'routing', 'seq']
    },
    {
      id: 'static', name: 'Static Routing', tagline: 'Routes configured by hand. They never adapt.', status: 'rejected',
      summary: 'With static routing, an administrator writes the routing table of every node by hand (for example with "ip route add"). Nothing is exchanged and nothing adapts: if a configured next hop disappears, packets are dropped even when another path exists.',
      how: 'Each node has fixed entries of the form "to reach X, send to next hop Y". Packets follow these entries hop by hop. There is no neighbour discovery and no control traffic. If the topology changes, someone must reconfigure the tables.',
      architecture: 'Entries in each node\u2019s IP routing table, written by configuration scripts. No daemon.',
      pros: ['Zero control overhead.', 'Fully predictable and easy to inspect.', 'Useful for fixed test setups and lab debugging.'],
      cons: ['No adaptation: one moved UAV breaks the configured routes.', 'Manual configuration is error-prone and can create loops or black holes.', 'Does not scale and does not fit mobility.'],
      applications: ['Fixed infrastructure links.', 'Bench tests with UAVs on the ground.', 'A simple GCS-to-companion-computer link in a fixed setup.'],
      limitations: 'UAVs move, so any static route becomes wrong as soon as the swarm changes shape.',
      whySelect: 'Handy for debugging the rest of the stack (ROS 2/DDS) on the bench, before routing is introduced.',
      whyReject: 'It cannot handle mobility or failures, which are exactly the conditions the Viento swarm must survive.',
      scenario: 'On the bench, UAV 1 reaches UAV 3 via UAV 2 by configuration. In flight, UAV 2 moves away, and UAV 1 keeps sending to UAV 2 into the void, even though UAV 4 and UAV 5 offer another path.',
      terms: ['routing', 'ttl', 'hop']
    },
    {
      id: 'hybrid', name: 'Hybrid Routing', tagline: 'Proactive nearby, reactive far away (zone concept).', status: 'alternative', statusNote: 'Shown as a concept. Not proposed for Viento\u2019s small swarm.',
      summary: 'Hybrid routing combines both approaches: routes to nearby nodes (inside a "zone" of a few hops) are maintained proactively, while routes to distant nodes are discovered reactively. The Zone Routing Protocol (ZRP) is the classic example. This lab shows a simplified version of that idea.',
      how: 'Each node proactively knows every node within R hops (its zone). If the destination is in the zone, the packet leaves immediately. Otherwise, the node sends a query only to its peripheral nodes (exactly R hops away, called bordercasting). Each of them checks its own zone and, if needed, passes the query on. This reaches far destinations with fewer transmissions than flooding the whole network.',
      architecture: 'Two cooperating components: an intra-zone proactive protocol and an inter-zone reactive protocol, plus query-control rules. In practice, protocols such as HWMP (802.11s) also mix proactive and on-demand modes.',
      pros: ['Lower proactive overhead than full OLSR in large networks.', 'Lower discovery cost than full flooding.', 'Tunable through the zone radius.'],
      cons: ['More complex to implement and tune.', 'Fewer mature implementations.', 'For small networks it brings little benefit over a purely proactive protocol.'],
      applications: ['Large MANETs with local clusters.', 'Networks with mostly local traffic and occasional long-distance flows.'],
      limitations: 'A 3\u20135 UAV swarm is usually within a few hops, so the entire network fits in one zone and hybrid routing behaves like proactive routing.',
      whySelect: 'If the swarm grew large and clustered, a hybrid approach could reduce overhead.',
      whyReject: 'It is extra complexity with no clear benefit for a small swarm, and fewer ready-to-use implementations are available.',
      scenario: 'With zone radius 1, UAV 1 knows UAV 2 and UAV 4 proactively. UAV 3 is outside, so UAV 1 queries its border nodes, UAV 2\u2019s zone contains UAV 3, and the reply returns. Only a handful of transmissions are needed.',
      terms: ['proactive', 'reactive', 'routing', 'multihop']
    }
  ];
})();
