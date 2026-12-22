/* References: the standards, papers and documentation the lab's explanations are based on. */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  Lab.data.references = [
    {
      group: 'Radio fundamentals', note: 'Background for radio range, antennas and the transmit power calculation.',
      items: [
        { a: 'C. E. Shannon', t: 'A Mathematical Theory of Communication', v: 'Bell System Technical Journal, 27(3), pp. 379\u2013423', y: 1948, url: 'https://doi.org/10.1002/j.1538-7305.1948.tb01338.x', used: 'Channel capacity (Shannon limit)' },
        { a: 'H. T. Friis', t: 'A Note on a Simple Transmission Formula', v: 'Proceedings of the IRE, 34(5), pp. 254\u2013256', y: 1946, url: 'https://doi.org/10.1109/JRPROC.1946.234568', used: 'Link budget (Friis equation)' },
        { a: 'ITU-R', t: 'Recommendation P.525: Calculation of free-space attenuation', v: 'International Telecommunication Union', y: null, url: 'https://www.itu.int/rec/R-REC-P.525/en', used: 'Free-space path loss formula' },
        { a: 'ITU-R', t: 'Recommendation P.526: Propagation by diffraction', v: 'International Telecommunication Union', y: null, url: 'https://www.itu.int/rec/R-REC-P.526/en', used: 'Fresnel zone and obstruction loss' },
        { a: 'T. S. Rappaport', t: 'Wireless Communications: Principles and Practice (2nd ed.)', v: 'Prentice Hall', y: 2002, url: null, used: 'Log-distance path loss model, fading, modulation' },
        { a: 'A. Goldsmith', t: 'Wireless Communications', v: 'Cambridge University Press', y: 2005, url: null, used: 'Noise, SNR, capacity, modulation trade-offs' },
        { a: 'C. A. Balanis', t: 'Antenna Theory: Analysis and Design (4th ed.)', v: 'Wiley', y: 2016, url: null, used: 'Dipole pattern, gain, polarization loss' }
      ]
    },
    {
      group: 'Wireless technologies', note: 'Module 2.',
      items: [
        { a: 'IEEE', t: 'IEEE Std 802.11-2020: Wireless LAN Medium Access Control (MAC) and Physical Layer (PHY) Specifications', v: 'IEEE Standards Association (superseded by 802.11-2024)', y: 2020, url: 'https://standards.ieee.org/ieee/802.11/7028/', used: 'IBSS (Ad-Hoc), 802.11s mesh, CSMA/CA, channels, OFDM' },
        { a: 'Linux Wireless', t: 'IEEE 802.11s mesh (open80211s) documentation', v: 'wireless.kernel.org', y: null, url: 'https://wireless.kernel.org/en/developers/documentation/ieee80211/802.11s', used: '802.11s on Linux, mesh point mode, HWMP' },
        { a: 'OpenWrt', t: '802.11s Wireless Mesh Networking', v: 'OpenWrt documentation', y: null, url: 'https://openwrt.org/docs/guide-user/network/wifi/mesh/802-11s', used: 'Practical 802.11s setup' },
        { a: 'Espressif Systems', t: 'ESP-NOW \u2013 ESP-IDF Programming Guide', v: 'Espressif documentation', y: null, url: 'https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/network/esp_now.html', used: 'ESP-NOW behaviour, 250-byte payload, error codes' },
        { a: 'Semtech', t: 'AN1200.13: SX1272/3/6/7/8 LoRa Modem Designer\u2019s Guide', v: 'Semtech application note', y: 2013, url: 'https://www.mouser.com/pdfdocs/semtech-lora-modem-design.pdf', used: 'LoRa time-on-air formula, spreading factor' },
        { a: 'N. Abramson', t: 'The ALOHA System \u2013 Another Alternative for Computer Communications', v: 'AFIPS Fall Joint Computer Conference', y: 1970, url: 'https://doi.org/10.1145/1478462.1478502', used: 'ALOHA collision model for LoRa-style channels' },
        { a: 'G. Bianchi', t: 'Performance Analysis of the IEEE 802.11 Distributed Coordination Function', v: 'IEEE Journal on Selected Areas in Communications, 18(3), pp. 535\u2013547', y: 2000, url: 'https://doi.org/10.1109/49.840210', used: 'CSMA/CA backoff and saturation behaviour' }
      ]
    },
    {
      group: 'Routing protocols', note: 'Module 3.',
      items: [
        { a: 'T. Clausen, P. Jacquet (eds.)', t: 'RFC 3626: Optimized Link State Routing Protocol (OLSR)', v: 'IETF', y: 2003, url: 'https://www.rfc-editor.org/rfc/rfc3626', used: 'OLSR HELLO/TC messages, MPRs, timers (2 s HELLO, 6 s hold)' },
        { a: 'T. Clausen, C. Dearlove, P. Jacquet, U. Herberg', t: 'RFC 7181: The Optimized Link State Routing Protocol Version 2', v: 'IETF', y: 2014, url: 'https://www.rfc-editor.org/rfc/rfc7181', used: 'OLSRv2' },
        { a: 'C. Perkins, E. Belding-Royer, S. Das', t: 'RFC 3561: Ad hoc On-Demand Distance Vector (AODV) Routing', v: 'IETF', y: 2003, url: 'https://www.rfc-editor.org/rfc/rfc3561', used: 'AODV RREQ/RREP/RERR, route lifetime' },
        { a: 'Z. J. Haas, M. R. Pearlman, P. Samar', t: 'The Zone Routing Protocol (ZRP) for Ad Hoc Networks', v: 'IETF Internet-Draft draft-ietf-manet-zone-zrp-04', y: 2002, url: 'https://datatracker.ietf.org/doc/html/draft-ietf-manet-zone-zrp-04', used: 'Hybrid routing model (zones, bordercast)' },
        { a: 'S. Corson, J. Macker', t: 'RFC 2501: Mobile Ad hoc Networking (MANET): Routing Protocol Performance Issues and Evaluation Considerations', v: 'IETF', y: 1999, url: 'https://www.rfc-editor.org/rfc/rfc2501', used: 'Proactive vs reactive trade-offs' },
        { a: 'OLSR.org', t: 'olsrd \u2013 OLSR routing daemon', v: 'GitHub', y: null, url: 'https://github.com/OLSR/olsrd', used: 'Practical OLSR implementation' }
      ]
    },
    {
      group: 'Middleware and flight stack', note: 'Modules 4 and 5.',
      items: [
        { a: 'Open Robotics', t: 'ROS 2 documentation: Topics, QoS, Discovery Server', v: 'docs.ros.org', y: null, url: 'https://docs.ros.org/en/jazzy/Concepts/Basic/About-Topics.html', used: 'Topics, publishers/subscribers' },
        { a: 'Open Robotics', t: 'ROS 2 documentation: Improved Dynamic Discovery', v: 'docs.ros.org', y: null, url: 'https://docs.ros.org/en/jazzy/Tutorials/Advanced/Improved-Dynamic-Discovery.html', used: 'ROS_STATIC_PEERS and discovery range' },
        { a: 'Open Robotics', t: 'ROS 2 documentation: Quality of Service settings', v: 'docs.ros.org', y: null, url: 'https://docs.ros.org/en/jazzy/Concepts/Intermediate/About-Quality-of-Service-Settings.html', used: 'QoS policies and compatibility rules' },
        { a: 'Object Management Group', t: 'Data Distribution Service (DDS), version 1.4', v: 'OMG specification', y: 2015, url: 'https://www.omg.org/spec/DDS/1.4', used: 'DDS data-centric publish/subscribe' },
        { a: 'Object Management Group', t: 'DDS Interoperability Wire Protocol (DDSI-RTPS), version 2.5', v: 'OMG specification', y: 2022, url: 'https://www.omg.org/spec/DDSI-RTPS/2.5', used: 'RTPS discovery (SPDP/SEDP), multicast discovery' },
        { a: 'MAVLink project', t: 'MAVLink Developer Guide (packet serialization)', v: 'mavlink.io', y: null, url: 'https://mavlink.io/en/guide/serialization.html', used: 'MAVLink v2 frame layout' },
        { a: 'PX4 project', t: 'PX4 User Guide: Companion Computers and ROS 2', v: 'docs.px4.io', y: null, url: 'https://docs.px4.io/main/en/companion_computer/', used: 'Companion computer \u2194 flight controller split' },
        { a: 'MAVLink project', t: 'MAVROS \u2013 MAVLink to ROS gateway', v: 'GitHub', y: null, url: 'https://github.com/mavlink/mavros', used: 'Bridging MAVLink and ROS' }
      ]
    },
    {
      group: 'Radio hardware, drivers and rules', note: 'IBSS + OLSR vs 802.11s page. The studies are listed on the Research & Implementations page.',
      items: [
        { a: 'Linux kernel', t: 'ath9k driver source (init.c)', v: 'GitHub', y: null, url: 'https://github.com/torvalds/linux/blob/master/drivers/net/wireless/ath/ath9k/init.c', used: 'Interface modes of the R11e-5HnD chipset' },
        { a: 'Raspberry Pi', t: 'brcmfmac driver source (cfg80211.c), Linux 6.12', v: 'GitHub', y: null, url: 'https://github.com/raspberrypi/linux/blob/rpi-6.12.y/drivers/net/wireless/broadcom/brcm80211/brcmfmac/cfg80211.c', used: 'Interface modes of the CM5 built-in radio' },
        { a: 'Linux kernel', t: '802.11s mesh defaults (mesh.c)', v: 'GitHub', y: null, url: 'https://github.com/torvalds/linux/blob/master/net/wireless/mesh.c', used: 'HWMP timers and forwarding defaults' },
        { a: 'J. Chroboczek, D. Schinazi', t: 'RFC 8966: The Babel Routing Protocol', v: 'IETF', y: 2021, url: 'https://www.rfc-editor.org/rfc/rfc8966', used: 'Babel loop avoidance' },
        { a: 'BTK', t: 'Technical criteria for short-range devices (in Turkish)', v: 'Bilgi Teknolojileri ve \u0130leti\u015fim Kurumu', y: 2026, url: 'https://www.btk.gov.tr/s3/web-btk-site/7708c26c-5161-4919-8b3d-daa31d4ac8fb/2026/03/0965cb2b-c346-4626-85f6-fa06fb722be5.pdf', used: 'Allowed UAV bands and power in T\u00fcrkiye' },
        { a: 'MikroTik', t: 'R11e-2HnD product page and EU declaration', v: 'mikrotik.com', y: 2026, url: 'https://mikrotik.com/product/R11e-2HnD', used: 'Radio card in the final proposal' },
        { a: 'Waveshare', t: 'CM5-IO-BASE-A, CM5-IO-BASE-B and PCIe TO MiniPCIe HAT+', v: 'waveshare.com', y: null, url: 'https://www.waveshare.com/cm5-io-base-a.htm', used: 'Carrier and adapter compatibility' },
        { a: 'Delock', t: '64103 M.2 to Mini PCIe adapter', v: 'delock.com', y: null, url: 'https://www.delock.com/produkt/64103/merkmale.html', used: 'Adapter key and length' },
        { a: 'Linux kernel', t: 'batman-adv documentation', v: 'docs.kernel.org', y: null, url: 'https://docs.kernel.org/networking/batman-adv.html', used: 'Layer 2 mesh routing' },
        { a: 'TEKNOFEST', t: 'Swarm UAV Competition rules 2026, V2 (in Turkish)', v: 'cdn.teknofest.org', y: 2026, url: 'https://cdn.teknofest.org/media/upload/userFormUpload/S%C3%BCr%C3%BC_%C4%B0HA_Yar%C4%B1%C5%9Fma_%C5%9Eartnamesi_V2_-_TR_ZJlf8.pdf', used: 'Competition requirements and support' },
        { a: 'MikroTik', t: 'R11e-5HnD product page and EU declaration', v: 'mikrotik.com', y: 2026, url: 'https://mikrotik.com/product/R11e-5HnD', used: 'Radio card specifications' },
        { a: 'Raspberry Pi', t: 'Compute Module 5 datasheet', v: 'raspberrypi.com', y: null, url: 'https://pip-assets.raspberrypi.com/categories/944-raspberry-pi-compute-module-5/documents/RP-008180-DS-7-cm5-datasheet.pdf', used: 'CM5 radio, connectors and power' }
      ]
    },
    {
      group: 'UAV networking research', note: 'Background for the architecture and topology choices.',
      items: [
        { a: '\u0130. Bekmezci, O. K. Sahingoz, \u015e. Temel', t: 'Flying Ad-Hoc Networks (FANETs): A survey', v: 'Ad Hoc Networks, 11(3), pp. 1254\u20131270', y: 2013, url: 'https://doi.org/10.1016/j.adhoc.2012.12.004', used: 'FANET characteristics, topologies, routing' },
        { a: 'S. Hayat, E. Yanmaz, R. Muzaffar', t: 'Survey on Unmanned Aerial Vehicle Networks for Civil Applications: A Communications Viewpoint', v: 'IEEE Communications Surveys & Tutorials, 18(4)', y: 2016, url: 'https://mobile.aau.at/publications/hayat-2016-COMST-surveyUAV.pdf', used: 'UAV link requirements, Wi-Fi measurements literature' },
        { a: 'L. Gupta, R. Jain, G. Vaszkun', t: 'Survey of Important Issues in UAV Communication Networks', v: 'IEEE Communications Surveys & Tutorials, 18(2)', y: 2016, url: 'https://doi.org/10.1109/COMST.2015.2495297', used: 'Star vs mesh UAV networks, routing issues' },
        { a: 'J. Li, C. Blake, D. S. J. De Couto, H. I. Lee, R. Morris', t: 'Capacity of Ad Hoc Wireless Networks', v: 'ACM MobiCom', y: 2001, url: 'https://pdos.csail.mit.edu/~jinyang/pub/mobicom01.pdf', used: 'Throughput loss along multi-hop chains' }
      ]
    }
  ];
})();
