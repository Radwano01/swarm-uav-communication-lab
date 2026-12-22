/* Definitions shown under "Key terms" in the modules. `id` is referenced from technology data (terms: [...]). */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  Lab.data.glossary = [
    { id: 'mesh', term: 'Mesh', def: 'A topology in which nodes connect to any neighbour in range and forward packets for each other, so there are often several possible paths.' },
    { id: 'adhoc', term: 'Ad-Hoc', def: 'A network that forms without infrastructure such as access points or routers. Devices talk directly to whoever is in range.' },
    { id: 'manet', term: 'MANET', def: 'Mobile Ad-hoc NETwork: an ad-hoc network of moving nodes that run a routing protocol, so that packets can cross several hops.' },
    { id: 'routing', term: 'Routing', def: 'Choosing the path, as a sequence of next hops, that a packet takes from its source to its destination.' },
    { id: 'multihop', term: 'Multi-hop', def: 'Delivery through one or more intermediate nodes that relay the packet, because source and destination cannot hear each other directly.' },
    { id: 'hop', term: 'Hop', def: 'One transmission across one direct link. A path UAV 1 \u2192 UAV 2 \u2192 UAV 3 has two hops.' },
    { id: 'neighbor', term: 'Neighbor Discovery', def: 'How a node learns which other nodes it can reach directly, typically by periodically sending and listening for short "hello" messages.' },
    { id: 'mpr', term: 'MPR (Multipoint Relay)', def: 'In OLSR, the subset of a node\u2019s 1-hop neighbours chosen so that together they reach all of its 2-hop neighbours. Only MPRs re-broadcast flooded control messages, which cuts overhead.' },
    { id: 'hello', term: 'HELLO message', def: 'A periodic local broadcast used for neighbour discovery. In OLSR it also tells neighbours who you can hear, which lets nodes detect two-way links and 2-hop neighbours.' },
    { id: 'tc', term: 'TC message', def: 'OLSR Topology Control message: advertises a node\u2019s links across the whole network so every node can compute routes. It is flooded through MPRs.' },
    { id: 'rreq', term: 'RREQ', def: 'AODV Route Request: flooded by a source that needs a route. Each node re-broadcasts it once and remembers who it came from (the reverse path).' },
    { id: 'rrep', term: 'RREP', def: 'AODV Route Reply: sent back by the destination, or by a node with a fresh route, along the reverse path. It installs the forward route as it travels.' },
    { id: 'rerr', term: 'RERR', def: 'AODV Route Error: tells upstream nodes that a route has broken, so they remove it and can rediscover a new one.' },
    { id: 'proactive', term: 'Proactive routing', def: 'Routes are computed continuously in the background, before they are needed (for example OLSR). Low delay when sending, constant control traffic.' },
    { id: 'reactive', term: 'Reactive routing', def: 'Routes are discovered only when a packet needs one (for example AODV). Little idle overhead, but the first packet waits for discovery.' },
    { id: 'publisher', term: 'Publisher', def: 'A software entity that sends messages on a named topic without knowing who will receive them.' },
    { id: 'subscriber', term: 'Subscriber', def: 'A software entity that receives every message published on a topic it has subscribed to.' },
    { id: 'topic', term: 'Topic', def: 'A named, typed channel of data (for example /viento/qr_detections) that connects publishers and subscribers.' },
    { id: 'dds', term: 'DDS', def: 'Data Distribution Service: an OMG standard for publish/subscribe middleware with discovery and QoS. ROS 2 uses DDS implementations (such as Fast DDS or Cyclone DDS) underneath.' },
    { id: 'rtps', term: 'RTPS / DDSI-RTPS', def: 'The wire protocol that DDS implementations use to interoperate. It normally runs over UDP/IP and uses multicast for default discovery.' },
    { id: 'qos', term: 'QoS', def: 'Quality of Service: policies that describe how data should be delivered, for example Reliable or Best-effort, History depth, and Durability (whether late joiners get old samples).' },
    { id: 'ip', term: 'IP', def: 'Internet Protocol: gives every node an address (for example 10.10.0.2) and moves packets across networks. Routing protocols such as OLSR fill in IP routing tables.' },
    { id: 'udp', term: 'UDP', def: 'User Datagram Protocol: connectionless and lightweight. It has no delivery guarantee and no retransmission. DDS and many real-time systems build on it.' },
    { id: 'broadcast', term: 'Broadcast', def: 'Sending one packet to every node in the local broadcast domain (for example 255.255.255.255). Routers do not forward it.' },
    { id: 'multicast', term: 'Multicast', def: 'Sending one packet to a group address (for example 239.255.0.1). Only members of the group process it. Crossing hops requires multicast forwarding.' },
    { id: 'loss', term: 'Packet Loss', def: 'The fraction of packets that never arrive, because of interference, collisions, weak signal or congestion. Usually given as a percentage.' },
    { id: 'latency', term: 'Latency', def: 'The time a message takes from sender to receiver. Every hop adds transmission, queuing and processing time.' },
    { id: 'throughput', term: 'Throughput', def: 'The useful data actually delivered per second. It is lower than the radio\u2019s nominal data rate, and drops further with each relay hop on a shared channel.' },
    { id: 'topology', term: 'Topology', def: 'The shape of a network: which nodes have direct links to which others.' },
    { id: 'gcs', term: 'GCS', def: 'Ground Control Station: the ground computer and software that monitors and commands the UAVs.' },
    { id: 'spof', term: 'Single point of failure', def: 'One component whose failure stops the whole system from working.' },
    { id: 'redundancy', term: 'Redundancy', def: 'Having more than one path or component, so that one failure does not stop communication.' },
    { id: 'partition', term: 'Network partition', def: 'The network splits into groups that cannot reach each other.' },
    { id: 'p2p', term: 'Peer-to-peer', def: 'Equal nodes communicating directly without a central coordinator.' },
    { id: 'ibss', term: 'IBSS', def: 'Independent Basic Service Set: the IEEE 802.11 name for Wi-Fi ad-hoc mode. Stations sharing the same network name and channel talk directly without an access point.' },
    { id: 'hwmp', term: 'HWMP', def: 'Hybrid Wireless Mesh Protocol: the default path-selection protocol of IEEE 802.11s. It forwards frames over several hops at layer 2, using MAC addresses.' },
    { id: 'mac', term: 'MAC address', def: 'The 48-bit hardware address of a network interface (for example 24:6F:28:AA:01:02). Layer-2 protocols such as ESP-NOW and 802.11s address frames with it.' },
    { id: 'sf', term: 'Spreading Factor (SF)', def: 'LoRa parameter from SF7 to SF12. A higher SF makes the receiver more sensitive (longer range) but roughly doubles the airtime with each step.' },
    { id: 'airtime', term: 'Time-on-air', def: 'How long one transmission occupies the radio channel. For LoRa it can be tens to thousands of milliseconds per packet.' },
    { id: 'duty', term: 'Duty cycle', def: 'The maximum share of time a device may transmit. Some sub-GHz bands are regulated, for example 1 % in many EU868 sub-bands. Check your local regulations.' },
    { id: 'mavlink', term: 'MAVLink', def: 'A lightweight binary messaging protocol for drones, used between flight controllers, companion computers and ground stations.' },
    { id: 'fc', term: 'Flight controller', def: 'The autopilot board (for example running PX4 or ArduPilot) that stabilises the aircraft and executes navigation commands.' },
    { id: 'companion', term: 'Companion computer', def: 'An onboard Linux computer (for example a Raspberry Pi or Jetson) that runs high-level software such as ROS 2, vision and swarm logic.' },
    { id: 'ttl', term: 'TTL', def: 'Time To Live: a hop counter carried in a packet and decremented at each hop. The packet is dropped at zero, which stops routing loops from circulating forever.' },
    { id: 'seq', term: 'Sequence number', def: 'A counter added to each message so the receiver can detect losses (gaps), duplicates and reordering.' }
  ];
  Lab.glossaryById = function (id) { return Lab.data.glossary.find(function (g) { return g.id === id; }); };
})();
