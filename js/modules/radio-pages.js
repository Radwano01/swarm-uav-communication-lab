/* IBSS + OLSR vs 802.11s, and Research & Implementations pages. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;
  Lab.pages = Lab.pages || {};

  function head(main, kicker, title, intro) {
    main.appendChild(U.el('header', { class: 'mod-head' }, [U.el('div', null, [U.el('p', { class: 'kicker', text: kicker }), U.el('h2', { text: title }), U.el('p', { class: 'mod-intro', html: intro })])]));
  }
  /** Row of links to the page's sections: [[id, label]] */
  function jumps(main, page, list) {
    main.appendChild(U.el('nav', { class: 'rp-jump', 'aria-label': 'Sections on this page' }, list.map(function (x) {
      // The hash may already be this one, so scroll as well as navigate.
      return U.el('a', { class: 'btn sm', href: '#' + page + '-' + x[0], text: x[1], onclick: function () { document.getElementById(page + '-' + x[0]).scrollIntoView(); } });
    })));
  }
  function section(main, id, title, sub, kids) {
    main.appendChild(U.el('section', { class: 'dec-block rp-sec', id: id }, [U.el('h3', { class: 'section-title', text: title }), sub ? U.el('p', { class: 'section-sub', html: sub }) : null].concat(kids)));
  }
  var LABELS = { v: ['Verified', 'Read directly in the driver source, a signed declaration, an official rule or a live shop page'], a: ['Manufacturer advertised', 'Stated by the maker or seller, not independently tested'], m: ['Research measured', 'Measured in a published physical test'], t: ['Theoretical', 'Calculated, not measured'], u: ['Unverified', 'No evidence found. Test it before relying on it'], n: ['Not supported', 'The driver does not offer it'], p: ['Proposed', 'A design choice or target of ours, not a result'] };
  function ev(k) { var l = LABELS[k]; return U.el('span', { class: 'ev ev-' + k, text: l[0], title: l[1] }); }
  function bullets(items) { return U.el('ul', { class: 'bul' }, items.map(function (x) { return U.el('li', { html: x }); })); }
  function proscons(p) {
    return U.el('div', { class: 'rp-two' }, [U.el('div', { class: 'panel' }, [U.el('div', { class: 'panel-title', text: 'Advantages' }), bullets(p.pros)]), U.el('div', { class: 'panel' }, [U.el('div', { class: 'panel-title', text: 'Disadvantages and risks' }), bullets(p.cons)])]);
  }
  /** Table that turns into labelled blocks on phones. Cells are HTML strings or nodes; the first cell is the row header. */
  function table(heads, rows, cls) {
    return U.el('div', { class: 'tbl-wrap' }, U.el('table', { class: 'tbl rp-tbl ' + (cls || '') }, [
      U.el('thead', null, U.el('tr', null, heads.map(function (h) { return U.el('th', { scope: 'col', text: h }); }))),
      U.el('tbody', null, rows.map(function (r) {
        return U.el('tr', null, r.map(function (c, i) {
          var a = { 'data-label': heads[i] }, node = typeof c === 'string' ? null : c;
          if (!node) a.html = c;
          if (i === 0) a.scope = 'row';
          return U.el(i === 0 ? 'th' : 'td', a, node ? [node] : null);
        }));
      }))
    ]));
  }

  Lab.rp = { head: head, jumps: jumps, section: section, ev: ev, bullets: bullets, table: table }; // shared with proposal-pages.js

  /* ---------- Architectures ---------- */
  /** Three UAV protocol stacks. The relay turns at IP (a) or at Wi-Fi MAC (b). */
  function relayDiagram(arch) {
    var isA = arch.id === 'a', X = [20, 290, 560], W = 180, Y = { app: 78, ip: 122, mac: 166, phy: 210 }, H = 36;
    var names = [['app', 'ROS 2 / DDS'], ['ip', isA ? 'IP + OLSR route' : 'IP'], ['mac', isA ? 'Wi-Fi MAC (IBSS)' : 'Wi-Fi MAC + HWMP'], ['phy', 'Wi-Fi radio']];
    var svg = U.svg('svg', { viewBox: '0 0 760 300', role: 'img', 'aria-label': arch.caption });
    U.svg('path', { d: 'M110 34 C 250 4, 510 4, 650 34', class: 'd-edge bad' }, svg);
    U.svg('text', { x: 380, y: 30, 'text-anchor': 'middle', class: 'd-txt', text: 'UAV 1 and UAV 3 are out of range' }, svg);
    X.forEach(function (x, i) {
      U.svg('rect', { x: x, y: 40, width: W, height: 216, rx: 10, class: 'd-box uav' }, svg);
      U.svg('text', { x: x + 12, y: 63, class: 'd-title', text: 'UAV ' + (i + 1) + ['  source', '  relay', '  destination'][i] }, svg);
      names.forEach(function (l) {
        var used = i !== 1 || l[0] === 'phy' || l[0] === 'mac' || (isA && l[0] === 'ip'), turn = i === 1 && l[0] === (isA ? 'ip' : 'mac');
        U.svg('rect', { x: x + 10, y: Y[l[0]], width: W - 20, height: H, rx: 6, class: 'd-layer' + (turn ? ' hot' : used ? '' : ' dim') }, svg);
        U.svg('text', { x: x + W / 2, y: Y[l[0]] + 23, 'text-anchor': 'middle', class: 'd-txt', text: l[1] }, svg);
      });
    });
    var top = Y.app + 6, turnY = (isA ? Y.ip : Y.mac) + 6, air = 272;
    var pts = [[36, top], [36, air], [306, air], [306, turnY], [454, turnY], [454, air], [724, air], [724, top]].map(function (p) { return { x: p[0], y: p[1] }; });
    U.svg('path', { d: 'M' + pts.map(function (p) { return p.x + ' ' + p.y; }).join(' L'), class: 'd-edge on' }, svg);
    U.svg('text', { x: 171, y: 290, 'text-anchor': 'middle', class: 'd-sub', text: 'hop 1' }, svg);
    U.svg('text', { x: 589, y: 290, 'text-anchor': 'middle', class: 'd-sub', text: 'hop 2' }, svg);
    var layer = U.svg('g', null, svg);
    var btn = U.button('Send a packet', function () { btn.disabled = true; Lab.anim.dot(layer, pts, { label: 'DATA', color: '#fbbf24', dur: 4200 }).then(function () { btn.disabled = false; }); }, 'primary sm');
    return U.el('div', { class: 'rp-diag' }, [U.el('div', { class: 'diag', tabindex: '0', role: 'group', 'aria-label': 'Relay diagram' }, svg), U.el('div', { class: 'rp-cap' }, [btn, U.el('span', { class: 'small muted', text: arch.caption })])]);
  }
  Lab.pages.architectures = function (main) {
    var C = Lab.data.compare;
    head(main, 'Compare the architectures', 'IBSS + OLSR vs IEEE 802.11s', 'Same mission in both cases: UAV 1 must reach UAV 3, but only UAV 2 can hear both. The two architectures relay the packet at different layers.');
    jumps(main, 'architectures', [['a', 'A: IBSS + Layer 3 routing'], ['b', 'B: IEEE 802.11s'], ['table', 'Comparison table'], ['routing', 'Routing protocols'], ['verdict', 'What it means for Viento']]);
    C.archs.forEach(function (a) {
      section(main, 'architectures-' + a.id, a.title, a.tag, [
        relayDiagram(a),
        U.el('dl', { class: 'rp-points' }, a.points.map(function (p) { return U.el('div', null, [U.el('dt', { text: p[0] }), U.el('dd', { html: p[1] })]); })),
        proscons(a),
        U.el('details', { class: 'rp-setup' }, [U.el('summary', { text: 'Starting commands for one UAV (not yet run on this hardware)' }), U.el('pre', { class: 'sg-code' }, [U.el('code', { text: a.setup.join('\n') })])])
      ]);
    });
    section(main, 'architectures-table', 'Side by side', '“Theoretical” rows describe how the design should behave. “Research measured” rows come from a published test.', [
      table(['Topic', 'A: IBSS + Layer 3 routing', 'B: IEEE 802.11s', 'Evidence'], C.rows.map(function (r) { return [r[0], r[1], r[2], ev(r[3])]; }))
    ]);
    section(main, 'architectures-routing', 'Routing protocols compared', 'Layer 2 protocols relay Wi-Fi or Ethernet frames, so IP sees one flat network. Layer 3 protocols fill the IP route table.', [
      table(['Protocol', 'Layer', 'How it works', 'Timing', 'Evidence', 'Place in this project'], C.routing),
      U.el('p', { class: 'small muted rp-gap', html: C.routingNote })
    ]);
    section(main, 'architectures-verdict', 'What it means for Viento', null, [
      U.el('div', { class: 'callout' }, C.verdict.map(function (v) { return U.el('p', { text: v }); })),
      U.el('a', { class: 'btn primary rp-next', href: '#research', text: 'Next: Research & Implementations \u2192' })
    ]);
  };

  /* ---------- Research ---------- */
  Lab.pages.research = function (main) {
    var S = Lab.data.studies;
    head(main, 'Check the evidence', 'Research & Implementations', 'What other teams built and measured, grouped by topic. The coloured badge says how it was tested. Open “Details” on a card for the hardware, setup and limits.');
    jumps(main, 'research', S.topics.map(function (t) { return [t[0], t[1]]; }));
    function card(s) {
      var facts = [['Hardware and chipset', s.hw], ['Network', s.net], ['Setup', s.setup], ['Nodes', s.nodes], ['Limitations', s.limit]];
      return U.el('article', { class: 'panel rp-study' }, [
        U.el('div', { class: 'ws-badges' }, s.type.map(function (t) { return U.el('span', { class: 'badge ' + S.types[t][1], text: S.types[t][0] }); })),
        U.el('h4', null, [U.el('a', { href: s.url, target: '_blank', rel: 'noopener noreferrer', text: s.t }), ' (' + (s.yText || s.y) + ')']),
        U.el('p', { class: 'rp-goal', html: s.goal }),
        U.el('h5', { text: 'Key findings' }), bullets(s.find),
        U.el('p', { class: 'outcome', html: '<strong>For Viento.</strong> ' + s.rel }),
        U.el('details', { class: 'rp-setup' }, [U.el('summary', { text: 'Details' }),
          U.el('p', { class: 'tiny muted', text: s.a }),
          U.el('dl', { class: 'rp-facts' }, facts.reduce(function (o, f) { return o.concat([U.el('dt', { text: f[0] }), U.el('dd', { html: f[1] })]); }, [])),
          s.partial ? U.el('p', { class: 'tiny muted', text: 'We read this source through an automatic summary. Check the original before you quote its figures.' }) : null])
      ]);
    }
    S.topics.forEach(function (t) {
      var items = S.items.filter(function (s) { return s.topic === t[0]; });
      section(main, 'research-' + t[0], t[1] + ' (' + items.length + ')', t[2], [U.el('div', { class: 'rp-studies' }, items.map(card))]);
    });
  };
})();
