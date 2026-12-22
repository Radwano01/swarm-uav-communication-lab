/* Parts and Support page. */
(function () {
  'use strict';
  var Lab = window.Lab;
  Lab.data = Lab.data || {};
  Lab.data.budget = {
    credit: 'Photos: Raspberry Pi documentation (CC BY-SA 4.0), ArduPilot wiki (CC BY-SA 3.0), Waveshare, MikroTik, GL.iNet and Hobbywing product pages, resized. Click a photo to open it.',
    uav: [
      { part: 'Raspberry Pi 5, 4 GB', role: 'Companion computer. Runs Linux, the mesh routing program (OLSR) and the swarm software, and talks to the flight controller.', img: 'assets/parts/pi5.webp', maker: 'Raspberry Pi', n: 1 },
      { part: 'PCIe TO MiniPCIe HAT+', role: 'Adapter. Connects the miniPCIe radio card to the Pi 5’s PCIe port.', img: 'assets/parts/hat.webp', maker: 'Waveshare, SKU 31534, with ribbon and header', n: 1 },
      { part: 'R11e-2HnD radio card', role: 'Mesh radio. Sends and receives 2.4 GHz Wi-Fi between the UAVs and the ground station, and relays for other UAVs.', img: 'assets/parts/r11e-2hnd.webp', maker: 'MikroTik, AR9582', n: 1 },
      { part: '2.4 GHz antenna, 2 dBi, SMA male', role: 'Radiates and picks up the radio signal. One for each of the card’s two antenna ports.', img: 'assets/parts/antenna.webp', maker: 'Maker not named, 45 mm, right angle', n: 2 },
      { part: 'U.FL to SMA female cable, 15 cm', role: 'Joins the card’s small U.FL ports to the SMA antennas so they can be mounted on the frame.', img: 'assets/parts/ufl-sma.webp', maker: 'Maker not named', n: 2 },
      { part: 'Raspberry Pi Active Cooler', role: 'Keeps the Pi 5 from overheating and slowing down during flight.', img: 'assets/parts/active-cooler.webp', maker: 'Raspberry Pi', n: 1 },
      { part: 'microSD card, 32 GB', role: 'Stores the operating system, the software and the flight logs.', img: 'assets/parts/microsd.webp', maker: 'SanDisk, Class 10', n: 1 },
      { part: 'UBEC 5A V2-Air, 5 V converter', role: 'Turns the flight battery voltage into a steady 5 V supply for the Pi 5 and the radio.', img: 'assets/parts/ubec.webp', maker: 'Hobbywing, 2S to 8S input, 21 g', n: 1 },
      { part: 'Fuse, connectors and USB-C power lead', role: 'Carries the 5 V supply to the Pi 5 and cuts it if a short circuit happens.', img: 'assets/parts/usbc.webp', maker: 'Any reputable maker', n: 1 },
      { part: 'UART cable, spacers, antenna mounts', role: 'UART cable carries MAVLink between the Pi 5 and the flight controller. Spacers and mounts hold the boards and antennas in place.', img: 'assets/parts/uart.webp', maker: 'Any reputable maker', n: 1 }
    ],
    gcs: [
      { part: 'Laptop', role: 'Runs the ground station software. The operator sees every UAV, sends commands and can stop the mission.', img: 'assets/parts/laptop.webp', maker: 'One the team already owns', n: 1 },
      { part: 'GL-AR300M16-Ext router', role: 'Joins the laptop to the drones’ 2.4 GHz mesh as one more node.', img: 'assets/parts/gl-ar300m-ext.webp', maker: 'GL.iNet, QCA9531, external antennas', n: 1 },
      { part: 'Ethernet cable and mounting', role: 'Connects the laptop to the router and holds the router in place.', img: 'assets/parts/ethernet.webp', maker: 'Any reputable maker', n: 1 }
    ]
  };
})();
