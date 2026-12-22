/* Workspace: a reusable interactive lab = NetworkSim + NetworkView + controls + status + event log.
 * Modules configure it and may add their own panels or replace the "send" behaviour. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;

  /* ---------- Event log ---------- */
  function EventLog(el) {
    this.el = el; this.t0 = performance.now();
    this.list = U.el('ol', { class: 'log-list' });
    var self = this;
    el.appendChild(U.el('div', { class: 'log-head' }, [U.el('span', { text: 'Event log' }), U.button('Clear', function () { self.clear(); }, 'btn-xs ghost')]));
    el.appendChild(this.list);
  }
  EventLog.prototype = {
    add: function (msg, kind) {
      var t = (performance.now() - this.t0) / 1000;
      var li = U.el('li', { class: 'log-' + (kind || 'info') }, [U.el('time', { text: t.toFixed(1) + 's' }), U.el('span', { text: msg })]);
      this.list.insertBefore(li, this.list.firstChild);
      while (this.list.children.length > 120) this.list.removeChild(this.list.lastChild);
    },
    clear: function () { U.clear(this.list); this.t0 = performance.now(); }
  };
  Lab.EventLog = EventLog;

  /* ---------- Panel helper ---------- */
  function panel(title, body, cls) {
    return U.el('section', { class: 'panel ' + (cls || '') }, [U.el('h4', { class: 'panel-title', text: title }), body]);
  }
  Lab.panel = panel;

  function Workspace(container, cfg) {
    var self = this;
    this.cfg = cfg = Object.assign({ controls: {}, send: true, matrix: true }, cfg);
    this.timers = [];
    this.sim = new Lab.NetworkSim(cfg.sim);
    Lab.activeWorkspace = this; // handy for debugging from the browser console
    this.root = U.el('div', { class: 'ws' });
    container.appendChild(this.root);

    // stage
    var stage = U.el('div', { class: 'ws-stage' });
    this.hint = U.el('div', { class: 'ws-hint', text: cfg.hint || 'Drag UAVs to move them \u2022 click a link to disconnect / restore it \u2022 click a node to select it' });
    this.badges = U.el('div', { class: 'ws-badges' });
    stage.appendChild(U.el('div', { class: 'ws-stage-head' }, [this.badges, this.hint]));
    this.canvas = U.el('div', { class: 'ws-canvas' });
    stage.appendChild(this.canvas);
    this.stats = U.el('div', { class: 'ws-stats' });
    stage.appendChild(this.stats);
    this.legend = U.el('div', { class: 'ws-legend', html:
      '<span><i class="lg up"></i>active link</span><span><i class="lg weak"></i>near range limit</span><span><i class="lg cut"></i>disconnected by you</span>' +
      '<span><i class="lg oor"></i>out of range / not linked</span><span><i class="dot good"></i>reaches all</span><span><i class="dot warn"></i>partial</span><span><i class="dot bad"></i>isolated</span><span><i class="dot off"></i>disabled</span>' });
    stage.appendChild(this.legend);
    this.below = U.el('div', { class: 'ws-below' });
    stage.appendChild(this.below);
    this.logEl = U.el('div', { class: 'ws-log' });
    stage.appendChild(this.logEl);
    this.root.appendChild(stage);
    this.log = new EventLog(this.logEl);

    // side
    this.side = U.el('aside', { class: 'ws-side' });
    this.root.appendChild(this.side);

    this.view = new Lab.NetworkView(this.canvas, this.sim, Object.assign({
      onSelect: function () { self.renderSelected(); },
      onLinkToggle: function (a, b, up) {
        self.log.add((up ? 'Link restored: ' : 'Link disconnected: ') + self.sim.label(a) + ' \u2194 ' + self.sim.label(b), up ? 'ok' : 'warn');
        if (cfg.onLinkToggle) cfg.onLinkToggle(a, b, up);
      }
    }, cfg.view || {}));

    this.buildControls();
    this.buildSelected();
    if (cfg.send) this.buildSend();
    if (cfg.matrix) this.buildMatrix();

    this.sim.on('change', function () { self.refresh(); });
    this.refresh();
    if (cfg.intro) this.log.add(cfg.intro, 'info');
  }

  Workspace.prototype = {
    addPanel: function (title, body, opts) {
      opts = opts || {};
      var p = panel(title, body, opts.cls);
      if (opts.where === 'below') this.below.appendChild(p);
      else if (opts.first) this.side.insertBefore(p, this.side.firstChild);
      else if (this.matrixPanel && opts.beforeMatrix !== false) this.side.insertBefore(p, this.matrixPanel);
      else this.side.appendChild(p);
      return p;
    },

    every: function (ms, fn) { var id = setInterval(fn, ms); this.timers.push(id); return id; },

    buildControls: function () {
      var self = this, sim = this.sim, c = this.cfg.controls, body = U.el('div', { class: 'ctl-grid' });
      var unit = sim.world.unit;
      if (c.linkMode !== false) {
        var seg = U.el('div', { class: 'seg' });
        ['auto', 'manual'].forEach(function (m) {
          var b = U.button(m === 'auto' ? 'Auto (distance)' : 'Manual links', function () {
            sim.setLinkMode(m);
            Array.from(seg.children).forEach(function (x) { x.classList.toggle('on', x === b); });
            self.log.add(m === 'auto' ? 'Link model: links computed from distance and the configured range.' : 'Link model: manual. Click faint lines to connect, active links to disconnect. Range is ignored.', 'info');
          }, sim.linkMode === m ? 'on' : '');
          seg.appendChild(b);
        });
        body.appendChild(U.el('div', { class: 'ctl-row' }, [U.el('span', { class: 'sl-label', text: 'Link model' }), seg]));
      }
      var r = c.range || { min: 50, max: 800, step: 10 };
      if (c.range !== false) {
        this.rangeSl = U.slider('Communication range', { min: r.min, max: r.max, step: r.step, value: sim.range, format: function (v) { return Lab.fmtDist(v, unit); } }, function (v) { sim.setRange(v); });
        body.appendChild(this.rangeSl.wrap);
      }
      if (c.loss !== false) {
        this.lossSl = U.slider('Packet loss per hop', { min: 0, max: 80, step: 1, value: sim.loss, format: function (v) { return v + ' %'; } }, function (v) { sim.setLoss(v); });
        body.appendChild(this.lossSl.wrap);
      }
      if (c.latency !== false) {
        this.latSl = U.slider('Latency per hop (simulated)', { min: 0, max: 1000, step: 10, value: sim.latency, format: function (v) { return v + ' ms'; } }, function (v) { sim.setLatency(v); });
        body.appendChild(this.latSl.wrap);
      }
      var tg = U.el('div', { class: 'ctl-toggles' });
      if (c.showRange !== false) tg.appendChild(U.toggle('Show range circles', this.view.opts.showRange, function (v) { self.view.opts.showRange = v; self.view.render(); }).wrap);
      if (c.multihop) {
        this.mhToggle = U.toggle(c.multihop.label || 'Multi-hop forwarding', sim.multihop, function (v) {
          sim.setMultihop(v);
          self.log.add(v ? (c.multihop.on || 'Multi-hop forwarding enabled: nodes relay packets for others.') : (c.multihop.off || 'Multi-hop forwarding disabled: only direct links can deliver.'), 'info');
        }, c.multihop.title);
        tg.appendChild(this.mhToggle.wrap);
      }
      body.appendChild(tg);
      var btns = U.el('div', { class: 'btn-row' });
      if (c.addRemove !== false) {
        btns.appendChild(U.button('+ Add UAV', function () { var id = sim.addUav(); self.log.add(sim.label(id) + ' added to the network.', 'ok'); self.refreshSelects(); }, 'sm'));
      }
      if (c.gcs !== false && sim.get('GCS')) {
        btns.appendChild(U.button('Toggle GCS', function () {
          var g = sim.get('GCS'); sim.setEnabled('GCS', !g.enabled);
          self.log.add('Ground Control Station ' + (g.enabled ? 'enabled' : 'disabled') + '.', g.enabled ? 'ok' : 'warn');
          if (self.cfg.onNodeToggle) self.cfg.onNodeToggle('GCS', g.enabled);
        }, 'sm'));
      }
      btns.appendChild(U.button('Reset network', function () { self.reset(); }, 'sm danger'));
      body.appendChild(btns);
      if (c.extra) c.extra(body, this);
      this.addPanel('Network controls', body);
    },

    reset: function () {
      this.sim.reset();
      if (this.rangeSl) this.rangeSl.set(this.sim.range);
      if (this.lossSl) this.lossSl.set(this.sim.loss);
      if (this.latSl) this.latSl.set(this.sim.latency);
      if (this.mhToggle) this.mhToggle.set(this.sim.multihop);
      this.view.selected = null;
      this.view.setRoles({});
      this.view.setHighlight(null);
      this.view.setMarks({});
      this.refreshSelects();
      this.renderSelected();
      this.log.add('Network reset to its initial configuration.', 'info');
      if (this.cfg.onReset) this.cfg.onReset(this);
    },

    buildSelected: function () {
      this.selBody = U.el('div', { class: 'sel-body' });
      this.addPanel('Selected node', this.selBody);
      this.renderSelected();
    },

    renderSelected: function () {
      var self = this, sim = this.sim, id = this.view.selected, b = U.clear(this.selBody);
      var n = id && sim.get(id);
      if (!n) { b.appendChild(U.el('p', { class: 'muted', text: 'Click a UAV or the GCS in the diagram to inspect and control it.' })); return; }
      var st = sim.status(id);
      b.appendChild(U.el('div', { class: 'sel-name' }, [U.el('i', { class: 'dot ' + st.level }), U.el('strong', { text: n.label }), U.el('span', { class: 'muted', text: ' \u2014 ' + st.text })]));
      var nb = sim.neighbors(id).map(function (x) { return sim.label(x); });
      b.appendChild(U.el('p', { class: 'small', text: 'Direct neighbours: ' + (nb.length ? nb.join(', ') : 'none') }));
      if (this.cfg.selectedInfo) { var extra = this.cfg.selectedInfo(n, this); if (extra) b.appendChild(extra); }
      var row = U.el('div', { class: 'btn-row' });
      row.appendChild(U.button(n.enabled ? 'Disable' : 'Enable', function () {
        sim.setEnabled(id, !n.enabled);
        self.log.add(n.label + (n.enabled ? ' enabled.' : ' disabled (powered off / failed).'), n.enabled ? 'ok' : 'warn');
        if (self.cfg.onNodeToggle) self.cfg.onNodeToggle(id, n.enabled);
        self.renderSelected();
      }, 'sm'));
      if (n.type === 'uav' && this.cfg.controls.addRemove !== false) row.appendChild(U.button('Remove', function () {
        sim.removeNode(id); self.log.add(n.label + ' removed from the network.', 'warn'); self.view.select(null); self.refreshSelects();
      }, 'sm danger'));
      if (this.srcSel) {
        row.appendChild(U.button('Set as source', function () { self.srcSel.value = id; self.updateRoles(); }, 'sm ghost'));
        row.appendChild(U.button('Set as destination', function () { self.dstSel.value = id; self.updateRoles(); }, 'sm ghost'));
      }
      b.appendChild(row);
    },

    buildSend: function () {
      var self = this, sim = this.sim, sc = this.cfg.sendConfig || {};
      this.srcSel = U.el('select', { class: 'sel' });
      this.dstSel = U.el('select', { class: 'sel' });
      this.srcSel.addEventListener('change', function () { self.updateRoles(); });
      this.dstSel.addEventListener('change', function () { self.updateRoles(); });
      this.sendBtn = U.button(sc.label || 'Send test message', function () { self.send(); }, 'primary');
      var body = U.el('div', { class: 'send-body' }, [
        U.el('div', { class: 'sd-row' }, [U.el('label', { text: 'From' }), this.srcSel]),
        U.el('div', { class: 'sd-row' }, [U.el('label', { text: 'To' }), this.dstSel]),
        this.sendBtn,
        this.result = U.el('div', { class: 'send-result muted', text: sc.help || 'Pick a source and destination, then send. The packet follows the current path.' })
      ]);
      this.addPanel(sc.title || 'Send test message', body);
      this.refreshSelects(sc.src, sc.dst);
    },

    refreshSelects: function (src, dst) {
      if (!this.srcSel) return;
      var sim = this.sim, s = src || this.srcSel.value, d = dst || this.dstSel.value;
      [this.srcSel, this.dstSel].forEach(function (sel) {
        U.clear(sel);
        sim.nodes.forEach(function (n) { sel.appendChild(U.el('option', { value: n.id, text: n.label })); });
      });
      var ids = sim.ids();
      this.srcSel.value = ids.indexOf(s) >= 0 ? s : ids[1] || ids[0];
      this.dstSel.value = ids.indexOf(d) >= 0 ? d : ids[ids.length - 1];
      this.updateRoles();
    },

    updateRoles: function () { this.view.setRoles({ src: this.srcSel.value, dst: this.dstSel.value }); },

    setResult: function (text, kind) {
      if (!this.result) return;
      this.result.className = 'send-result ' + (kind || '');
      this.result.textContent = text;
    },

    send: function () {
      var self = this, src = this.srcSel.value, dst = this.dstSel.value;
      if (src === dst) { this.setResult('Choose two different nodes.', 'warn'); return; }
      this.sendBtn.disabled = true;
      var p = this.cfg.onSend ? this.cfg.onSend(src, dst, this) : this.defaultSend(src, dst);
      Promise.resolve(p).then(function () { self.sendBtn.disabled = false; }, function (e) { self.sendBtn.disabled = false; console.error(e); });
    },

    defaultSend: function (src, dst) {
      var self = this, sim = this.sim, L = function (id) { return sim.label(id); };
      var path = sim.route(src, dst);
      if (!sim.get(src).enabled) { this.setResult(L(src) + ' is disabled and cannot transmit.', 'bad'); this.log.add('Send failed: ' + L(src) + ' is disabled.', 'bad'); return; }
      if (!path) {
        var why = !sim.get(dst).enabled ? L(dst) + ' is disabled.' : !sim.multihop ? 'No direct link, and this model does not forward through other nodes.' : 'No chain of active links connects them.';
        this.setResult('No path: ' + why, 'bad');
        this.log.add('No path ' + L(src) + ' \u2192 ' + L(dst) + '. ' + why, 'bad');
        return;
      }
      this.view.setHighlight(path);
      this.log.add('Sending ' + L(src) + ' \u2192 ' + L(dst) + ' via ' + path.map(L).join(' \u2192 ') + ' (' + (path.length - 1) + ' hop' + (path.length > 2 ? 's' : '') + ').', 'info');
      this.setResult('In flight\u2026', '');
      return this.view.animatePacket(path, {
        label: 'MSG',
        onHop: function (i, a, b) { if (i + 1 < path.length - 1) self.log.add(L(b) + ' forwards the packet.', 'info'); }
      }).then(function (r) {
        var hops = path.length - 1, delay = hops * sim.latency;
        if (r.delivered) {
          self.view.flash(dst, Lab.COLORS.good, 'delivered');
          self.setResult('Delivered in ' + hops + ' hop' + (hops > 1 ? 's' : '') + '. Simulated delay \u2248 ' + delay + ' ms (' + hops + ' \u00d7 ' + sim.latency + ' ms per hop).', 'good');
          self.log.add('Delivered to ' + L(dst) + '.', 'ok');
        } else {
          var m = r.reason === 'loss' ? 'Packet lost on hop ' + L(r.at) + ' \u2192 ' + L(r.to) + ' (random loss ' + sim.loss + ' %).' : 'Failed at ' + L(r.at) + ': the link disappeared.';
          self.setResult(m, 'bad');
          self.log.add(m, 'bad');
        }
        self.view.setHighlight(null);
        return r;
      });
    },

    buildMatrix: function () {
      this.matrixBody = U.el('div', { class: 'matrix-wrap' });
      this.matrixPanel = panel('Who can communicate?', this.matrixBody);
      this.side.appendChild(this.matrixPanel);
    },

    renderMatrix: function () {
      if (!this.matrixBody) return;
      var sim = this.sim, b = U.clear(this.matrixBody), t = U.el('table', { class: 'matrix' });
      var head = U.el('tr', null, [U.el('th')]);
      sim.nodes.forEach(function (n) { head.appendChild(U.el('th', { text: n.id === 'GCS' ? 'GCS' : n.id.replace('UAV', 'U') })); });
      t.appendChild(head);
      sim.nodes.forEach(function (a) {
        var tr = U.el('tr', null, [U.el('th', { text: a.id === 'GCS' ? 'GCS' : a.id.replace('UAV', 'U') })]);
        sim.nodes.forEach(function (b2) {
          if (a.id === b2.id) { tr.appendChild(U.el('td', { class: 'self', text: '\u2014' })); return; }
          var p = sim.route(a.id, b2.id);
          tr.appendChild(U.el('td', { class: p ? (p.length === 2 ? 'direct' : 'multi') : 'none', text: p ? String(p.length - 1) : '\u2715',
            title: p ? sim.label(a.id) + ' \u2192 ' + sim.label(b2.id) + ': ' + p.map(function (x) { return sim.label(x); }).join(' \u2192 ') : 'No path' }));
        });
        t.appendChild(tr);
      });
      b.appendChild(t);
      b.appendChild(U.el('p', { class: 'tiny muted', text: 'Numbers = hops on the shortest available path. \u2715 = no path. Hover a cell for the route.' }));
    },

    refresh: function () {
      var sim = this.sim, comps = Lab.graph.components(sim.adjacency()).filter(function (c) { return c.some(function (id) { return sim.get(id).enabled; }); });
      var active = sim.activeLinks().length;
      U.clear(this.stats);
      var stat = function (k, v, cls) { return U.el('div', { class: 'stat ' + (cls || '') }, [U.el('span', { text: k }), U.el('strong', { text: v })]); };
      this.stats.appendChild(stat('Active links', String(active)));
      this.stats.appendChild(stat('Network partitions', String(comps.length), comps.length > 1 ? 'warn' : 'good'));
      this.stats.appendChild(stat('Forwarding', sim.multihop ? 'multi-hop' : 'direct only'));
      this.stats.appendChild(stat('Link model', sim.linkMode === 'auto' ? 'distance' : 'manual'));
      if (sim.get('GCS')) this.stats.appendChild(stat('GCS', sim.get('GCS').enabled ? 'online' : 'offline', sim.get('GCS').enabled ? 'good' : 'bad'));
      if (this.cfg.extraStats) this.cfg.extraStats(this.stats, stat, this);
      this.renderMatrix();
      if (this.selBody && !this._selPending) {
        var self = this; this._selPending = true;
        requestAnimationFrame(function () { self._selPending = false; self.renderSelected(); });
      }
      if (this.cfg.onChange) this.cfg.onChange(this);
    },

    setBadges: function (items) {
      U.clear(this.badges);
      var b = this.badges;
      items.forEach(function (i) { b.appendChild(U.el('span', { class: 'badge ' + (i.cls || ''), text: i.text, title: i.title || '' })); });
    },

    destroy: function () {
      this.timers.forEach(clearInterval);
      this.view.destroy();
      if (this.cfg.onDestroy) this.cfg.onDestroy(this);
      if (this.root.parentNode) this.root.parentNode.removeChild(this.root);
    }
  };

  Lab.Workspace = Workspace;
})();
