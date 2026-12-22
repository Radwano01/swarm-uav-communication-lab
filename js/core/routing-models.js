/* Educational routing models. These are deliberately simplified models of the IDEAS behind
 * OLSR, AODV, static and hybrid (zone) routing. They are NOT protocol implementations:
 * timers, message formats, sequence-number rules and many details are simplified. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util, G = Lab.graph;
  var PROC_MS = 5; // assumed per-hop processing time used in simulated delay figures

  /** Animated flooding. Each transmitting node sends one broadcast (counted once) that reaches all
   * its current neighbours. `relay(node, from)` decides whether a node re-broadcasts. */
  Lab.flood = async function (ws, src, o) {
    o = o || {};
    var sim = ws.sim, view = ws.view, received = new Set([src]), parent = new Map(), level = new Map([[src, 0]]);
    var frontier = [src], tx = 0, transmitters = [];
    while (frontier.length && !view.destroyed) {
      var senders = frontier.filter(function (f) { return f === src || !o.relay || o.relay(f, parent.get(f)); });
      var edges = [];
      senders.forEach(function (f) {
        tx += 1; transmitters.push(f);
        view.pulse(f, o.color, 70, 700);
        sim.neighbors(f).forEach(function (n) { if (n !== parent.get(f)) edges.push([f, n]); });
      });
      if (o.onWave) o.onWave(senders);
      if (!edges.length) break;
      var res = await view.transmitMany(edges, { color: o.color, label: o.label, radius: 5, loss: o.loss !== false });
      var next = [];
      edges.forEach(function (e, i) {
        if (res[i].delivered && !received.has(e[1])) {
          received.add(e[1]); parent.set(e[1], e[0]); level.set(e[1], level.get(e[0]) + 1); next.push(e[1]);
        }
      });
      if (o.stopAt && received.has(o.stopAt)) break;
      frontier = next;
    }
    return { received: received, parent: parent, level: level, tx: tx, transmitters: transmitters };
  };

  function pathFromParents(parent, src, dst) {
    var p = [dst];
    while (p[0] !== src) { var q = parent.get(p[0]); if (q === undefined) return null; p.unshift(q); }
    return p;
  }

  function hopDelay(sim) { return sim.latency + PROC_MS; }

  /* ---------------- OLSR (proactive) ---------------- */
  function OLSR(ws) {
    this.ws = ws; this.sim = ws.sim;
    this.HELLO = 2000; this.HOLD = 6000;
    this.lastSeen = new Map(); this.ctrl = 0; this.showHello = true;
    this.converge();
  }
  OLSR.prototype = {
    id: 'olsr', name: 'OLSR',
    converge: function () { var now = performance.now(), self = this; this.sim.activeLinks().forEach(function (l) { self.lastSeen.set(l.key, now); }); this.rebuild(); },
    start: function () {
      var self = this;
      this.timer = setInterval(function () { self.tick(); }, this.HELLO);
      this.ws.timers.push(this.timer);
      this.ws.log.add('OLSR started: HELLO every 2 s, neighbour hold time 6 s (RFC 3626 defaults). Routes are maintained continuously.', 'ctl');
    },
    stop: function () { clearInterval(this.timer); },
    tick: function () {
      var now = performance.now(), self = this, sim = this.sim;
      var before = this.knownKeys ? new Set(this.knownKeys) : new Set();
      sim.activeLinks().forEach(function (l) { self.lastSeen.set(l.key, now); });
      var hellos = sim.nodes.filter(function (n) { return n.enabled; });
      if (this.showHello) hellos.forEach(function (n) { self.ws.view.pulse(n.id, '#22d3ee', 48, 800); });
      this.rebuild();
      // control traffic: one HELLO per active node per tick (exact in this model);
      // TC: approximated as one flood per MPR-selected node every 5 s, relayed by all MPRs.
      this.ctrl += hellos.length;
      this.ticks = (this.ticks || 0) + 1;
      if (this.ticks % 5 === 0) { // 5 ticks x 2 s = 10 s = two TC intervals
        var originators = new Set(), relays = new Set();
        this.mpr.forEach(function (set) { set.forEach(function (m) { originators.add(m); relays.add(m); }); });
        this.ctrl += 2 * originators.size * (1 + relays.size);
      }
      var after = new Set(this.knownKeys);
      before.forEach(function (k) { if (!after.has(k)) self.ws.log.add('OLSR: link ' + k.replace('|', ' \u2194 ') + ' expired (no HELLO for 6 s). Routes recalculated.', 'ctl'); });
      after.forEach(function (k) { if (!before.has(k)) self.ws.log.add('OLSR: new symmetric link ' + k.replace('|', ' \u2194 ') + ' detected through HELLO. Routes recalculated.', 'ctl'); });
      if (this.onUpdate) this.onUpdate();
    },
    rebuild: function () {
      var now = performance.now(), self = this, sim = this.sim;
      this.knownKeys = [];
      this.lastSeen.forEach(function (t, k) {
        var ids = k.split('|');
        if (!sim.get(ids[0]) || !sim.get(ids[1])) { self.lastSeen.delete(k); return; }
        if (now - t <= self.HOLD) self.knownKeys.push(k);
      });
      this.known = G.adjacency(sim.ids(), this.knownKeys.map(function (k) { return k.split('|'); }));
      this.mpr = new Map();
      sim.ids().forEach(function (id) { self.mpr.set(id, self.selectMPR(id)); });
    },
    selectMPR: function (u) {
      var adj = this.known, N1 = Array.from(adj.get(u) || []).sort(G.idCompare), N1s = new Set(N1), N2 = new Set();
      N1.forEach(function (n) { adj.get(n).forEach(function (x) { if (x !== u && !N1s.has(x)) N2.add(x); }); });
      var mpr = new Set(), covered = new Set();
      N2.forEach(function (x) {
        var cov = N1.filter(function (n) { return adj.get(n).has(x); });
        if (cov.length === 1) mpr.add(cov[0]);
      });
      mpr.forEach(function (m) { adj.get(m).forEach(function (x) { if (N2.has(x)) covered.add(x); }); });
      while (covered.size < N2.size) {
        var best = null, bestGain = 0;
        N1.forEach(function (n) {
          if (mpr.has(n)) return;
          var g = 0; adj.get(n).forEach(function (x) { if (N2.has(x) && !covered.has(x)) g += 1; });
          if (g > bestGain) { best = n; bestGain = g; }
        });
        if (!best) break;
        mpr.add(best);
        adj.get(best).forEach(function (x) { if (N2.has(x)) covered.add(x); });
      }
      return mpr;
    },
    knownPath: function (s, d) { return G.shortestPath(this.known, s, d); },
    table: function (u) {
      var self = this, sim = this.sim, rows = [];
      sim.nodes.forEach(function (n) {
        if (n.id === u) return;
        var p = self.knownPath(u, n.id);
        if (!p) { rows.push([n.label, '\u2014', '\u2014', { text: 'no route', cls: 'bad' }]); return; }
        var stale = p.some(function (x, i) { return i > 0 && !sim.isUp(p[i - 1], x); });
        rows.push([n.label, sim.label(p[1]), String(p.length - 1), stale ? { text: 'stale (link down, not yet detected)', cls: 'warn' } : { text: 'valid', cls: 'ok' }]);
      });
      var nb = Array.from(this.known.get(u) || []), mpr = Array.from(this.mpr.get(u) || []);
      var two = new Set(); nb.forEach(function (n) { self.known.get(n).forEach(function (x) { if (x !== u && nb.indexOf(x) < 0) two.add(x); }); });
      return { cols: ['Destination', 'Next hop', 'Hops', 'Status'], rows: rows,
        notes: ['1-hop neighbours: ' + (nb.map(sim.label.bind(sim)).join(', ') || 'none'),
          '2-hop neighbours: ' + (Array.from(two).map(sim.label.bind(sim)).join(', ') || 'none'),
          'MPR set chosen by ' + sim.label(u) + ': ' + (mpr.map(sim.label.bind(sim)).join(', ') || 'none needed')] };
    },
    marks: function (u) { var m = {}; if (u && this.mpr.get(u)) this.mpr.get(u).forEach(function (id) { m[id] = { color: '#a178ff', tag: 'MPR' }; }); return m; },
    send: async function (src, dst) {
      var sim = this.sim, ws = this.ws, L = sim.label.bind(sim);
      var planned = this.knownPath(src, dst);
      var r = { protocol: 'OLSR', discoveryMs: 0, ctrl: 0 };
      if (!planned) { ws.log.add('OLSR: ' + L(src) + ' has no route to ' + L(dst) + ' in its routing table.', 'bad'); return Object.assign(r, { delivered: false, reason: 'No route in table (destination not reachable in known topology).' }); }
      ws.view.setHighlight(planned, '#4f8cff');
      ws.log.add('OLSR: route already in table, sending immediately: ' + planned.map(L).join(' \u2192 '), 'info');
      var cur = src, path = [src];
      for (var ttl = 0; ttl < 16 && cur !== dst; ttl++) {
        var p = this.knownPath(cur, dst);
        if (!p) return Object.assign(r, { delivered: false, path: path, reason: L(cur) + ' has no route onwards.' });
        var res = await ws.view.animatePacket([cur, p[1]], { label: 'DATA', color: '#4f8cff' });
        if (!res.delivered) {
          var why = res.reason === 'loss' ? 'Packet lost on ' + L(cur) + ' \u2192 ' + L(p[1]) + ' (random loss).' :
            'Stale route: ' + L(cur) + ' still lists ' + L(p[1]) + ' as next hop, but that link is down. OLSR will notice within the 6 s hold time and re-route.';
          return Object.assign(r, { delivered: false, path: path, reason: why });
        }
        cur = p[1]; path.push(cur);
      }
      return Object.assign(r, { delivered: cur === dst, path: path, hops: path.length - 1 });
    },
    tcFlood: async function (origin) {
      var self = this, sim = this.sim, ws = this.ws;
      ws.log.add('OLSR: ' + sim.label(origin) + ' floods a TC message. Only MPRs of the sender re-broadcast it.', 'ctl');
      var f = await Lab.flood(ws, origin, { color: '#a178ff', label: 'TC', loss: false, relay: function (n, from) { return self.mpr.get(from) && self.mpr.get(from).has(n); } });
      var reachable = G.bfs(sim.adjacency(), origin).dist.size;
      ws.log.add('TC reached ' + f.received.size + ' nodes with ' + f.tx + ' transmissions. Classic flooding (every node re-broadcasts) would use ' + reachable + '.', 'ok');
      this.ctrl += f.tx;
      return f;
    }
  };

  /* ---------------- AODV (reactive) ---------------- */
  function AODV(ws) { this.ws = ws; this.sim = ws.sim; this.routes = new Map(); this.ctrl = 0; this.LIFETIME = 10000; this.autoRetry = true; this.seq = {}; }
  AODV.prototype = {
    id: 'aodv', name: 'AODV',
    start: function () { this.ws.log.add('AODV active: no routes yet. A route is discovered only when a packet needs one. Idle network = no routing traffic.', 'ctl'); },
    stop: function () {},
    entry: function (u, d) { var t = this.routes.get(u); var e = t && t.get(d); return e && e.expires > performance.now() ? e : null; },
    install: function (u, d, next, hops) {
      if (!this.routes.has(u)) this.routes.set(u, new Map());
      this.seq[d] = (this.seq[d] || 0);
      this.routes.get(u).set(d, { next: next, hops: hops, seq: this.seq[d], expires: performance.now() + this.LIFETIME });
    },
    invalidate: function (d) { this.routes.forEach(function (t) { t.delete(d); }); },
    table: function (u) {
      var sim = this.sim, t = this.routes.get(u), rows = [], now = performance.now();
      if (t) t.forEach(function (e, d) {
        if (!sim.get(d)) return;
        var left = Math.max(0, (e.expires - now) / 1000);
        rows.push([sim.label(d), sim.get(e.next) ? sim.label(e.next) : e.next, String(e.hops), String(e.seq), left > 0 ? { text: left.toFixed(0) + ' s', cls: 'ok' } : { text: 'expired', cls: 'bad' }]);
      });
      return { cols: ['Destination', 'Next hop', 'Hops', 'Dest seq', 'Lifetime'], rows: rows, empty: 'No routes. AODV only creates routes when traffic needs them.',
        notes: ['Route lifetime simplified to 10 s so you can watch routes expire.'] };
    },
    marks: function () { return {}; },
    discover: async function (src, dst) {
      var sim = this.sim, ws = this.ws, L = sim.label.bind(sim);
      this.seq[src] = (this.seq[src] || 0) + 1;
      ws.log.add('AODV: ' + L(src) + ' has no valid route to ' + L(dst) + '. Broadcasting RREQ.', 'ctl');
      var f = await Lab.flood(ws, src, { color: '#fbbf24', label: 'RREQ', relay: function (n) { return n !== dst; } });
      this.ctrl += f.tx;
      if (!f.received.has(dst)) {
        ws.log.add('AODV: RREQ did not reach ' + L(dst) + '. Route discovery failed. The real protocol retries with an expanding ring, then reports the destination unreachable.', 'bad');
        return { ok: false, tx: f.tx, reason: 'Route discovery failed: no chain of links to ' + L(dst) + '.' };
      }
      var rev = pathFromParents(f.parent, src, dst).reverse();
      ws.log.add('AODV: RREQ reached ' + L(dst) + ' (reverse path recorded). ' + L(dst) + ' unicasts RREP back: ' + rev.map(L).join(' \u2192 '), 'ctl');
      this.seq[dst] = (this.seq[dst] || 0) + 1;
      var rr = await ws.view.animatePacket(rev, { label: 'RREP', color: '#a178ff' });
      this.ctrl += rr.hops || 0;
      var hops = rev.length - 1, delay = 2 * hops * hopDelay(sim);
      if (!rr.delivered) {
        ws.log.add('AODV: RREP lost or link broke on the way back. Source would time out and retry the RREQ.', 'bad');
        return { ok: false, tx: f.tx + (rr.hops || 0), reason: 'RREP did not reach the source.', discoveryMs: delay };
      }
      var fwd = rev.slice().reverse(), self = this;
      fwd.forEach(function (u, i) {
        if (i < fwd.length - 1) self.install(u, dst, fwd[i + 1], fwd.length - 1 - i);
        if (i > 0) self.install(u, src, fwd[i - 1], i);
      });
      ws.log.add('AODV: route installed. Simulated discovery delay \u2248 ' + delay + ' ms (RREQ ' + hops + ' hops + RREP ' + hops + ' hops \u00d7 ' + hopDelay(sim) + ' ms).', 'ok');
      return { ok: true, tx: f.tx + hops, discoveryMs: delay, path: fwd };
    },
    send: async function (src, dst, retried) {
      var sim = this.sim, ws = this.ws, L = sim.label.bind(sim), r = { protocol: 'AODV', discoveryMs: 0, ctrl: 0 };
      if (!this.entry(src, dst)) {
        var d = await this.discover(src, dst);
        r.ctrl += d.tx; r.discoveryMs = d.discoveryMs || 0;
        if (!d.ok) return Object.assign(r, { delivered: false, reason: d.reason });
      } else ws.log.add('AODV: valid cached route at ' + L(src) + ', no discovery needed.', 'info');
      var cur = src, path = [src];
      while (cur !== dst && path.length < 16) {
        var e = this.entry(cur, dst);
        if (!e) return Object.assign(r, { delivered: false, path: path, reason: L(cur) + ' has no route entry (expired).' });
        ws.view.setHighlight(path.concat([e.next]), '#4f8cff');
        var res = await ws.view.animatePacket([cur, e.next], { label: 'DATA', color: '#4f8cff' });
        if (!res.delivered) {
          if (res.reason === 'loss') return Object.assign(r, { delivered: false, path: path, reason: 'Packet lost on ' + L(cur) + ' \u2192 ' + L(e.next) + ' (random loss).' });
          ws.log.add('AODV: ' + L(cur) + ' detects broken link to ' + L(e.next) + '. Sending RERR upstream.', 'warn');
          this.invalidate(dst);
          if (path.length > 1) { var er = await ws.view.animatePacket(path.slice().reverse(), { label: 'RERR', color: '#f87171', loss: false }); r.ctrl += er.hops || 0; this.ctrl += er.hops || 0; }
          if (this.autoRetry && !retried) {
            ws.log.add('AODV: ' + L(src) + ' re-initiates route discovery.', 'ctl');
            var again = await this.send(src, dst, true);
            again.ctrl += r.ctrl; again.discoveryMs += r.discoveryMs; again.note = 'Recovered after RERR + new discovery';
            return again;
          }
          return Object.assign(r, { delivered: false, path: path, reason: 'Route broken. RERR sent; the next packet triggers a new discovery.' });
        }
        // using a route refreshes its lifetime
        this.install(cur, dst, e.next, e.hops);
        cur = e.next; path.push(cur);
      }
      return Object.assign(r, { delivered: cur === dst, path: path, hops: path.length - 1 });
    }
  };

  /* ---------------- Static routing ---------------- */
  function Static(ws) { this.ws = ws; this.sim = ws.sim; this.ctrl = 0; this.configure(true); }
  Static.prototype = {
    id: 'static', name: 'Static',
    configure: function (initial) {
      var sim = this.sim, self = this, adj = sim.adjacency();
      if (initial) {
        // routes are written once by an "administrator" for the initial (as-designed) topology
        var design = new Lab.NetworkSim(sim.cfg), extra = sim.activeLinks().map(function (l) { return [l.a, l.b]; })
          .filter(function (e) { return !design.get(e[0]) || !design.get(e[1]); });
        adj = G.adjacency(sim.ids(), design.activeLinks().map(function (l) { return [l.a, l.b]; }).concat(extra));
      }
      this.tables = new Map();
      sim.ids().forEach(function (u) {
        var t = new Map();
        sim.ids().forEach(function (d) { if (d === u) return; var p = G.shortestPath(adj, u, d); if (p) t.set(d, p[1]); });
        self.tables.set(u, t);
      });
      if (!initial) this.ws.log.add('Administrator re-configured all static routes from the current topology.', 'ctl');
    },
    start: function () { this.ws.log.add('Static routing: routes were configured by hand (computed once from the initial topology) and never change on their own.', 'ctl'); },
    stop: function () {},
    table: function (u) {
      var sim = this.sim, self = this, t = this.tables.get(u) || new Map(), rows = [];
      sim.nodes.forEach(function (n) {
        if (n.id === u) return;
        var nh = t.get(n.id);
        var sel = U.select([{ value: '', label: '\u2014 none' }].concat(sim.nodes.filter(function (m) { return m.id !== u; }).map(function (m) { return { value: m.id, label: m.label }; })), nh || '', function (v) {
          if (!self.tables.has(u)) self.tables.set(u, new Map());
          if (v) self.tables.get(u).set(n.id, v); else self.tables.get(u).delete(n.id);
          self.ws.log.add('Admin set route on ' + sim.label(u) + ': to ' + n.label + ' via ' + (v ? sim.label(v) : 'none') + '.', 'ctl');
        });
        sel.className = '';
        var ok = nh && sim.get(nh) && sim.isUp(u, nh);
        rows.push([n.label, sel, nh ? (ok ? { text: 'next hop reachable', cls: 'ok' } : { text: 'next hop unreachable', cls: 'bad' }) : { text: 'no route', cls: 'warn' }]);
      });
      return { cols: ['Destination', 'Next hop (editable)', 'Link check'], rows: rows, notes: ['Change a next hop to see how manual mistakes create loops or black holes.'] };
    },
    marks: function () { return {}; },
    send: async function (src, dst) {
      var sim = this.sim, ws = this.ws, L = sim.label.bind(sim), r = { protocol: 'Static', discoveryMs: 0, ctrl: 0 };
      var cur = src, path = [src];
      for (var ttl = 16; cur !== dst; ttl--) {
        if (ttl === 0) return Object.assign(r, { delivered: false, path: path, reason: 'TTL expired: the configured routes form a loop.' });
        var t = this.tables.get(cur), nh = t && t.get(dst);
        if (!nh || !sim.get(nh)) return Object.assign(r, { delivered: false, path: path, reason: 'No static route on ' + L(cur) + ' to ' + L(dst) + '.' });
        ws.view.setHighlight(path.concat([nh]), '#4f8cff');
        var res = await ws.view.animatePacket([cur, nh], { label: 'DATA', color: '#4f8cff' });
        if (!res.delivered) {
          return Object.assign(r, { delivered: false, path: path, reason: res.reason === 'loss' ? 'Packet lost (random loss).' :
            'Configured next hop ' + L(nh) + ' is unreachable from ' + L(cur) + '. No alternative route is configured, so the packet is dropped, even if another path exists.' });
        }
        cur = nh; path.push(cur);
      }
      return Object.assign(r, { delivered: true, path: path, hops: path.length - 1 });
    }
  };

  /* ---------------- Hybrid (zone-based, conceptual) ---------------- */
  function Hybrid(ws) { this.ws = ws; this.sim = ws.sim; this.ctrl = 0; this.R = 1; }
  Hybrid.prototype = {
    id: 'hybrid', name: 'Hybrid',
    start: function () { this.ws.log.add('Hybrid (zone) routing: proactive inside a zone of radius ' + this.R + ' hop(s), reactive search outside it. A conceptual model inspired by ZRP.', 'ctl'); },
    stop: function () {},
    zone: function (u) { return G.withinHops(this.sim.adjacency(), u, this.R); },
    table: function (u) {
      var sim = this.sim, adj = sim.adjacency(), b = G.bfs(adj, u), rows = [], self = this;
      sim.nodes.forEach(function (n) {
        if (n.id === u) return;
        var h = b.dist.get(n.id);
        if (h !== undefined && h <= self.R) { var p = G.shortestPath(adj, u, n.id); rows.push([n.label, sim.label(p[1]), String(h), { text: 'in zone: proactive', cls: 'ok' }]); }
        else rows.push([n.label, '\u2014', '\u2014', { text: 'outside zone: discover on demand', cls: 'warn' }]);
      });
      return { cols: ['Destination', 'Next hop', 'Hops', 'How it is found'], rows: rows, notes: ['Zone of ' + sim.label(u) + ' = nodes within ' + this.R + ' hop(s), shaded purple.'] };
    },
    marks: function (u) { var m = {}, self = this; if (u) this.zone(u).forEach(function (id) { if (id !== u) m[id] = { color: '#a178ff', tag: 'zone' }; }); return m; },
    send: async function (src, dst) {
      var sim = this.sim, ws = this.ws, L = sim.label.bind(sim), adj = sim.adjacency(), R = this.R, r = { protocol: 'Hybrid (R=' + R + ')', discoveryMs: 0, ctrl: 0 };
      var dSrc = G.bfs(adj, src).dist, path;
      if (dSrc.has(dst) && dSrc.get(dst) <= R) {
        path = G.shortestPath(adj, src, dst);
        ws.log.add('Hybrid: ' + L(dst) + ' is inside ' + L(src) + '\u2019s zone, so the proactive route is used immediately.', 'ctl');
      } else {
        ws.log.add('Hybrid: ' + L(dst) + ' is outside the zone. Bordercasting a route query to peripheral nodes (exactly ' + R + ' hop(s) away).', 'ctl');
        var routeTo = new Map([[src, [src]]]), covered = new Set(G.withinHops(adj, src, R)), frontier = [src], found = null, tx = 0, levels = 0;
        while (frontier.length && !found) {
          var next = [], jobs = [];
          frontier.forEach(function (q) {
            var dq = G.bfs(adj, q).dist;
            dq.forEach(function (h, p) {
              if (h !== R || routeTo.has(p)) return;
              var seg = G.shortestPath(adj, q, p);
              routeTo.set(p, routeTo.get(q).concat(seg.slice(1)));
              tx += seg.length - 1;
              jobs.push(ws.view.animatePacket(seg, { label: 'QRY', color: '#fbbf24', radius: 5, showForward: false }));
              next.push(p);
            });
          });
          levels += R;
          await Promise.all(jobs);
          for (var i = 0; i < next.length && !found; i++) {
            var p = next[i], dp = G.bfs(adj, p).dist;
            if (dp.has(dst) && dp.get(dst) <= R) found = p;
          }
          next.forEach(function (p) { G.withinHops(adj, p, R).forEach(function (x) { covered.add(x); }); });
          frontier = next.filter(function (p) { return !found; });
          if (!found && next.length === 0) break;
        }
        this.ctrl += tx; r.ctrl += tx;
        if (!found) return Object.assign(r, { delivered: false, reason: 'Route query found no zone containing ' + L(dst) + '.' });
        path = routeTo.get(found).concat(G.shortestPath(adj, found, dst).slice(1));
        // remove loops
        var clean = []; path.forEach(function (x) { var k = clean.indexOf(x); if (k >= 0) clean = clean.slice(0, k); clean.push(x); });
        path = clean;
        ws.log.add('Hybrid: ' + L(found) + '\u2019s zone contains ' + L(dst) + '. Reply returns to ' + L(src) + '. Route: ' + path.map(L).join(' \u2192 '), 'ctl');
        var rep = await ws.view.animatePacket(path.slice().reverse(), { label: 'REP', color: '#a178ff', loss: false });
        r.ctrl += rep.hops || 0; this.ctrl += rep.hops || 0;
        r.discoveryMs = (levels + path.length - 1) * hopDelay(sim);
        var flood = G.bfs(adj, src).dist.size;
        ws.log.add('Query used ' + tx + ' control transmissions. A full network flood would need about ' + flood + ' broadcasts in this network.', 'info');
      }
      ws.view.setHighlight(path, '#4f8cff');
      var res = await ws.view.animatePacket(path, { label: 'DATA', color: '#4f8cff' });
      return Object.assign(r, { delivered: res.delivered, path: path.slice(0, (res.hops || 0) + 1), hops: path.length - 1,
        reason: res.delivered ? '' : res.reason === 'loss' ? 'Packet lost (random loss).' : 'A link on the route broke during delivery.' });
    }
  };

  Lab.routing = { OLSR: OLSR, AODV: AODV, Static: Static, Hybrid: Hybrid, PROC_MS: PROC_MS };
})();
