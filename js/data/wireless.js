/* Technology information: Module 2 - Wireless Communication Technologies */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  Lab.data.wireless = [
    {
      id: 'wifi-adhoc', name: 'Wi-Fi Ad-Hoc', tagline: 'IEEE 802.11 IBSS: Wi-Fi without an access point.', status: 'proposed', statusNote: 'Proposed radio for Viento, subject to final team selection and hardware tests.',
      summary: 'Wi-Fi ad-hoc mode (an IBSS, Independent Basic Service Set) lets Wi-Fi cards talk directly to each other without an access point. Every UAV joins the same network name on the same channel and can exchange IP packets with any UAV it can hear.',
      how: 'Each companion computer puts its Wi-Fi interface into ad-hoc (IBSS) mode with the same network name (SSID), the same channel and, in practice, the same cell ID (BSSID). Stations that hear each other exchange frames directly. On top of that, each UAV gets an IP address, usually static such as 10.10.0.x, because there is no access point running a DHCP server. Ad-hoc mode alone gives one-hop connectivity: to reach a UAV you cannot hear, a routing protocol (OLSR, BATMAN, Babel\u2026) must run on every node and install multi-hop IP routes.',
      architecture: 'Radio: standard 802.11 hardware in IBSS mode. Layer 3: IP with static addressing in one subnet. Multi-hop: provided by a routing daemon, not by Wi-Fi itself. Applications such as ROS 2/DDS see a normal IP network.',
      pros: ['Uses ordinary Wi-Fi hardware that companion computers already have.', 'High data rate compared with LoRa or ESP-NOW, enough for telemetry, detections and even images.', 'Plain IP networking, so ROS 2/DDS, UDP and SSH work as usual.', 'No access point, so there is no infrastructure single point of failure.'],
      cons: ['Single-hop only unless a routing protocol is added.', 'Driver and chipset support for IBSS varies; some modern drivers support it poorly.', 'Range is limited compared with sub-GHz radios, and depends strongly on antennas and power.', 'All nodes share one channel: contention and hidden-node problems grow with swarm size and hop count.'],
      applications: ['Robot and UAV swarms that need IP connectivity.', 'Field experiments and MANET research testbeds.', 'Temporary networks without infrastructure.'],
      limitations: 'Throughput and reliability drop with distance, obstacles and the number of relay hops. Everything depends on the real hardware: the same configuration may behave very differently on two Wi-Fi chipsets.',
      whySelect: 'It provides IP connectivity without a GCS or access point, so ROS 2/DDS can run directly over it. Combined with OLSR it gives a multi-hop mesh. That matches the proposed Viento architecture.',
      whyReject: 'If the chosen companion computer\u2019s Wi-Fi driver does not support IBSS reliably, 802.11s or a dedicated mesh radio may be the better option.',
      scenario: 'Three Raspberry Pi companion computers are configured with IBSS "viento-swarm" on channel 6 and addresses 10.10.0.2\u201310.10.0.4. UAV 1 pings UAV 2 directly. To reach UAV 3, which is out of range, OLSR on UAV 2 forwards the packet.',
      terms: ['ibss', 'adhoc', 'ip', 'multihop', 'throughput']
    },
    {
      id: '80211s', name: 'IEEE 802.11s Mesh', tagline: 'Standard Wi-Fi mesh with layer-2 multi-hop forwarding.', status: 'alternative',
      summary: 'IEEE 802.11s is the Wi-Fi mesh standard. Mesh stations form peer links with each other and forward frames over several hops at layer 2, using a built-in path selection protocol (HWMP). To IP and applications, the whole mesh looks like one local network.',
      how: 'Every mesh station (mesh STA) is configured with the same Mesh ID and channel. Neighbouring stations establish peer links, optionally secured with SAE. When a station needs to send to another station it cannot hear, HWMP finds a path: by default it floods a Path Request (PREQ) and receives a Path Reply (PREP). Frames are then forwarded hop by hop at the MAC layer. A mesh data frame carries the final source and destination addresses plus the addresses of the current hop, and the hop addresses change at every hop.',
      architecture: 'Layer 2 mesh: path selection (HWMP), using the airtime link metric by default, runs inside the Wi-Fi stack. Optional mesh gates connect the mesh to other networks. IP runs on top as a single subnet, so no IP routing daemon is needed for multi-hop.',
      pros: ['Multi-hop forwarding is built into the standard, with no separate routing daemon.', 'Standardised, and supported in Linux mac80211 by many drivers.', 'IP and DDS see one flat network, which simplifies multicast discovery.', 'Uses a link metric (airtime) rather than only hop count.'],
      cons: ['Driver and chipset support must be verified; not every Wi-Fi card supports mesh point mode.', 'Path selection is hidden at layer 2, which makes it harder to observe and tune than an IP routing daemon.', 'It has the same shared-channel and range limits as other Wi-Fi.', 'Broadcast and multicast are flooded through the mesh, which can add overhead.'],
      applications: ['Wireless backhaul and community mesh networks.', 'Robot teams on Linux with mesh-capable Wi-Fi cards.'],
      limitations: 'Performance under fast mobility depends on HWMP timers and the driver implementation. Measure path recovery time with real UAV motion.',
      whySelect: 'It gives multi-hop mesh at layer 2 without running OLSR, and DDS discovery multicast reaches the whole mesh as if it were one LAN.',
      whyReject: 'It depends on mesh-point support in the chosen Wi-Fi hardware, and the team has more experience observing IP-level routing (OLSR). It is kept as a strong alternative to Wi-Fi ad-hoc plus OLSR.',
      scenario: 'UAV 1 sends a frame to UAV 3. HWMP finds the path UAV 1 \u2192 UAV 2 \u2192 UAV 3. On the first hop the transmitter is UAV 1 and the receiver is UAV 2. On the second hop the transmitter is UAV 2 and the receiver is UAV 3, while the mesh source and destination (UAV 1 \u2192 UAV 3) stay the same.',
      terms: ['mesh', 'hwmp', 'mac', 'multihop']
    },
    {
      id: 'espnow', name: 'ESP-NOW', tagline: 'Espressif\u2019s connectionless, MAC-addressed messaging.', status: 'alternative', statusNote: 'Considered for short, low-level messages (for example a backup heartbeat), not as the main IP network.',
      summary: 'ESP-NOW is a protocol from Espressif for ESP32/ESP8266 chips. It sends short messages directly from one device to another, addressed by MAC address, without joining a Wi-Fi network and without IP. It is fast and simple, but it is not an IP network and does not provide routing or multi-hop mesh by itself.',
      how: 'Each device registers the MAC addresses of its peers in a peer list. To send, it calls a send function with the destination MAC and a small payload. For unicast, the receiver\u2019s radio acknowledges the frame, and the sender gets a callback saying whether the frame was acknowledged. Broadcast to FF:FF:FF:FF:FF:FF reaches every ESP-NOW device in range on the channel, with no acknowledgement. Any relaying or multi-hop behaviour would have to be written in your own application code.',
      architecture: 'Single-hop, connectionless, MAC-layer messaging carried in Wi-Fi vendor-specific action frames. No IP and no TCP/UDP. ESP32 modules on the UAVs would typically connect to the companion computer over a serial (UART) bridge.',
      pros: ['Very low setup overhead: no association, no IP, no DHCP.', 'Low latency for short messages.', 'Cheap, low-power ESP32 hardware.', 'Unicast has a link-layer acknowledgement, so the sender knows whether the frame was delivered.'],
      cons: ['Small payload per frame: 250 bytes in classic ESP-NOW. Newer ESP-IDF releases document a v2 format with larger frames, so check your SDK version.', 'Limited peer list size (by default 20 peers in ESP-IDF, fewer with encryption).', 'No IP, no routing, no multi-hop: ROS 2/DDS cannot run over it directly.', 'Requires extra ESP32 hardware and a bridge to the companion computer.'],
      applications: ['Sensor networks, remote controls and short telemetry between ESP32 boards.', 'Simple heartbeat or emergency messages between nearby UAVs.'],
      limitations: 'It only reaches UAVs within one radio hop, and only devices whose MAC addresses are in the peer list (for unicast). Swarm-wide sharing over a distance would require writing your own relay protocol.',
      whySelect: 'It could serve as an independent, low-latency backup channel for short status messages if the main Wi-Fi network fails.',
      whyReject: 'It does not provide the IP networking and multi-hop routing that ROS 2/DDS and the proposed mesh rely on. Its small payload also limits the data it can carry.',
      scenario: 'Each UAV carries an ESP32 that broadcasts a 32-byte heartbeat (ID, position, battery) every 200 ms. Neighbours within range hear it. A UAV beyond range hears nothing, because nobody relays.',
      terms: ['mac', 'p2p', 'broadcast', 'hop']
    },
    {
      id: 'lora', name: 'LoRa', tagline: 'Long-range, low-data-rate sub-GHz radio.', status: 'rejected', statusNote: 'Not selected for the main swarm link. Could be considered for long-range, low-rate backup telemetry.',
      summary: 'LoRa is a sub-GHz radio modulation (chirp spread spectrum) designed for long range and low power at very low data rates. Packets are small and take a long time on air, so LoRa can carry occasional short messages far away, but not frequent state updates from many UAVs.',
      how: 'The transmitter spreads each symbol over a frequency chirp. A higher spreading factor (SF7\u2026SF12) makes the signal easier to decode at low power, which means longer range, but each step roughly doubles the time a packet spends on air. Transmission time therefore depends on SF, bandwidth, coding rate and payload size, and you can compute it with the time-on-air calculator. In many regions, sub-GHz bands also have duty-cycle limits.',
      architecture: 'Point-to-point or star (LoRa radios talking to a base, or LoRaWAN with gateways and a network server). No IP. Payload up to 255 bytes per packet at the physical layer. Multi-hop is not part of plain LoRa and would need a custom relay protocol.',
      pros: ['Very long range is possible in line-of-sight conditions (reported in kilometres, highly dependent on setup).', 'Low power consumption.', 'Robust to noise, because signals can be decoded below the noise floor.', 'Cheap modules.'],
      cons: ['Very low data rate: around hundreds of bits per second to tens of kbit/s.', 'Long time-on-air: a few dozen bytes can occupy the channel for tens to thousands of milliseconds.', 'Duty-cycle regulations limit how often a node may transmit.', 'No IP, so ROS 2/DDS cannot run over it.'],
      applications: ['IoT sensors, metering, agriculture.', 'Long-range low-rate telemetry and emergency beacons.'],
      limitations: 'Swarm coordination needs frequent updates from every UAV. With LoRa, channel airtime runs out quickly: use the calculator to see how the channel saturates as you add UAVs or increase the update rate.',
      whySelect: 'It could be a long-range fallback link for essential messages, such as position or a return-home command, if the UAVs fly beyond Wi-Fi range.',
      whyReject: 'Its data rate and airtime are far too limited for Viento\u2019s frequent swarm state updates and QR data sharing, and it has no IP stack for ROS 2/DDS.',
      scenario: 'Five UAVs each send a 20-byte position update 5 times per second at SF9. Total airtime needed: more than the channel can provide, so packets collide and many are lost. One update every few seconds from each UAV would fit.',
      terms: ['sf', 'airtime', 'duty', 'throughput', 'latency']
    }
  ];

  /* Qualitative comparison. Theoretical / documented characteristics only. */
  Lab.data.wirelessComparison = {
    rows: [
      ['Communication model', 'Peer-to-peer within an IBSS. IP on top.', 'Layer-2 mesh with peer links and HWMP forwarding.', 'Connectionless MAC-addressed frames to registered peers, or broadcast.', 'Point-to-point or star (LoRaWAN). No IP.'],
      ['Range characteristics', 'Wi-Fi class (2.4/5 GHz). Depends on antennas, power and obstacles.', 'Same radio as Wi-Fi per hop. Multi-hop extends coverage.', 'Wi-Fi class radio (2.4 GHz). Long-range modes exist at lower rates.', 'Sub-GHz. Longest range of the four, increasing with SF.'],
      ['Data rate', 'High (Wi-Fi PHY rates, Mbit/s and up)', 'High per hop. Shared airtime reduces it with every hop.', 'Low to moderate. Small frames (250 B classic).', 'Very low (about 0.3 to tens of kbit/s)'],
      ['Latency characteristics', 'Low per hop. Grows with hops and contention.', 'Low per hop. Path discovery adds delay on first use.', 'Very low for single short frames.', 'High: long time-on-air per packet.'],
      ['Power consumption', 'Moderate to high (Wi-Fi)', 'Moderate to high (Wi-Fi, mesh keeps the radio busy)', 'Low to moderate', 'Very low'],
      ['Multi-hop support', 'Not by itself. Needs a routing protocol (e.g. OLSR).', 'Yes, built in at layer 2 (HWMP).', 'No. A custom application relay would be needed.', 'No (plain LoRa). A custom relay would be needed.'],
      ['Hardware requirements', 'Wi-Fi card or driver with IBSS support', 'Wi-Fi card or driver with mesh-point support', 'ESP32/ESP8266 module plus a serial bridge to the companion computer', 'LoRa transceiver module, such as the SX127x/SX126x families'],
      ['Suitability for Viento', 'High, provisionally proposed, with OLSR for multi-hop.', 'High, a strong alternative if drivers support it.', 'Low as the main link. Possible backup heartbeat.', 'Low as the main link. Possible long-range fallback.']
    ],
    heads: ['Wi-Fi Ad-Hoc', 'IEEE 802.11s', 'ESP-NOW', 'LoRa']
  };
})();
