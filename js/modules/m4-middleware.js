/* Module 4: Communication Protocols and Middleware.
 * ROS 2, DDS and MAVLink use dedicated diagrams; UDP broadcast/multicast and custom RF packets use the network engine. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util, A = function () { return Lab.anim; };

  /* ---------- layout for custom-diagram experiments ---------- */
  function customLayout(stage, w, h) {
    var root = U.el('div', { class: 'ws' }), col = U.el('div', { class: 'ws-stage' }), side = U.el('aside', { class: 'ws-side' });
    var badges = U.el('div', { class: 'ws-badges' });
    var diag = U.el('div', { class: 'diag' });
    var svg = U.svg('svg', { viewBox: '0 0 ' + w + ' ' + h, class: 'net-svg' });
    diag.appendChild(svg);
    var below = U.el('div', { class: 'ws-below' }), logEl = U.el('div', { class: 'ws-log' });
    col.appendChild(U.el('div', { class: 'ws-stage-head' }, [badges]));
    col.appendChild(diag); col.appendChild(below); col.appendChild(logEl);
    root.appendChild(col); root.appendChild(side); stage.appendChild(root);
    var L = { root: root, svg: svg, side: side, below: below, log: new Lab.EventLog(logEl), timers: [], alive: true };
    L.layer = function (name) { return U.svg('g', { class: 'layer-' + name }, svg); };
    L.addPanel = function (title, body, where) { var p = Lab.panel(title, body); (where === 'below' ? below : side).appendChild(p); return p; };
    L.badges = function (items) { U.clear(badges); items.forEach(function (i) { badges.appendChild(U.el('span', { class: 'badge ' + (i.cls || ''), text: i.text })); }); };
    L.destroy = function () { L.alive = false; L.timers.forEach(clearInterval); root.remove(); };
    return L;
  }
  function stackPanel(addPanel, tech) { addPanel('Where does ' + tech.name + ' sit?', Lab.layerStack(tech.layers)); }
  function box(g, x, y, w, h, cls, rx) { return U.svg('rect', { x: x, y: y, width: w, height: h, rx: rx === undefined ? 10 : rx, class: cls }, g); }
  function txt(g, x, y, t, cls, anchor) { return U.svg('text', { x: x, y: y, class: cls || 'd-txt', 'text-anchor': anchor || 'start', text: t }, g); }
  function lossSlider(state, log) {
    return U.slider('Packet loss on the network', { min: 0, max: 80, value: state.loss, format: function (v) { return v + ' %'; } }, function (v) { state.loss = v; log.add('Network packet loss set to ' + v + ' %.', 'info'); }).wrap;
  }
  function chance(p) { return Math.random() * 100 < p; }

  /* ================= ROS 2 ================= */
  function ros2(stage, tech) {
    var L = customLayout(stage, 960, 500), S = { loss: 0, seq: 0, history: [], pub: { rel: 'reliable', dur: 'volatile', depth: 5, domain: 0 } };
    var subs = [
      { id: 'UAV2', host: 'UAV 2', node: '/mission_planner', y: 30, on: true, domain: 0, rel: 'reliable', dur: 'volatile', count: 0, last: '' },
      { id: 'UAV3', host: 'UAV 3', node: '/mission_planner', y: 185, on: true, domain: 0, rel: 'reliable', dur: 'volatile', count: 0, last: '' },
      { id: 'GCS', host: 'GCS', node: '/gcs_monitor', y: 340, on: true, domain: 0, rel: 'best_effort', dur: 'volatile', count: 0, last: '' }
    ];
    var gBase = L.layer('base'), gPk = L.layer('pk');
    var P = { pub: { x: 290, y: 250 }, topic: { x: 480, y: 250 } };
    function match(s) {
      if (!s.on) return 'subscriber not running';
      if (s.domain !== S.pub.domain) return 'different ROS_DOMAIN_ID (' + s.domain + ' vs ' + S.pub.domain + ')';
      if (s.rel === 'reliable' && S.pub.rel === 'best_effort') return 'QoS incompatible: wants RELIABLE, publisher offers BEST_EFFORT';
      if (s.dur === 'transient_local' && S.pub.dur === 'volatile') return 'QoS incompatible: wants TRANSIENT_LOCAL, publisher is VOLATILE';
      return null;
    }
    function draw() {
      U.clear(gBase);
      box(gBase, 30, 160, 260, 180, 'd-box uav');
      txt(gBase, 46, 186, 'UAV 1 \u00b7 companion computer', 'd-title');
      box(gBase, 50, 205, 220, 62, 'd-node', 8);
      txt(gBase, 64, 230, 'node: /qr_detector', 'd-txt'); txt(gBase, 64, 250, 'role: Publisher', 'd-sub');
      txt(gBase, 50, 292, 'QoS offered: ' + S.pub.rel.toUpperCase() + ', ' + S.pub.dur.toUpperCase(), 'd-sub');
      txt(gBase, 50, 310, 'history depth ' + S.pub.depth + ' \u00b7 ROS_DOMAIN_ID ' + S.pub.domain, 'd-sub');
      txt(gBase, 50, 328, 'published: ' + S.seq, 'd-sub');
      U.svg('ellipse', { cx: 480, cy: 250, rx: 130, ry: 46, class: 'd-topic' }, gBase);
      txt(gBase, 480, 246, '/viento/qr_detections', 'd-txt', 'middle');
      txt(gBase, 480, 264, 'viento_msgs/msg/QrDetection', 'd-sub', 'middle');
      U.svg('line', { x1: 270, y1: 236, x2: 350, y2: 250, class: 'd-edge on' }, gBase);
      subs.forEach(function (s) {
        var m = match(s), y = s.y;
        U.svg('path', { d: 'M610 250 C 640 250, 640 ' + (y + 55) + ', 670 ' + (y + 55), class: 'd-edge ' + (m ? 'bad' : 'on') }, gBase);
        box(gBase, 670, y, 282, 128, 'd-box ' + (s.id === 'GCS' ? 'gcs' : 'uav') + (s.on ? '' : ' off'));
        txt(gBase, 684, y + 22, s.host + ' \u00b7 ' + s.node, 'd-title');
        txt(gBase, 684, y + 42, 'Subscriber QoS: ' + s.rel.toUpperCase() + ', ' + s.dur.toUpperCase(), 'd-sub');
        txt(gBase, 684, y + 58, 'ROS_DOMAIN_ID ' + s.domain, 'd-sub');
        var st = txt(gBase, 684, y + 80, m ? '\u2715 not matched' : '\u2713 matched', 'd-txt'); st.setAttribute('fill', m ? '#f87171' : '#34d399');
        if (m) txt(gBase, 684, y + 96, m.length > 44 ? m.slice(0, 44) + '\u2026' : m, 'd-sub');
        txt(gBase, 684, y + 116, 'received: ' + s.count + (s.last ? ' \u00b7 last: ' + s.last : ''), 'd-sub');
      });
    }
    function subPath(s) { return [{ x: 270, y: 236 }, P.topic, { x: 610, y: 250 }, { x: 640, y: s.y + 55 }, { x: 680, y: s.y + 55 }]; }
    async function deliver(s, sample, label) {
      var tries = 0;
      while (L.alive) {
        tries += 1;
        var lost = chance(S.loss);
        var ok = await A().dot(gPk, subPath(s), { color: label === 'history' ? '#a178ff' : '#4f8cff', label: label || ('#' + sample.seq), dur: 1100, lostAt: lost ? 0.75 : undefined });
        if (!L.alive) return;
        if (ok) {
          s.count += 1; s.last = sample.code; draw();
          L.log.add(s.host + ' ' + s.node + ' received ' + sample.code + ' (#' + sample.seq + ')' + (tries > 1 ? ' after ' + (tries - 1) + ' retransmission(s)' : '') + '.', 'ok');
          return;
        }
        if (S.pub.rel === 'best_effort' || s.rel === 'best_effort') { L.log.add('Sample #' + sample.seq + ' to ' + s.host + ' lost. BEST_EFFORT: no retransmission.', 'bad'); return; }
        if (tries >= 6) { L.log.add('Sample #' + sample.seq + ' to ' + s.host + ' still missing after 6 tries. A RELIABLE writer keeps trying while the sample is in its history.', 'bad'); return; }
        L.log.add('Sample #' + sample.seq + ' to ' + s.host + ' lost. RELIABLE: reader NACKs, writer re-sends.', 'warn');
        await A().dot(gPk, subPath(s).slice().reverse(), { color: '#f87171', label: 'NACK', dur: 700, r: 4 });
      }
    }
    function publish() {
      S.seq += 1;
      var sample = { seq: S.seq, code: 'VIENTO-' + (40 + S.seq) };
      S.history.push(sample); while (S.history.length > S.pub.depth) S.history.shift();
      draw();
      L.log.add('/qr_detector publishes ' + sample.code + ' (x=' + (12 + S.seq * 3) + ' m, y=' + (40 - S.seq) + ' m, confidence 0.9' + (S.seq % 10) + ').', 'info');
      subs.forEach(function (s) { var m = match(s); if (m) L.log.add(s.host + ' does not receive: ' + m + '.', 'warn'); else deliver(s, sample); });
    }
    function subToggle(s, v) {
      var before = !match(s);
      s.on = v; draw();
      L.log.add(s.host + ' ' + s.node + (v ? ' started (subscribes).' : ' stopped.'), v ? 'ok' : 'warn');
      if (v && !before && !match(s)) {
        if (S.pub.dur === 'transient_local' && s.dur === 'transient_local' && S.history.length) {
          L.log.add('Late joiner: TRANSIENT_LOCAL durability delivers the last ' + S.history.length + ' stored sample(s) to ' + s.host + '.', 'ctl');
          S.history.forEach(function (h, i) { setTimeout(function () { deliver(s, h, 'history'); }, i * 300); });
        } else if (S.history.length) L.log.add('Late joiner with VOLATILE durability: earlier samples are not delivered to ' + s.host + '.', 'info');
      }
    }
    // controls
    var pubBody = U.el('div', { class: 'ctl-grid' }, [
      U.el('div', { class: 'form-grid' }, [
        U.el('label', null, ['Reliability', U.select([{ value: 'reliable', label: 'RELIABLE' }, { value: 'best_effort', label: 'BEST_EFFORT' }], S.pub.rel, function (v) { S.pub.rel = v; draw(); L.log.add('Publisher reliability: ' + v.toUpperCase() + '.', 'ctl'); })]),
        U.el('label', null, ['Durability', U.select([{ value: 'volatile', label: 'VOLATILE' }, { value: 'transient_local', label: 'TRANSIENT_LOCAL' }], S.pub.dur, function (v) { S.pub.dur = v; draw(); L.log.add('Publisher durability: ' + v.toUpperCase() + '.', 'ctl'); })])
      ]),
      U.slider('History depth (KEEP_LAST)', { min: 1, max: 10, value: S.pub.depth }, function (v) { S.pub.depth = v; while (S.history.length > v) S.history.shift(); draw(); }).wrap,
      lossSlider(S, L.log),
      U.button('Publish QR detection', publish, 'primary'),
      U.button('Publish 5 detections', function () { for (var i = 0; i < 5; i++) setTimeout(publish, i * 350); }, 'sm')
    ]);
    L.addPanel('Publisher on UAV 1', pubBody);
    var subBody = U.el('div', { class: 'ctl-grid' });
    subs.forEach(function (s) {
      subBody.appendChild(U.el('div', { class: 'panel', style: { padding: '8px 10px' } }, [
        U.toggle(s.host + ' ' + s.node + ' running', s.on, function (v) { subToggle(s, v); }).wrap,
        U.el('div', { class: 'form-grid', style: { marginTop: '6px' } }, [
          U.el('label', null, ['Reliability', U.select([{ value: 'reliable', label: 'RELIABLE' }, { value: 'best_effort', label: 'BEST_EFFORT' }], s.rel, function (v) { s.rel = v; draw(); })]),
          U.el('label', null, ['Durability', U.select([{ value: 'volatile', label: 'VOLATILE' }, { value: 'transient_local', label: 'TRANSIENT_LOCAL' }], s.dur, function (v) { s.dur = v; draw(); })]),
          U.el('label', null, ['ROS_DOMAIN_ID', U.select([{ value: 0, label: '0' }, { value: 7, label: '7' }], s.domain, function (v) { s.domain = +v; draw(); L.log.add(s.host + ' now uses ROS_DOMAIN_ID ' + v + '.', 'ctl'); })])
        ])
      ]));
    });
    L.addPanel('Subscribers', subBody);
    L.addPanel('Experiments', U.el('div', { class: 'btn-col' }, [
      U.button('QoS mismatch: publisher BEST_EFFORT', function () { S.pub.rel = 'best_effort'; pubBody.querySelector('select').value = 'best_effort'; draw(); L.log.add('Publisher switched to BEST_EFFORT. Subscribers that require RELIABLE no longer match: a classic ROS 2 pitfall.', 'warn'); publish(); }, 'demo'),
      U.button('Late joiner with TRANSIENT_LOCAL', function () {
        S.pub.dur = 'transient_local'; pubBody.querySelectorAll('select')[1].value = 'transient_local';
        var g = subs[2]; g.dur = 'transient_local'; g.rel = 'reliable'; g.on = false; S.pub.rel = 'reliable'; pubBody.querySelector('select').value = 'reliable';
        subBody.querySelectorAll('input[type=checkbox]')[2].checked = false;
        var sels = subBody.querySelectorAll('.panel')[2].querySelectorAll('select'); sels[0].value = 'reliable'; sels[1].value = 'transient_local';
        draw(); L.log.add('GCS monitor is offline. Publishing 3 samples, then starting it.', 'info');
        publish(); setTimeout(publish, 400); setTimeout(publish, 800);
        setTimeout(function () { subBody.querySelectorAll('input[type=checkbox]')[2].checked = true; subToggle(g, true); }, 2600);
      }, 'demo'),
      U.button('Reset this experiment', function () { var ext = stage; L.destroy(); U.clear(ext); Lab._m4remount(); }, 'demo')
    ]));
    L.addPanel('What to notice', U.el('div', { class: 'explain', html: '<ul><li>The publisher never addresses subscribers. Matching is by <b>topic name + type + compatible QoS + same domain</b>.</li><li><b>RELIABLE</b> re-sends lost samples (NACK in red). <b>BEST_EFFORT</b> just drops them, which suits high-rate data where only the newest value matters.</li><li><b>TRANSIENT_LOCAL</b> lets late-joining subscribers receive stored history.</li><li>The data actually travels through <b>DDS</b>: open the DDS card to see discovery.</li></ul>' }), 'below');
    stackPanel(L.addPanel, tech);
    L.badges([{ text: 'Publish / subscribe' }, { text: 'Topic: /viento/qr_detections', cls: 'b-purple' }, { text: 'QoS matching', cls: 'b-blue' }]);
    draw();
    L.log.add('ROS 2 computation graph: one publisher on UAV 1, three subscribers. Press "Publish QR detection".', 'info');
    return L;
  }

  /* ================= DDS ================= */
  function dds(stage, tech) {
    var L = customLayout(stage, 960, 560);
    var S = { loss: 0, net: 'multihop', disc: 'multicast', rel: 'reliable', discovered: new Set(), seq: 0 };
    var P = [{ id: 'GCS', name: 'GCS', ip: '10.10.0.1', role: 'reader', on: true }, { id: 'UAV1', name: 'UAV 1', ip: '10.10.0.2', role: 'writer', on: true },
      { id: 'UAV2', name: 'UAV 2', ip: '10.10.0.3', role: 'reader', on: true }, { id: 'UAV3', name: 'UAV 3', ip: '10.10.0.4', role: 'reader', on: true }];
    var X = function (i) { return 30 + i * 232; }, CW = 205;
    var LAYERS = ['ROS 2 node', 'DataWriter / Reader', 'DomainParticipant', 'RTPS over UDP', 'IP'];
    var gBase = L.layer('base'), gPk = L.layer('pk');
    function idx(id) { return P.findIndex(function (p) { return p.id === id; }); }
    function radioLinks() { return S.net === 'single' ? [[0, 1], [0, 2], [0, 3], [1, 2], [1, 3], [2, 3]] : [[0, 1], [1, 2], [2, 3]]; }
    function hopsPath(a, b) { // chain index path in multihop, direct in single
      if (S.net === 'single' || Math.abs(a - b) === 1) return [a, b];
      var p = [], s = a < b ? 1 : -1; for (var i = a; i !== b + s; i += s) p.push(i); return p;
    }
    function upPath(pathIdx) { return pathIdx.every(function (i) { return P[i].on; }); }
    function key(a, b) { return a < b ? a + '-' + b : b + '-' + a; }
    function layerY(k) { return 70 + k * 58; }
    function draw(hot) {
      hot = hot || {};
      U.clear(gBase);
      P.forEach(function (p, i) {
        var x = X(i);
        box(gBase, x, 20, CW, 330, 'd-box ' + (p.id === 'GCS' ? 'gcs' : 'uav') + (p.on ? '' : ' off'));
        txt(gBase, x + 12, 46, p.name + ' \u00b7 ' + p.ip, 'd-title');
        LAYERS.forEach(function (l, k) {
          var cls = 'd-layer' + (hot[i + ':' + k] ? (hot[i + ':' + k] === 2 ? ' hot2' : ' hot') : '') + (p.on ? '' : ' dim');
          box(gBase, x + 10, layerY(k) - 4, CW - 20, 46, cls, 7);
          var label = l;
          if (k === 0) label = p.role === 'writer' ? '/qr_detector' : (p.id === 'GCS' ? '/gcs_monitor' : '/mission_planner');
          if (k === 1) label = p.role === 'writer' ? 'DataWriter' : 'DataReader';
          if (k === 1 && p.role === 'writer') txt(gBase, x + 20, layerY(k) + 33, 'topic rt/viento/qr_detections', 'd-sub');
          txt(gBase, x + 20, layerY(k) + 16, label.length > 30 ? label.slice(0, 30) + '\u2026' : label, 'd-txt');
          if (k === 1 && p.role === 'reader') {
            var known = S.discovered.has(key(1, i)), t = txt(gBase, x + 20, layerY(k) + 33, known ? '\u2713 matched (UAV 1 writer)' : '\u2715 writer not discovered', 'd-sub');
            t.setAttribute('fill', known ? '#34d399' : '#f87171');
          }
          if (k === 2) {
            var others = P.filter(function (q, j) { return j !== i && S.discovered.has(key(i, j)); }).map(function (q) { return q.name.replace('UAV ', 'U'); });
            txt(gBase, x + 20, layerY(k) + 33, 'knows: ' + (others.join(', ') || 'nobody'), 'd-sub');
          }
          if (k === 3 && p.id === 'GCS' && S.disc === 'server') txt(gBase, x + 20, layerY(k) + 33, 'runs the discovery server', 'd-sub');
        });
      });
      // radio network
      txt(gBase, 30, 535, S.net === 'single' ? 'Radio: all four in one broadcast domain (everyone hears everyone)' : 'Radio: chain GCS \u2014 UAV 1 \u2014 UAV 2 \u2014 UAV 3 (multi-hop, IP routed by OLSR)', 'd-sub');
      radioLinks().forEach(function (l) {
        var a = X(l[0]) + CW / 2, b = X(l[1]) + CW / 2, y = 440 + (Math.abs(l[0] - l[1]) - 1) * 34;
        var up = P[l[0]].on && P[l[1]].on;
        U.svg('path', { d: Math.abs(l[0] - l[1]) === 1 ? 'M' + a + ' 440 L' + b + ' 440' : 'M' + a + ' 440 Q ' + ((a + b) / 2) + ' ' + (y + 40) + ' ' + b + ' 440', class: 'd-edge ' + (up ? 'on' : 'bad') }, gBase);
      });
      P.forEach(function (p, i) {
        var cx = X(i) + CW / 2;
        U.svg('line', { x1: cx, y1: 350, x2: cx, y2: 430, class: 'd-edge' }, gBase);
        U.svg('circle', { cx: cx, cy: 440, r: 12, class: 'd-node' + (p.on ? '' : ' off') }, gBase);
        txt(gBase, cx, 444, p.name.replace('UAV ', 'U'), 'd-sub', 'middle');
      });
    }
    function route(a, b) { // screen points from participant a's RTPS layer down to radio, across, up to b
      var hp = hopsPath(a, b), pts = [{ x: X(a) + CW / 2, y: layerY(3) + 20 }, { x: X(a) + CW / 2, y: 440 }];
      hp.slice(1).forEach(function (i) { pts.push({ x: X(i) + CW / 2, y: 440 }); });
      pts.push({ x: X(b) + CW / 2, y: layerY(3) + 20 });
      return { pts: pts, hops: hp.length - 1, ok: upPath(hp) };
    }
    async function discovery() {
      S.discovered.clear(); draw();
      var jobs = [], tx = 0;
      L.log.add('Discovery mode: ' + { multicast: 'SPDP multicast to 239.255.0.1:7400', static: 'static unicast peer list (every IP configured)', server: 'discovery server on the GCS' }[S.disc] + '.', 'ctl');
      if (S.disc === 'server') {
        var srv = 0;
        if (!P[srv].on) { L.log.add('Discovery server (GCS) is offline: no participant can discover others. A discovery server is a single point of failure unless you run a backup.', 'bad'); draw(); return; }
        P.forEach(function (p, i) {
          if (i === srv || !p.on) return;
          var r = route(i, srv); tx += r.hops;
          if (!r.ok) return;
          jobs.push(A().dot(gPk, r.pts, { color: '#22d3ee', label: 'SPDP', dur: 900 + r.hops * 400 }).then(function () {
            var back = route(srv, i); tx += back.hops;
            return A().dot(gPk, back.pts, { color: '#a178ff', label: 'peers', dur: 900 + back.hops * 400 }).then(function () { S.discovered.add(key(i, srv)); });
          }));
        });
        await Promise.all(jobs);
        P.forEach(function (p, i) { P.forEach(function (q, j) { if (i < j && S.discovered.has(key(i, srv)) && S.discovered.has(key(j, srv))) S.discovered.add(key(i, j)); }); });
      } else {
        P.forEach(function (p, i) {
          if (!p.on) return;
          P.forEach(function (q, j) {
            if (i === j || !q.on) return;
            var r = route(i, j);
            if (S.disc === 'multicast' && r.hops > 1) return; // multicast frames are not forwarded by IP routing
            if (!r.ok) return;
            tx += r.hops;
            jobs.push(A().dot(gPk, r.pts, { color: '#22d3ee', label: i === 1 ? 'SPDP' : '', r: 4, dur: 900 + r.hops * 400 }).then(function () { S.discovered.add(key(i, j)); }));
          });
        });
        await Promise.all(jobs);
      }
      if (!L.alive) return;
      draw();
      var missing = P.filter(function (p, i) { return p.role === 'reader' && p.on && !S.discovered.has(key(1, i)); }).map(function (p) { return p.name; });
      L.log.add('SPDP done (' + tx + ' hop transmissions). SEDP then matches UAV 1\u2019s writer with the readers it discovered.', 'ctl');
      if (missing.length) L.log.add('Not discovered by UAV 1: ' + missing.join(', ') + (S.disc === 'multicast' && S.net === 'multihop' ? '. Multicast SPDP did not cross the routed hop, even though IP unicast routing to them works.' : '.'), 'bad');
      else L.log.add('All online readers matched with the writer on UAV 1.', 'ok');
    }
    async function publish() {
      S.seq += 1;
      var code = 'VIENTO-' + (40 + S.seq);
      if (!P[1].on) { L.log.add('UAV 1 is offline.', 'bad'); return; }
      L.log.add('DataWriter on UAV 1 writes sample #' + S.seq + ' (' + code + '). It is sent by unicast to each matched reader.', 'info');
      draw({ '1:0': 1, '1:1': 1, '1:2': 1, '1:3': 1, '1:4': 1 });
      var jobs = P.map(async function (p, i) {
        if (p.role !== 'reader' || !p.on) return;
        if (!S.discovered.has(key(1, i))) { L.log.add(p.name + ': no match, so nothing is sent to it.', 'warn'); return; }
        var r = route(1, i), tries = 0;
        if (!r.ok) { L.log.add(p.name + ': route broken (relay offline).', 'bad'); return; }
        while (L.alive) {
          tries += 1;
          var lostHop = chance(S.loss);
          var ok = await A().dot(gPk, r.pts, { color: '#4f8cff', label: '#' + S.seq, dur: 900 + r.hops * 450, lostAt: lostHop ? 0.6 : undefined });
          if (ok) { L.log.add(p.name + ' DataReader received #' + S.seq + ' over ' + r.hops + ' hop(s)' + (tries > 1 ? ' after ' + (tries - 1) + ' re-send(s)' : '') + '.', 'ok'); return; }
          if (S.rel === 'best_effort') { L.log.add(p.name + ': sample lost. BEST_EFFORT: gone.', 'bad'); return; }
          if (tries > 5) { L.log.add(p.name + ': still lost after 5 re-sends.', 'bad'); return; }
          L.log.add(p.name + ': sample lost. Writer HEARTBEAT \u2192 reader ACKNACK (missing #' + S.seq + ') \u2192 re-send.', 'warn');
          await A().dot(gPk, r.pts.slice().reverse(), { color: '#f87171', label: 'ACKNACK', r: 4, dur: 700 + r.hops * 300 });
        }
      });
      await Promise.all(jobs);
      draw();
    }
    var netSel = U.select([{ value: 'multihop', label: 'Multi-hop chain (OLSR routed)' }, { value: 'single', label: 'Single broadcast domain' }], S.net, function (v) { S.net = v; S.discovered.clear(); draw(); L.log.add('Network changed. Discovery state cleared: run discovery again.', 'info'); });
    var discSel = U.select([{ value: 'multicast', label: 'Default: multicast SPDP' }, { value: 'static', label: 'Static unicast peers' }, { value: 'server', label: 'Discovery server (on GCS)' }], S.disc, function (v) { S.disc = v; S.discovered.clear(); draw(); L.log.add('Discovery configuration changed. Run discovery again.', 'info'); });
    L.addPanel('DDS configuration', U.el('div', { class: 'ctl-grid' }, [
      U.el('label', { class: 'ctl-row' }, [U.el('span', { class: 'sl-label', text: 'Network' }), netSel]),
      U.el('label', { class: 'ctl-row' }, [U.el('span', { class: 'sl-label', text: 'Discovery' }), discSel]),
      U.el('label', { class: 'ctl-row' }, [U.el('span', { class: 'sl-label', text: 'Reliability QoS' }), U.select([{ value: 'reliable', label: 'RELIABLE (HEARTBEAT/ACKNACK)' }, { value: 'best_effort', label: 'BEST_EFFORT' }], S.rel, function (v) { S.rel = v; })]),
      lossSlider(S, L.log),
      U.button('1. Run discovery (SPDP + SEDP)', discovery, 'primary'),
      U.button('2. Publish QR detection from UAV 1', publish, 'sm')
    ]));
    L.addPanel('Participants', U.el('div', { class: 'ctl-toggles' }, P.map(function (p, i) {
      return U.toggle(p.name + ' online', true, function (v) { p.on = v; if (!v) Array.from(S.discovered).forEach(function (k) { if (k.split('-').indexOf(String(i)) >= 0) S.discovered.delete(k); }); draw(); L.log.add(p.name + (v ? ' online. Run discovery to re-announce.' : ' offline. Its matches disappear (in real DDS, after the participant lease expires).'), v ? 'ok' : 'warn'); }).wrap;
    })));
    L.addPanel('Experiments', U.el('div', { class: 'btn-col' }, [
      U.button('Default multicast over multi-hop', function () { S.net = 'multihop'; S.disc = 'multicast'; netSel.value = 'multihop'; discSel.value = 'multicast'; discovery().then(publish); }, 'demo'),
      U.button('Fix with static unicast peers', function () { S.net = 'multihop'; S.disc = 'static'; netSel.value = 'multihop'; discSel.value = 'static'; discovery().then(publish); }, 'demo'),
      U.button('Single broadcast domain (e.g. 802.11s)', function () { S.net = 'single'; S.disc = 'multicast'; netSel.value = 'single'; discSel.value = 'multicast'; discovery().then(publish); }, 'demo')
    ]));
    L.addPanel('Why multicast discovery breaks in a multi-hop mesh', U.el('div', { class: 'explain', html: '<p>By default each DomainParticipant announces itself (SPDP) to the multicast group <code>239.255.0.1</code>. In an ad-hoc network routed by OLSR, IP routing forwards <b>unicast</b> packets across hops, but <b>multicast is not forwarded</b> unless a multicast forwarding mechanism (e.g. SMF) is running. Participants two hops apart therefore never discover each other, and no data flows even though <code>ping</code> works.</p><p>Common fixes: configure <b>static unicast peers</b> (initial peers list), use a <b>discovery server</b> (watch its availability), or use a network in which multicast reaches all nodes (a layer-2 mesh such as 802.11s, or SMF).</p><p class="tiny muted">Simplified model: SPDP/SEDP message contents, lease durations and timing are not modelled.</p>' }), 'below');
    stackPanel(L.addPanel, tech);
    L.badges([{ text: 'DDS / RTPS over UDP' }, { text: 'SPDP + SEDP discovery', cls: 'b-purple' }, { text: 'QoS: reliability', cls: 'b-blue' }]);
    draw();
    L.log.add('DDS view: UAV 1 has a DataWriter. GCS, UAV 2 and UAV 3 have DataReaders. Step 1: run discovery.', 'info');
    return L;
  }

  /* ================= UDP broadcast / multicast (network engine) ================= */
  var UDP_NODES = [{ id: 'GCS', x: 140, y: 420 }, { id: 'UAV1', x: 330, y: 300 }, { id: 'UAV2', x: 540, y: 230 }, { id: 'UAV3', x: 760, y: 170 }, { id: 'UAV4', x: 520, y: 470 }];
  function ipOf(id) { return '10.10.0.' + ((id === 'GCS' ? 0 : +id.replace('UAV', '')) + 1); }

  function udpBroadcast(stage, tech) {
    var l2 = false;
    var ws = new Lab.Workspace(stage, {
      sim: { range: 270, nodes: UDP_NODES, decorateNew: function (n) { n.ip = ipOf(n.id); } },
      intro: 'UDP broadcast: one datagram to 10.10.0.255. IP routing (OLSR) carries unicast across hops, but not broadcast.',
      sendConfig: { src: 'UAV1', dst: 'UAV3', label: 'Send UDP unicast (routed)', title: 'Compare: routed unicast' },
      view: { nodeInfo: function (n) { return [ipOf(n.id)]; } }
    });
    async function broadcast() {
      var sim = ws.sim, src = ws.srcSel.value, L = sim.label.bind(sim);
      if (!sim.get(src).enabled) return;
      ws.log.add(L(src) + ' sends UDP to 10.10.0.255:5000 (broadcast).', 'info');
      var reached;
      if (l2) {
        var f = await Lab.flood(ws, src, { color: '#22d3ee', label: 'BC' });
        reached = Array.from(f.received).filter(function (x) { return x !== src; });
        ws.log.add('Layer-2 mesh floods the broadcast to every reachable station (' + f.tx + ' transmissions).', 'ctl');
      } else {
        var nb = sim.neighbors(src);
        ws.view.pulse(src, '#22d3ee', sim.range * ws.view.s, 900);
        var res = await ws.view.transmitMany(nb.map(function (n) { return [src, n]; }), { color: '#22d3ee', label: 'BC' });
        reached = nb.filter(function (n, i) { return res[i].delivered; });
      }
      var missed = sim.nodes.filter(function (n) { return n.id !== src && n.enabled && reached.indexOf(n.id) < 0; }).map(function (n) { return n.id; });
      reached.forEach(function (n) { ws.view.flash(n, Lab.COLORS.good, 'got it'); });
      ws.setResult('Received by: ' + (reached.map(L).join(', ') || 'nobody') + '. Not received: ' + (missed.map(L).join(', ') || 'none') + '.', missed.length ? 'warn' : 'good');
      if (missed.length && !l2) ws.log.add('Not received by ' + missed.map(L).join(', ') + ': they are beyond one hop, and routers do not forward broadcast.', 'warn');
      else ws.log.add('Broadcast received by ' + (reached.map(L).join(', ') || 'nobody') + '. No ACKs: the sender cannot tell who got it.', 'ok');
    }
    ws.addPanel('UDP broadcast', U.el('div', { class: 'btn-col' }, [
      U.el('p', { class: 'small', text: 'Source = "From" node in the send panel.' }),
      U.button('Broadcast to 10.10.0.255:5000', broadcast, 'primary'),
      U.toggle('Network is a layer-2 mesh (802.11s)', false, function (v) { l2 = v; ws.log.add(v ? 'Layer-2 mesh: the whole mesh is one broadcast domain, so broadcasts are flooded to all stations.' : 'Routed IP mesh (OLSR): the broadcast domain is one radio hop.', 'info'); }).wrap
    ]), { first: true });
    ws.setBadges([{ text: 'Destination: 10.10.0.255' }, { text: 'Not routed', cls: 'b-red' }, { text: 'No ACK' }]);
    stackPanel(function (t, b) { return ws.addPanel(t, b); }, tech);
    return ws;
  }

  function udpMulticast(stage, tech) {
    var smf = false;
    var nodes = UDP_NODES.map(function (n) { return Object.assign({ member: n.id !== 'GCS' && n.id !== 'UAV4' }, n); });
    nodes.find(function (n) { return n.id === 'UAV4'; }).member = true;
    nodes.find(function (n) { return n.id === 'UAV2'; }).member = false;
    var ws = new Lab.Workspace(stage, {
      sim: { range: 270, nodes: nodes, decorateNew: function (n) { n.member = true; } },
      intro: 'UDP multicast to group 239.255.0.1. Members (purple) process it, others ignore it. Click a node to join or leave the group.',
      sendConfig: { src: 'UAV1', dst: 'UAV3', label: 'Send UDP unicast (routed)' },
      view: { nodeInfo: function (n) { return [ipOf(n.id), n.member ? 'member 239.255.0.1' : 'not a member']; } },
      selectedInfo: function (n, w) {
        return U.toggle('Member of 239.255.0.1 (IGMP join)', n.member, function (v) { n.member = v; w.log.add(n.label + (v ? ' joins' : ' leaves') + ' group 239.255.0.1.', 'ctl'); w.sim.emit('change'); }).wrap;
      },
      onChange: function (w) { var m = {}; w.sim.nodes.forEach(function (n) { if (n.member) m[n.id] = { color: '#a178ff', tag: 'grp' }; }); w.view.marks = m; }
    });
    async function send() {
      var sim = ws.sim, src = ws.srcSel.value, L = sim.label.bind(sim), got;
      ws.log.add(L(src) + ' sends a QR detection to 239.255.0.1:7000.', 'info');
      if (smf) {
        var f = await Lab.flood(ws, src, { color: '#a178ff', label: 'MC' });
        got = Array.from(f.received).filter(function (x) { return x !== src; });
        ws.log.add('Multicast forwarding (SMF-style flooding) relayed it across hops: ' + f.tx + ' transmissions.', 'ctl');
      } else {
        var nb = sim.neighbors(src);
        ws.view.pulse(src, '#a178ff', sim.range * ws.view.s, 900);
        var res = await ws.view.transmitMany(nb.map(function (n) { return [src, n]; }), { color: '#a178ff', label: 'MC' });
        got = nb.filter(function (n, i) { return res[i].delivered; });
      }
      var members = sim.nodes.filter(function (n) { return n.member && n.enabled && n.id !== src; }).map(function (n) { return n.id; });
      var delivered = got.filter(function (n) { return sim.get(n).member; }), ignored = got.filter(function (n) { return !sim.get(n).member; });
      delivered.forEach(function (n) { ws.view.flash(n, Lab.COLORS.good, 'member: delivered'); });
      ignored.forEach(function (n) { ws.view.flash(n, '#8e9abb', 'not member: ignored'); });
      var missed = members.filter(function (m) { return delivered.indexOf(m) < 0; });
      ws.setResult('Delivered to ' + delivered.length + ' of ' + members.length + ' members.' + (missed.length ? ' Missed: ' + missed.map(L).join(', ') + (smf ? '.' : ' (beyond one hop, and multicast is not forwarded).') : ''), missed.length ? 'warn' : 'good');
      if (ignored.length) ws.log.add('Heard but ignored (not members): ' + ignored.map(L).join(', ') + '.', 'info');
      if (missed.length && !smf) ws.log.add('Members beyond one hop missed it. Enable multicast forwarding to reach them.', 'warn');
    }
    ws.addPanel('UDP multicast', U.el('div', { class: 'btn-col' }, [
      U.el('p', { class: 'small', text: 'Source = "From" node in the send panel. Select a node to change its group membership.' }),
      U.button('Send to group 239.255.0.1', send, 'primary'),
      U.toggle('Multicast forwarding on relays (SMF)', false, function (v) { smf = v; ws.log.add(v ? 'Multicast forwarding enabled: relays re-broadcast multicast packets once.' : 'Multicast forwarding disabled: scope is one radio hop.', 'info'); }).wrap
    ]), { first: true });
    ws.setBadges([{ text: 'Group 239.255.0.1', cls: 'b-purple' }, { text: 'Members process, others ignore' }]);
    ws.sim.emit('change');
    stackPanel(function (t, b) { return ws.addPanel(t, b); }, tech);
    return ws;
  }

  /* ================= Custom RF packets ================= */
  function crc16(bytes) { var c = 0xFFFF; bytes.forEach(function (b) { c ^= b << 8; for (var i = 0; i < 8; i++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; }); return c; }
  function customRF(stage, tech) {
    var t0 = performance.now(), seqs = {}, rx = {}, F = { type: 3, payload: 'QR:VIENTO-42;x=12.5;y=40.1', corrupt: false }, fieldsEl, hexEl;
    var TYPES = [{ value: 1, label: '0x01 HEARTBEAT' }, { value: 2, label: '0x02 POSITION' }, { value: 3, label: '0x03 QR_DETECTION' }, { value: 4, label: '0x04 COMMAND' }];
    var ws = new Lab.Workspace(stage, {
      sim: { range: 280, multihop: false, nodes: [{ id: 'GCS', x: 150, y: 420 }, { id: 'UAV1', x: 340, y: 270 }, { id: 'UAV2', x: 560, y: 200 }, { id: 'UAV3', x: 600, y: 440 }] },
      intro: 'Custom RF packets: an application-defined byte format sent by single-hop radio broadcast (for example over ESP-NOW or LoRa).',
      send: false,
      view: { nodeInfo: function (n) { var r = rx[n.id]; return r ? ['rx ' + r.ok + ' \u00b7 lost ' + r.gaps + ' \u00b7 crc\u2715 ' + r.crc] : ['rx 0']; } }
    });
    var srcSel = U.select(ws.sim.nodes.map(function (n) { return { value: n.id, label: n.label }; }), 'UAV1');
    function build(srcId) {
      var id = srcId === 'GCS' ? 0 : +srcId.replace('UAV', '');
      var seq = (seqs[srcId] || 0) & 0xFFFF, ts = Math.round(performance.now() - t0) >>> 0;
      var pl = Array.from(new TextEncoder().encode(F.payload)).slice(0, 200);
      var hdr = [0x56, 0x01, id, seq >> 8, seq & 255, (ts >>> 24) & 255, (ts >>> 16) & 255, (ts >>> 8) & 255, ts & 255, F.type, pl.length];
      var body = hdr.concat(pl), c = crc16(body);
      return { id: id, seq: seq, ts: ts, pl: pl, bytes: body.concat([c >> 8, c & 255]), crc: c };
    }
    function show(p) {
      U.clear(fieldsEl);
      var f = [['Magic', '0x56', 'c3'], ['Version', '1', 'c3'], ['Source UAV ID', String(p.id), 'c1'], ['Sequence (u16)', String(p.seq), 'c2'], ['Timestamp ms (u32)', String(p.ts), 'c4'],
        ['Message type', TYPES.find(function (t) { return t.value === F.type; }).label, 'c5'], ['Payload length', p.pl.length + ' B', 'c3'], ['Payload', F.payload || '(empty)', ''], ['CRC-16/CCITT', '0x' + ('000' + p.crc.toString(16)).slice(-4).toUpperCase(), 'c6']];
      fieldsEl.appendChild(U.el('div', { class: 'pkt' }, f.map(function (x) { return U.el('div', { class: 'pkt-f ' + x[2] }, [U.el('b', { text: x[0] }), U.el('span', { text: x[1] })]); })));
      hexEl.textContent = p.bytes.map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join(' ') + '   (' + p.bytes.length + ' bytes total: 11 header + ' + p.pl.length + ' payload + 2 CRC, big-endian)';
    }
    async function sendOne() {
      var sim = ws.sim, src = srcSel.value, L = sim.label.bind(sim);
      if (!sim.get(src).enabled) { ws.log.add(L(src) + ' is disabled.', 'bad'); return; }
      var p = build(src); seqs[src] = (seqs[src] || 0) + 1;
      show(p);
      var nb = sim.neighbors(src);
      ws.view.pulse(src, '#fbbf24', sim.range * ws.view.s, 800);
      var res = await ws.view.transmitMany(nb.map(function (n) { return [src, n]; }), { color: '#fbbf24', label: 'seq ' + p.seq });
      nb.forEach(function (n, i) {
        var r = rx[n] = rx[n] || { ok: 0, gaps: 0, crc: 0, last: {} };
        if (!res[i].delivered) return;
        if (F.corrupt) { r.crc += 1; ws.log.add(L(n) + ': CRC mismatch, packet from ID ' + p.id + ' discarded.', 'bad'); ws.view.flash(n, Lab.COLORS.bad, 'CRC error'); return; }
        var last = r.last[src];
        if (last !== undefined && p.seq > last + 1) { r.gaps += p.seq - last - 1; ws.log.add(L(n) + ': gap from ID ' + p.id + ': expected seq ' + (last + 1) + ', got ' + p.seq + ' \u2192 ' + (p.seq - last - 1) + ' packet(s) lost.', 'warn'); }
        r.last[src] = p.seq; r.ok += 1;
      });
      var got = nb.filter(function (n, i) { return res[i].delivered; });
      ws.log.add(L(src) + ' sent seq ' + p.seq + ' (' + p.bytes.length + ' B). Received by: ' + (got.map(L).join(', ') || 'nobody') + '.', got.length ? 'ok' : 'bad');
      sim.emit('change');
    }
    fieldsEl = U.el('div'); hexEl = U.el('div', { class: 'hex', style: { marginTop: '8px' } });
    var plIn = U.el('input', { type: 'text', class: 'sel', value: F.payload, maxlength: 200 });
    plIn.addEventListener('input', function () { F.payload = plIn.value; show(build(srcSel.value)); });
    srcSel.addEventListener('change', function () { show(build(srcSel.value)); });
    ws.addPanel('Packet builder', U.el('div', { class: 'ctl-grid' }, [
      U.el('div', { class: 'form-grid' }, [U.el('label', null, ['Source', srcSel]),
        U.el('label', null, ['Message type', U.select(TYPES, F.type, function (v) { F.type = +v; show(build(srcSel.value)); })])]),
      U.el('label', { class: 'ctl-row' }, [U.el('span', { class: 'sl-label', text: 'Payload (text)' }), plIn]),
      U.toggle('Corrupt one byte in transit', false, function (v) { F.corrupt = v; }).wrap,
      U.button('Transmit packet', sendOne, 'primary'),
      U.button('Transmit 10 packets', async function () { for (var i = 0; i < 10; i++) { await sendOne(); } }, 'sm'),
      U.button('Clear receiver counters', function () { rx = {}; ws.sim.emit('change'); }, 'sm ghost')
    ]), { first: true });
    ws.addPanel('Packet structure (designed for this lab)', U.el('div', null, [fieldsEl, hexEl,
      U.el('p', { class: 'tiny muted', style: { marginTop: '6px' }, text: 'Receivers check the CRC, then use the per-source sequence number to detect gaps (lost packets) and the timestamp to judge freshness. Set packet loss above 0 % and transmit 10 packets to see gap detection. Node labels show received / lost / CRC errors.' })]), { where: 'below' });
    show(build('UAV1'));
    ws.setBadges([{ text: 'No IP / UDP / DDS' }, { text: 'Single-hop radio broadcast', cls: 'b-blue' }, { text: 'You design reliability', cls: 'b-red' }]);
    stackPanel(function (t, b) { return ws.addPanel(t, b); }, tech);
    return ws;
  }

  /* ================= MAVLink ================= */
  var MAV = { HEARTBEAT: { id: 0, len: 9 }, GLOBAL_POSITION_INT: { id: 33, len: 28 }, COMMAND_LONG: { id: 76, len: 33 }, COMMAND_ACK: { id: 77, len: 3 } };
  function mavlink(stage, tech) {
    var L = customLayout(stage, 960, 470), S = { uart: true, radio: true, seq: { fc: 0, cc: 0, gcs: 0 }, missed: 0 }, frameEl;
    var g = L.layer('base'), gp = L.layer('pk');
    var pts = { fc: { x: 205, y: 300 }, cc: { x: 545, y: 300 }, ros: { x: 545, y: 120 }, gcs: { x: 205, y: 70 }, mesh: { x: 870, y: 300 } };
    function draw() {
      U.clear(g);
      box(g, 30, 160, 860, 290, 'd-box uav'); txt(g, 46, 186, 'UAV 1', 'd-title');
      box(g, 80, 250, 250, 110, 'd-box'); txt(g, 96, 276, 'Flight controller', 'd-title'); txt(g, 96, 296, 'PX4 / ArduPilot \u00b7 sysid 1, compid 1', 'd-sub'); txt(g, 96, 314, 'stabilisation, navigation, failsafes', 'd-sub');
      box(g, 420, 230, 250, 150, 'd-box'); txt(g, 436, 256, 'Companion computer', 'd-title'); txt(g, 436, 276, 'MAVLink bridge (e.g. MAVROS / custom)', 'd-sub'); txt(g, 436, 294, 'compid 191 (onboard computer)', 'd-sub'); txt(g, 436, 330, 'ROS 2 nodes: mission planner, QR detector', 'd-sub');
      U.svg('line', { x1: 330, y1: 300, x2: 420, y2: 300, class: 'd-edge mav' + (S.uart ? '' : ' bad') }, g);
      txt(g, 375, 290, 'UART', 'd-sub', 'middle'); txt(g, 375, 322, 'MAVLink', 'd-sub', 'middle');
      box(g, 420, 40, 250, 110, 'd-box'); txt(g, 436, 66, 'ROS 2 topics (on the companion)', 'd-title'); txt(g, 436, 88, '/uav1/position \u00b7 /uav1/state', 'd-sub'); txt(g, 436, 106, '/viento/qr_detections', 'd-sub'); txt(g, 436, 124, 'ROS 2 interfaces + DDS, not MAVLink', 'd-sub');
      U.svg('line', { x1: 545, y1: 230, x2: 545, y2: 150, class: 'd-edge on' }, g);
      box(g, 80, 30, 250, 80, 'd-box gcs'); txt(g, 96, 56, 'Ground Control Station', 'd-title'); txt(g, 96, 76, 'QGroundControl / Mission Planner', 'd-sub'); txt(g, 96, 94, 'sysid 255', 'd-sub');
      U.svg('line', { x1: 205, y1: 110, x2: 205, y2: 250, class: 'd-edge mav' + (S.radio ? '' : ' bad') }, g); txt(g, 215, 190, 'telemetry radio (MAVLink)', 'd-sub');
      box(g, 760, 250, 110, 100, 'd-box'); txt(g, 772, 276, 'Wi-Fi mesh', 'd-title'); txt(g, 772, 296, 'to other UAVs', 'd-sub'); txt(g, 772, 314, 'ROS 2 / DDS', 'd-sub');
      U.svg('line', { x1: 670, y1: 300, x2: 760, y2: 300, class: 'd-edge on' }, g);
    }
    function frame(name, from, payloadDesc) {
      var m = MAV[name], seq = S.seq[from] = (S.seq[from] + 1) & 255, sys = from === 'gcs' ? 255 : 1, comp = from === 'cc' ? 191 : from === 'gcs' ? 190 : 1;
      U.clear(frameEl);
      var f = [['STX', '0xFD (v2)', 'c3'], ['LEN', String(m.len), 'c3'], ['INCOMPAT', '0x00', ''], ['COMPAT', '0x00', ''], ['SEQ', String(seq), 'c2'], ['SYSID', String(sys), 'c1'], ['COMPID', String(comp), 'c1'],
        ['MSGID (24 bit)', m.id + ' ' + name, 'c5'], ['PAYLOAD', payloadDesc, 'c4'], ['CHECKSUM', 'CRC-16/MCRF4XX', 'c6'], ['SIGNATURE', 'optional (13 B)', '']];
      frameEl.appendChild(U.el('div', { class: 'pkt' }, f.map(function (x) { return U.el('div', { class: 'pkt-f ' + x[2] }, [U.el('b', { text: x[0] }), U.el('span', { text: x[1] })]); })));
      frameEl.appendChild(U.el('p', { class: 'tiny muted', style: { marginTop: '6px' }, text: 'Frame size: 12 header/checksum bytes + ' + m.len + ' payload bytes (MAVLink v2 truncates trailing zero bytes in the payload).' }));
    }
    function hb() {
      if (!L.alive) return;
      if (S.uart) {
        A().dot(gp, [{ x: 330, y: 300 }, { x: 420, y: 300 }], { color: '#f59e0b', label: 'HB', r: 4, dur: 600 });
        A().dot(gp, [{ x: 420, y: 306 }, { x: 330, y: 306 }], { color: '#f59e0b', r: 3, dur: 600 });
        if (S.missed >= 3) L.log.add('Heartbeats from the flight controller are back. Link restored.', 'ok');
        S.missed = 0;
      } else {
        S.missed += 1;
        if (S.missed === 3) L.log.add('Companion: no HEARTBEAT from the flight controller for 3 s. FC link considered lost, so the mission logic must stop sending setpoints and alert the swarm and GCS.', 'bad');
      }
      if (S.radio) A().dot(gp, [{ x: 205, y: 250 }, { x: 205, y: 110 }], { color: '#f59e0b', label: 'HB', r: 4, dur: 700 });
    }
    L.timers.push(setInterval(hb, 1000));
    async function arm() {
      if (!S.uart) { L.log.add('COMMAND_LONG cannot be sent: UART link is down.', 'bad'); return; }
      frame('COMMAND_LONG', 'cc', 'MAV_CMD_COMPONENT_ARM_DISARM (400), param1=1');
      L.log.add('Companion \u2192 FC: COMMAND_LONG MAV_CMD_COMPONENT_ARM_DISARM (arm).', 'info');
      await A().dot(gp, [{ x: 420, y: 296 }, { x: 330, y: 296 }], { color: '#22d3ee', label: 'CMD', dur: 900 });
      frame('COMMAND_ACK', 'fc', 'command 400, result MAV_RESULT_ACCEPTED (0)');
      await A().dot(gp, [{ x: 330, y: 304 }, { x: 420, y: 304 }], { color: '#34d399', label: 'ACK', dur: 900 });
      L.log.add('FC \u2192 companion: COMMAND_ACK, result MAV_RESULT_ACCEPTED (simulated; a real FC checks pre-arm conditions).', 'ok');
    }
    async function position() {
      if (!S.uart) { L.log.add('No telemetry from the FC: UART link is down.', 'bad'); return; }
      frame('GLOBAL_POSITION_INT', 'fc', 'lat, lon (degE7), alt (mm), vx, vy, vz, hdg');
      L.log.add('FC \u2192 companion: GLOBAL_POSITION_INT.', 'info');
      await A().dot(gp, [{ x: 330, y: 300 }, { x: 420, y: 300 }], { color: '#f59e0b', label: 'POS', dur: 800 });
      L.log.add('Bridge converts it to a ROS 2 message on /uav1/position (MAVLink stops here).', 'ctl');
      await A().dot(gp, [{ x: 545, y: 230 }, { x: 545, y: 150 }], { color: '#4f8cff', label: 'ROS 2 msg', dur: 800 });
      L.log.add('ROS 2/DDS shares the position with other UAVs over the Wi-Fi mesh. That is not MAVLink.', 'ok');
      await A().dot(gp, [{ x: 670, y: 300 }, { x: 760, y: 300 }], { color: '#4f8cff', label: 'DDS', dur: 800 });
    }
    L.addPanel('Experiments', U.el('div', { class: 'btn-col' }, [
      U.button('Send arm command (COMMAND_LONG)', arm, 'primary'),
      U.button('Stream position to the swarm', position, 'sm'),
      U.toggle('UART link companion \u2194 FC connected', true, function (v) { S.uart = v; draw(); L.log.add(v ? 'UART reconnected.' : 'UART cable disconnected.', v ? 'ok' : 'warn'); }).wrap,
      U.toggle('GCS telemetry radio connected', true, function (v) { S.radio = v; draw(); L.log.add(v ? 'Telemetry radio link restored.' : 'Telemetry radio link lost. The GCS stops receiving HEARTBEATs.', v ? 'ok' : 'warn'); }).wrap
    ]));
    L.addPanel('Responsibilities', U.el('div', { class: 'explain', html: '<ul><li><b>MAVLink</b>: vehicle control and telemetry between the flight controller, the companion computer and the GCS.</li><li><b>ROS 2 / DDS</b>: data exchange between software nodes, including between UAVs over the mesh.</li><li>The companion\u2019s <b>bridge</b> translates between them. ROS 2 nodes generally communicate through ROS 2 interfaces and DDS, while MAVLink is used for flight-controller communication.</li></ul>' }));
    frameEl = U.el('div');
    L.addPanel('MAVLink v2 frame', frameEl, 'below');
    frame('HEARTBEAT', 'fc', 'type, autopilot, base_mode, custom_mode, system_status');
    stackPanel(L.addPanel, tech);
    L.badges([{ text: 'Vehicle link' }, { text: 'HEARTBEAT 1 Hz', cls: 'b-blue' }, { text: 'Different job from ROS 2/DDS', cls: 'b-purple' }]);
    draw();
    L.log.add('Orange dashed lines = MAVLink links. Blue = ROS 2 / DDS. Heartbeats flow once per second.', 'info');
    return L;
  }

  var BUILD = { ros2: ros2, dds: dds, 'udp-broadcast': udpBroadcast, 'udp-multicast': udpMulticast, 'custom-rf': customRF, mavlink: mavlink };
  var mounted = null;
  Lab.registerModule({
    id: 'm4', num: 4, title: 'Communication Protocols and Middleware',
    blurb: 'ROS 2, DDS, UDP broadcast and multicast, custom RF packets and MAVLink: different layers, different jobs.',
    intro: 'These are not interchangeable alternatives: they sit at different layers and have different responsibilities. The stack panel in each experiment shows where the technology lives.',
    note: 'Simplified behavioural models. QoS matching rules follow ROS 2/DDS semantics. Discovery, retransmission and MAVLink exchanges are illustrated, not implemented. Message contents are examples.',
    techs: Lab.data.middleware,
    mount: function (stage, techId) {
      var tech = Lab.data.middleware.find(function (t) { return t.id === techId; });
      Lab._m4remount = function () { mounted = BUILD[techId](stage, tech); };
      mounted = BUILD[techId](stage, tech);
      return { destroy: function () { if (mounted) mounted.destroy(); } };
    }
  });
})();
