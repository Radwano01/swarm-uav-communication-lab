/* Module 5 - the proposed Viento architecture, viewed as a whole and component by component.
 * All selections are PROVISIONAL and must be validated with real hardware. */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  Lab.data.architecture = [
    {
      id: 'overview', name: 'Complete architecture', layer: null, tagline: 'Mesh + Wi-Fi Ad-Hoc + OLSR + IP + ROS 2/DDS, with MAVLink to the flight controller.', status: 'proposed',
      statusNote: 'Provisional proposal. Not officially finalised by Viento, and a conceptual simulation until validated on real hardware.',
      summary: 'Each UAV carries a companion computer that runs the ROS 2 application. The application exchanges data through DDS, which uses UDP/IP. OLSR keeps multi-hop IP routes up to date across a Wi-Fi ad-hoc mesh. A separate MAVLink link connects each companion computer to its own flight controller. The GCS is a participant in the mesh, not its centre.',
      how: 'A QR code detected by UAV 1\u2019s camera becomes a ROS 2 message on /viento/qr_detections. DDS serialises it and sends it by UDP to every matched reader. The IP layer looks up the next hop in the routing table that OLSR maintains, and the Wi-Fi interface transmits it. Relay UAVs forward the packet at the IP layer. On arrival, the packet climbs the stack (Wi-Fi \u2192 IP \u2192 DDS \u2192 ROS 2) and the mission planner reacts, possibly commanding its flight controller over MAVLink.',
      architecture: 'Per UAV: camera \u2192 ROS 2 nodes \u2192 DDS \u2192 UDP/IP (+ OLSR daemon) \u2192 Wi-Fi in IBSS mode, plus companion \u2194 flight controller over MAVLink (UART). GCS: ROS 2 monitor \u2192 DDS \u2192 IP/OLSR \u2192 Wi-Fi.',
      failure: 'GCS lost: UAV-to-UAV sharing continues. A link lost: OLSR re-routes if another path exists, after the neighbour hold time. A UAV lost: the others continue, but its tasks must be reassigned by the mission logic. Packet loss: DDS RELIABLE re-sends. Delay: grows with every hop.',
      pros: ['No central point of failure: the GCS is optional for swarm operation.', 'Multi-hop coverage beyond one radio range.', 'Standard software stack (ROS 2/DDS over IP) that the team already uses.', 'A clear separation of concerns: swarm data over ROS 2/DDS, vehicle control over MAVLink.'],
      cons: ['Several layers must be configured consistently (IBSS, IP, OLSR timers, DDS discovery, QoS).', 'DDS discovery over a routed mesh needs explicit configuration.', 'Wi-Fi range and shared airtime limit how large and spread out the swarm can be.'],
      applications: ['Cooperative search and QR-code mapping by multiple UAVs.', 'Sharing positions and task allocation without relying on the ground.'],
      limitations: 'Every number in this simulation is illustrative. Throughput, latency, recovery time and range must be measured with the real radios, antennas and flight speeds.',
      whySelect: 'It is the combination that best meets distributed operation, operation without the GCS, multi-hop reach and loss tolerance, using standard tools.',
      whyReject: 'If hardware tests show unreliable IBSS support or poor OLSR recovery during fast flight, swap in 802.11s for radio and multi-hop, and keep ROS 2/DDS on top.',
      scenario: 'Mid-mission the GCS laptop disconnects. UAV 1 still detects a QR code, and UAV 2 and UAV 3 receive it through the mesh, update their search areas, and command their own flight controllers through MAVLink.',
      terms: ['mesh', 'adhoc', 'ip', 'dds', 'mavlink', 'companion']
    },
    {
      id: 'arch-mesh', name: 'Topology: Mesh', layer: 'topology', tagline: 'Role: any UAV can relay for any other.', status: 'proposed',
      summary: 'The mesh topology is not configured explicitly: it emerges from which UAVs are in radio range of each other, while OLSR turns it into usable multi-hop paths.',
      how: 'Links come and go with distance. Every UAV can act as a relay. Paths through the mesh are chosen by OLSR.',
      architecture: 'A logical property of the network: in the stack it appears as the combination of the radio layer (who can hear whom) and the routing layer (who forwards).',
      pros: ['Redundant paths.', 'Survives losing the GCS or a single relay if other paths exist.'],
      cons: ['A UAV that is the only bridge between two groups is a critical node (a cut vertex).'],
      applications: ['Distributed swarm communication.'],
      limitations: 'Redundancy exists only if the UAVs are positioned so that multiple paths actually exist. Formation planning matters.',
      whySelect: 'Required for distributed operation and communication without the GCS.',
      whyReject: 'Not rejected. The design question is how to keep enough redundancy during the mission.',
      scenario: 'Drag UAV 3 out of range of UAV 1: traffic re-routes via UAV 2. Drag it away from both: it is isolated.',
      terms: ['mesh', 'partition', 'redundancy']
    },
    {
      id: 'arch-wifi', name: 'Radio: Wi-Fi Ad-Hoc', layer: 'link', tagline: 'Role: carries every frame between UAVs.', status: 'proposed', statusNote: 'Subject to final team selection and driver tests (802.11s is the main alternative).',
      summary: 'Wi-Fi in ad-hoc (IBSS) mode gives every UAV a direct radio link to the UAVs within range, without an access point.',
      how: 'All companion computers join the same IBSS (name, channel) with static IPs. Wi-Fi delivers frames only to direct neighbours, and OLSR handles anything further away.',
      architecture: 'Lowest layer of the companion computer\u2019s stack: the Wi-Fi interface and driver.',
      pros: ['High data rate.', 'Standard IP networking on top.', 'Uses existing hardware.'],
      cons: ['Driver support for IBSS must be validated.', 'Range depends on antennas and power.'],
      applications: ['Swarm data link.'],
      limitations: 'Must be range-tested in flight, with the real antennas and orientation.',
      whySelect: 'High-rate IP connectivity without infrastructure.',
      whyReject: 'If IBSS turns out unreliable on the chosen boards, switch to 802.11s.',
      scenario: 'Lower the communication range slider to see which links survive.',
      terms: ['ibss', 'adhoc', 'throughput']
    },
    {
      id: 'arch-olsr', name: 'Routing: OLSR', layer: 'routing', tagline: 'Role: keeps multi-hop IP routes up to date.', status: 'proposed',
      summary: 'An OLSR daemon on every companion computer discovers neighbours with HELLO messages, shares topology through MPRs, and writes multi-hop routes into the IP routing table.',
      how: 'Routes are always ready (proactive). After a link breaks, OLSR notices within the neighbour hold time (6 s by default), and packets sent in that window can be lost on a stale route.',
      architecture: 'Routing daemon beside the IP layer. It configures the kernel routing table and does not touch application data.',
      pros: ['No discovery delay.', 'Suits all-to-all swarm traffic.'],
      cons: ['Constant control traffic.', 'Recovery time depends on timers.'],
      applications: ['MANET routing.'],
      limitations: 'Timers must be tuned and recovery measured during real flights.',
      whySelect: 'Proactive routes match continuous swarm traffic.',
      whyReject: 'If measured recovery is too slow, tune the timers or evaluate 802.11s/HWMP or BATMAN-adv.',
      scenario: 'Break a link and publish right away: the first attempt may fail on a stale route, and DDS RELIABLE re-sends once OLSR has re-routed.',
      terms: ['proactive', 'hello', 'mpr']
    },
    {
      id: 'arch-ros', name: 'Software: ROS 2 / DDS over IP', layer: 'software', tagline: 'Role: shares QR detections and state between UAVs.', status: 'proposed', statusNote: 'Provisional. DDS vendor, discovery mode and QoS profiles are still to be tested.',
      summary: 'ROS 2 nodes publish and subscribe to topics, and DDS delivers the data over UDP/IP with the chosen QoS. Discovery must be configured to work across OLSR hops.',
      how: 'The QR detector publishes, and the mission planners on other UAVs and the GCS monitor subscribe. RELIABLE QoS recovers lost samples. Static peers or a discovery server avoid relying on multicast across hops.',
      architecture: 'Application layer (ROS 2) and middleware (DDS) above UDP/IP.',
      pros: ['Consistent with the team\u2019s software.', 'QoS-controlled delivery.'],
      cons: ['Discovery and QoS configuration are a common source of failures.'],
      applications: ['QR sharing, position sharing, task allocation.'],
      limitations: 'Message sizes and rates must fit the measured mesh throughput.',
      whySelect: 'Standard, brokerless, and already used on the UAVs.',
      whyReject: 'If discovery cannot be stabilised, use a minimal UDP protocol for critical swarm messages.',
      scenario: 'Switch discovery to "default multicast": UAVs two hops away stop receiving even though IP routing works.',
      terms: ['dds', 'qos', 'publisher', 'subscriber']
    },
    {
      id: 'arch-mav', name: 'Vehicle link: MAVLink', layer: 'vehicle', tagline: 'Role: companion computer \u2194 its own flight controller.', status: 'complementary',
      summary: 'MAVLink stays inside each UAV (and on the GCS telemetry link). It carries commands and telemetry between the companion computer and the flight controller. It is not the swarm data channel.',
      how: 'A bridge on the companion converts between ROS 2 topics and MAVLink messages over UART (setpoints out, position and state in).',
      architecture: 'A separate link beside the swarm stack: companion \u2194 UART \u2194 flight controller.',
      pros: ['The standard autopilot interface.'],
      cons: ['A UART or bridge failure isolates the flight controller from swarm decisions.'],
      applications: ['Executing swarm decisions on each vehicle.'],
      limitations: 'Heartbeat monitoring and failsafes must be configured on both sides.',
      whySelect: 'Required to command PX4/ArduPilot.',
      whyReject: 'Not rejected: it complements ROS 2/DDS.',
      scenario: 'When UAV 2 receives a QR detection, its planner sends a new position target to its flight controller over MAVLink (orange link).',
      terms: ['mavlink', 'fc', 'companion']
    }
  ];
})();
