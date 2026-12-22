/* NetworkView: SVG rendering of a NetworkSim, with dragging, link toggling,
 * status indicators and packet animations. Rendering only - no network logic. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;
  var COLORS = { good: '#34d399', warn: '#fbbf24', bad: '#f87171', off: '#5b6478', blue: '#4f8cff', purple: '#a178ff', link: '#5ea3ff' };
  Lab.COLORS = COLORS;

  function niceStep(raw) {
    var p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p;
    return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
  }
  function fmtDist(v, unit) {
    if (unit === 'm' && v >= 1000) return (v / 1000).toLocaleString(undefined, { maximumFractionDigits: 1 }) + ' km';
    return Math.round(v) + ' ' + unit;
  }
  Lab.fmtDist = fmtDist;

  function NetworkView(container, sim, opts) {
    this.sim = sim;
    this.opts = opts = Object.assign({ draggable: true, linkClickable: true, showRange: true, showCandidates: true }, opts || {});
    this.selected = null;
    this.roles = {};
    this.marks = {};
    this.highlight = null;
    this.anims = [];
    this.destroyed = false;
    this.W = 960;
    this.build(container);
    var self = this;
    this._onChange = function () { self.render(); };
    sim.on('change', this._onChange);
    this.render();
    this._loop = this._loop.bind(this);
    this._raf = requestAnimationFrame(this._loop);
  }

  NetworkView.prototype = {
    build: function (container) {
      var sim = this.sim, self = this;
      this.H = Math.round(this.W * sim.world.h / sim.world.w);
      this.s = this.W / sim.world.w;
      var svg = this.svgEl = U.svg('svg', { viewBox: '0 0 ' + this.W + ' ' + this.H, class: 'net-svg', role: 'img', 'aria-label': 'Interactive UAV network diagram' });
      var defs = U.svg('defs', null, svg);
      var step = niceStep(sim.world.w / 10) * this.s;
      var pat = U.svg('pattern', { id: this.gridId = U.uid('grid'), width: step, height: step, patternUnits: 'userSpaceOnUse' }, defs);
      U.svg('path', { d: 'M ' + step + ' 0 L 0 0 0 ' + step, fill: 'none', stroke: '#1b2440', 'stroke-width': 1 }, pat);
      var glow = U.svg('filter', { id: this.glowId = U.uid('glow'), x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
      U.svg('feGaussianBlur', { stdDeviation: 3, result: 'b' }, glow);
      var merge = U.svg('feMerge', null, glow);
      U.svg('feMergeNode', { in: 'b' }, merge); U.svg('feMergeNode', { in: 'SourceGraphic' }, merge);
      U.svg('rect', { width: this.W, height: this.H, fill: 'url(#' + this.gridId + ')', class: 'net-bg' }, svg);
      this.layers = {};
      ['under', 'range', 'highlight', 'links', 'over', 'nodes', 'packets', 'fx', 'hud'].forEach(function (n) { self.layers[n] = U.svg('g', { class: 'layer-' + n }, svg); });
      this.drawScale();
      container.appendChild(svg);

      svg.addEventListener('pointermove', function (e) {
        if (!self.drag) return;
        var p = self.toWorld(e);
        if (!self.drag.moved && Math.abs(e.clientX - self.drag.cx) + Math.abs(e.clientY - self.drag.cy) < 4) return;
        self.drag.moved = true;
        sim.moveNode(self.drag.id, p.x - self.drag.dx, p.y - self.drag.dy);
      });
      var end = function () {
        if (!self.drag) return;
        var d = self.drag; self.drag = null;
        svg.classList.remove('dragging');
        if (!d.moved) self.select(d.id);
        else if (self.opts.onDragEnd) self.opts.onDragEnd(d.id);
      };
      svg.addEventListener('pointerup', end);
      svg.addEventListener('pointercancel', end);
      svg.addEventListener('click', function (e) { if (e.target.classList.contains('net-bg')) self.select(null); });
    },

    drawScale: function () {
      var hud = this.layers.hud, sim = this.sim;
      U.clear(hud);
      var len = niceStep(sim.world.w / 6), px = len * this.s, x = 18, y = this.H - 18;
      U.svg('rect', { x: x - 8, y: y - 24, width: px + 16 + 150, height: 34, rx: 6, class: 'hud-bg' }, hud);
      U.svg('path', { d: 'M' + x + ' ' + (y - 6) + ' v6 h' + px + ' v-6', class: 'scale-bar' }, hud);
      U.svg('text', { x: x + px / 2, y: y - 10, class: 'scale-txt', 'text-anchor': 'middle', text: fmtDist(len, sim.world.unit) }, hud);
      U.svg('text', { x: x + px + 10, y: y - 2, class: 'scale-note', text: 'simulation units, not to real scale' }, hud);
    },

    toWorld: function (e) {
      var pt = this.svgEl.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      var p = pt.matrixTransform(this.svgEl.getScreenCTM().inverse());
      return { x: p.x / this.s, y: p.y / this.s };
    },
    px: function (n) { return { x: n.x * this.s, y: n.y * this.s }; },

    select: function (id) {
      this.selected = id;
      this.render();
      if (this.opts.onSelect) this.opts.onSelect(id);
    },
    setRoles: function (r) { this.roles = r || {}; this.render(); },
    setMarks: function (m) { this.marks = m || {}; this.render(); },
    setHighlight: function (path, color) { this.highlight = path ? { path: path, color: color || COLORS.blue } : null; this.render(); },

    render: function () {
      if (this.destroyed) return;
      var self = this, sim = this.sim, L = this.layers;
      // range circles
      U.clear(L.range);
      if (this.opts.showRange && sim.linkMode === 'auto') {
        sim.nodes.forEach(function (n) {
          if (!n.enabled) return;
          var p = self.px(n);
          U.svg('circle', { cx: p.x, cy: p.y, r: sim.range * self.s, class: 'range-circle' + (n.id === self.selected ? ' sel' : '') }, L.range);
        });
      }
      // highlighted route
      U.clear(L.highlight);
      if (this.highlight) {
        var pts = this.highlight.path.map(function (id) { var n = sim.get(id); return n ? self.px(n) : null; }).filter(Boolean);
        if (pts.length > 1) U.svg('polyline', { points: pts.map(function (p) { return p.x + ',' + p.y; }).join(' '), class: 'route-hl', stroke: this.highlight.color }, L.highlight);
      }
      // links
      U.clear(L.links);
      sim.candidates().forEach(function (l) { self.drawLink(l); });
      // nodes
      U.clear(L.nodes);
      sim.nodes.forEach(function (n) { self.drawNode(n); });
      if (this.opts.onRender) this.opts.onRender(this);
    },

    drawLink: function (l) {
      var sim = this.sim, self = this, a = this.px(sim.get(l.a)), b = this.px(sim.get(l.b));
      var userCut = sim.linkMode === 'auto' ? l.broken : false;
      var cls, show = true;
      if (l.up) cls = 'link up' + (sim.linkMode === 'auto' && l.dist > sim.range * 0.92 ? ' weak' : '');
      else if (userCut && l.inRange) cls = 'link cut';
      else if (sim.linkMode === 'manual' && sim.get(l.a).enabled && sim.get(l.b).enabled) cls = 'link candidate';
      else if (!l.inRange && sim.linkMode === 'auto') { cls = 'link oor'; show = this.opts.showCandidates; }
      else cls = 'link dead';
      if (!show) return;
      var g = U.svg('g', { class: 'link-g' }, this.layers.links);
      U.svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: cls }, g);
      var mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      if (cls.indexOf('cut') === 0 || cls === 'link cut') {
        U.svg('path', { d: 'M' + (mx - 6) + ' ' + (my - 6) + ' l12 12 M' + (mx + 6) + ' ' + (my - 6) + ' l-12 12', class: 'cut-x' }, g);
      }
      var clickable = this.opts.linkClickable && (l.up || cls === 'link cut' || cls === 'link candidate');
      var tip = sim.label(l.a) + ' \u2194 ' + sim.label(l.b) + ': ' + l.reason + ' (' + fmtDist(l.dist, sim.world.unit) + ')' +
        (clickable ? (l.up ? ' \u2014 click to disconnect' : ' \u2014 click to ' + (sim.linkMode === 'auto' ? 'restore' : 'connect')) : '');
      var hit = U.svg('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, class: 'link-hit' + (clickable ? ' clickable' : '') }, g);
      U.svg('title', { text: tip }, hit);
      if (clickable) hit.addEventListener('click', function (e) {
        e.stopPropagation();
        var s = sim.toggleLink(l.a, l.b);
        if (self.opts.onLinkToggle) self.opts.onLinkToggle(l.a, l.b, s.up);
      });
    },

    drawNode: function (n) {
      var self = this, sim = this.sim, p = this.px(n), st = sim.status(n.id);
      var g = U.svg('g', { class: 'node ' + n.type + (n.enabled ? '' : ' disabled') + (this.selected === n.id ? ' selected' : ''), transform: 'translate(' + p.x + ',' + p.y + ')' }, this.layers.nodes);
      U.svg('title', { text: n.label + ': ' + st.text + (this.opts.draggable ? ' (drag to move, click to select)' : '') }, g);
      var mark = this.marks[n.id];
      if (mark) U.svg('circle', { r: 30, class: 'mark-ring', stroke: mark.color }, g);
      if (this.selected === n.id) U.svg('circle', { r: 34, class: 'sel-ring' }, g);
      if (n.type === 'gcs') {
        U.svg('rect', { x: -20, y: -16, width: 40, height: 32, rx: 7, class: 'gcs-body' }, g);
        U.svg('path', { d: 'M-9 6 L0 -9 L9 6 M0 -9 V-16 M-5 1 h10', class: 'gcs-icon' }, g);
      } else {
        [[-13, -13], [13, -13], [-13, 13], [13, 13]].forEach(function (c) {
          U.svg('line', { x1: 0, y1: 0, x2: c[0], y2: c[1], class: 'uav-arm' }, g);
          U.svg('circle', { cx: c[0], cy: c[1], r: 7, class: 'uav-rotor' }, g);
        });
        U.svg('circle', { r: 9, class: 'uav-body' }, g);
        U.svg('text', { y: 3.5, class: 'uav-num', 'text-anchor': 'middle', text: n.id.replace('UAV', '') }, g);
      }
      U.svg('circle', { cx: 18, cy: -18, r: 5, class: 'status-dot ' + st.level }, g);
      if (!n.enabled) U.svg('path', { d: 'M-18 -18 L18 18', class: 'off-slash' }, g);
      var lines = [n.label].concat(this.opts.nodeInfo ? this.opts.nodeInfo(n) || [] : []);
      lines.forEach(function (t, i) {
        U.svg('text', { y: 36 + i * 13, class: i === 0 ? 'node-label' : 'node-sub', 'text-anchor': 'middle', text: t }, g);
      });
      var role = this.roles.src === n.id ? 'SRC' : this.roles.dst === n.id ? 'DST' : null;
      if (role) {
        U.svg('rect', { x: -17, y: -40, width: 34, height: 15, rx: 4, class: 'role-tag ' + role.toLowerCase() }, g);
        U.svg('text', { y: -29, class: 'role-txt', 'text-anchor': 'middle', text: role }, g);
      }
      if (mark && mark.tag) {
        U.svg('rect', { x: 18, y: -6, width: mark.tag.length * 6.5 + 8, height: 14, rx: 4, fill: mark.color, class: 'mark-tag' }, g);
        U.svg('text', { x: 22, y: 4.5, class: 'mark-txt', text: mark.tag }, g);
      }
      if (this.opts.draggable) {
        g.addEventListener('pointerdown', function (e) {
          e.preventDefault(); e.stopPropagation();
          var w = self.toWorld(e);
          self.drag = { id: n.id, cx: e.clientX, cy: e.clientY, dx: w.x - n.x, dy: w.y - n.y, moved: false };
          self.svgEl.setPointerCapture(e.pointerId);
          self.svgEl.classList.add('dragging');
        });
      } else {
        g.addEventListener('click', function (e) { e.stopPropagation(); self.select(n.id); });
      }
    },

    /* ---------- animation ---------- */
    _loop: function (now) {
      if (this.destroyed) return;
      // animations started from inside a callback are pushed to the fresh this.anims array
      var list = this.anims;
      this.anims = [];
      var keepList = list.filter(function (a) {
        if (a.start === undefined) a.start = now;
        var t = Math.min(1, (now - a.start) / a.dur);
        var keep = false;
        try { keep = a.update(t) !== false && t < 1; if (!keep && a.done) a.done(t); }
        catch (e) { console.error(e); keep = false; }
        return keep;
      });
      this.anims = keepList.concat(this.anims);
      this._raf = requestAnimationFrame(this._loop);
    },
    addAnim: function (a) { this.anims.push(a); },

    hopMs: function () { return Math.min(2600, 480 + this.sim.latency * 1.3); },

    /** Animate a packet hop by hop along `path`. Resolves with the delivery result.
     * opts: color, label, hopMs, loss (default true), checkLinks (default true), onHop(i, from, to) */
    animatePacket: function (path, o) {
      var self = this, sim = this.sim;
      o = o || {};
      return new Promise(function (resolve) {
        var i = 0;
        function fail(r) { resolve(Object.assign({ delivered: false, hops: i }, r)); }
        function next() {
          if (self.destroyed) return fail({ reason: 'cancelled' });
          if (i >= path.length - 1) { resolve({ delivered: true, hops: path.length - 1 }); return; }
          var a = path[i], b = path[i + 1];
          var A = sim.get(a), B = sim.get(b);
          if (!A || !B || !A.enabled) return fail({ reason: 'node', at: a });
          if (o.checkLinks !== false && !sim.isUp(a, b)) { self.flash(a, COLORS.bad, 'no link to ' + sim.label(b)); return fail({ reason: 'link', at: a, to: b }); }
          var lost = o.loss !== false && sim.hopLost();
          var g = U.svg('g', { class: 'packet' }, self.layers.packets);
          U.svg('circle', { r: o.radius || 7, fill: o.color || COLORS.blue, filter: 'url(#' + self.glowId + ')' }, g);
          if (o.label) U.svg('text', { y: -11, 'text-anchor': 'middle', class: 'packet-txt', text: o.label }, g);
          self.addAnim({ dur: o.hopMs || self.hopMs(), update: function (t) {
            A = sim.get(a); B = sim.get(b);
            if (!A || !B) return false;
            var pa = self.px(A), pb = self.px(B);
            var x = U.lerp(pa.x, pb.x, t), y = U.lerp(pa.y, pb.y, t);
            g.setAttribute('transform', 'translate(' + x + ',' + y + ')');
            if (lost && t >= 0.55) { self.burst(x, y); return false; }
          }, done: function () {
            g.remove();
            if (self.destroyed) return fail({ reason: 'cancelled' });
            if (lost) return fail({ reason: 'loss', at: a, to: b });
            if (o.checkLinks !== false && !sim.isUp(a, b)) { self.flash(a, COLORS.bad, 'link lost'); return fail({ reason: 'link', at: a, to: b }); }
            if (o.onHop) o.onHop(i, a, b);
            if (i + 1 < path.length - 1 && o.showForward !== false) self.pulse(b, o.color || COLORS.blue, 26, 500);
            i += 1;
            next();
          } });
        }
        next();
      });
    },

    burst: function (x, y) {
      var g = U.svg('g', { class: 'burst', transform: 'translate(' + x + ',' + y + ')' }, this.layers.fx);
      U.svg('path', { d: 'M-8 -8 L8 8 M8 -8 L-8 8', class: 'burst-x' }, g);
      var c = U.svg('circle', { r: 4, class: 'burst-c' }, g);
      this.addAnim({ dur: 700, update: function (t) { c.setAttribute('r', 4 + t * 18); g.setAttribute('opacity', 1 - t); }, done: function () { g.remove(); } });
    },

    pulse: function (id, color, maxR, dur) {
      var self = this, n = this.sim.get(id);
      if (!n) return;
      var c = U.svg('circle', { class: 'pulse', stroke: color || COLORS.blue }, this.layers.fx);
      this.addAnim({ dur: dur || 900, update: function (t) {
        var m = self.sim.get(id); if (!m) return false;
        var p = self.px(m);
        c.setAttribute('cx', p.x); c.setAttribute('cy', p.y);
        c.setAttribute('r', 14 + t * ((maxR || 60) - 14)); c.setAttribute('opacity', 1 - t);
      }, done: function () { c.remove(); } });
    },

    flash: function (id, color, text) {
      var self = this, n = this.sim.get(id);
      if (!n) return;
      var t0 = U.svg('text', { class: 'flash-txt', fill: color, 'text-anchor': 'middle', text: text }, this.layers.fx);
      this.addAnim({ dur: 1600, update: function (t) {
        var m = self.sim.get(id); if (!m) return false;
        var p = self.px(m);
        t0.setAttribute('x', p.x); t0.setAttribute('y', p.y - 46 - t * 16); t0.setAttribute('opacity', t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3);
      }, done: function () { t0.remove(); } });
    },

    /** Animate several transmissions at once (broadcast / flooding). Resolves with per-edge results. */
    transmitMany: function (edges, o) {
      var self = this;
      return Promise.all(edges.map(function (e) { return self.animatePacket([e[0], e[1]], Object.assign({ showForward: false }, o)); }));
    },

    destroy: function () {
      this.destroyed = true;
      cancelAnimationFrame(this._raf);
      var l = this.sim.listeners.change;
      if (l) this.sim.listeners.change = l.filter(function (f) { return f !== this._onChange; }, this);
      if (this.svgEl.parentNode) this.svgEl.parentNode.removeChild(this.svgEl);
    }
  };

  Lab.NetworkView = NetworkView;
})();
