/* Module 5: Complete Viento Architecture - network map (engine + OLSR model) and per-node protocol stacks. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;
  var NODES = [{ id: 'GCS', x: 150, y: 460 }, { id: 'UAV1', x: 330, y: 270 }, { id: 'UAV2', x: 560, y: 180 }, { id: 'UAV3', x: 620, y: 390 }];
  var COLS = ['UAV1', 'UAV2', 'UAV3', 'GCS'];
  var UAV_LAYERS = [['qr', 'QR detection (camera)'], ['ros', 'ROS 2 application'], ['dds', 'DDS middleware'], ['ip', 'IP networking (UDP/IP)'], ['olsr', 'OLSR routing'], ['wifi', 'Wireless interface (Wi-Fi IBSS)']];
  var GCS_LAYERS = [['qr', 'Operator display'], ['ros', 'ROS 2 monitor'], ['dds', 'DDS middleware'], ['ip', 'IP networking (UDP/IP)'], ['olsr', 'OLSR routing'], ['wifi', 'Wireless interface (Wi-Fi IBSS)']];
  var FOCUS = { topology: ['olsr', 'wifi'], link: ['wifi'], routing: ['olsr', 'ip'], software: ['ros', 'dds'], vehicle: ['fc'] };
  var S = null;

  function layersOf(id) { return id === 'GCS' ? GCS_LAYERS : UAV_LAYERS; }

  function drawStacks() {
    var g = U.clear(S.stackG), sim = S.ws.sim;
    COLS.forEach(function (id, c) {
      var n = sim.get(id), x = 14 + c * 236, w = 220, on = n && n.enabled, st = on ? sim.status(id) : { level: 'off', text: 'offline' };
      U.svg('rect', { x: x, y: 10, width: w, height: id === 'GCS' ? 300 : 424, rx: 10, class: 'd-box ' + (id === 'GCS' ? 'gcs' : 'uav') + (on ? '' : ' off') }, g);
      U.svg('text', { x: x + 12, y: 32, class: 'd-title', text: (n ? n.label : id) + (id === 'GCS' ? '' : ' \u00b7 companion') }, g);
      U.svg('circle', { cx: x + w - 16, cy: 27, r: 5, class: 'status-dot ' + st.level }, g);
      layersOf(id).forEach(function (l, k) {
        var y = 44 + k * 42, h = S.hot[id + ':' + l[0]], focus = S.focus.indexOf(l[0]) >= 0;
        U.svg('rect', { x: x + 10, y: y, width: w - 20, height: 34, rx: 6, class: 'd-layer' + (h ? (h === 2 ? ' hot2' : ' hot') : focus ? ' hot2' : '') + (on ? '' : ' dim') }, g);
        U.svg('text', { x: x + 20, y: y + 21, class: 'd-txt', text: l[1] }, g);
        if (k < 5) U.svg('line', { x1: x + w / 2, y1: y + 34, x2: x + w / 2, y2: y + 42, class: 'd-edge' }, g);
      });
      if (id !== 'GCS') {
        var fy = 330, fh = S.hot[id + ':fc'], ff = S.focus.indexOf('fc') >= 0;
        U.svg('line', { x1: x + w / 2, y1: 296, x2: x + w / 2, y2: fy, class: 'd-edge mav' + (on ? '' : ' bad') }, g);
        U.svg('text', { x: x + w / 2 + 6, y: 318, class: 'd-sub', text: 'MAVLink (UART)' }, g);
        U.svg('rect', { x: x + 10, y: fy, width: w - 20, height: 64, rx: 8, class: 'd-layer' + (fh ? ' hot2' : ff ? ' hot2' : '') + (on ? '' : ' dim') }, g);
        U.svg('text', { x: x + 20, y: fy + 24, class: 'd-txt', text: 'Flight controller' }, g);
        U.svg('text', { x: x + 20, y: fy + 44, class: 'd-sub', text: 'PX4 / ArduPilot' }, g);
      } else {
        U.svg('text', { x: x + 12, y: 296, class: 'd-sub', text: 'no flight controller' }, g);
      }
      var r = S.rx[id];
      if (r) U.svg('text', { x: x + 12, y: id === 'GCS' ? 340 : 418, class: 'd-sub', fill: r.ok ? '#34d399' : '#f87171', text: r.text }, g);
    });
  }

  async function walk(id, keys, cls, ms) {
    for (var i = 0; i < keys.length && S; i++) {
      S.hot[id + ':' + keys[i]] = cls; drawStacks();
      await U.sleep(ms || 260);
      if (!S) return;
      delete S.hot[id + ':' + keys[i]];
    }
    drawStacks();
  }

  async function sendRoute(src, dst) {
    var ws = S.ws, sim = ws.sim, m = S.olsr, cur = src, path = [src];
    for (var ttl = 0; ttl < 16 && cur !== dst; ttl++) {
      var p = m.knownPath(cur, dst);
      if (!p) return { ok: false, path: path, why: 'no route in OLSR table at ' + sim.label(cur) };
      var res = await ws.view.animatePacket([cur, p[1]], { label: 'QR', color: '#4f8cff' });
      if (!S) return { ok: false };
      if (!res.delivered) return { ok: false, path: path, why: res.reason === 'loss' ? 'lost on ' + sim.label(cur) + ' \u2192 ' + sim.label(p[1]) : 'stale route at ' + sim.label(cur) + ' (link down, OLSR not yet updated)' };
      cur = p[1]; path.push(cur);
    }
    return { ok: cur === dst, path: path };
  }

  async function publish() {
    var ws = S.ws, sim = ws.sim, src = S.srcSel.value, L = sim.label.bind(sim);
    if (!sim.get(src).enabled) { ws.log.add(L(src) + ' is offline and cannot publish.', 'bad'); return; }
    S.seq += 1; S.rx = {};
    var code = 'VIENTO-' + (40 + S.seq);
    ws.log.add(L(src) + ': camera detects QR "' + code + '" \u2192 ROS 2 publishes on /viento/qr_detections \u2192 DDS \u2192 UDP/IP \u2192 OLSR next hop \u2192 Wi-Fi.', 'info');
    await walk(src, ['qr', 'ros', 'dds', 'ip', 'olsr', 'wifi'], 1);
    if (!S) return;
    var receivers = sim.nodes.filter(function (n) { return n.id !== src; });
    var rows = await Promise.all(receivers.map(async function (n) {
      var r = { id: n.id, name: n.label };
      if (!n.enabled) return Object.assign(r, { ok: false, note: 'offline' });
      if (S.disc === 'multicast' && !sim.isUp(src, n.id)) return Object.assign(r, { ok: false, note: 'not discovered (multicast SPDP does not cross OLSR hops)' });
      var attempts = 0, res;
      while (S && attempts < 4) {
        attempts += 1;
        res = await sendRoute(src, n.id);
        if (!S) return r;
        if (res.ok) break;
        ws.log.add('DDS RELIABLE: sample to ' + n.label + ' ' + res.why + '. Waiting for ACKNACK, then re-sending (attempt ' + (attempts + 1) + ').', 'warn');
        await U.sleep(900);
      }
      if (!S) return r;
      if (!res.ok) return Object.assign(r, { ok: false, note: 'not delivered after ' + attempts + ' attempts (' + res.why + ')' });
      var hops = res.path.length - 1, lat = hops * sim.latency + (attempts - 1) * (S.retryMs + sim.latency * hops);
      S.rx[n.id] = { ok: true, text: 'received ' + code + ' \u00b7 ' + hops + ' hop(s)' };
      await walk(n.id, ['wifi', 'olsr', 'ip', 'dds', 'ros'], 2, 200);
      if (n.id !== 'GCS' && S) { S.hot[n.id + ':fc'] = 2; drawStacks(); ws.log.add(n.label + ' mission planner updates its search area and sends a MAVLink position target to its own flight controller.', 'ctl'); setTimeout(function () { if (S) { delete S.hot[n.id + ':fc']; drawStacks(); } }, 900); }
      return Object.assign(r, { ok: true, hops: hops, attempts: attempts, lat: lat, path: res.path.map(L).join(' \u2192 ') });
    }));
    if (!S) return;
    receivers.forEach(function (n, i) { if (!rows[i].ok) S.rx[n.id] = { ok: false, text: rows[i].note.length > 34 ? rows[i].note.slice(0, 34) + '\u2026' : rows[i].note }; });
    drawStacks();
    renderResults(rows, code);
    var got = rows.filter(function (r) { return r.ok; }).length;
    ws.log.add(code + ' reached ' + got + ' of ' + rows.length + ' nodes.', got === rows.length ? 'ok' : 'warn');
  }

  function renderResults(rows, code) {
    var b = U.clear(S.resBody);
    b.appendChild(U.el('p', { class: 'small', text: 'Last publication: ' + code + ' from ' + S.ws.sim.label(S.srcSel.value) }));
    var t = U.el('table', { class: 'rt' }, [U.el('tr', null, ['Receiver', 'Result', 'Hops', 'Attempts', 'Simulated latency', 'Path / note'].map(function (c) { return U.el('th', { text: c }); }))]);
    rows.forEach(function (r) {
      t.appendChild(U.el('tr', null, [U.el('td', { text: r.name }), U.el('td', { class: r.ok ? 'ok' : 'bad', text: r.ok ? 'received' : 'missed' }), U.el('td', { text: r.ok ? String(r.hops) : '\u2014' }),
        U.el('td', { text: r.ok ? String(r.attempts) : '\u2014' }), U.el('td', { text: r.ok ? '\u2248 ' + r.lat + ' ms' : '\u2014' }), U.el('td', { text: r.ok ? r.path : r.note })]));
    });
    b.appendChild(t);
    b.appendChild(U.el('p', { class: 'tiny muted', style: { marginTop: '6px' }, text: 'Simulated latency = hops \u00d7 per-hop delay setting, plus an assumed ' + S.retryMs + ' ms DDS re-send timeout per extra attempt. Illustrative only, not a prediction.' }));
  }

  function outcomes() {
    if (!S || !S.outBody) return;
    var ws = S.ws, sim = ws.sim, b = U.clear(S.outBody), L = sim.label.bind(sim), items = [];
    var gcs = sim.get('GCS'), uavs = sim.uavs(), off = uavs.filter(function (u) { return !u.enabled; });
    var on = uavs.filter(function (u) { return u.enabled; });
    var pairs = 0, ok = 0;
    on.forEach(function (a) { on.forEach(function (c) { if (a.id < c.id) { pairs += 1; if (sim.route(a.id, c.id)) ok += 1; } }); });
    if (!gcs.enabled) items.push(['good', 'GCS offline: UAV-to-UAV sharing continues because the mesh and DDS do not depend on the GCS. Only ground monitoring is lost. This is the expected behaviour of a distributed design.']);
    if (off.length) items.push(['warn', off.map(function (u) { return u.label; }).join(', ') + ' offline: the others continue. If it was a relay, OLSR re-routes after the neighbour hold time (about 6 s). Its mission tasks must be reassigned by the swarm logic, because the network cannot do that.']);
    var cut = Array.from(sim.broken);
    if (cut.length) {
      var alt = pairs === ok;
      items.push([alt ? 'warn' : 'bad', 'Wireless link(s) disconnected (' + cut.map(function (k) { return k.split('|').map(L).join('\u2194'); }).join(', ') + '). ' + (alt ? 'An alternative path still exists: OLSR switches to it once the broken link expires. Until then packets can hit a stale route, and DDS RELIABLE re-sends them.' : 'Some UAVs are now partitioned: no protocol can deliver until the UAVs move back into range.')]);
    }
    if (pairs && ok < pairs && !cut.length) items.push(['bad', 'Partition: ' + (pairs - ok) + ' UAV pair(s) have no path at all (range or failures).']);
    if (sim.loss > 0) items.push([sim.loss > 30 ? 'bad' : 'warn', 'Packet loss ' + sim.loss + ' % per hop: with RELIABLE QoS, DDS re-sends missing samples, so delivery becomes slower and less predictable. Over n hops, the chance that one attempt succeeds is (1 \u2212 p)^n, here \u2248 ' + Math.round(Math.pow(1 - sim.loss / 100, 2) * 100) + ' % for 2 hops.']);
    if (sim.latency > 50) items.push(['warn', 'Per-hop delay ' + sim.latency + ' ms: end-to-end delay grows with the hop count, so a 2-hop QR share takes about ' + 2 * sim.latency + ' ms plus processing. Time-critical coordination must tolerate this.']);
    if (S.disc === 'multicast') items.push(['bad', 'DDS discovery uses default multicast: nodes more than one hop away are never discovered, so they receive nothing even though OLSR routes exist.']);
    if (!items.length) items.push(['good', 'Nominal: all nodes online, no forced failures. Every UAV can reach every other UAV, directly or via relays.']);
    items.forEach(function (i) { b.appendChild(U.el('div', { class: 'outcome ' + i[0], text: i[1] })); });
    b.appendChild(U.el('p', { class: 'tiny muted', text: 'Expected behaviour of the proposed design, derived from the model. It must be confirmed in hardware tests.' }));
  }

  Lab.registerModule({
    id: 'm5', num: 5, title: 'Complete Viento Architecture',
    blurb: 'The proposed stack end-to-end: QR detection through ROS 2, DDS, IP, OLSR and Wi-Fi, with failure experiments.',
    intro: 'Three UAVs and a GCS running the proposed (provisional) stack. Publish a QR detection and follow it down the sender\u2019s stack, across the mesh, and up the receivers\u2019 stacks. Then break things.',
    note: 'Conceptual simulation of the proposed architecture until it is validated with real hardware. Routing uses the simplified OLSR model from Module 3. DDS is modelled as RELIABLE with re-sends. All delays are simulated.',
    techs: Lab.data.architecture,
    mount: function (stage, techId) {
      S = { hot: {}, rx: {}, seq: 0, disc: 'static', retryMs: 100, focus: [] };
      var ws = S.ws = new Lab.Workspace(stage, {
        sim: { world: { w: 800, h: 540, unit: 'm' }, range: 340, nodes: NODES },
        send: false,
        intro: 'Proposed Viento architecture loaded: mesh of 3 UAVs + GCS, Wi-Fi ad-hoc, OLSR, ROS 2/DDS (static discovery peers).',
        onChange: function () { outcomes(); if (S && S.stackG) drawStacks(); },
        onReset: function () { S.olsr.stop(); S.olsr = new Lab.routing.OLSR(ws); S.olsr.showHello = false; S.olsr.start(); outcomes(); },
        view: { nodeInfo: function (n) { return ['10.10.0.' + (n.id === 'GCS' ? 1 : +n.id.replace('UAV', '') + 1)]; } }
      });
      ws.setBadges([{ text: 'Mesh' }, { text: 'Wi-Fi Ad-Hoc', cls: 'b-blue' }, { text: 'OLSR', cls: 'b-purple' }, { text: 'ROS 2 / DDS over IP', cls: 'b-blue' }, { text: 'Provisional', cls: 'b-green' }]);
      S.olsr = new Lab.routing.OLSR(ws); S.olsr.showHello = false; S.olsr.start();

      S.srcSel = U.select(COLS.slice(0, 3).map(function (id) { return { value: id, label: id.replace('UAV', 'UAV ') }; }), 'UAV1');
      var uavSel = U.select(COLS.slice(0, 3).map(function (id) { return { value: id, label: id.replace('UAV', 'UAV ') }; }), 'UAV2');
      ws.addPanel('Publish', U.el('div', { class: 'send-body' }, [
        U.el('div', { class: 'sd-row' }, [U.el('label', { text: 'From' }), S.srcSel]),
        U.button('Detect QR and publish', function (e) { var b = e.target; b.disabled = true; publish().then(function () { b.disabled = false; }, function () { b.disabled = false; }); }, 'primary'),
        U.el('label', { class: 'ctl-row' }, [U.el('span', { class: 'sl-label', text: 'DDS discovery' }), U.select([{ value: 'static', label: 'Static unicast peers (recommended)' }, { value: 'multicast', label: 'Default multicast SPDP' }], S.disc, function (v) { S.disc = v; outcomes(); ws.log.add('DDS discovery: ' + (v === 'static' ? 'static peers. Every node is discovered over routed unicast.' : 'default multicast. Only 1-hop neighbours are discovered.'), v === 'static' ? 'ok' : 'warn'); })]),
        U.toggle('Show OLSR HELLO messages', false, function (v) { S.olsr.showHello = v; }).wrap
      ]), { first: true });

      ws.addPanel('Failure experiment', U.el('div', { class: 'btn-col' }, [
        U.button('1. Disable / enable GCS', function () { var g = ws.sim.get('GCS'); ws.sim.setEnabled('GCS', !g.enabled); ws.log.add('GCS ' + (g.enabled ? 'enabled.' : 'disabled.'), g.enabled ? 'ok' : 'warn'); }, 'demo'),
        U.el('div', { class: 'sd-row', style: { gridTemplateColumns: '1fr auto' } }, [uavSel, U.button('2. Disconnect UAV', function () { ws.sim.setEnabled(uavSel.value, false); ws.log.add(ws.sim.label(uavSel.value) + ' disconnected (powered off / failed).', 'warn'); }, 'sm')]),
        U.button('3. Disconnect link UAV 1 \u2194 UAV 2', function () { if (ws.sim.isUp('UAV1', 'UAV2')) ws.sim.toggleLink('UAV1', 'UAV2'); ws.log.add('Wireless link UAV 1 \u2194 UAV 2 disconnected. You can also click any link.', 'warn'); }, 'demo'),
        U.button('4. Introduce 25 % packet loss', function () { ws.sim.setLoss(25); ws.lossSl.set(25); ws.log.add('Packet loss set to 25 % per hop.', 'warn'); }, 'demo'),
        U.button('5. Introduce 250 ms delay per hop', function () { ws.sim.setLatency(250); ws.latSl.set(250); ws.log.add('Delay set to 250 ms per hop.', 'warn'); }, 'demo'),
        U.button('6. Restore the connection', function () {
          ws.sim.broken.clear(); ws.sim.nodes.forEach(function (n) { n.enabled = true; }); ws.sim.setLoss(0); ws.sim.setLatency(20); ws.lossSl.set(0); ws.latSl.set(20);
          ws.log.add('All nodes, links, loss and delay restored. OLSR re-learns links at the next HELLO.', 'ok');
        }, 'demo')
      ]), { first: false });

      var diag = U.el('div', { class: 'diag' }), svg = U.svg('svg', { viewBox: '0 0 958 444', class: 'net-svg' });
      diag.appendChild(svg); S.stackG = U.svg('g', null, svg);
      ws.addPanel('Protocol stacks (data flow: blue = sending down, purple = receiving up, orange = MAVLink)', diag, { where: 'below' });
      ws.below.style.gridTemplateColumns = '1fr';
      S.outBody = U.el('div');
      ws.addPanel('Expected behaviour now', S.outBody, { where: 'below' });
      S.resBody = U.el('div', { style: { overflowX: 'auto' } }, [U.el('p', { class: 'muted small', text: 'Press "Detect QR and publish" to see who receives the detection, over how many hops, and after how many attempts.' })]);
      ws.addPanel('Delivery results', S.resBody, { where: 'below' });
      Lab.mod5switch(techId);
      outcomes();
      return { destroy: function () { ws.destroy(); } };
    },
    switchTech: function (id) { Lab.mod5switch(id); },
    leave: function () { if (S && S.olsr) S.olsr.stop(); S = null; }
  });

  Lab.mod5switch = function (id) {
    if (!S) return;
    var t = Lab.data.architecture.find(function (x) { return x.id === id; });
    S.focus = t && t.layer ? FOCUS[t.layer] : [];
    drawStacks();
  };
})();
