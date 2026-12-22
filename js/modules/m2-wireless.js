/* Module 2: Wireless Communication Technologies - one distinct experiment per technology. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;

  function macOf(i) { return '24:6F:28:0A:00:' + ('0' + (i + 1).toString(16).toUpperCase()).slice(-2); }
  function numOf(id) { return id === 'GCS' ? 0 : parseInt(id.replace('UAV', ''), 10); }
  function kv(pairs) { var dl = U.el('dl', { class: 'kv' }); pairs.forEach(function (p) { dl.appendChild(U.el('dt', { text: p[0] })); dl.appendChild(U.el('dd', null, p[1])); }); return dl; }
  function overlayText(view, lines) {
    var g = view.layers.under; U.clear(g);
    lines.forEach(function (t, i) { U.svg('text', { x: 16, y: 24 + i * 17, class: 'ov-label', text: t }, g); });
  }

  /* ---------- Wi-Fi Ad-Hoc (IBSS) ---------- */
  function wifiAdhoc(stage) {
    var nodes = [{ id: 'GCS', x: 150, y: 430 }, { id: 'UAV1', x: 330, y: 310 }, { id: 'UAV2', x: 530, y: 240 }, { id: 'UAV3', x: 760, y: 170 }, { id: 'UAV4', x: 560, y: 480 }];
    nodes.forEach(function (n) { var k = numOf(n.id); n.ip = '10.10.0.' + (k + 1); n.mac = macOf(k); n.ssid = 'viento-swarm'; n.ch = 6; });
    var ws = new Lab.Workspace(stage, {
      sim: { range: 280, multihop: false, nodes: nodes,
        allowPair: function (a, b) { return a.ssid === b.ssid && a.ch === b.ch; },
        decorateNew: function (n) { var k = numOf(n.id); n.ip = '10.10.0.' + (k + 1); n.mac = macOf(k); n.ssid = 'viento-swarm'; n.ch = 6; } },
      intro: 'Wi-Fi ad-hoc (IBSS): every node joined IBSS "viento-swarm" on channel 6, with static IPs. No access point.',
      controls: { multihop: { label: 'Routing daemon on every node (e.g. OLSR)', title: 'IBSS alone is single-hop. A routing daemon installs multi-hop IP routes.',
        on: 'Routing daemon running: nodes now forward IP packets for each other (multi-hop).', off: 'Routing daemon stopped: IBSS delivers only to stations in direct radio range.' } },
      sendConfig: { src: 'GCS', dst: 'UAV3', label: 'Send IP packet (ping)' },
      view: {
        nodeInfo: function (n) { return [n.ip, n.ssid !== 'viento-swarm' ? 'IBSS: ' + n.ssid : 'ch ' + n.ch + (n.ch !== 6 ? ' \u26a0' : '')]; },
        onRender: function (v) { overlayText(v, ['IBSS "viento-swarm" \u00b7 channel 6 \u00b7 subnet 10.10.0.0/24', 'no access point: stations talk directly']); }
      },
      selectedInfo: function (n, w) {
        var ch = U.select([1, 6, 11].map(function (c) { return { value: c, label: 'Channel ' + c }; }), n.ch, function (v) { n.ch = +v; w.log.add(n.label + ' switched to channel ' + v + (v === '6' ? ' (matches the swarm).' : ': it can no longer hear the IBSS on channel 6.'), v === '6' ? 'ok' : 'warn'); w.sim.emit('change'); });
        var ss = U.select(['viento-swarm', 'other-net'].map(function (s) { return { value: s, label: s }; }), n.ssid, function (v) { n.ssid = v; w.log.add(n.label + ' joined IBSS "' + v + '".', v === 'viento-swarm' ? 'ok' : 'warn'); w.sim.emit('change'); });
        return kv([['IP address', n.ip], ['MAC', n.mac], ['IBSS name', ss], ['Channel', ch]]);
      },
      onSend: function (src, dst, w) {
        var s = w.sim.get(src), d = w.sim.get(dst);
        w.log.add('IP packet ' + s.ip + ' \u2192 ' + d.ip + ' (ICMP echo).', 'info');
        if (!w.sim.multihop && !w.sim.route(src, dst)) {
          w.sim.multihop = true; var alt = w.sim.route(src, dst); w.sim.multihop = false;
          if (alt) w.log.add('A relay path exists (' + alt.map(w.sim.label.bind(w.sim)).join(' \u2192 ') + '), but IBSS does not forward on its own. Enable the routing daemon.', 'warn');
        }
        return w.defaultSend(src, dst);
      }
    });
    ws.setBadges([{ text: 'IEEE 802.11 IBSS' }, { text: 'IP: static 10.10.0.x' }, { text: 'Single hop unless routed', cls: 'b-blue' }]);
    var demos = U.el('div', { class: 'btn-col' }, [
      U.button('Misconfigure UAV 3 (channel 11)', function () { ws.sim.get('UAV3').ch = 11; ws.sim.emit('change'); ws.log.add('UAV 3 is on channel 11: it cannot join the IBSS. Network formation requires the same name and channel.', 'warn'); }, 'demo'),
      U.button('Send GCS \u2192 UAV 3 without routing', function () { ws.sim.get('UAV3').ch = 6; ws.sim.setMultihop(false); ws.mhToggle.set(false); ws.srcSel.value = 'GCS'; ws.dstSel.value = 'UAV3'; ws.updateRoles(); ws.send(); }, 'demo'),
      U.button('Start routing daemon and resend', function () { ws.sim.get('UAV3').ch = 6; ws.sim.setMultihop(true); ws.mhToggle.set(true); ws.srcSel.value = 'GCS'; ws.dstSel.value = 'UAV3'; ws.updateRoles(); ws.send(); }, 'demo')
    ]);
    ws.addPanel('Experiments', demos, { first: true });
    ws.addPanel('How the network forms', U.el('div', { class: 'explain', html:
      '<ol style="margin:0;padding-left:18px"><li>Each companion computer sets its Wi-Fi interface to <b>ad-hoc (IBSS)</b> mode.</li><li>All nodes use the <b>same IBSS name and channel</b>. A node on another channel is invisible.</li><li>Each node has a <b>static IP</b> in one subnet. With no access point, there is usually no DHCP server.</li><li>Nodes in range exchange frames directly. Relaying requires a <b>routing daemon</b>.</li></ol><p class="tiny muted" style="margin-top:6px">Select a node to change its channel or IBSS name.</p>' }), { where: 'below' });
    return ws;
  }

  /* ---------- IEEE 802.11s ---------- */
  function mesh80211s(stage) {
    var nodes = [{ id: 'GCS', x: 150, y: 430 }, { id: 'UAV1', x: 330, y: 310 }, { id: 'UAV2', x: 530, y: 240 }, { id: 'UAV3', x: 760, y: 170 }, { id: 'UAV4', x: 560, y: 480 }];
    nodes.forEach(function (n) { n.mac = macOf(numOf(n.id)); n.meshId = 'viento-mesh'; });
    var cache = new Map(), seq = 0, frameEl;
    var ws = new Lab.Workspace(stage, {
      sim: { range: 280, multihop: true, nodes: nodes,
        allowPair: function (a, b) { return a.meshId === b.meshId; },
        decorateNew: function (n) { n.mac = macOf(numOf(n.id)); n.meshId = 'viento-mesh'; } },
      intro: '802.11s: all mesh stations share Mesh ID "viento-mesh". HWMP finds multi-hop paths at layer 2.',
      sendConfig: { src: 'GCS', dst: 'UAV3', label: 'Send data frame' },
      view: {
        nodeInfo: function (n) { return [n.mac.slice(-5), n.id === 'GCS' ? 'mesh gate' : 'mesh STA'].concat(n.meshId !== 'viento-mesh' ? ['ID: ' + n.meshId] : []); },
        onRender: function (v) { overlayText(v, ['MBSS Mesh ID "viento-mesh" \u00b7 path selection: HWMP \u00b7 metric: airtime', 'IP sees one flat subnet; forwarding happens below IP (layer 2)']); }
      },
      selectedInfo: function (n, w) {
        var id = U.select(['viento-mesh', 'test-mesh'].map(function (s) { return { value: s, label: s }; }), n.meshId, function (v) { n.meshId = v; cache.clear(); w.log.add(n.label + ' Mesh ID set to "' + v + '". Peer links ' + (v === 'viento-mesh' ? 'can form again.' : 'with the swarm are closed.'), v === 'viento-mesh' ? 'ok' : 'warn'); w.sim.emit('change'); });
        return kv([['MAC', n.mac], ['Mesh ID', id], ['Role', n.id === 'GCS' ? 'Mesh gate (bridge to other networks)' : 'Mesh station']]);
      },
      onLinkToggle: function () { cache.clear(); },
      onReset: function () { cache.clear(); showFrame(null); },
      onSend: async function (src, dst, w) {
        var sim = w.sim, L = sim.label.bind(sim), key = src + '>' + dst, path = cache.get(key);
        if (path && !path.every(function (x, i) { return i === 0 || sim.isUp(path[i - 1], x); })) { path = null; cache.delete(key); }
        if (!path) {
          w.log.add('HWMP: no path ' + L(src) + ' \u2192 ' + L(dst) + ' in the mesh path table. Broadcasting a Path Request (PREQ).', 'ctl');
          var f = await Lab.flood(w, src, { color: '#fbbf24', label: 'PREQ', relay: function (n) { return n !== dst; } });
          if (!f.received.has(dst)) { w.setResult('HWMP path discovery failed: ' + L(dst) + ' unreachable in the mesh.', 'bad'); w.log.add('PREQ never reached ' + L(dst) + '.', 'bad'); return; }
          var rev = [dst]; while (rev[rev.length - 1] !== src) rev.push(f.parent.get(rev[rev.length - 1]));
          w.log.add('HWMP: ' + L(dst) + ' answers with a Path Reply (PREP) along the reverse path.', 'ctl');
          var rp = await w.view.animatePacket(rev, { label: 'PREP', color: '#a178ff' });
          if (!rp.delivered) { w.setResult('PREP lost. The source would retry path discovery.', 'bad'); return; }
          path = rev.slice().reverse(); cache.set(key, path);
        } else w.log.add('HWMP: cached mesh path used.', 'info');
        w.view.setHighlight(path, '#4f8cff');
        seq += 1;
        var s0 = sim.get(src), d0 = sim.get(dst);
        showFrame({ hop: 0, ra: sim.get(path[1]).mac, ta: s0.mac, da: d0.mac, sa: s0.mac, ttl: 31, seq: seq, hopTxt: L(path[0]) + ' \u2192 ' + L(path[1]) });
        var r = await w.view.animatePacket(path, { label: 'DATA', color: '#4f8cff', onHop: function (i, a, b) {
          if (i + 1 < path.length - 1) {
            w.log.add(L(b) + ' forwards at layer 2: new TA/RA, Mesh SA/DA unchanged, Mesh TTL ' + (31 - i - 1) + '.', 'info');
            showFrame({ hop: i + 1, ra: sim.get(path[i + 2]).mac, ta: sim.get(b).mac, da: d0.mac, sa: s0.mac, ttl: 31 - i - 1, seq: seq, hopTxt: L(b) + ' \u2192 ' + L(path[i + 2]) });
          }
        } });
        w.view.setHighlight(null);
        if (r.delivered) { w.setResult('Delivered over ' + (path.length - 1) + ' mesh hop(s). IP saw a single "local" delivery.', 'good'); w.log.add('Frame delivered to ' + L(dst) + '.', 'ok'); }
        else { cache.delete(key); w.setResult(r.reason === 'loss' ? 'Frame lost (random loss).' : 'Link broke: path error. HWMP will rediscover on the next frame.', 'bad'); w.log.add('Delivery failed (' + r.reason + '). Path removed from cache.', 'bad'); }
      }
    });
    function showFrame(f) {
      U.clear(frameEl);
      if (!f) { frameEl.appendChild(U.el('p', { class: 'muted', text: 'Send a data frame to see how the 802.11s addresses change at every hop.' })); return; }
      frameEl.appendChild(U.el('p', { class: 'small', html: 'Hop ' + (f.hop + 1) + ': <b>' + f.hopTxt + '</b>' }));
      var fields = [['Addr1 RA (receiver)', f.ra, 'c1 chg'], ['Addr2 TA (transmitter)', f.ta, 'c2 chg'], ['Addr3 Mesh DA', f.da, 'c3'], ['Addr4 Mesh SA', f.sa, 'c4'], ['Mesh TTL', String(f.ttl), 'c5 chg'], ['Mesh seq', String(f.seq), 'c6'], ['Payload', 'IP packet', '']];
      frameEl.appendChild(U.el('div', { class: 'pkt' }, fields.map(function (x) { return U.el('div', { class: 'pkt-f ' + x[2] }, [U.el('b', { text: x[0] }), U.el('span', { text: x[1] })]); })));
      frameEl.appendChild(U.el('p', { class: 'tiny muted', style: { marginTop: '6px' }, text: 'RA/TA change at every hop. Mesh DA/SA keep the end-to-end addresses. Simplified view of the 802.11s four-address mesh data frame. Initial Mesh TTL 31 is a common default.' }));
    }
    frameEl = U.el('div');
    ws.addPanel('802.11s mesh data frame', frameEl, { where: 'below' });
    showFrame(null);
    ws.setBadges([{ text: 'Layer-2 mesh' }, { text: 'HWMP: PREQ / PREP', cls: 'b-purple' }, { text: 'Multi-hop built in', cls: 'b-blue' }]);
    ws.addPanel('Experiments', U.el('div', { class: 'btn-col' }, [
      U.button('Send GCS \u2192 UAV 3 (path discovery)', function () { ws.srcSel.value = 'GCS'; ws.dstSel.value = 'UAV3'; ws.updateRoles(); ws.send(); }, 'demo'),
      U.button('Break UAV 1 \u2194 UAV 2 and resend', function () { if (ws.sim.isUp('UAV1', 'UAV2')) ws.sim.toggleLink('UAV1', 'UAV2'); cache.clear(); ws.log.add('Link UAV 1 \u2194 UAV 2 broken. Peer link closed.', 'warn'); ws.srcSel.value = 'GCS'; ws.dstSel.value = 'UAV3'; ws.updateRoles(); ws.send(); }, 'demo'),
      U.button('Give UAV 2 a different Mesh ID', function () { ws.sim.get('UAV2').meshId = 'test-mesh'; cache.clear(); ws.sim.emit('change'); ws.log.add('UAV 2 now advertises Mesh ID "test-mesh": no peer links with the swarm.', 'warn'); }, 'demo')
    ]), { first: true });
    return ws;
  }

  /* ---------- ESP-NOW ---------- */
  function espnow(stage) {
    var nodes = [{ id: 'GCS', x: 150, y: 300 }, { id: 'UAV1', x: 330, y: 190 }, { id: 'UAV2', x: 330, y: 420 }, { id: 'UAV3', x: 560, y: 300 }, { id: 'UAV4', x: 800, y: 300 }];
    var ids = nodes.map(function (n) { return n.id; });
    nodes.forEach(function (n) { n.mac = macOf(numOf(n.id)); n.peers = ids.filter(function (x) { return x !== n.id; }); });
    var frameEl, payloadIn, countEl, seq = 0;
    var ws = new Lab.Workspace(stage, {
      sim: { range: 240, multihop: false, nodes: nodes,
        decorateNew: function (n, sim) { n.mac = macOf(numOf(n.id)); n.peers = sim.ids(); sim.nodes.forEach(function (m) { m.peers = m.peers || []; m.peers.push(n.id); }); } },
      intro: 'ESP-NOW: each ESP32 keeps a peer list of MAC addresses and sends short frames directly. No IP, no relaying.',
      sendConfig: { src: 'GCS', dst: 'UAV1', label: 'esp_now_send() unicast' },
      view: { nodeInfo: function (n) { return [n.mac.slice(-8)]; },
        onRender: function (v) { overlayText(v, ['ESP-NOW \u00b7 connectionless \u00b7 MAC addressed \u00b7 single hop', 'unicast = acknowledged at MAC level; broadcast = no ACK']); } },
      selectedInfo: function (n, w) {
        var box = U.el('div', null, [U.el('p', { class: 'small', html: 'MAC <code>' + n.mac + '</code><br>Peer list (unicast allowed only to these):' })]);
        w.sim.nodes.forEach(function (m) {
          if (m.id === n.id) return;
          box.appendChild(U.toggle(m.label + ' ' + m.mac.slice(-5), n.peers.indexOf(m.id) >= 0, function (v) {
            if (v) n.peers.push(m.id); else n.peers = n.peers.filter(function (x) { return x !== m.id; });
            w.log.add((v ? 'esp_now_add_peer: ' : 'esp_now_del_peer: ') + m.label + ' on ' + n.label + '.', 'ctl');
          }).wrap);
        });
        return box;
      },
      onSend: async function (src, dst, w) {
        var sim = w.sim, L = sim.label.bind(sim), s = sim.get(src), d = sim.get(dst);
        var bytes = new TextEncoder().encode(payloadIn.value).length;
        seq += 1;
        showFrame(d.mac, s.mac, payloadIn.value, bytes);
        if (bytes > 250) { w.setResult('ESP_ERR_ESPNOW_ARG: payload is ' + bytes + ' bytes, over the 250-byte classic ESP-NOW limit.', 'bad'); w.log.add('Send rejected: payload too large (' + bytes + ' B).', 'bad'); return; }
        if (!s.enabled) { w.setResult(L(src) + ' is disabled.', 'bad'); return; }
        if (s.peers.indexOf(dst) < 0) { w.setResult('ESP_ERR_ESPNOW_NOT_FOUND: ' + L(dst) + ' is not in ' + L(src) + '\u2019s peer list. Add it first.', 'bad'); w.log.add('Unicast refused: peer not registered.', 'bad'); return; }
        w.log.add('esp_now_send(' + d.mac + ', ' + bytes + ' bytes) from ' + L(src) + '.', 'info');
        if (!sim.isUp(src, dst)) {
          w.view.flash(src, Lab.COLORS.bad, 'no ACK');
          var relay = sim.nodes.filter(function (m) { return m.id !== src && m.id !== dst && sim.isUp(src, m.id) && sim.isUp(m.id, dst); })[0];
          w.setResult('Send callback: ESP_NOW_SEND_FAIL. ' + L(dst) + ' did not acknowledge (out of range or off).' + (relay ? ' ' + L(relay.id) + ' could hear both, but ESP-NOW does not relay.' : ''), 'bad');
          w.log.add('ESP_NOW_SEND_FAIL: no MAC-layer ACK from ' + L(dst) + '.', 'bad');
          return;
        }
        var r = await w.view.animatePacket([src, dst], { label: 'ESPNOW', color: '#22d3ee' });
        if (!r.delivered) { w.setResult('Send callback: ESP_NOW_SEND_FAIL (frame lost, no ACK received).', 'bad'); w.log.add('Frame lost on air. The send callback reports failure, so the app may retry.', 'bad'); return; }
        w.log.add(L(dst) + ' receive callback: ' + bytes + ' bytes from ' + s.mac + '.', 'ok');
        await w.view.animatePacket([dst, src], { label: 'ACK', color: '#34d399', loss: false, radius: 4 });
        w.setResult('ESP_NOW_SEND_SUCCESS: MAC-layer ACK received from ' + L(dst) + '.', 'good');
        w.log.add('Send callback on ' + L(src) + ': ESP_NOW_SEND_SUCCESS.', 'ok');
      }
    });
    function showFrame(dmac, smac, text, bytes) {
      U.clear(frameEl);
      var hex = Array.from(new TextEncoder().encode(text)).slice(0, 48).map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(' ');
      var f = [['Destination MAC', dmac, 'c1'], ['Source MAC', smac, 'c2'], ['Frame', 'Action, vendor-specific (Espressif)', 'c3'], ['Payload length', bytes + ' B' + (bytes > 250 ? ' \u26a0' : ''), bytes > 250 ? 'c6' : 'c4'], ['Payload', text || '(empty)', 'c5']];
      frameEl.appendChild(U.el('div', { class: 'pkt' }, f.map(function (x) { return U.el('div', { class: 'pkt-f ' + x[2] }, [U.el('b', { text: x[0] }), U.el('span', { text: x[1] })]); })));
      frameEl.appendChild(U.el('div', { class: 'hex', style: { marginTop: '8px' }, text: hex + (bytes > 48 ? ' \u2026' : '') }));
    }
    payloadIn = U.el('input', { type: 'text', value: '{"id":1,"lat":39.92,"lon":32.85,"bat":87}', class: 'sel', maxlength: 600 });
    countEl = U.el('span', { class: 'tiny muted' });
    function count() { var b = new TextEncoder().encode(payloadIn.value).length; countEl.textContent = b + ' / 250 bytes'; countEl.style.color = b > 250 ? '#f87171' : ''; }
    payloadIn.addEventListener('input', count); count();
    ws.addPanel('Payload', U.el('div', { class: 'send-body' }, [payloadIn, countEl,
      U.button('Fill 300 bytes (too large)', function () { payloadIn.value = new Array(301).join('x'); count(); }, 'sm ghost'),
      U.button('Broadcast to FF:FF:FF:FF:FF:FF', async function () {
        var src = ws.srcSel.value, sim = ws.sim, L = sim.label.bind(sim), nb = sim.neighbors(src);
        showFrame('FF:FF:FF:FF:FF:FF', sim.get(src).mac, payloadIn.value, new TextEncoder().encode(payloadIn.value).length);
        ws.log.add(L(src) + ' broadcasts. Every ESP-NOW device in range on this channel can receive. No ACK.', 'info');
        ws.view.pulse(src, '#22d3ee', sim.range * ws.view.s, 900);
        if (!nb.length) { ws.setResult('Broadcast sent, but no device is in range.', 'warn'); return; }
        var res = await ws.view.transmitMany(nb.map(function (n) { return [src, n]; }), { label: 'BC', color: '#22d3ee' });
        var got = nb.filter(function (n, i) { return res[i].delivered; });
        ws.setResult('Broadcast received by: ' + (got.map(L).join(', ') || 'nobody') + '. The sender cannot know this, because broadcast has no ACK.', 'warn');
        ws.log.add('Broadcast received by ' + (got.map(L).join(', ') || 'nobody') + '.', got.length ? 'ok' : 'bad');
      }, 'sm')
    ]), { first: true });
    frameEl = U.el('div');
    ws.addPanel('ESP-NOW frame (simplified)', frameEl, { where: 'below' });
    showFrame('\u2014', '\u2014', payloadIn.value, new TextEncoder().encode(payloadIn.value).length);
    ws.addPanel('Device addressing', U.el('div', { class: 'explain', html: '<p>ESP-NOW addresses devices by <b>MAC address</b>, not IP. Unicast works only to MACs registered with <code>esp_now_add_peer()</code>. Select a node to edit its peer list.</p><p class="tiny muted">Try: GCS \u2192 UAV 3 (out of range: no ACK, and UAV 1 does not relay), or remove UAV 1 from the GCS peer list.</p>' }), { where: 'below' });
    ws.setBadges([{ text: 'No IP / no routing' }, { text: 'Peer list (MAC)', cls: 'b-blue' }, { text: 'Single hop', cls: 'b-red' }]);
    return ws;
  }

  /* ---------- LoRa ---------- */
  Lab.loraToA = function (sf, bwHz, crIdx, pl, preamble) {
    var tsym = Math.pow(2, sf) / bwHz * 1000; // ms
    var de = tsym > 16 ? 1 : 0, ih = 0, crc = 1;
    var tpre = ((preamble || 8) + 4.25) * tsym;
    var n = 8 + Math.max(Math.ceil((8 * pl - 4 * sf + 28 + 16 * crc - 20 * ih) / (4 * (sf - 2 * de))) * (crIdx + 4), 0);
    return { toa: tpre + n * tsym, tsym: tsym, symbols: n, bitrate: sf * (bwHz / Math.pow(2, sf)) * (4 / (4 + crIdx)) };
  };

  function lora(stage, ctx) {
    var P = { sf: 9, bw: 125000, cr: 1, pl: 20, rate: 1, duty: 1 };
    var ws = new Lab.Workspace(stage, {
      sim: { world: { w: 10000, h: 6000, unit: 'm' }, range: 5500, multihop: false,
        nodes: [{ id: 'GCS', x: 1500, y: 4500 }, { id: 'UAV1', x: 3700, y: 3100 }, { id: 'UAV2', x: 4800, y: 1500 }, { id: 'UAV3', x: 6800, y: 3900 }] },
      controls: { range: { min: 500, max: 9000, step: 100 }, latency: false },
      intro: 'LoRa: long range, very low data rate. Packet animation speed follows the computed time-on-air.',
      sendConfig: { src: 'UAV1', dst: 'GCS', label: 'Transmit LoRa packet' },
      view: { onRender: function (v) { overlayText(v, ['LoRa P2P \u00b7 sub-GHz \u00b7 long time-on-air', 'world shown is 10 km wide (simulation units)']); } },
      onSend: async function (src, dst, w) {
        var sim = w.sim, L = sim.label.bind(sim), t = Lab.loraToA(P.sf, P.bw, P.cr, P.pl);
        if (!sim.isUp(src, dst)) { w.setResult('Out of range: no direct LoRa link (plain LoRa does not relay).', 'bad'); w.log.add('No direct link ' + L(src) + ' \u2192 ' + L(dst) + '.', 'bad'); return; }
        w.log.add(L(src) + ' transmits ' + P.pl + ' B at SF' + P.sf + '/' + P.bw / 1000 + ' kHz: time-on-air \u2248 ' + t.toa.toFixed(1) + ' ms (theoretical).', 'info');
        var r = await w.view.animatePacket([src, dst], { label: 'LoRa ' + P.pl + 'B', color: '#fbbf24', hopMs: U.clamp(t.toa * 3, 500, 6000) });
        if (r.delivered) { w.setResult('Received. The channel was occupied for \u2248 ' + t.toa.toFixed(1) + ' ms to move ' + P.pl + ' bytes.', 'good'); w.log.add('Packet received by ' + L(dst) + '.', 'ok'); }
        else { w.setResult('Packet lost (random loss setting).', 'bad'); w.log.add('Packet lost.', 'bad'); }
      }
    });
    ws.setBadges([{ text: 'Sub-GHz' }, { text: 'Low data rate', cls: 'b-red' }, { text: 'No IP / no relay' }]);

    // time-on-air calculator
    var out = U.el('div');
    function field(label, input) { return U.el('label', null, [label, input]); }
    function mk(opts, key) { var s = U.select(opts, P[key], function (v) { P[key] = +v; calc(); }); return s; }
    var form = U.el('div', { class: 'form-grid' }, [
      field('Spreading factor', mk([7, 8, 9, 10, 11, 12].map(function (v) { return { value: v, label: 'SF' + v }; }), 'sf')),
      field('Bandwidth', mk([125000, 250000, 500000].map(function (v) { return { value: v, label: v / 1000 + ' kHz' }; }), 'bw')),
      field('Coding rate', mk([1, 2, 3, 4].map(function (v) { return { value: v, label: '4/' + (4 + v) }; }), 'cr')),
      field('Duty-cycle limit', mk([{ value: 1, label: '1 %' }, { value: 10, label: '10 %' }, { value: 100, label: 'none (100 %)' }], 'duty'))
    ]);
    var plSl = U.slider('Payload size', { min: 1, max: 255, value: P.pl, format: function (v) { return v + ' B'; } }, function (v) { P.pl = v; calc(); });
    var rateSl = U.slider('Update rate per UAV', { min: 0.1, max: 10, step: 0.1, value: P.rate, format: function (v) { return v.toFixed(1) + ' Hz'; } }, function (v) { P.rate = v; calc(); });
    function calc() {
      var t = Lab.loraToA(P.sf, P.bw, P.cr, P.pl), n = ws.sim.uavs().filter(function (u) { return u.enabled; }).length;
      var perUav = P.rate * t.toa / 1000, G = n * perUav, ok = perUav * 100 <= P.duty, aloha = Math.exp(-2 * G);
      U.clear(out);
      out.appendChild(U.el('div', { class: 'metrics' }, [
        U.el('div', { class: 'metric' }, [U.el('span', { text: 'Time-on-air / packet' }), U.el('strong', { text: t.toa.toFixed(1) + ' ms' })]),
        U.el('div', { class: 'metric' }, [U.el('span', { text: 'Nominal bit rate' }), U.el('strong', { text: (t.bitrate / 1000).toFixed(2) + ' kbit/s' })]),
        U.el('div', { class: 'metric ' + (ok ? 'good' : 'bad') }, [U.el('span', { text: 'Airtime used per UAV' }), U.el('strong', { text: (perUav * 100).toFixed(1) + ' % (limit ' + P.duty + ' %)' })]),
        U.el('div', { class: 'metric' }, [U.el('span', { text: 'Max packets/hour per UAV at limit' }), U.el('strong', { text: Math.floor(P.duty / 100 * 3600000 / t.toa).toLocaleString() })])
      ]));
      var cls = G < 0.18 ? '' : G < 0.5 ? 'warn' : 'bad';
      out.appendChild(U.el('p', { class: 'small', style: { marginTop: '10px' }, text: 'Offered channel load from ' + n + ' active UAVs: ' + (G * 100).toFixed(0) + ' % of airtime' }));
      out.appendChild(U.el('div', { class: 'meter ' + cls }, [U.el('div', { style: { width: Math.min(100, G * 100) + '%' } })]));
      out.appendChild(U.el('p', { class: 'small ' + (aloha < 0.6 ? '' : 'muted'), text: 'Expected success without collisions (pure ALOHA approximation e^(\u22122G)): ' + (aloha * 100).toFixed(0) + ' %' + (G > 1 ? '. The channel is oversubscribed: the requested traffic cannot physically fit.' : '') }));
      out.appendChild(U.el('p', { class: 'tiny muted', text: 'Theoretical values from the Semtech time-on-air formula (8-symbol preamble, explicit header, CRC on, low-data-rate optimisation when symbol time > 16 ms). Not measured. Real throughput also depends on the module, the region and interference.' }));
      ws._loraG = G;
    }
    ws.sim.on('change', calc);
    var burst = U.button('Run swarm update burst', async function () {
      var sim = ws.sim, G = ws._loraG || 0, p = Math.exp(-2 * G), gcs = sim.get('GCS');
      ws.log.add('Burst: every UAV sends one ' + P.pl + ' B update to the GCS. Collision model: pure ALOHA at load ' + (G * 100).toFixed(0) + ' %.', 'info');
      var jobs = sim.uavs().filter(function (u) { return u.enabled; }).map(function (u, i) {
        return U.sleep(i * 250).then(function () {
          if (!gcs.enabled || !sim.isUp(u.id, 'GCS')) { ws.log.add(u.label + ': GCS not in range.', 'bad'); return; }
          var collide = Math.random() > p;
          return ws.view.animatePacket([u.id, 'GCS'], { label: 'POS', color: collide ? '#f87171' : '#fbbf24', hopMs: U.clamp(Lab.loraToA(P.sf, P.bw, P.cr, P.pl).toa * 3, 500, 6000) })
            .then(function (r) { ws.log.add(u.label + ': ' + (collide ? 'collided with another transmission (lost)' : r.delivered ? 'received' : 'lost'), collide || !r.delivered ? 'bad' : 'ok'); });
        });
      });
      await Promise.all(jobs);
    }, 'primary');
    ws.addPanel('Time-on-air and capacity calculator', U.el('div', null, [form, plSl.wrap, rateSl.wrap, out, U.el('div', { style: { marginTop: '8px' } }, [burst])]), { where: 'below' });
    ws.addPanel('Try this', U.el('div', { class: 'btn-col' }, [
      U.button('SF7 vs SF12 airtime', function () { P.sf = P.sf === 12 ? 7 : 12; form.querySelector('select').value = P.sf; calc(); ws.log.add('Switched to SF' + P.sf + '. Compare the time-on-air.', 'info'); }, 'demo'),
      U.button('Swarm at 5 Hz (realistic state rate)', function () { P.rate = 5; rateSl.set(5); calc(); ws.log.add('5 updates per second per UAV: see how the channel saturates.', 'warn'); }, 'demo'),
      U.button('Add 3 UAVs', function () { for (var i = 0; i < 3; i++) ws.sim.addUav(); ws.refreshSelects(); ws.log.add('3 UAVs added. Channel load increases.', 'info'); }, 'demo')
    ]), { first: true });
    calc();
    return ws;
  }

  /* ---------- comparison ---------- */
  function renderComparison(extra, techId) {
    var C = Lab.data.wirelessComparison, idx = ['wifi-adhoc', '80211s', 'espnow', 'lora'].indexOf(techId);
    var t = U.el('table', { class: 'tbl' });
    var hr = U.el('tr', null, [U.el('th', { text: 'Characteristic' })]);
    C.heads.forEach(function (h, i) { hr.appendChild(U.el('th', { html: h + (i === idx ? ' \u25c9' : '') + '<span class="tag-th theory">theoretical</span>' })); });
    t.appendChild(U.el('thead', null, hr));
    var tb = U.el('tbody');
    C.rows.forEach(function (r) {
      var tr = U.el('tr', null, [U.el('th', { text: r[0] })]);
      r.slice(1).forEach(function (c, i) { tr.appendChild(U.el('td', { text: c, style: i === idx ? { background: 'rgba(79,140,255,.10)' } : null })); });
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    extra.appendChild(U.el('section', null, [U.el('h3', { class: 'section-title', text: 'Comparison of wireless technologies' }),
      U.el('p', { class: 'section-sub', text: 'Qualitative, documented characteristics. No precise performance values are claimed: real range, rate and latency depend on hardware, antennas, power, environment and configuration.' }),
      U.el('div', { class: 'tbl-wrap' }, t)]));

    // measured results (editable, stored locally)
    var meas = U.store.get('measured', {});
    var mrows = ['Reliable range in your test', 'Measured throughput', 'Measured latency (RTT)', 'Measured packet loss', 'Test conditions / notes'];
    var mt = U.el('table', { class: 'tbl' }), mh = U.el('tr', null, [U.el('th', { text: 'Measurement' })]);
    C.heads.forEach(function (h) { mh.appendChild(U.el('th', { html: h + '<span class="tag-th measured">measured</span>' })); });
    mt.appendChild(U.el('thead', null, mh));
    var mb = U.el('tbody');
    mrows.forEach(function (r, ri) {
      var tr = U.el('tr', null, [U.el('th', { text: r })]);
      C.heads.forEach(function (h, ci) {
        var k = ri + ':' + ci, inp = U.el('input', { class: 'meas', type: 'text', placeholder: 'not measured yet', value: meas[k] || '' });
        inp.addEventListener('input', function () { meas[k] = inp.value; U.store.set('measured', meas); });
        tr.appendChild(U.el('td', null, inp));
      });
      mb.appendChild(tr);
    });
    mt.appendChild(mb);
    extra.appendChild(U.el('section', null, [U.el('h3', { class: 'section-title', text: 'Viento field measurements' }),
      U.el('p', { class: 'section-sub', text: 'Record your own test results here. They are saved in this browser only (localStorage), and kept separate from the theoretical characteristics above.' }),
      U.el('div', { class: 'tbl-wrap' }, mt)]));
  }

  var BUILDERS = { 'wifi-adhoc': wifiAdhoc, '80211s': mesh80211s, espnow: espnow, lora: lora };

  Lab.registerModule({
    id: 'm2', num: 2, title: 'Wireless Communication Technologies',
    blurb: 'Wi-Fi Ad-Hoc, 802.11s mesh, ESP-NOW and LoRa, each with its own communication model and experiment.',
    intro: 'The radio decides how far UAVs can talk, how much data fits, and whether multi-hop is built in, possible with extra software, or not available. Each technology below has its own visualisation.',
    note: 'Communication range is an arbitrary simulation setting, not a specification. LoRa airtime is computed from the published formula (theoretical). No value here is a field measurement.',
    techs: Lab.data.wireless,
    mount: function (stage, techId, ctx) {
      var ws = BUILDERS[techId](stage, ctx);
      renderComparison(ctx.extra, techId);
      return ws;
    }
  });
})();
