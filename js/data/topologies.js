/* Technology information: Module 1 - Network Topologies */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  Lab.data.topologies = [
    {
      id: 'star', name: 'Star', tagline: 'Every UAV talks only to a central hub (here: the GCS).', status: 'rejected',
      summary: 'In a star, one central node (the hub) has a link to every other node, and the other nodes have no links to each other. Any UAV-to-UAV message has to go up to the hub and back down. It is simple to build and manage, but the whole network depends on the hub.',
      how: 'Each UAV keeps one link: to the hub. When UAV 1 wants to tell UAV 2 something, it sends the packet to the hub, and the hub forwards it to UAV 2. That is always exactly two hops. Classic Wi-Fi with an access point, and most telemetry radios paired with one ground station, work like this.',
      architecture: 'Hub-and-spoke. The hub is a single point through which all traffic flows. In a UAV system the hub is usually the Ground Control Station (GCS) or an access point on the ground.',
      failure: 'If the hub fails, every UAV becomes isolated at once, even if two UAVs are flying right next to each other. If one spoke link fails, only that UAV is cut off. Try it: disable the GCS, or drag a UAV out of the hub\u2019s range.',
      pros: ['Very simple to configure and reason about.', 'Central point for monitoring, logging and control.', 'Predictable path length: UAV \u2192 hub \u2192 UAV.', 'Mature, inexpensive hardware (access points, telemetry radios).'],
      cons: ['Single point of failure: lose the hub, lose the network.', 'All traffic crosses the hub, which becomes a bottleneck.', 'Every UAV must stay within range of the hub, which limits the area the swarm can cover.', 'UAV-to-UAV messages take two hops even when the UAVs are close together.'],
      applications: ['Single-drone telemetry to a ground station.', 'Small fleets that always fly close to the operator.', 'Indoor demonstrations with a fixed access point.'],
      limitations: 'Swarm coordination would depend entirely on the GCS staying online and in range. This contradicts a distributed swarm in which UAVs must keep cooperating when the ground link is lost.',
      whySelect: 'Easiest to set up and debug. It is acceptable for GCS monitoring traffic that is naturally centralised.',
      whyReject: 'Viento needs UAVs to communicate without the GCS. A star makes the GCS mandatory for every UAV-to-UAV message, which is a single point of failure.',
      scenario: 'Three UAVs scan a field and share detected QR codes. In a star, UAV 1\u2019s detection reaches UAV 2 only through the GCS. If the GCS laptop\u2019s Wi-Fi drops, UAV 2 never learns the code, even though it is only 20 m from UAV 1.',
      terms: ['topology', 'gcs', 'spof', 'hop']
    },
    {
      id: 'ring', name: 'Ring', tagline: 'Each node links to two neighbours, forming a closed loop.', status: 'rejected',
      summary: 'In a ring, each node is connected to exactly two others, and the links form a closed loop. A message can travel around the ring in either direction. One broken link still leaves the other direction, but two breaks split the ring into separate pieces.',
      how: 'A packet is passed from neighbour to neighbour around the loop until it reaches the destination. Because the loop is closed, there are always two possible directions. If one direction is broken, a ring that supports it can send the packet the other way round.',
      architecture: 'A closed chain: GCS \u2192 UAV 1 \u2192 UAV 2 \u2192 UAV 3 \u2192 UAV 4 \u2192 GCS. Only consecutive nodes are linked, and nobody is a central hub.',
      failure: 'One failed link: everyone can still communicate by going the other way, but paths get longer. Two failed links, or one failed node plus one link: the ring splits into isolated segments. Try breaking one link, then a second one.',
      pros: ['No central hub.', 'Tolerates exactly one link failure.', 'Predictable neighbour relationships.'],
      cons: ['Two failures partition the network.', 'Paths can be long: up to half the ring size in hops.', 'A fixed neighbour order does not fit moving UAVs, whose neighbours change constantly.', 'Adding or removing a node means re-linking the ring.'],
      applications: ['Wired industrial networks and fibre rings (with protection switching).', 'Formation flight experiments with a fixed order.'],
      limitations: 'UAVs move, so "my two neighbours" changes all the time. Keeping a logical ring over a radio network is artificial and wastes direct radio links that already exist.',
      whySelect: 'Shows the value of having a second path, and is easy to visualise.',
      whyReject: 'A ring is rigid and not mobility-friendly. It only survives one failure, while a mesh can use every radio link that happens to exist.',
      scenario: 'Four UAVs fly in a square. UAV 2 flies behind a building and its link to UAV 3 drops. Messages from UAV 3 to UAV 2 now travel the long way round the ring. If UAV 4 also fails, UAV 3 is cut off.',
      terms: ['topology', 'hop', 'redundancy']
    },
    {
      id: 'mesh', name: 'Mesh', tagline: 'Nodes link to every neighbour in range and relay for each other.', status: 'proposed',
      summary: 'In a mesh, every node can connect to any other node within range, and nodes forward (relay) packets for each other. When one link breaks, traffic can take another path. This is the proposed topology for Viento (provisional).',
      how: 'Each UAV links directly to all UAVs it can hear. A routing function (for example OLSR) works out multi-hop paths: if UAV 1 cannot reach UAV 3 directly, UAV 2 relays the packet. When links change, the routing function finds a new path if one exists.',
      architecture: 'Partial mesh: the links are whatever the radios can actually support. A full mesh, in which every node links to every other node, is a special case that only happens when all nodes are in range of each other.',
      failure: 'A broken link or a failed UAV only matters if it was the last connection between two groups. Otherwise traffic re-routes through another path. Try breaking the UAV 1 \u2194 UAV 3 link: the matrix still shows a path through UAV 2.',
      pros: ['No single point of failure: the GCS is just another node.', 'Multiple paths give redundancy.', 'Multi-hop relaying extends coverage beyond one radio\u2019s range.', 'Fits mobile swarms where neighbours change.'],
      cons: ['Needs a routing mechanism, which adds control traffic and complexity.', 'Each relay hop adds delay and consumes airtime on a shared channel.', 'Harder to debug than a star.', 'Throughput falls as the number of hops grows on a single-radio channel.'],
      applications: ['Drone swarms and multi-robot teams.', 'Disaster-area and military tactical networks.', 'Community wireless networks.'],
      limitations: 'Routing overhead grows with network size and with how fast nodes move. Every hop shares the same radio channel, so long chains have limited throughput.',
      whySelect: 'It matches Viento\u2019s requirements best: distributed operation, communication without the GCS, multi-hop reach and tolerance to failed links.',
      whyReject: 'If the team only ever flies within one radio range of a reliable GCS, a mesh adds complexity it does not need.',
      scenario: 'UAV 1 detects a QR code at the far edge of the field. UAV 3 is out of UAV 1\u2019s radio range, but UAV 2 is between them and relays the detection. The GCS loses power, and the UAVs keep sharing detections anyway.',
      terms: ['mesh', 'multihop', 'routing', 'redundancy', 'partition']
    },
    {
      id: 'p2p', name: 'Peer-to-Peer', tagline: 'Equal nodes talk directly. Nobody relays.', status: 'alternative',
      summary: 'In peer-to-peer (P2P) communication, nodes are equals and talk directly to each other without a central coordinator. In this lab, P2P means direct links only: if two UAVs are not in range of each other, they cannot talk, even if a third UAV could have relayed.',
      how: 'Each pair of UAVs that can hear each other exchanges messages directly. No node forwards traffic for others. (Note: in software, "peer-to-peer" can also describe an application design on top of a routed network. Here it describes the direct radio communication model.)',
      architecture: 'A set of direct, single-hop pairwise links. No hub and no relaying.',
      failure: 'A link failure affects only that pair, but there is no plan B. As soon as two UAVs drift apart, they lose contact. Try sending GCS \u2192 UAV 3: they are out of range, and nobody relays.',
      pros: ['Lowest latency: one hop, no routing.', 'No central node and no routing overhead.', 'Very simple: ESP-NOW is a good example of this model.'],
      cons: ['Range is limited to one radio hop.', 'No path redundancy.', 'Swarm-wide sharing needs every UAV to be within range of every other UAV.'],
      applications: ['Close-formation flight sharing state with immediate neighbours.', 'Simple sensor-to-controller links.', 'Backup low-level heartbeat between nearby UAVs.'],
      limitations: 'As the swarm spreads out, some pairs fall out of range and lose contact entirely, which breaks swarm-wide consistency.',
      whySelect: 'For short-range, low-latency neighbour messaging it is simple and fast.',
      whyReject: 'It cannot reach UAVs beyond one hop, so the swarm\u2019s area is limited by a single radio\u2019s range.',
      scenario: 'Two UAVs flying 10 m apart share collision-avoidance data directly. The third UAV is 600 m away and hears nothing.',
      terms: ['p2p', 'hop', 'latency']
    }
  ];
})();
