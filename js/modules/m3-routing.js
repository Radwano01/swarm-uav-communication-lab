/* Module 3: Routing Protocols. One shared network; the routing model is swapped per protocol
 * so you can repeat the same experiment and compare recovery behaviour. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;
  var CTORS = { olsr: 'OLSR', aodv: 'AODV', static: 'Static', hybrid: 'Hybrid' };
  var NODES = [{ id: 'GCS', x: 400, y: 100 }, { id: 'UAV1', x: 170, y: 290 }, { id: 'UAV2', x: 400, y: 290 }, { id: 'UAV3', x: 630, y: 290 }, { id: 'UAV4', x: 320, y: 460 }, { id: 'UAV5', x: 540, y: 470 }];

  var S = null; // module state while mounted

  function metric(label, value, cls) { return U.el('div', { class: 'metric ' + (cls || '') }, [U.el('span', { text: label }), U.el('strong', { text: value })]); }

  function renderTable() {
    if (!S) return;
    var ws = S.ws, sim = ws.sim, node = S.tableSel.value;
    if (!sim.get(node)) { node = S.tableSel.value = ws.srcSel.value; }
    var t = S.model.table(node), body = U.clear(S.tableBody);
    var table = U.el('table', { class: 'rt' }, [U.el('tr', null, t.cols.map(function (c) { return U.el('th', { text: c }); }))]);
    t.rows.forEach(function (r) {
      table.appendChild(U.el('tr', null, r.map(function (c) {
        if (c && c.nodeType) return U.el('td', null, c);
        if (c && typeof c === 'object') return U.el('td', { class: c.cls, text: c.text });
        return U.el('td', { text: c });
      })));
    });
    body.appendChild(t.rows.length ? table : U.el('p', { class: 'muted small', text: t.empty || 'No entries.' }));
    (t.notes || []).forEach(function (n) { body.appendChild(U.el('p', { class: 'tiny muted', style: { margin: '6px 0 0' }, text: n })); });
    ws.view.setMarks(S.model.marks(S.model.id === 'hybrid' ? ws.srcSel.value : node));
    renderMetrics();
  }

  function refreshTableNodes() {
    var sim = S.ws.sim, cur = S.tableSel.value;
    U.clear(S.tableSel);
    sim.nodes.forEach(function (n) { S.tableSel.appendChild(U.el('option', { value: n.id, text: n.label })); });
    S.tableSel.value = sim.get(cur) ? cur : 'UAV1';
  }

  function renderMetrics() {
    var ws = S.ws, sim = ws.sim, src = ws.srcSel.value, dst = ws.dstSel.value, m = U.clear(S.metricsBody), r = S.last;
    var avail = sim.route(src, dst);
    m.appendChild(U.el('div', { class: 'metrics' }, [
      metric('Physical path exists', avail ? 'yes (' + (avail.length - 1) + ' hops)' : 'no', avail ? 'good' : 'bad'),
      metric('Protocol control msgs (total)', String(S.model.ctrl)),
      metric('Last delivery', r ? (r.delivered ? 'delivered' : 'failed') : '\u2014', r ? (r.delivered ? 'good' : 'bad') : ''),
      metric('Last hops', r && r.path ? String(r.path.length - 1) : '\u2014'),
      metric('Route discovery delay', r ? (r.discoveryMs ? '\u2248 ' + r.discoveryMs + ' ms' : '0 ms') : '\u2014', r && r.discoveryMs ? 'warn' : ''),
      metric('Control msgs (last send)', r ? String(r.ctrl || 0) : '\u2014')
    ]));
    m.appendChild(U.el('p', { class: 'tiny muted', style: { margin: '6px 0 0' }, text: 'Delays are simulated: per-hop latency setting + ' + Lab.routing.PROC_MS + ' ms assumed processing, per control hop. "Physical path exists" = what a perfect, instantly informed protocol could use.' }));
  }

  function addResult(r, src, dst) {
    var sim = S.ws.sim, L = sim.label.bind(sim);
    S.results.unshift([r.protocol, L(src) + ' \u2192 ' + L(dst), r.delivered ? { text: 'delivered', cls: 'ok' } : { text: 'failed', cls: 'bad' },
      r.path ? String(r.path.length - 1) : '\u2014', r.discoveryMs ? r.discoveryMs + ' ms' : '0 ms', String(r.ctrl || 0), r.delivered ? (r.note || r.path.map(L).join(' \u2192 ')) : r.reason]);
    S.results = S.results.slice(0, 30);
    renderResults();
  }

  function renderResults() {
    var b = U.clear(S.resultsBody);
    if (!S.results.length) { b.appendChild(U.el('p', { class: 'muted small', text: 'Each packet you send is recorded here. Repeat the same experiment (same link break) with each protocol to compare recovery.' })); return; }
    var t = U.el('table', { class: 'rt' }, [U.el('tr', null, ['Protocol', 'Flow', 'Result', 'Hops', 'Discovery delay', 'Ctrl msgs', 'Path / reason'].map(function (c) { return U.el('th', { text: c }); }))]);
    S.results.forEach(function (r) { t.appendChild(U.el('tr', null, r.map(function (c) { return typeof c === 'object' ? U.el('td', { class: c.cls, text: c.text }) : U.el('td', { text: c }); }))); });
    b.appendChild(t);
    b.appendChild(U.button('Clear results', function () { S.results = []; renderResults(); }, 'sm ghost'));
  }

  function protoControls() {
    var b = U.clear(S.protoBody), m = S.model, ws = S.ws;
    if (m.id === 'olsr') {
      b.appendChild(U.el('p', { class: 'small', html: 'HELLO interval <b>2 s</b> \u00b7 neighbour hold <b>6 s</b> (cyan rings = HELLOs). Routes are always in the table. Purple rings = MPRs of the node shown in the routing table.' }));
      b.appendChild(U.toggle('Show HELLO messages', m.showHello, function (v) { m.showHello = v; }).wrap);
      b.appendChild(U.button('Flood a TC message from the table node', function () { m.tcFlood(S.tableSel.value).then(renderTable); }, 'sm'));
    } else if (m.id === 'aodv') {
      b.appendChild(U.el('p', { class: 'small', html: 'Yellow = <b>RREQ</b> flood, purple = <b>RREP</b>, red = <b>RERR</b>. Routes expire after 10 s without use (simplified).' }));
      b.appendChild(U.toggle('Re-discover automatically after RERR', m.autoRetry, function (v) { m.autoRetry = v; }).wrap);
      b.appendChild(U.button('Clear all routes', function () { m.routes.clear(); ws.log.add('AODV route tables cleared.', 'ctl'); renderTable(); }, 'sm'));
    } else if (m.id === 'static') {
      b.appendChild(U.el('p', { class: 'small', text: 'Routes were configured once from the initial topology. Edit next hops in the routing table, or let the "administrator" re-configure.' }));
      b.appendChild(U.button('Re-configure routes from current topology', function () { m.configure(false); renderTable(); }, 'sm'));
    } else {
      b.appendChild(U.el('p', { class: 'small', text: 'Zone radius R: nodes within R hops are known proactively. Farther nodes are found with a bordercast query (yellow).' }));
      var sel = U.select([1, 2, 3].map(function (r) { return { value: r, label: 'Zone radius ' + r + ' hop' + (r > 1 ? 's' : '') }; }), m.R, function (v) { m.R = +v; ws.log.add('Zone radius set to ' + v + '.', 'ctl'); renderTable(); });
      b.appendChild(sel);
    }
  }

  function setProtocol(id) {
    if (S.model) S.model.stop();
    S.model = new Lab.routing[CTORS[id]](S.ws);
    S.model.onUpdate = renderTable;
    S.model.start();
    S.ws.setBadges([{ text: { olsr: 'Proactive', aodv: 'Reactive', static: 'Manual / fixed', hybrid: 'Proactive in zone + reactive outside' }[id], cls: 'b-purple' }, { text: 'Protocol: ' + S.model.name, cls: 'b-blue' }]);
    protoControls();
    renderTable();
  }

  Lab.registerModule({
    id: 'm3', num: 3, title: 'Routing Protocols',
    blurb: 'OLSR, AODV, static and hybrid routing. Send packets, break links and compare how each one recovers.',
    intro: 'Routing decides which UAV relays a packet. Use the same network for every protocol: select a protocol, choose source and destination, break links, send, and compare the results table.',
    note: 'These JavaScript simulations are simplified models of how each protocol behaves. They are not implementations of OLSR, AODV, ZRP or any real routing daemon. Timers follow common defaults where noted, message formats are omitted, and control-message counts are approximate.',
    techs: Lab.data.routing,
    mount: function (stage, techId, ctx) {
      S = { results: [], last: null };
      var ws = S.ws = new Lab.Workspace(stage, {
        sim: { world: { w: 800, h: 580, unit: 'm' }, range: 250, nodes: NODES },
        controls: {},
        sendConfig: { src: 'UAV1', dst: 'UAV3', label: 'Send packet', help: 'Send UAV 1 \u2192 UAV 3. With all links up the route is UAV 1 \u2192 UAV 2 \u2192 UAV 3.' },
        intro: 'Routing lab: UAV 1 cannot hear UAV 3 directly. Paths exist via UAV 2, or via UAV 4 and UAV 5.',
        onSend: function (src, dst) {
          ws.setResult('Running ' + S.model.name + '\u2026', '');
          return S.model.send(src, dst).then(function (r) {
            S.last = r;
            ws.view.setHighlight(null);
            if (r.delivered) { ws.view.flash(dst, Lab.COLORS.good, 'delivered'); ws.setResult(r.protocol + ': delivered in ' + (r.path.length - 1) + ' hops' + (r.discoveryMs ? ' after \u2248 ' + r.discoveryMs + ' ms of route discovery.' : '. No discovery needed.'), 'good'); ws.log.add(r.protocol + ': delivered to ' + ws.sim.label(dst) + ' via ' + r.path.map(ws.sim.label.bind(ws.sim)).join(' \u2192 ') + '.', 'ok'); }
            else { ws.setResult(r.protocol + ': ' + r.reason, 'bad'); ws.log.add(r.protocol + ': ' + r.reason, 'bad'); }
            addResult(r, src, dst);
            renderTable();
          });
        },
        onReset: function () { setProtocol(S.model.id); },
        onChange: function () { if (S && S.model) { if (S.model.id !== 'olsr') renderTable(); else renderMetrics(); } }
      });
      ws.srcSel.addEventListener('change', renderTable);
      ws.dstSel.addEventListener('change', renderMetrics);

      ws.addPanel('Experiments', U.el('div', { class: 'btn-col' }, [
        U.button('Break UAV 2 \u2194 UAV 3, then send', function () { if (ws.sim.isUp('UAV2', 'UAV3')) ws.sim.toggleLink('UAV2', 'UAV3'); ws.log.add('Link UAV 2 \u2194 UAV 3 broken.', 'warn'); ws.srcSel.value = 'UAV1'; ws.dstSel.value = 'UAV3'; ws.updateRoles(); ws.send(); }, 'demo'),
        U.button('Disable UAV 2, then send', function () { ws.sim.setEnabled('UAV2', false); ws.log.add('UAV 2 disabled.', 'warn'); ws.srcSel.value = 'UAV1'; ws.dstSel.value = 'UAV3'; ws.updateRoles(); ws.send(); }, 'demo'),
        U.button('Restore all links and nodes', function () {
          ws.sim.broken.clear(); ws.sim.nodes.forEach(function (n) { n.enabled = true; }); ws.sim.emit('change'); ws.log.add('All links and nodes restored (positions kept).', 'ok');
        }, 'demo')
      ]), { first: true });

      S.protoBody = U.el('div', { class: 'btn-col' });
      ws.addPanel('Protocol behaviour', S.protoBody, { first: true });

      S.tableSel = U.el('select', { class: 'sel' });
      S.tableSel.addEventListener('change', renderTable);
      S.tableBody = U.el('div');
      ws.addPanel('Routing table', U.el('div', null, [U.el('div', { class: 'sd-row', style: { gridTemplateColumns: '70px 1fr', marginBottom: '8px' } }, [U.el('label', { text: 'Node' }), S.tableSel]), S.tableBody]), { where: 'below' });
      S.metricsBody = U.el('div');
      ws.addPanel('Delivery metrics', S.metricsBody, { where: 'below' });
      S.resultsBody = U.el('div', { style: { overflowX: 'auto' } });
      ctx.extra.appendChild(U.el('section', null, [U.el('h3', { class: 'section-title', text: 'Recovery comparison' }),
        U.el('p', { class: 'section-sub', text: 'A suggested experiment: break UAV 2 \u2194 UAV 3, then send UAV 1 \u2192 UAV 3 with each protocol. OLSR first fails on a stale route, then recovers after about 6 s. AODV sends an RERR and rediscovers. Static drops packets until reconfigured. Hybrid queries beyond its zone.' }),
        U.el('div', { class: 'panel' }, S.resultsBody)]));
      renderResults();
      refreshTableNodes();
      ws.sim.on('change', function () { if (S && S.tableSel.options.length !== ws.sim.nodes.length) refreshTableNodes(); });
      setProtocol(techId);
      ws.every(1000, function () { if (S && S.model && S.model.id === 'aodv') renderTable(); });
      return ws;
    },
    switchTech: function (id) { if (S) { S.ws.log.add('Switched routing protocol to ' + CTORS[id].toUpperCase() + '. Same network, same positions.', 'ctl'); setProtocol(id); } },
    leave: function () { if (S && S.model) S.model.stop(); S = null; }
  });
})();
