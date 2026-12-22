/* Swarm UAV Communication Lab - shared helpers
 * All scripts attach to the global `Lab` namespace so the site works when
 * index.html is opened directly from disk (file://), where ES modules are blocked. */
(function () {
  'use strict';
  var Lab = (window.Lab = window.Lab || {});
  var SVG_NS = 'http://www.w3.org/2000/svg';

  function applyAttrs(node, attrs, isSvg) {
    if (!attrs) return;
    Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'text') node.textContent = v;
      else if (k === 'html') node.innerHTML = v;
      else if (k.indexOf('on') === 0 && typeof v === 'function') node.addEventListener(k.slice(2), v);
      else if (k === 'class' && !isSvg) node.className = v;
      else if (k === 'style' && typeof v === 'object') Object.assign(node.style, v);
      else node.setAttribute(k, v === true ? '' : v);
    });
  }

  function append(node, children) {
    if (children === undefined || children === null) return;
    if (!Array.isArray(children)) children = [children];
    children.forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      node.appendChild(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    });
  }

  Lab.util = {
    /** Create an HTML element. */
    el: function (tag, attrs, children) {
      var n = document.createElement(tag);
      applyAttrs(n, attrs, false);
      append(n, children);
      return n;
    },
    /** Create an SVG element, optionally appending it to a parent. */
    svg: function (tag, attrs, parent) {
      var n = document.createElementNS(SVG_NS, tag);
      applyAttrs(n, attrs, true);
      if (parent) parent.appendChild(n);
      return n;
    },
    clear: function (node) { while (node && node.firstChild) node.removeChild(node.firstChild); return node; },
    clamp: function (v, a, b) { return Math.max(a, Math.min(b, v)); },
    dist: function (a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    pairKey: function (a, b) { return a < b ? a + '|' + b : b + '|' + a; },
    sleep: function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); },
    deepCopy: function (o) { return JSON.parse(JSON.stringify(o)); },
    /** Small id generator for DOM ids. */
    uid: (function () { var i = 0; return function (p) { i += 1; return (p || 'id') + '-' + i; }; })(),
    /** Read / write JSON from localStorage; silently ignore when unavailable (some file:// setups). */
    store: {
      get: function (k, d) { try { var v = localStorage.getItem('swarmLab.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set: function (k, v) { try { localStorage.setItem('swarmLab.' + k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
    },
    /** Build a labelled range slider. Returns {wrap, input, set(v)}. */
    slider: function (label, opts, onInput) {
      var U = Lab.util;
      var out = U.el('output', { class: 'sl-val' });
      var input = U.el('input', { type: 'range', min: opts.min, max: opts.max, step: opts.step || 1, value: opts.value });
      var fmt = opts.format || function (v) { return v; };
      function show() { out.textContent = fmt(Number(input.value)); }
      input.addEventListener('input', function () { show(); onInput(Number(input.value)); });
      show();
      var wrap = U.el('label', { class: 'slider' }, [U.el('span', { class: 'sl-label', text: label }), out, input]);
      return { wrap: wrap, input: input, set: function (v) { input.value = v; show(); } };
    },
    /** Build a toggle switch. */
    toggle: function (label, checked, onChange, title) {
      var U = Lab.util;
      var input = U.el('input', { type: 'checkbox' });
      input.checked = !!checked;
      input.addEventListener('change', function () { onChange(input.checked); });
      var wrap = U.el('label', { class: 'toggle', title: title || '' }, [input, U.el('span', { class: 'tg-track' }), U.el('span', { class: 'tg-label', text: label })]);
      return { wrap: wrap, input: input, set: function (v) { input.checked = !!v; } };
    },
    button: function (label, onClick, cls, title) {
      return Lab.util.el('button', { class: 'btn ' + (cls || ''), type: 'button', text: label, onclick: onClick, title: title || '' });
    },
    select: function (options, value, onChange) {
      var U = Lab.util;
      var s = U.el('select', { class: 'sel' });
      options.forEach(function (o) {
        var opt = U.el('option', { value: o.value, text: o.label });
        if (String(o.value) === String(value)) opt.selected = true;
        s.appendChild(opt);
      });
      if (onChange) s.addEventListener('change', function () { onChange(s.value); });
      return s;
    }
  };
})();

/* Small animation helpers for custom SVG diagrams (modules 4 and 5). */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;
  Lab.anim = {
    /** Call fn(t) for t in [0,1] over `dur` ms. Resolves when finished. */
    tween: function (dur, fn) {
      return new Promise(function (resolve) {
        var t0 = null;
        function step(now) {
          if (t0 === null) t0 = now;
          var t = Math.min(1, (now - t0) / dur);
          if (fn(t) === false) return resolve(false);
          if (t < 1) requestAnimationFrame(step); else resolve(true);
        }
        requestAnimationFrame(step);
      });
    },
    /** Move a labelled dot along a polyline of {x,y} points. opts: color, label, dur, lostAt (0..1) */
    dot: function (layer, pts, o) {
      o = o || {};
      var g = U.svg('g', { class: 'packet' }, layer);
      U.svg('circle', { r: o.r || 6, fill: o.color || '#4f8cff' }, g);
      if (o.label) U.svg('text', { y: -10, 'text-anchor': 'middle', class: 'packet-txt', text: o.label }, g);
      var segs = [], total = 0;
      for (var i = 1; i < pts.length; i++) { var d = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y); segs.push(d); total += d; }
      var dur = o.dur || Math.max(500, total * 2.2);
      return Lab.anim.tween(dur, function (t) {
        if (!g.isConnected) return false;
        if (o.lostAt !== undefined && t >= o.lostAt) {
          g.innerHTML = '';
          U.svg('path', { d: 'M-7 -7 L7 7 M7 -7 L-7 7', class: 'burst-x' }, g);
          setTimeout(function () { g.remove(); }, 600);
          return false;
        }
        var dist = t * total, k = 0;
        while (k < segs.length - 1 && dist > segs[k]) { dist -= segs[k]; k++; }
        var f = segs[k] ? dist / segs[k] : 1, a = pts[k], b = pts[k + 1] || a;
        g.setAttribute('transform', 'translate(' + (a.x + (b.x - a.x) * f) + ',' + (a.y + (b.y - a.y) * f) + ')');
      }).then(function (ok) { if (ok) g.remove(); return ok; });
    }
  };

  /** "Where does it sit?" protocol stack with highlighted layers. */
  Lab.layerStack = function (keys) {
    return U.el('div', { class: 'layer-stack' }, Lab.data.layers.map(function (l) {
      return U.el('div', { class: 'ls-layer' + (keys.indexOf(l.key) >= 0 ? ' hot' : '') }, [U.el('b', { text: l.name }), U.el('span', { text: l.ex })]);
    }));
  };
})();
