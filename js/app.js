/* Application shell: navigation, module pages, technology selection. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;
  var current = null; // { module, tech, mounted }
  var visited = U.store.get('visited', {});

  function markVisited(mid, tid) {
    visited[mid] = visited[mid] || {};
    if (!visited[mid][tid]) { visited[mid][tid] = true; U.store.set('visited', visited); }
    renderProgress();
  }
  function moduleProgress(m) {
    var v = visited[m.id] || {};
    var done = m.techs.filter(function (t) { return v[t.id]; }).length;
    return { done: done, total: m.techs.length };
  }

  function renderNav() {
    var nav = document.getElementById('nav');
    U.clear(nav);
    var items = [{ hash: '#overview', label: 'Overview', num: '\u2302' }].concat(Lab.modules.map(function (m) {
      return { hash: '#' + m.id, label: m.title, num: String(m.num), m: m };
    })).concat([{ hash: '#budget', label: 'Parts and Support', num: '\u2630' }, { hash: '#architectures', label: 'IBSS + OLSR vs 802.11s', num: '\u21c4' }, { hash: '#research', label: 'Research & Implementations', num: '\u2315' }, { hash: '#references', label: 'References', num: '\u2261' }]);
    items.forEach(function (it) {
      var a = U.el('a', { href: it.hash, class: 'nav-item', 'data-hash': it.hash }, [U.el('span', { class: 'nav-num', text: it.num }), U.el('span', { class: 'nav-label', text: it.label })]);
      nav.appendChild(a);
    });
    renderProgress();
  }

  function renderProgress() {
    var total = 0, done = 0;
    Lab.modules.forEach(function (m) {
      var p = moduleProgress(m); total += p.total; done += p.done;
      var el = document.querySelector('.nav-prog[data-mod="' + m.id + '"]');
      if (el) { el.textContent = p.done + '/' + p.total; el.classList.toggle('complete', p.done === p.total); }
    });
    var pct = total ? Math.round(done / total * 100) : 0;
    var bar = document.getElementById('progress-fill'), txt = document.getElementById('progress-txt');
    if (bar) bar.style.width = pct + '%';
    if (txt) txt.textContent = done + ' of ' + total + ' technologies explored (' + pct + '%)';
    document.querySelectorAll('.tech-card').forEach(function (c) {
      var v = visited[c.getAttribute('data-mod')] || {};
      c.classList.toggle('visited', !!v[c.getAttribute('data-tech')]);
    });
    document.querySelectorAll('.mod-prog').forEach(function (el) {
      var m = Lab.modules.find(function (x) { return x.id === el.getAttribute('data-mod'); });
      var p = moduleProgress(m);
      el.querySelector('.mp-fill').style.width = (p.done / p.total * 100) + '%';
      el.querySelector('.mp-txt').textContent = p.done + '/' + p.total + ' explored';
    });
  }

  function unmount() {
    if (current && current.mounted && current.mounted.destroy) current.mounted.destroy();
    if (current && current.module && current.module.leave) current.module.leave();
    current = null;
  }

  function setActiveNav(hash) {
    document.querySelectorAll('.nav-item').forEach(function (a) {
      var h = a.getAttribute('data-hash');
      a.classList.toggle('active', hash === h || hash.indexOf(h + '-') === 0);
    });
  }

  function progressBlock(m) {
    return U.el('div', { class: 'mod-prog', 'data-mod': m.id }, [U.el('div', { class: 'mp-bar' }, [U.el('div', { class: 'mp-fill' })]), U.el('span', { class: 'mp-txt' })]);
  }

  function renderOverview(main) {
    var hero = U.el('section', { class: 'hero' }, [
      U.el('p', { class: 'kicker', text: 'Viento \u00b7 TEKNOFEST Swarm UAV' }),
      U.el('h1', { text: 'Swarm UAV Communication Lab' }),
      U.el('p', { class: 'subtitle', text: 'Explore, compare and simulate communication architectures for multi-UAV systems.' })
    ]);
    main.appendChild(hero);
    var grid = U.el('div', { class: 'mod-grid' });
    Lab.modules.forEach(function (m) {
      grid.appendChild(U.el('a', { class: 'mod-card', href: '#' + m.id }, [
        U.el('span', { class: 'mod-num', text: 'Module ' + m.num }),
        U.el('h3', { text: m.title }),
        U.el('p', { text: m.blurb }),
        U.el('div', { class: 'chips' }, m.techs.map(function (t) { return U.el('span', { class: 'chip', text: t.name }); }))
      ]));
    });
    [['#budget', 'Parts', 'Parts and Support', 'The parts for each UAV and the ground station, with photos.'],
      ['#architectures', 'Compare', 'IBSS + OLSR vs 802.11s', 'How each architecture gets a packet from UAV 1 to UAV 3 through UAV 2, and the trade-offs of each.'],
      ['#research', 'Evidence', 'Research & Implementations', 'Flight tests, ground tests, emulations and working code, with what each one does and does not prove.']].forEach(function (c) {
      grid.appendChild(U.el('a', { class: 'mod-card alt', href: c[0] }, [U.el('span', { class: 'mod-num', text: c[1] }), U.el('h3', { text: c[2] }), U.el('p', { text: c[3] })]));
    });
    grid.appendChild(U.el('a', { class: 'mod-card alt', href: '#references' }, [U.el('span', { class: 'mod-num', text: 'Sources' }), U.el('h3', { text: 'References' }),
      U.el('p', { text: 'The RFCs, IEEE/OMG standards, papers and official documentation the lab is based on.' })]));
    main.appendChild(grid);
    main.appendChild(U.el('section', { class: 'howto' }, [
      U.el('h2', { text: 'How to use the lab' }),
      U.el('ol', { class: 'steps' }, [
        U.el('li', { html: '<strong>Pick a module</strong> from the left, then <strong>select a technology card</strong>. Each technology has its own experiment.' }),
        U.el('li', { html: '<strong>Interact</strong>: drag UAVs, click links to cut and restore them, disable nodes, change range, packet loss and latency.' }),
        U.el('li', { html: '<strong>Send messages</strong> and watch the route, the forwarding UAVs, and whether delivery succeeds. Read the event log.' }),
        U.el('li', { html: '<strong>Read the explanation tabs</strong> (how it works, pros and cons, why select or reject).' })
      ]),
      U.el('div', { class: 'callout' }, [U.el('strong', { text: 'About the simulations. ' }),
        U.el('span', { text: 'Every experiment here is a simplified educational model running in your browser. None of them is a real implementation of OLSR, AODV, DDS, 802.11s or any radio. Distances are simulation units, and delays are computed from the latency you set. No number in the simulations is a measured result. The comparison and Research pages do quote measured results, each with its source. Viento\u2019s selections are shown as provisional proposals until they are validated on real hardware.' })])
    ]));
    renderProgress();
  }

  function renderModule(main, m, techId) {
    var tech = m.techs.find(function (t) { return t.id === techId; }) || m.techs[0];
    main.appendChild(U.el('header', { class: 'mod-head' }, [
      U.el('div', null, [U.el('p', { class: 'kicker', text: 'Module ' + m.num }), U.el('h2', { text: m.title }), U.el('p', { class: 'mod-intro', text: m.intro })])
    ]));
    var cards = U.el('div', { class: 'tech-cards', role: 'tablist' });
    m.techs.forEach(function (t) {
      var c = U.el('button', { class: 'tech-card' + (t.id === tech.id ? ' active' : ''), type: 'button', 'data-mod': m.id, 'data-tech': t.id, onclick: function () { location.hash = '#' + m.id + '-' + t.id; } }, [
        U.el('span', { class: 'tc-name', text: t.name }),
        U.el('span', { class: 'tc-tag', text: t.tagline }),
        Lab.statusBadge(t.status)
      ]);
      cards.appendChild(c);
    });
    main.appendChild(cards);
    if (m.note) main.appendChild(U.el('div', { class: 'model-note' }, [U.el('strong', { text: 'Educational model. ' }), U.el('span', { text: m.note })]));
    var stage = U.el('div', { class: 'stage' });
    main.appendChild(stage);
    var info = U.el('section', { class: 'info' });
    main.appendChild(info);
    Lab.renderTechInfo(info, tech);
    var extra = U.el('div', { class: 'mod-extra' });
    main.appendChild(extra);
    current = { module: m, tech: tech.id };
    current.mounted = m.mount(stage, tech.id, { extra: extra, tech: tech });
  }

  function route() {
    var hash = location.hash || '#overview';
    var h = hash.replace(/^#\/?/, '').replace('/', '-'), dash = h.indexOf('-');
    var parts = dash < 0 ? [h] : [h.slice(0, dash), h.slice(dash + 1)];
    var main = document.getElementById('main');
    var sameModule = current && current.module && current.module.id === parts[0];
    if (sameModule && current.module.switchTech && parts[1] && parts[1] !== current.tech) {
      // module keeps its workspace (e.g. routing keeps the same network across protocols)
      var m = current.module, t = m.techs.find(function (x) { return x.id === parts[1]; });
      if (t) {
        current.tech = t.id;
        document.querySelectorAll('.tech-card').forEach(function (c) { c.classList.toggle('active', c.getAttribute('data-tech') === t.id); });
        Lab.renderTechInfo(document.querySelector('.info'), t);
        m.switchTech(t.id);
        return;
      }
    }
    unmount();
    U.clear(main);
    window.scrollTo(0, 0);
    setActiveNav(hash);
    var mod = Lab.modules.find(function (x) { return x.id === parts[0]; });
    if (mod) renderModule(main, mod, parts[1]);
    else if (['budget', 'architectures', 'research'].indexOf(parts[0]) >= 0) {
      Lab.pages[parts[0]](main);
      var sec = parts[1] && document.getElementById(parts[0] + '-' + parts[1]);
      if (sec) sec.scrollIntoView();
    }
    else if (parts[0] === 'references') Lab.pages.references(main);
    else { setActiveNav('#overview'); renderOverview(main); }
    renderProgress();
  }

  Lab.pages = Lab.pages || {};
  Lab.start = function () {
    Lab.modules.sort(function (a, b) { return a.num - b.num; });
    renderNav();
    window.addEventListener('hashchange', route);
    document.getElementById('menu-btn').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
    document.getElementById('nav').addEventListener('click', function () { document.body.classList.remove('nav-open'); });
    route();
  };
  Lab.modules = Lab.modules || [];
  Lab.registerModule = function (m) { Lab.modules.push(m); };
})();
