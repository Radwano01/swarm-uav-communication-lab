/* Research & Implementations page. Text only.
 * topic: radio | routing | swarm | pi ; type: flight | ground | emulation | proposal ; arch: a (IBSS / Layer 3) | b (802.11s) */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  Lab.data.studies = {
    types: { flight: ['Real flight', 'b-green'], ground: ['Ground test', 'b-blue'], emulation: ['Network emulation', 'b-purple'], proposal: ['Proposal, not tested', 'b-red'] },
    topics: [
      ['radio', 'Closest to our radio', 'Studies that use the Atheros ath9k radio family, the same driver as the MikroTik R11e-2HnD.'],
      ['routing', 'Routing protocols compared', 'How OLSR, Babel, BATMAN-ADV and drone-specific versions of OLSR behave.'],
      ['swarm', 'Drone swarm flights', 'Real or planned multi-UAV networks.'],
      ['pi', 'Raspberry Pi mesh builds', 'Ground tests and build guides on Raspberry Pi boards.']
    ],
    items: [
      {
        topic: 'routing',
        t: 'A Comparative Performance Evaluation of Routing Protocols for Flying Ad-Hoc Networks in Real Conditions', y: 2021, a: 'A. Guillen-Perez, A.-M. Montoya, J.-C. Sanchez-Aarnoutse, M.-D. Cano. Applied Sciences 11(10), 4363', url: 'https://www.mdpi.com/2076-3417/11/10/4363', type: ['flight'], arch: ['a'], main: true,
        goal: 'Compare OLSR, BATMAN-ADV and Babel when a relay extends the range between two UAVs.',
        hw: 'WiTi dual-band modules on two quadcopters. The Wi-Fi chipset is not stated.',
        net: 'Layer 3 and layer 2 routing over Wi-Fi at 2.4 GHz (802.11g) and 5 GHz (802.11a). The Wi-Fi mode is not stated.',
        setup: 'Outdoors at 10 m altitude. UAV 1 stayed still, UAV 2 moved out in 10 m steps to 70 m, and the relay stood on the ground at 35 m. UDP traffic, one 60 s run per point.',
        nodes: '2 UAVs, 1 ground relay, 2 PCs',
        find: ['Babel was the most stable, OLSR second, BATMAN-ADV last.', 'At 2.4 GHz and 40 m: Babel lost 0%, BATMAN-ADV 22% and OLSR 27%. Throughput was 1.05, 0.82 and 0.75 Mbit/s.', '5 GHz faded sooner. All three protocols lost 100% at 60 m.', 'Latency was not reported.'],
        limit: 'One run per distance, two UAVs, slow movement. Recovery time was not measured.',
        rel: 'Test Babel as well as OLSR, and expect short range on 5 GHz. Do not reuse the numbers, because radio, power and antennas are not given.',
        partial: true
      },
      {
        topic: 'routing',
        t: 'Speed-Aware Routing for UAV Ad-Hoc Networks (Predictive OLSR)', y: 2013, a: 'S. Rosati, K. Krużelecki, L. Traynard, B. Rimoldi. EPFL', url: 'https://arxiv.org/abs/1307.6350', type: ['emulation'], arch: ['a'], main: true,
        goal: 'Leave a link before it breaks, using GPS positions.',
        hw: 'No radio was tested. The target drone, a senseFly eBee, carries a USB 802.11n card with an unnamed chipset.',
        net: 'OLSR with a changed link cost. Each HELLO carries a GPS position. The cost is multiplied by e^(speed × β), so links between UAVs moving apart look worse.',
        setup: 'Real Linux network software over an emulated radio channel (EMANE), with movement from a flight simulator.',
        nodes: '4 nodes, then 32 nodes',
        find: ['Outage time in the 32-node case: OLSR 16.3%, Babel 8%, P-OLSR 0.2%.', 'It predicts that a link is getting worse. It does not calculate an exact lifetime.'],
        limit: 'Emulation only. Fixed-wing drones. The best β depends on cruise speed, and every node must run the modified version.',
        rel: 'The idea fits formation flight, where relative speed is known. Your multicopters fly slower, so β and the smoothing must be tuned again.'
      },
      {
        topic: 'routing',
        t: 'Dynamic Routing for Flying Ad Hoc Networks (P-OLSR flight tests)', y: 2015, a: 'S. Rosati, K. Krużelecki, G. Heitz, D. Floreano, B. Rimoldi. EPFL', url: 'https://arxiv.org/abs/1406.4399', type: ['flight', 'emulation'], arch: ['a'], main: true,
        goal: 'Test P-OLSR against OLSR in the air, then at larger scale in emulation.',
        hw: 'senseFly eBee, Gumstix Overo Tide, Linksys AE3000 USB adapter. The chipset is not named in the paper.',
        net: 'Ad-hoc network on 5 GHz, 20 MHz wide, 802.11n at MCS 1, with olsrd.',
        setup: 'Flights over the EPFL campus with one moving UAV, one relay UAV and one ground node. 10 loops per protocol.',
        nodes: '3 in flight, 19 in emulation',
        find: ['OLSR lost packets each time it switched from direct to two-hop. P-OLSR switched before the link broke.', 'The direct link was good below about 250 m, and about half the packets were lost at 350 m.'],
        limit: 'Only three nodes flew, and all were fixed-wing or on the ground. The paper says its code can be downloaded. We did not confirm that the download still works.',
        rel: 'This is the best evidence that a speed-aware metric helps in real flight. Treat it as a later extension, after plain OLSR works.'
      },
      {
        topic: 'swarm',
        t: 'Hybrid LoRa-IEEE 802.11s Opportunistic Mesh Networking for Flexible UAV Swarming', y: 2021, a: 'L. Davoli, E. Pagliari, G. Ferrari. University of Parma. Drones 5(2), 26', url: 'https://www.mdpi.com/2504-446X/5/2/26', type: ['proposal'], arch: ['b'], main: true,
        goal: 'Propose a swarm network that uses LoRa for long range and 802.11s for high data rate.',
        hw: 'Only the LoRa part was flown: a TTGO T-Beam on a DJI Phantom 4. No 802.11s radio or chipset is named.',
        net: '802.11s mesh with a switch to LoRa based on signal strength and distance. HWMP is described as the standard default. No mesh settings are given.',
        setup: 'One LoRaWAN flight at 100 m altitude for 12 minutes.',
        nodes: '1 UAV in the LoRa flight. No 802.11s nodes',
        find: ['802.11s was chosen for its high data rate between nearby UAVs in line of sight.', 'The 802.11s ranges and rates in the paper come from other literature.'],
        limit: 'The 802.11s mesh and the switching were not built or measured. No code or configuration is provided.',
        rel: 'Useful for the idea of a low-rate backup link. It is not evidence that 802.11s works on a UAV.'
      },
      {
        topic: 'radio',
        t: 'Experimental Performance Analysis of Two-Hop Aerial 802.11 Networks', y: 2014, a: 'E. Yanmaz, S. Hayat, J. Scherer, C. Bettstetter. University of Klagenfurt. IEEE WCNC', url: 'http://data.bettstetter.com/publications/yanmaz-2014-wcnc-drones.pdf', type: ['flight'], arch: ['b'], main: true,
        goal: 'Compare a direct link, an access-point relay and an 802.11s relay between UAVs.',
        hw: 'Compex WLE300NX miniPCIe cards with the ath9k driver, on two AscTec Pelican quadcopters. Linux 3.2.',
        net: '802.11s with HWMP, 5.2 GHz, channel 48, 12 dBm.',
        setup: 'Open field at 50 m altitude. One UAV hovered at 150 m as relay, the other flew out to 300 m. TCP traffic.',
        nodes: '2 UAVs and 1 ground station',
        find: ['Mesh used the relay for only 3% of packets at the 36 Mbit/s setting.', 'HWMP kept the direct link until it broke, even when the relay was better.', 'The access-point relay held about 8 Mbit/s with little variation.'],
        limit: 'One relay hop and an old kernel. Loss and recovery time were not given as numbers.',
        rel: 'Closest match to architecture B: same driver family, a channel in your legal band, and real multicopters. Your relay test must check for this “sticky” direct link.'
      },
      {
        topic: 'radio',
        t: 'Mini-Mesh: Practical Assessment of a Miniaturized IEEE 802.11n/s Mesh Testbed', y: 2018, a: 'M. Rethfeldt and others. University of Rostock', url: 'https://www.imd.uni-rostock.de/storages/uni-rostock/Alle_IEF/IMD/veroeff/2018/2018_Mini-Mesh.pdf', type: ['ground'], arch: ['b'], main: true,
        goal: 'Build a small, repeatable 802.11s test network and check it against outdoor results.',
        hw: 'Compex WLE200NX miniPCIe card, Atheros AR9280, ath9k, Linux 4.9 on Intel Galileo boards.',
        net: '802.11s with HWMP on 5 GHz channel 149, 20 MHz wide.',
        setup: '36 nodes indoors with 30 dB attenuators. Outdoors, chains on tripods up to 450 m long.',
        nodes: '36 indoors, chains of up to 3 hops',
        find: ['A single link carried 17.8 Mbit/s of TCP at MCS 3.', 'RTS/CTS raised TCP throughput by 50% and UDP by 90% over three hops.', 'Attenuators reproduced outdoor results to within 6% on average.'],
        limit: 'Fixed nodes with slow processors. No loss, latency or recovery figures.',
        rel: 'Proves that ath9k and 802.11s relay over several hops. Copy two ideas: turn on RTS/CTS, and use attenuators to test multi-hop on a table.'
      },
      {
        topic: 'swarm',
        t: 'Low-Cost UAV Swarm for Real-Time Object Detection Applications', y: 2022, a: 'J. Valdovinos Miranda. Master’s thesis, Cal Poly San Luis Obispo', url: 'https://digitalcommons.calpoly.edu/context/theses/article/4062/viewcontent/Joel_Valdovinos_Masters_Thesis.pdf', type: ['flight'], arch: ['b'], main: true,
        goal: 'Build a low-cost swarm with a Wi-Fi mesh for telemetry and video.',
        hw: 'Panda PAU06 USB adapter (rt2800usb) on a Raspberry Pi 4, with Pixhawk 4 and Holybro S500 frames.',
        net: '802.11s with HWMP in reactive mode, 2.4 GHz channel 1.',
        setup: 'Outdoor flights. In the relay test, the second drone hovered halfway to the first.',
        nodes: '2 drones and 1 ground station',
        find: ['Single drone with a 5 dBi antenna: 5.75 Mbit/s at 200 ft (61 m), 3.84 at 400 ft (122 m), 0.07 at 600 ft (183 m).', 'With the relay, readings at 600 ft ranged from 0.09 to 2.78 Mbit/s. The higher ones came after HWMP found the path through the second drone.'],
        limit: 'Only two drones and few readings. Heavy test traffic disconnected telemetry once. Recovery time was not measured.',
        rel: 'The nearest student project to yours: Pi, Pixhawk and a cheap adapter. It shows a real relay in flight.',
        partial: true
      },
      {
        topic: 'pi',
        t: 'uav-onboard-image: Raspberry Pi UAV image with an 802.11s mesh', y: 2026, a: 'kkkkhm. GitHub, documentation in Chinese', url: 'https://github.com/kkkkhm/uav-onboard-image', type: ['ground'], arch: ['b'],
        goal: 'Provide a ready Raspberry Pi image that shares flight-controller telemetry between UAVs.',
        hw: 'Raspberry Pi 4B with an MT7612U USB adapter, the same chipset as the backup choice.',
        net: '802.11s, 5745 MHz, 20 MHz wide. Mesh forwarding is off, so this is one hop only.',
        setup: 'Bench test of two systems at close range, with MAVLink telemetry over UART.',
        nodes: '2',
        find: ['Includes setup scripts, services, a hot-plug rule and troubleshooting steps.', 'The guide shows how to confirm <code>mesh plink: ESTAB</code>.'],
        limit: 'No multi-hop, no flight and no performance figures. 5745 MHz is not allowed for this use in Türkiye.',
        rel: 'Good starting code for start-up services and MAVLink sharing. Change the channel, and turn forwarding on.'
      },
      {
        topic: 'pi',
        t: 'OpenMANET 5 GHz mesh with the Alfa AWUS036ACM', y: 2026, a: 'Signals & Static, independent build log', url: 'https://signalsandstatic.com/?tag=manet', type: ['ground'], arch: ['b'],
        goal: 'Add a fast 5 GHz mesh link to a long-range radio network.',
        hw: 'Alfa AWUS036ACM (MT7612U) on Raspberry Pi 4 nodes.',
        net: '802.11s with SAE encryption, channel 149, 80 MHz wide. Mesh forwarding is off and batman-adv does the routing.',
        setup: 'Two nodes about one room apart.',
        nodes: '2',
        find: ['128 and 150 Mbit/s in the two directions, 1.8 ms ping.', 'Removing the radio cost 4 to 5 s of pings. Rejoining took 20 to 23 s.', 'One node locked up after repeated hot-unplugging.'],
        limit: 'One person’s report, indoors, two nodes, no HWMP forwarding.',
        rel: 'Shows that the backup adapter can mesh. The slow rejoin matters, because your UAVs must recover from 2 to 3 second dropouts.'
      },
      {
        topic: 'pi',
        t: 'Mesh Point with TOP-GS07 RT5572', y: 2017, a: 'Toronto Mesh', url: 'https://github.com/tomeshnet/documents/blob/master/technical/20170208_mesh-point-with-topgs07-rt5572.md', type: ['ground'], arch: ['b'],
        goal: 'Find a cheap adapter that does 802.11s on 5 GHz.',
        hw: 'Toplinkst TOP-GS07, Ralink RT5572, rt2800usb, on Raspberry Pi.',
        net: '802.11s mesh point on 2.4 and 5 GHz.',
        setup: 'Bench test with iperf3. The full <code>iw list</code> output is published.',
        nodes: '2 of these adapters, plus other models',
        find: ['40 to 50 Mbit/s on 5 GHz, 5 to 45 Mbit/s on 2.4 GHz.', 'The adapter used 1.0 to 1.5 W, and a weak supply shut one Pi down.'],
        limit: 'Single hop, indoors, 2017 software.',
        rel: 'A good example of the evidence to collect: <code>iw list</code>, a peer link, iperf3 and power.'
      },
      {
        topic: 'pi',
        t: 'Raspberry-Pi-OLSRd-Tutorial', y: 2018, yText: 'about 2018', a: 'C. Andre, Autonomous Networks Research Group, University of Southern California', url: 'https://github.com/ANRGUSC/Raspberry-Pi-OLSRd-Tutorial', type: ['ground'], arch: ['a'], main: true,
        goal: 'Give step-by-step setup of OLSR on Raspberry Pi robots.',
        hw: 'Raspberry Pi 3B+ with a low-cost USB Wi-Fi adapter. The chipset is not named.',
        net: 'IBSS with olsrd.',
        setup: 'Scripts for the Pi and a laptop, plus a full <code>olsrd.conf</code>.',
        nodes: 'Several Pis and one PC. The exact number is not stated',
        find: ['Includes working scripts and a screenshot of olsrd running.', 'Suggests lowering transmit power to force multi-hop in a small space.'],
        limit: 'No performance figures, and the software is old.',
        rel: 'The most direct template for architecture A. Reuse the structure and update the commands to <code>iw</code>.'
      },
      {
        topic: 'pi',
        t: 'Setting Up a MANET with Raspberry Pi', y: 2025, a: 'T. Grabowski, J. Lewis, I. A. Ibrahim. Heriot-Watt University. MobiUK', url: 'https://www.mobiuk.org/2025/abstract/PS1_P8_Grabowski_MANET.pdf', type: ['ground'], arch: ['a'], main: true,
        goal: 'Show that a mesh can be built with ordinary Pi boards and Linux commands.',
        hw: 'Built-in Wi-Fi of Raspberry Pi 4 and 5. The paper does not name the chipset.',
        net: 'IBSS at 2412 MHz with batman-adv.',
        setup: 'Physical boards with Ubuntu 22.04. The setup commands are printed in the paper.',
        nodes: 'Not stated',
        find: ['100% delivery and 6.8 to 7.8 ms average round trip.', 'Traceroute confirmed multi-hop.'],
        limit: 'Two pages. Distance, duration, node count and throughput are not given.',
        rel: 'Supports testing the CM5 built-in radio in IBSS. It does not cover 5 GHz or OLSR.'
      },
      {
        topic: 'radio',
        t: 'Low Cost C-ITS Stations Using Raspberry Pi and the Open Source Software OScar', y: 2025, a: 'Farina and others. arXiv 2503.15461', url: 'https://arxiv.org/html/2503.15461v2', type: ['ground'], arch: [],
        goal: 'Build a low-cost car-to-road radio station.',
        hw: 'MikroTik R11e-5HnD (AR9580, ath9k) on a Raspberry Pi 5 with a miniPCIe HAT. The same radio card recommended here.',
        net: 'IEEE 802.11p at 5.9 GHz. Neither IBSS nor 802.11s.',
        setup: 'Outdoor field tests against real roadside units and cars.',
        nodes: 'One station, with 8 roadside units and 9 vehicles heard',
        find: ['The card worked on a Pi 5. Range was about 560 m in line of sight at 26 dBm.', 'The Pi heated from about 60 to 80 °C while transmitting.'],
        limit: 'A different Wi-Fi mode, and more power than you may use.',
        rel: 'Confirms that the R11e-5HnD, the 5 GHz sister of our R11e-2HnD, works on a Pi 5 with the same driver. Plan cooling.',
        partial: true
      },
      {
        topic: 'routing',
        t: 'Experimental Performance Comparison of Proactive Routing Protocols in Wireless Mesh Network Using Raspberry Pi 4', y: 2024, a: 'D. Turlykozhayeva and others. Telecom 5(4)', url: 'https://www.mdpi.com/2673-4001/5/4/51', type: ['ground'], arch: ['a'],
        goal: 'Compare OLSR, BATMAN and Babel on up to 11 Raspberry Pi 4 boards.',
        hw: 'Raspberry Pi 4 Model B. The Wi-Fi chipset and mode are not stated.',
        net: 'Proactive routing over a Wi-Fi mesh.',
        setup: 'Indoors with 2 to 11 nodes, outdoors with 11 nodes.',
        nodes: '11',
        find: ['Outdoors with 11 nodes: OLSR 2.9, Babel 2.0 and BATMAN 1.1 Mbit/s.', 'Indoors, delivery fell sharply at 11 nodes: BATMAN 42.8%, Babel 28.7%.'],
        limit: 'Nodes did not move. Recovery and latency were not measured.',
        rel: 'OLSR led here, while Babel led in the 2021 flights. That is why you should test both on your own network.'
      },
      {
        topic: 'swarm',
        t: 'Decentralized Traffic Management of Autonomous Drones', y: 2023, a: 'B. Balázs, T. Vicsek, G. Somorjai, T. Nepusz, G. Vásárhelyi. Eötvös Loránd University', url: 'https://arxiv.org/abs/2312.11207', type: ['flight'], arch: ['a'],
        goal: 'Fly about 100 drones with no central controller.',
        hw: 'Odroid C1+ with an IBSS-capable 2.4 GHz Odroid Wi-Fi module. The paper does not name the chipset.',
        net: 'IBSS with no routing. Each drone broadcasts its state 10 times per second.',
        setup: 'Outdoor flight.',
        nodes: '97 drones flown',
        find: ['Direct IBSS broadcasts were enough for collision avoidance between nearby drones.'],
        limit: 'No relaying. Latency and loss were not reported.',
        rel: 'Shows that IBSS works in flight at scale. Consider direct broadcast for formation data, and routing for mission data.',
        partial: true
      }
    ]
  };
})();
