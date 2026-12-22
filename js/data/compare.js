/* Architecture comparison page: IBSS + Layer 3 routing vs IEEE 802.11s. Text only. */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  function L(url, text) { return '<a href="' + url + '" target="_blank" rel="noopener noreferrer">' + text + '</a>'; }
  var YAN = 'http://data.bettstetter.com/publications/yanmaz-2014-wcnc-drones.pdf', GUI = 'https://www.mdpi.com/2076-3417/11/10/4363', MESH = 'https://github.com/torvalds/linux/blob/master/net/wireless/mesh.c',
    MINI = 'https://www.imd.uni-rostock.de/storages/uni-rostock/Alle_IEF/IMD/veroeff/2018/2018_Mini-Mesh.pdf', OLSR = 'https://www.rfc-editor.org/rfc/rfc3626', BABEL = 'https://www.rfc-editor.org/rfc/rfc8966';
  Lab.data.compare = {
    archs: [
      {
        id: 'a', title: 'Architecture A: IBSS + Layer 3 routing', tag: 'Wi-Fi gives the direct links. A routing program gives the multi-hop.',
        caption: 'UAV 2 receives the packet, passes it up to IP, looks up the route that OLSR installed, and sends it on to UAV 3.',
        points: [
          ['What IBSS is', 'An Independent Basic Service Set is a Wi-Fi cell with no access point. It is also called ad-hoc mode.'],
          ['How links form', 'Every radio uses the same cell name, channel and cell address. Radios that hear each other exchange frames directly. There is no master.'],
          ['Why IP forwarding is needed', 'IBSS delivers a frame only to a radio in range. It never relays. Linux forwards a packet for another UAV only when <code>net.ipv4.ip_forward=1</code> is set and a route exists.'],
          ['How OLSR finds routes', 'Each UAV sends HELLO messages to learn its neighbours. Selected neighbours, called MPRs, spread link information through the network. Each UAV then computes routes to all others in advance.'],
          ['How a packet is forwarded', 'UAV 1 has a route that says “UAV 3 via UAV 2”. The IP destination stays UAV 3, while the Wi-Fi destination of the first hop is UAV 2.'],
          ['How Babel could replace OLSR', 'Stop one routing program and start the other. The radio, cell and IP addresses do not change. ' + L(BABEL, 'Babel') + ' is a distance-vector protocol designed to avoid routing loops while routes change.'],
          ['How to compare protocols fairly', 'Keep the radio, channel, power, positions and test traffic fixed, and change only the routing program.']
        ],
        setup: [
          'sudo iw reg set TR',
          'sudo ip link set wlan1 down',
          'sudo iw dev wlan1 set type ibss',
          'sudo ip link set wlan1 up',
          'sudo iw dev wlan1 ibss join viento-swarm 2412 HT20 fixed-freq 02:56:49:45:4e:54',
          'sudo iw dev wlan1 set txpower fixed 1600        # 16 dBm, within the BTK limit',
          'sudo ip addr add 10.10.0.1/24 dev wlan1         # .1 to .4 = UAVs, .10 = GCS',
          'sudo sysctl -w net.ipv4.ip_forward=1',
          'sudo sysctl -w net.ipv4.conf.all.send_redirects=0',
          'sudo olsrd -i wlan1                             # or: sudo babeld wlan1',
          'ip route                                        # expect: UAV 3 via UAV 2'
        ],
        pros: ['You can swap or modify the routing algorithm without touching the radio.', 'Routes are visible with ordinary tools such as <code>ip route</code> and <code>traceroute</code>.', 'Timers can be tuned for fast recovery.', 'P-OLSR shows how GPS speed can be added to the route choice, which suits formation flight.', 'Built-in Wi-Fi on a wireless CM5 or Pi can run it, so a first trial is cheap.'],
        cons: ['Two parts must both work: the IBSS driver and the routing program.', 'IBSS is a rarely used mode. One distributor could not get the Alfa adapter to join a cell.', 'With standard timers OLSR can keep a dead route for up to 6 seconds, longer than your 2 to 3 second dropouts.', 'OLSR sends control messages all the time, even when no data flows.', 'Stale information can cause short-lived loops in OLSR.', 'ROS 2 discovery uses multicast, which does not cross routed hops. List peers with <code>ROS_STATIC_PEERS</code> or use a discovery server.', 'olsrd may have to be built from source.']
      },
      {
        id: 'b', title: 'Architecture B: IEEE 802.11s', tag: 'Wi-Fi gives both the direct links and the multi-hop.',
        caption: 'UAV 2 relays the frame inside the Wi-Fi layer. Its IP layer never sees the packet, so to IP all UAVs look one hop apart.',
        points: [
          ['What 802.11s is', 'It is the mesh part of the Wi-Fi standard. It adds peering, path selection and forwarding to the Wi-Fi layer.'],
          ['What a Mesh Point is', 'A radio that takes part in the mesh. It can send, receive and relay. All Mesh Points are equal and no access point is needed.'],
          ['How peering works', 'Radios with the same Mesh ID and channel find each other through beacons and agree on a peer link. <code>iw station dump</code> then shows <code>ESTAB</code>. Peering can be encrypted with SAE.'],
          ['How HWMP finds a path', 'UAV 1 broadcasts a path request (PREQ). UAV 2 repeats it and UAV 3 answers with a path reply (PREP). The path with the lowest airtime cost is kept.'],
          ['How a frame is forwarded', 'Each frame carries four or more addresses: this hop’s sender and receiver, and the original source and final destination. UAV 2 changes only the first pair.'],
          ['Why OLSR is normally not needed', 'HWMP already does route discovery and relaying. Running OLSR on top would hide the real hops from OLSR and add control traffic.'],
          ['When Layer 3 routing does make sense', 'Turn mesh forwarding off (<code>mesh_fwding=0</code>) and let Babel, OLSR or batman-adv route over the peer links. It also helps when you join two networks, such as mesh and Ethernet. Never let two layers relay the same traffic.']
        ],
        setup: [
          'sudo iw reg set TR',
          'sudo ip link set wlan1 down',
          'sudo iw dev wlan1 set type mp',
          'sudo ip link set wlan1 up',
          'sudo iw dev wlan1 mesh join viento-mesh freq 2412 HT20',
          'sudo iw dev wlan1 set txpower fixed 1600        # 16 dBm, within the BTK limit',
          'sudo ip addr add 10.20.0.1/24 dev wlan1',
          'sudo iw dev wlan1 station dump                  # expect: mesh plink: ESTAB',
          'sudo iw dev wlan1 mpath dump                    # NEXT HOP shows the relay',
          '# This mesh is open. For SAE encryption, use a mode=5 network in wpa_supplicant.'
        ],
        pros: ['Multi-hop works without a routing program or IP forwarding.', 'IP and ROS 2 see one flat network, so multicast discovery can reach every UAV.', 'It is part of the mainline Linux Wi-Fi stack.', 'It has a standard encryption method, SAE.', 'It has been measured over two to three hops, on the ground and in the air.'],
        cons: ['The card, driver and firmware must all support mesh point. The CM5 built-in radio does not.', 'In a 2014 flight test the mesh held on to a weak direct link instead of using the relay. The authors called it only “moderately suited” to UAVs.', 'The path algorithm is inside the kernel, so changing it for research is harder.', 'Broadcast traffic is repeated through the mesh and uses airtime.', 'It cannot run on the built-in Raspberry Pi Wi-Fi.']
      }
    ],
    rows: [
      ['Layer that forwards', 'Layer 3 (IP)', 'Layer 2 (Wi-Fi)', 'v'],
      ['Wi-Fi mode', 'IBSS (ad-hoc)', 'Mesh Point', 'v'],
      ['Routing protocol', 'OLSR first. Babel and P-OLSR as candidates', 'HWMP, built in', 'v'],
      ['Packet forwarding', 'Linux IP forwarding on every UAV', 'Wi-Fi mesh forwarding on every UAV', 'v'],
      ['Multi-hop', 'Yes, once a routing program runs', 'Yes, built in', 'v'],
      ['Route discovery', 'In advance: routes exist before data is sent', 'On demand: the first packet waits for a path. A proactive root mode exists, but it gives one node a special role', 'v'],
      ['Route recovery', L(OLSR, 'Default OLSR') + ': HELLO every 2 s, neighbour dropped after 6 s. Shorter timers recover faster but cost airtime', 'A broken link triggers a path error and a new search. ' + L(MESH, 'Linux defaults') + ': path lifetime 5 s, refresh 1 s before expiry', 'v'],
      ['Control overhead', 'Constant, and grows with the number of UAVs', 'Beacons and peering, plus path requests while traffic flows', 't'],
      ['Latency', 'No discovery delay. Each hop adds airtime', 'Discovery delay on a new path. Each hop adds airtime', 't'],
      ['Packet loss', 'Wi-Fi retries each hop. Packets are lost while a route is stale', 'Wi-Fi retries each hop. Packets are lost while a weak path is kept', 't'],
      ['Measured in flight', L(GUI, '2021, two UAVs and a relay') + ': Babel best, OLSR second, BATMAN-ADV last. 2.4 GHz reached farther than 5 GHz. The Wi-Fi mode is not stated', L(YAN, '2014, two UAVs and a ground station') + ', 5.2 GHz: only 3% of mesh packets used the relay in one test', 'm'],
      ['Mobility', 'Tunable. P-OLSR uses GPS speed to leave a link before it breaks', 'Depends on HWMP and the driver. Fewer settings to adjust', 't'],
      ['Hardware', 'Any card with working IBSS. The CM5 built-in radio is enough to start', 'A card with working Mesh Point, such as the R11e-2HnD or R11e-5HnD', 'v'],
      ['Linux driver support', 'brcmfmac, ath9k, mt76 and rt2800usb list IBSS', 'ath9k, mt76 and rt2800usb list mesh point. brcmfmac does not', 'v'],
      ['Freedom for routing research', 'High: any Linux routing program', 'Low with HWMP. Higher if mesh forwarding is off and a Layer 3 protocol runs on top', 't'],
      ['Network discovery', 'Beacons show which cells exist. OLSR HELLO messages find neighbours', 'Beacons with the Mesh ID, then a peering handshake', 'v'],
      ['Who is responsible for routing', 'A separate program that the team chooses and tunes', 'The Linux Wi-Fi stack', 'v'],
      ['Broadcast and multicast', 'Reaches direct neighbours only. It needs extra software to go further', 'Repeated by each Mesh Point, so it reaches all. Each copy uses airtime, gets no confirmation and is sent at a low rate', 'v'],
      ['Under interference', 'Both share the same radio and channel, so neither escapes a noisy band. Lost HELLO messages can remove a usable route', 'Same radio limits. Lost path messages delay a new path. No comparable test of the two was found', 't'],
      ['ROS 2 and DDS', 'Use static peers. Unicast crosses hops normally', 'Default multicast discovery can work. Static peers still save airtime', 't'],
      ['Driver limits', 'IBSS is rarely used, so bugs may go unnoticed. IBSS cannot be bridged to Ethernet', 'Needs mesh point in the driver. It can be bridged to Ethernet', 'v'],
      ['Setup effort', 'Higher: radio, addresses, forwarding and routing program', 'Lower for radio and forwarding, higher for hardware assembly', 't'],
    ],
    routing: [
      ['OLSR', 'Layer 3', 'Every node learns the links and computes routes in advance', L(OLSR, 'Defaults') + ': HELLO 2 s, neighbour lost after 6 s', '<strong>Flight:</strong> second of three in 2021. <strong>Ground:</strong> led one 11-node outdoor test', '<strong>First choice.</strong> Simple to observe and tune, and P-OLSR builds on it'],
      ['Babel', 'Layer 3', 'Neighbours share distances. ' + L(BABEL, 'RFC 8966') + ' adds rules that avoid loops', 'HELLO interval is configurable', '<strong>Flight:</strong> most stable of three in 2021. <strong>Ground:</strong> behind OLSR outdoors in 2024', '<strong>First challenger.</strong> Replace OLSR if it recovers faster in test 12'],
      ['BATMAN-ADV', 'Layer 2', 'A ' + L('https://docs.kernel.org/networking/batman-adv.html', 'Linux kernel module') + ' that makes all nodes look like one network switch', 'Announcement every 1 s by default', '<strong>Flight:</strong> last of three in 2021. <strong>Ground:</strong> multi-hop shown on Raspberry Pi over IBSS', '<strong>Alternative.</strong> Useful if ROS 2 multicast must cross hops. Runs on IBSS or on mesh point with HWMP forwarding off'],
      ['Predictive OLSR (P-OLSR)', 'Layer 3', 'OLSR that also uses GPS position and speed to leave a link before it breaks', 'As OLSR', '<strong>Flight:</strong> switched before the link broke in 2015. <strong>Emulation:</strong> 0.2% outage against 16.3% for OLSR in the 32-node case', '<strong>Later extension.</strong> The code is old and needs GPS input. Its state on current Linux is unverified'],
      ['HWMP (in 802.11s)', 'Layer 2', 'Finds a path when traffic needs one', L(MESH, 'Path lifetime') + ' 5 s in Linux', '<strong>Flight:</strong> the relay carried only 3% of packets in one 2014 test', '<strong>Second architecture.</strong> To be tested on the same card']
    ],
    routingNote: 'The studies used different radios, distances, node counts and settings, so their numbers cannot be ranked against each other. Only your own test with one radio and one layout can do that. Full details, including which results are flight, ground or emulation, are on the <a href="#research">Research page</a>.',
    verdict: [
      'Both architectures can carry data from UAV 1 to UAV 3 through UAV 2. Neither is always faster or more reliable. The two flight studies above used different radios, bands and layouts, so their numbers cannot be compared with each other.',
      'For Viento, start with IBSS and OLSR, then try Babel. Your 2 to 3 second dropouts need a recovery time you can tune, your task includes routing research, and OLSR and Babel both ran in the 2021 flight study. Keep 802.11s as a real second option, because the recommended card runs it too.',
      'Switch to 802.11s if IBSS will not hold for one hour, or if HWMP recovers faster than tuned OLSR and Babel in your own relay test.'
    ]
  };
})();
