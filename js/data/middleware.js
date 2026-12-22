/* Technology information: Module 4 - Communication Protocols and Middleware */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  /* Layers used by the "where does it sit?" stack. */
  Lab.data.layers = [
    { key: 'app', name: 'Application', ex: 'ROS 2 nodes: QR detector, mission planner, swarm logic' },
    { key: 'mw', name: 'Middleware', ex: 'DDS (DataWriters/Readers, discovery, QoS) over the RTPS wire protocol' },
    { key: 'transport', name: 'Transport', ex: 'UDP (connectionless datagrams; unicast, broadcast, multicast)' },
    { key: 'network', name: 'Network', ex: 'IP addressing + routing (OLSR fills the routing tables)' },
    { key: 'link', name: 'Link / Radio', ex: 'Wi-Fi ad-hoc, 802.11s, ESP-NOW, LoRa' },
    { key: 'vehicle', name: 'Vehicle link', ex: 'MAVLink between companion computer, flight controller and GCS (serial or UDP)' }
  ];
  Lab.data.middleware = [
    {
      id: 'ros2', name: 'ROS 2', layers: ['app'], tagline: 'Robotics framework: nodes, topics, services, actions.', status: 'proposed',
      summary: 'ROS 2 (Robot Operating System 2) is a framework for building robot software as many small programs called nodes. Nodes exchange typed messages on named topics (publish/subscribe), and also use services and actions. ROS 2 does not move bytes itself: it hands data to a DDS implementation underneath.',
      how: 'A node creates a publisher for a topic, for example /viento/qr_detections with a custom message type, and calls publish(). Any node in the same ROS domain that subscribed to that topic with a compatible message type and QoS receives the message in a callback. Publishers and subscribers never address each other directly: discovery is automatic, through DDS. The ROS_DOMAIN_ID environment variable separates independent systems: nodes in different domains never see each other.',
      architecture: 'Your code (rclcpp / rclpy) \u2192 rcl \u2192 rmw (ROS middleware interface) \u2192 a DDS implementation (e.g. Fast DDS, Cyclone DDS) \u2192 UDP/IP. A QoS profile is attached to every publisher and subscriber.',
      pros: ['A standard way to structure robot software, with a large ecosystem.', 'Publish/subscribe decouples UAV software components.', 'QoS profiles control reliability and durability per topic.', 'Works directly over IP networks such as the Wi-Fi mesh.'],
      cons: ['Discovery and QoS mismatches can be hard to diagnose.', 'Default discovery relies on multicast, which needs care in multi-hop networks.', 'More overhead than a minimal custom protocol.', 'Requires Linux-class companion computers.'],
      applications: ['Companion-computer software: perception, planning, swarm coordination.', 'Sharing QR detections, positions and mission state between UAVs.'],
      limitations: 'Over a lossy multi-hop wireless network you must tune QoS (reliability, history depth) and discovery (static peers or a discovery server) and limit message size and rate.',
      whySelect: 'The team\u2019s UAV software is built as ROS 2 nodes, so sharing detections between UAVs through ROS 2 topics keeps one consistent architecture.',
      whyReject: 'If the swarm link were ESP-NOW or LoRa, which have no IP, ROS 2 could not run over it directly and a custom bridge would be needed.',
      scenario: 'The /qr_detector node on UAV 1 publishes {code: "VIENTO-42", x, y, confidence}. The /mission_planner nodes on UAV 2 and UAV 3 and the /gcs_monitor on the GCS receive it and update their mission state.',
      terms: ['publisher', 'subscriber', 'topic', 'qos', 'dds']
    },
    {
      id: 'dds', name: 'DDS', layers: ['mw'], tagline: 'The publish/subscribe middleware under ROS 2.', status: 'proposed', statusNote: 'Proposed as ROS 2\u2019s middleware (provisional). The vendor and discovery configuration are still to be decided.',
      summary: 'DDS (Data Distribution Service, an OMG standard) is a data-centric publish/subscribe middleware. It finds matching publishers and subscribers automatically (discovery), then delivers data according to QoS policies. It uses the RTPS wire protocol over UDP.',
      how: '1) Participant discovery (SPDP): each DomainParticipant periodically announces itself, by default to a multicast address such as 239.255.0.1 (port 7400 for domain 0). 2) Endpoint discovery (SEDP): participants that found each other exchange the lists of their DataWriters and DataReaders, and matching topic + type + compatible QoS creates a match. 3) Data: samples go from writer to matched readers, usually by unicast. With Reliable QoS, the writer sends HEARTBEATs, readers answer with ACKNACKs, and missing samples are re-sent.',
      architecture: 'DomainParticipant \u2192 Publisher/Subscriber \u2192 DataWriter/DataReader per topic. Wire protocol: DDSI-RTPS over UDP/IP. Discovery can use multicast (default), static unicast peer lists, or a discovery server (Fast DDS).',
      pros: ['Automatic discovery, no broker, no single point of failure.', 'Rich QoS: reliability, durability, history, deadline, lifespan.', 'Interoperable standard wire protocol.'],
      cons: ['Default multicast discovery does not cross IP routers or multi-hop ad-hoc routes without extra configuration.', 'Discovery traffic grows with the number of participants and endpoints.', 'Many tuning knobs, and the defaults target wired LANs.'],
      applications: ['ROS 2 systems, defence and aerospace data buses, industrial control.'],
      limitations: 'In a multi-hop wireless mesh, multicast SPDP announcements may only reach 1-hop neighbours. Use static peers or a discovery server, or a mesh where multicast reaches every node (for example 802.11s or SMF).',
      whySelect: 'It comes with ROS 2 and provides QoS-controlled, brokerless data exchange that fits a distributed swarm.',
      whyReject: 'If discovery cannot be made reliable over the chosen network, a simpler UDP or custom protocol may be easier to control.',
      scenario: 'UAV 3 is two hops from UAV 1, through OLSR. With default multicast discovery UAV 1 never discovers UAV 3, so no data flows even though IP routing works. Adding UAV 3 to the static peer list (or using a discovery server) fixes discovery.',
      terms: ['dds', 'rtps', 'qos', 'multicast', 'publisher', 'subscriber']
    },
    {
      id: 'udp-broadcast', name: 'UDP Broadcast', layers: ['transport', 'network'], tagline: 'One datagram to every node in the local broadcast domain.', status: 'alternative',
      summary: 'A UDP broadcast is sent to a broadcast address, such as 255.255.255.255 or the subnet broadcast 10.10.0.255, and is received by every host in the same broadcast domain. IP routers, including multi-hop routing such as OLSR, do not forward it.',
      how: 'The sender enables SO_BROADCAST on a UDP socket and sends to the broadcast address and a port. Every station that hears the frame on the link passes it up, and applications listening on that port receive it. There is no acknowledgement and no retransmission.',
      architecture: 'Transport: UDP. Network: IP limited or directed broadcast. Link: the radio\u2019s broadcast frame (no link-layer ACK on Wi-Fi). Scope: one link or segment.',
      pros: ['Very simple. No discovery or subscription needed.', 'One transmission reaches all neighbours.'],
      cons: ['Does not cross routed hops: in an OLSR mesh it only reaches 1-hop neighbours.', 'No reliability. Wi-Fi broadcast frames are not acknowledged and often use a low basic rate.', 'Every host must process it, wanted or not.'],
      applications: ['Local discovery beacons, simple heartbeat messages.'],
      limitations: 'Swarm-wide messages would not reach UAVs more than one hop away unless the network is one layer-2 domain (e.g. 802.11s) or the application relays them.',
      whySelect: 'Good for simple neighbour beacons with no configuration.',
      whyReject: 'It does not cover the whole multi-hop swarm and offers no delivery guarantee.',
      scenario: 'UAV 1 broadcasts its battery state to 10.10.0.255:5000. UAV 2, in range, receives it. UAV 3, reachable only through UAV 2, does not, because UAV 2 does not forward broadcasts.',
      terms: ['broadcast', 'udp', 'ip', 'loss']
    },
    {
      id: 'udp-multicast', name: 'UDP Multicast', layers: ['transport', 'network'], tagline: 'Datagrams to a group: only members process them.', status: 'alternative',
      summary: 'UDP multicast sends one datagram to a group address (for example 239.255.0.1). Hosts that have joined the group receive it, and others ignore it. Crossing multiple hops requires multicast forwarding (for example SMF in MANETs, or PIM in routed networks).',
      how: 'Receivers join a group, which on IPv4 means signalling with IGMP. The sender transmits to the group address. On a single link, all stations hear the frame, but only group members pass it to the application. Relays forward it only if a multicast forwarding mechanism is running.',
      architecture: 'Transport: UDP. Network: IP multicast group addresses (224.0.0.0/4). DDS uses it for default discovery (SPDP).',
      pros: ['One transmission serves many receivers.', 'Receivers choose what they get by joining groups.', 'Native in DDS discovery.'],
      cons: ['Not forwarded across ad-hoc hops by default.', 'No reliability at the UDP level.', 'Wi-Fi multicast frames are unacknowledged and often sent at low rates.'],
      applications: ['DDS discovery, video distribution, telemetry to several listeners.'],
      limitations: 'In a multi-hop UAV mesh, you need multicast forwarding (SMF, or a layer-2 mesh) or must replace multicast with unicast to known peers.',
      whySelect: 'It is efficient for one-to-many swarm data within a broadcast domain, and is what DDS discovery uses by default.',
      whyReject: 'Without multicast forwarding, distant UAVs are not reached. That is the key reason DDS discovery needs configuration in a routed mesh.',
      scenario: 'UAV 1 sends a QR detection to group 239.255.0.1. UAV 2 (member) gets it, and the GCS (not a member) ignores it. UAV 3, two hops away, only gets it when multicast forwarding is enabled on UAV 2.',
      terms: ['multicast', 'udp', 'ip', 'dds']
    },
    {
      id: 'custom-rf', name: 'Custom RF Packets', layers: ['app', 'link'], tagline: 'Your own byte format, sent directly over a radio.', status: 'alternative', statusNote: 'Considered for non-IP radios (ESP-NOW, LoRa) as a backup channel.',
      summary: 'With custom RF packets you define the bytes yourself: a header with source ID, sequence number, timestamp and message type, followed by a payload and a checksum. Such a packet is sent directly over a radio link (ESP-NOW, LoRa or a serial radio) without IP, UDP or DDS.',
      how: 'The sender fills a fixed binary structure and transmits it. Receivers check the checksum (CRC) to reject corrupted packets, use the sequence number to detect lost or duplicated packets, use the timestamp to judge freshness, and use the type to decide how to parse the payload. Anything beyond that, such as acknowledgements, retransmission or relaying, you must design yourself.',
      architecture: 'Application-defined framing directly on top of a link-layer radio. No network or transport layer.',
      pros: ['Minimal overhead: every byte is under your control.', 'Works on radios without IP (ESP-NOW, LoRa).', 'Deterministic and easy to parse on microcontrollers.'],
      cons: ['You must design and test reliability, versioning, security and relaying yourself.', 'Not interoperable with ROS 2 tools.', 'Easy to make subtle mistakes (endianness, alignment, version changes).'],
      applications: ['Heartbeats, emergency commands, telemetry on low-rate radios.'],
      limitations: 'Each feature that DDS or IP gives you for free (discovery, routing, reliability) becomes custom code that must be validated.',
      whySelect: 'For a backup or low-rate channel, it is compact and runs on cheap radios.',
      whyReject: 'As the main swarm channel it would duplicate what ROS 2/DDS over IP already provides, with more risk.',
      scenario: 'Each UAV\u2019s ESP32 sends a 15-byte heartbeat (ID, seq, time, type, battery). The GCS notices seq 41 \u2192 43 from UAV 2: one packet was lost.',
      terms: ['seq', 'loss', 'mac', 'latency']
    },
    {
      id: 'mavlink', name: 'MAVLink', layers: ['vehicle'], tagline: 'Drone messaging: flight controller \u2194 companion \u2194 GCS.', status: 'complementary', statusNote: 'Proposed for the companion computer \u2194 flight controller link. It has a different job from ROS 2/DDS.',
      summary: 'MAVLink is a lightweight binary protocol for talking to drone autopilots (PX4, ArduPilot). Flight controllers, companion computers and ground stations exchange messages such as HEARTBEAT, GLOBAL_POSITION_INT, COMMAND_LONG and COMMAND_ACK. It is the vehicle\u2019s control and telemetry language, not a swarm middleware.',
      how: 'Every component has a system ID and a component ID and sends a HEARTBEAT, typically once per second, so others know it is alive. Telemetry is streamed as messages, and commands are sent as COMMAND_LONG and acknowledged with COMMAND_ACK. Frames travel over a serial UART, USB or UDP. MAVLink v2 frames start with 0xFD, carry a sequence number and a 24-bit message ID, and end with a checksum and an optional signature.',
      architecture: 'Flight controller \u2194 (UART/USB) \u2194 companion computer \u2194 bridge (e.g. MAVROS or a custom node) \u2194 ROS 2 topics. Separately, GCS \u2194 telemetry radio or UDP \u2194 flight controller.',
      pros: ['The standard interface to PX4/ArduPilot autopilots.', 'Compact, with low overhead and well-defined message sets.', 'Supported by all common GCS software.'],
      cons: ['Not designed as a swarm data-sharing middleware (no topic discovery or QoS).', 'Message signing must be configured explicitly for security.'],
      applications: ['Commanding and monitoring the flight controller from the companion computer and the GCS.'],
      limitations: 'Swarm-level data (QR detections, mission sharing) is better carried by ROS 2/DDS between companion computers. MAVLink stays on the vehicle link.',
      whySelect: 'The flight controllers speak MAVLink, so the companion computer must use it to read state and send commands.',
      whyReject: 'It is not rejected. It is just not the inter-UAV middleware: ROS 2 nodes generally talk through ROS 2 interfaces and DDS, while MAVLink is used for flight-controller communication.',
      scenario: 'The mission planner on UAV 2\u2019s companion computer receives a QR detection over ROS 2/DDS, then sends a MAVLink position target to its own flight controller over UART to fly there.',
      terms: ['mavlink', 'fc', 'companion', 'seq']
    }
  ];
})();
