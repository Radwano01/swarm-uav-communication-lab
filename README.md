# Swarm UAV Communication Lab

*Explore, compare and simulate communication architectures for multi-UAV systems.*

An interactive, frontend-only learning environment for the communication technologies researched for the **Viento TEKNOFEST Swarm UAV** project. It uses plain HTML5, CSS3, vanilla JavaScript and SVG. There is no backend, no framework, no build step, and nothing is downloaded at runtime.

## How to run (Windows 11)

1. Keep the folder structure intact (`index.html`, `style.css`, `js/`, `assets/`).
2. Double-click **`index.html`**. It opens in your default browser (Edge, Chrome or Firefox).

That's it. You don't need a server, an internet connection or any installation.

> All scripts are classic `<script>` files that share one global `Lab` namespace. This is on purpose: browsers block ES modules on `file://`, so this approach is what lets the site open directly from disk.

## What's inside

| Module | Technologies | Experiments |
|---|---|---|
| 1. Network Topologies | Star, Ring, Mesh, Peer-to-Peer | Drag UAVs, cut and restore links, disable UAVs or the GCS, mobility (random waypoint), reachability matrix |
| 2. Wireless Technologies | Wi-Fi Ad-Hoc, IEEE 802.11s, ESP-NOW, LoRa | IBSS channel/name formation and a routing-daemon toggle; 802.11s PREQ/PREP and per-hop 4-address frames; ESP-NOW peer lists, ACKs, the 250 B limit and broadcast; LoRa time-on-air and channel-capacity calculator. Comparison table plus an editable field-measurement table |
| 3. Routing Protocols | OLSR, AODV, Static, Hybrid | HELLO, MPRs, TC flooding and stale routes (OLSR); RREQ/RREP/RERR (AODV); editable static tables; zone bordercast (Hybrid). Routing tables, metrics and a recovery comparison table |
| 4. Protocols & Middleware | ROS 2, DDS, UDP Broadcast, UDP Multicast, Custom RF, MAVLink | QoS matching, late joiners, SPDP multicast vs static peers vs discovery server across multi-hop, broadcast scope, multicast membership and forwarding, packet builder with CRC and sequence-gap detection, MAVLink v2 frames and heartbeats |
| 5. Viento Architecture | The proposed stack and each of its components | QR detection flowing through ROS 2 → DDS → IP → OLSR → Wi-Fi and back up; MAVLink to the flight controller; 6-step failure experiment with an "expected behaviour" panel |
| Parts and Support | Parts list | Parts for one UAV and the ground station, with photos |
| IBSS + OLSR vs 802.11s | Both architectures | Animated three-UAV relay diagrams, comparison table, OLSR / Babel / BATMAN-ADV / P-OLSR table, setup commands, advantages and disadvantages |
| Research & Implementations | 15 studies and builds | Filterable cards that separate real flight, ground test, emulation and proposal |
| References | Standards, RFCs, papers, docs | Sources behind the lab's explanations |

The shared network engine (used in modules 1–3, parts of 4, and 5) supports:

* dragging UAVs
* adding and removing UAVs
* disabling nodes and the GCS
* cutting and restoring links by clicking them
* automatic (distance and range) or manual links
* range, packet loss and latency sliders
* sending test messages with animated packets, forwarding UAVs and delivery or failure
* an event log
* reset

Distances are shown in **simulation units** with a scale bar. They are not screen pixels and not real-world radio range.

## Honesty rules used in this project

* Every simulation is an **educational model**, not an implementation of OLSR, AODV, DDS, 802.11s, ESP-NOW, LoRa or MAVLink. Assumptions are written next to each experiment.
* **No invented performance numbers.** Characteristics are qualitative. The only computed figures are theoretical (the LoRa time-on-air formula, ALOHA collision probability) or come directly from your slider settings (delay = hops × per-hop latency). Measured results appear only on the comparison and Research pages, each with a link to its source. The "Viento field measurements" table is empty until you fill it in.
* The Viento selections (Mesh, Wi-Fi Ad-Hoc, OLSR, ROS 2/DDS over IP, MAVLink to the flight controller) are marked **provisional**. Nothing here claims a technology is universally better.

## Project structure

```
index.html              page shell and script order
style.css               dark theme and all component styles
assets/favicon.svg
assets/hw/              product photos (Raspberry Pi documentation, CC BY-SA 4.0; MikroTik product page)
js/core/                engine and shared UI
  utils.js              DOM/SVG helpers, sliders, toggles, localStorage, animation helpers, layer stack
  graph.js              graph algorithms (BFS, shortest path, components, k-hop zones)
  network-sim.js        network state: nodes, range model, link rules, routes, packet loss
  network-view.js       SVG rendering, dragging, link clicking, packet/flood animations
  workspace.js          reusable lab: simulation + view + controls + status + reachability + event log
  mobility.js           random-waypoint movement
  routing-models.js     simplified OLSR / AODV / Static / Hybrid models and flooding
  info.js               technology explanation tabs and status badges
js/data/                technology information (text only, no logic)
  topologies.js  wireless.js  routing.js  middleware.js  architecture.js  glossary.js (key terms)
  references.js  compare.js  studies.js
  budget.js
js/modules/             one file per module, plus the References page (pages.js)
  radio-pages.js        IBSS + OLSR vs 802.11s, Research & Implementations
  proposal-pages.js     Parts and Support
js/app.js               navigation, technology cards, progress tracking
```

To change explanations, edit the files in `js/data/`. To add a technology, add an entry to the matching data file and a builder in the module file.

## Notes

* Progress (which technologies you have opened) and the field-measurement table are stored in your browser's `localStorage`. Use "reset" in the sidebar to clear progress.
* Tested in Chromium-based browsers (Edge and Chrome) by opening the file directly. Any current browser should work.
