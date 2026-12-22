/* Module 1: Network Topologies - one interactive experiment per topology. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;

  function ringOrder(sim) { return sim.nodes.map(function (n) { return n.id; }); }

  var CONFIGS = {
    star: {
      sim: {
        range: 300,
        nodes: [{ id: 'GCS', x: 500, y: 300 }, { id: 'UAV1', x: 320, y: 170 }, { id: 'UAV2', x: 680, y: 170 }, { id: 'UAV3', x: 320, y: 430 }, { id: 'UAV4', x: 680, y: 430 }],
        allowPair: function (a, b) { return a.id === 'GCS' || b.id === 'GCS'; }
      },
      badges: [{ text: 'Hub: GCS' }, { text: 'Links only UAV \u2194 GCS' }, { text: 'Hub forwards', cls: 'b-blue' }],
      src: 'UAV1', dst: 'UAV4',
      intro: 'Star topology: every UAV is linked only to the hub (GCS). UAV-to-UAV traffic goes through the hub.',
      demos: [
        { label: 'Fail the hub (GCS)', run: function (ws) { ws.sim.setEnabled('GCS', false); ws.log.add('Hub failed: every UAV lost its only link. UAV 1 and UAV 2 cannot talk even though they are close.', 'bad'); } },
        { label: 'Cut UAV 3\u2019s spoke', run: function (ws) { cut(ws, 'GCS', 'UAV3'); ws.log.add('One spoke cut: only UAV 3 is isolated. The rest still communicate through the hub.', 'warn'); } }
      ]
    },
    ring: {
      sim: {
        range: 300,
        nodes: (function () {
          var ids = ['GCS', 'UAV1', 'UAV2', 'UAV3', 'UAV4'];
          return ids.map(function (id, i) { var a = -Math.PI / 2 + i * 2 * Math.PI / 5; return { id: id, x: 500 + 205 * Math.cos(a), y: 310 + 205 * Math.sin(a) }; });
        })(),
        allowPair: function (a, b, sim) {
          var o = ringOrder(sim), i = o.indexOf(a.id), j = o.indexOf(b.id), n = o.length;
          return Math.abs(i - j) === 1 || Math.abs(i - j) === n - 1;
        }
      },
      badges: [{ text: 'Each node: 2 ring neighbours' }, { text: 'Both directions usable', cls: 'b-blue' }],
      src: 'UAV1', dst: 'UAV2',
      intro: 'Ring topology: GCS \u2192 UAV 1 \u2192 UAV 2 \u2192 UAV 3 \u2192 UAV 4 \u2192 GCS. Packets may travel either way round.',
      demos: [
        { label: 'Break UAV 1 \u2194 UAV 2', run: function (ws) { cut(ws, 'UAV1', 'UAV2'); ws.log.add('One link broken: UAV 1 still reaches UAV 2 the long way round (4 hops). Check the matrix.', 'warn'); ws.send(); } },
        { label: 'Break a second link', run: function (ws) { cut(ws, 'UAV1', 'UAV2'); cut(ws, 'UAV3', 'UAV4'); ws.log.add('Two links broken: the ring is split into two isolated segments.', 'bad'); } }
      ]
    },
    mesh: {
      sim: {
        range: 320,
        nodes: [{ id: 'GCS', x: 150, y: 300 }, { id: 'UAV1', x: 380, y: 160 }, { id: 'UAV2', x: 380, y: 440 }, { id: 'UAV3', x: 620, y: 300 }, { id: 'UAV4', x: 850, y: 300 }]
      },
      badges: [{ text: 'Any pair in range links' }, { text: 'Nodes relay', cls: 'b-blue' }, { text: 'Proposed', cls: 'b-green' }],
      src: 'GCS', dst: 'UAV4', mobility: true,
      intro: 'Mesh topology: every pair in range is linked, and UAVs forward packets for each other.',
      demos: [
        { label: 'Break UAV 1 \u2194 UAV 3', run: function (ws) { cut(ws, 'UAV1', 'UAV3'); ws.log.add('Link broken, but the mesh re-routes through UAV 2. No node lost connectivity.', 'ok'); ws.send(); } },
        { label: 'Fail UAV 3 (cut vertex)', run: function (ws) { ws.sim.setEnabled('UAV3', false); ws.log.add('UAV 3 was the only bridge to UAV 4. A mesh is only as redundant as its actual links: UAV 4 is now isolated.', 'bad'); } }
      ]
    },
    p2p: {
      sim: {
        range: 320, multihop: false,
        nodes: [{ id: 'GCS', x: 200, y: 300 }, { id: 'UAV1', x: 420, y: 160 }, { id: 'UAV2', x: 420, y: 440 }, { id: 'UAV3', x: 700, y: 300 }]
      },
      badges: [{ text: 'Direct links only' }, { text: 'No relaying', cls: 'b-red' }],
      src: 'GCS', dst: 'UAV3',
      intro: 'Peer-to-peer: nodes talk directly. Nobody forwards. GCS and UAV 3 are out of range of each other.',
      demos: [
        { label: 'Send GCS \u2192 UAV 3', run: function (ws) { ws.srcSel.value = 'GCS'; ws.dstSel.value = 'UAV3'; ws.updateRoles(); ws.send(); } },
        { label: 'Move UAV 3 next to GCS', run: function (ws) { ws.sim.moveNode('UAV3', 330, 330); ws.log.add('UAV 3 moved into GCS range: a direct link now exists.', 'ok'); } }
      ]
    }
  };

  function cut(ws, a, b) {
    var s = ws.sim.linkState(a, b);
    if (ws.sim.linkMode === 'auto' && !s.broken) ws.sim.toggleLink(a, b);
    if (ws.sim.linkMode === 'manual' && !s.broken) ws.sim.toggleLink(a, b);
  }

  Lab.registerModule({
    id: 'm1', num: 1, title: 'Network Topologies',
    blurb: 'Star, ring, mesh and peer-to-peer. Break links and nodes and see who can still communicate.',
    intro: 'A topology decides who is directly connected to whom, and therefore what happens when something fails. Break links, disable nodes and drag UAVs apart, and watch the reachability matrix.',
    note: 'Links depend on the logical topology plus a configurable range model. Paths are computed as hop-count shortest paths over active links, with no radio physics.',
    techs: Lab.data.topologies,
    mount: function (stage, techId) {
      var c = CONFIGS[techId];
      var ws = new Lab.Workspace(stage, {
        sim: c.sim, intro: c.intro,
        controls: { multihop: c.multihop },
        sendConfig: { src: c.src, dst: c.dst }
      });
      ws.setBadges(c.badges);
      var body = U.el('div', { class: 'btn-col' });
      c.demos.forEach(function (d) { body.appendChild(U.button(d.label, function () { d.run(ws); }, 'demo')); });
      if (c.mobility) {
        var mob = Lab.Mobility(ws);
        body.appendChild(U.toggle('Mobility (random waypoint)', false, function (v) {
          if (v) { mob.start(); ws.log.add('Mobility on: UAVs fly towards random waypoints. Watch links form and break.', 'info'); } else { mob.stop(); ws.log.add('Mobility off.', 'info'); }
        }).wrap);
      }
      ws.addPanel('Failure experiments', body, { first: true });
      return ws;
    }
  });
})();
