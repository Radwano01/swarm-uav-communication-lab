/* NetworkSim: the state of a simulated UAV network.
 * Positions are in simulation units (metres in a simulated world), never pixels.
 * Whether two nodes have a direct link depends on:
 *   - the logical model (allowPair: e.g. a Star only permits GCS <-> UAV links),
 *   - both nodes being enabled,
 *   - link mode: 'auto' = in configured range and not broken by the user,
 *                'manual' = the user has connected the pair. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;

  function NetworkSim(cfg) {
    this.cfg = cfg;
    this.listeners = {};
    this.reset(true);
  }

  NetworkSim.prototype = {
    reset: function (silent) {
      var c = this.cfg;
      this.world = Object.assign({ w: 1000, h: 600, unit: 'm' }, c.world || {});
      this.nodes = U.deepCopy(c.nodes).map(function (n) {
        return Object.assign({ enabled: true, type: n.id === 'GCS' ? 'gcs' : 'uav', label: n.id === 'GCS' ? 'GCS' : n.id.replace('UAV', 'UAV ') }, n);
      });
      this.range = c.range || 300;
      this.linkMode = c.linkMode || 'auto';
      this.multihop = c.multihop !== false;
      this.loss = c.loss || 0;
      this.latency = c.latency || 20;
      this.broken = new Set();      // auto mode: pairs broken by the user
      this.manual = new Set();      // manual mode: pairs connected by the user
      var self = this;
      (c.manualLinks || []).forEach(function (p) { self.manual.add(U.pairKey(p[0], p[1])); });
      if (!silent) this.emit('reset');
      this.emit('change');
    },

    on: function (evt, fn) { (this.listeners[evt] = this.listeners[evt] || []).push(fn); },
    emit: function (evt, data) { (this.listeners[evt] || []).forEach(function (fn) { fn(data); }); },

    get: function (id) { return this.nodes.find(function (n) { return n.id === id; }); },
    ids: function () { return this.nodes.map(function (n) { return n.id; }); },
    uavs: function () { return this.nodes.filter(function (n) { return n.type === 'uav'; }); },
    label: function (id) { var n = this.get(id); return n ? n.label : id; },

    addUav: function (x, y) {
      var max = 0;
      this.nodes.forEach(function (n) { var m = /^UAV(\d+)$/.exec(n.id); if (m) max = Math.max(max, +m[1]); });
      var id = 'UAV' + (max + 1);
      var node = { id: id, type: 'uav', label: 'UAV ' + (max + 1), enabled: true,
        x: x !== undefined ? x : this.world.w * (0.3 + Math.random() * 0.4),
        y: y !== undefined ? y : this.world.h * (0.3 + Math.random() * 0.4) };
      if (this.cfg.decorateNew) this.cfg.decorateNew(node, this);
      this.nodes.push(node);
      this.emit('change');
      return id;
    },

    removeNode: function (id) {
      var n = this.get(id);
      if (!n || n.type === 'gcs') return false;
      this.nodes = this.nodes.filter(function (m) { return m.id !== id; });
      var drop = function (set) { Array.from(set).forEach(function (k) { if (k.split('|').indexOf(id) >= 0) set.delete(k); }); };
      drop(this.broken); drop(this.manual);
      this.emit('change');
      return true;
    },

    moveNode: function (id, x, y) {
      var n = this.get(id);
      if (!n) return;
      n.x = U.clamp(x, 0, this.world.w);
      n.y = U.clamp(y, 0, this.world.h);
      this.emit('change');
    },

    setEnabled: function (id, on) {
      var n = this.get(id);
      if (!n) return;
      n.enabled = !!on;
      this.emit('change');
    },

    setRange: function (r) { this.range = r; this.emit('change'); },
    setLoss: function (p) { this.loss = p; this.emit('change'); },
    setLatency: function (ms) { this.latency = ms; this.emit('change'); },
    setMultihop: function (on) { this.multihop = !!on; this.emit('change'); },

    setLinkMode: function (mode) {
      if (mode === this.linkMode) return;
      var self = this;
      if (mode === 'manual') {
        // start manual mode from what is currently connected, so nothing jumps
        this.manual = new Set(this.activeLinks().map(function (l) { return l.key; }));
      } else {
        this.broken = new Set();
      }
      this.linkMode = mode;
      self.emit('change');
    },

    allowed: function (a, b) {
      if (a.id === b.id) return false;
      return this.cfg.allowPair ? !!this.cfg.allowPair(a, b, this) : true;
    },

    /** Full description of the direct link between two nodes. */
    linkState: function (aId, bId) {
      var a = this.get(aId), b = this.get(bId), key = U.pairKey(aId, bId);
      var d = U.dist(a, b);
      var s = { key: key, a: aId, b: bId, dist: d, allowed: this.allowed(a, b), inRange: d <= this.range,
        broken: false, up: false, reason: '' };
      var enabled = a.enabled && b.enabled;
      if (this.linkMode === 'auto') {
        s.broken = this.broken.has(key);
        s.up = s.allowed && enabled && s.inRange && !s.broken;
        s.reason = !s.allowed ? 'not part of this model' : !enabled ? 'node disabled' : s.broken ? 'disconnected by user' : !s.inRange ? 'out of range' : 'connected';
      } else {
        s.broken = !this.manual.has(key);
        s.up = s.allowed && enabled && !s.broken;
        s.reason = !s.allowed ? 'not part of this model' : !enabled ? 'node disabled' : s.broken ? 'not connected (manual mode)' : 'connected';
      }
      return s;
    },

    /** Every pair that the model permits (candidate links). */
    candidates: function () {
      var out = [], n = this.nodes;
      for (var i = 0; i < n.length; i++)
        for (var j = i + 1; j < n.length; j++)
          if (this.allowed(n[i], n[j])) out.push(this.linkState(n[i].id, n[j].id));
      return out;
    },

    activeLinks: function () { return this.candidates().filter(function (l) { return l.up; }); },

    isUp: function (a, b) { return !!this.get(a) && !!this.get(b) && this.linkState(a, b).up; },

    /** Toggle a link: breaks / restores in auto mode, connects / disconnects in manual mode. */
    toggleLink: function (a, b) {
      var key = U.pairKey(a, b);
      var set = this.linkMode === 'auto' ? this.broken : this.manual;
      if (set.has(key)) set.delete(key); else set.add(key);
      this.emit('change');
      return this.linkState(a, b);
    },

    adjacency: function () {
      return Lab.graph.adjacency(this.ids(), this.activeLinks().map(function (l) { return [l.a, l.b]; }));
    },

    neighbors: function (id) { var adj = this.adjacency(); return adj.has(id) ? Array.from(adj.get(id)).sort(Lab.graph.idCompare) : []; },

    /** Route by hop count. Without multi-hop forwarding only a direct link counts. */
    route: function (src, dst) {
      var s = this.get(src), d = this.get(dst);
      if (!s || !d || !s.enabled || !d.enabled) return null;
      if (!this.multihop) return this.isUp(src, dst) ? [src, dst] : null;
      return Lab.graph.shortestPath(this.adjacency(), src, dst);
    },

    /** Random packet-loss decision for one hop. */
    hopLost: function () { return Math.random() * 100 < this.loss; },

    /** Communication status of a node used by status indicators. */
    status: function (id) {
      var n = this.get(id);
      if (!n.enabled) return { level: 'off', text: 'Disabled' };
      var nb = this.neighbors(id);
      if (!nb.length) return { level: 'bad', text: 'Isolated: no direct links' };
      var self = this, reach = this.nodes.filter(function (m) { return m.id !== id && self.route(id, m.id); });
      var total = this.nodes.filter(function (m) { return m.id !== id && m.enabled; }).length;
      if (reach.length === total) return { level: 'good', text: 'Can reach all ' + total + ' active nodes' };
      return { level: 'warn', text: 'Can reach ' + reach.length + ' of ' + total + ' active nodes' };
    }
  };

  Lab.NetworkSim = NetworkSim;
})();
