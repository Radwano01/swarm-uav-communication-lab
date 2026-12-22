/* Renders the explanation panel for a technology from its data object. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;

  var STATUS = {
    proposed: { text: 'Proposed \u00b7 provisional', cls: 'st-proposed', title: 'Current proposed selection. Not officially finalised by Viento.' },
    complementary: { text: 'Proposed \u00b7 complementary role', cls: 'st-proposed', title: 'Used alongside the main selection for a different responsibility. Provisional.' },
    alternative: { text: 'Alternative considered', cls: 'st-alt', title: 'Evaluated as a candidate or backup option.' },
    rejected: { text: 'Not selected', cls: 'st-rej', title: 'Not selected for the main Viento swarm link. The reasons are explained below.' }
  };
  Lab.STATUS = STATUS;

  Lab.statusBadge = function (status) {
    var s = STATUS[status] || STATUS.alternative;
    return U.el('span', { class: 'status ' + s.cls, text: s.text, title: s.title });
  };

  function list(items) { return U.el('ul', { class: 'bul' }, items.map(function (i) { return U.el('li', { text: i }); })); }
  function para(t) { return U.el('p', { text: t }); }

  Lab.renderTechInfo = function (container, t) {
    U.clear(container);
    var head = U.el('div', { class: 'info-head' }, [
      U.el('div', null, [U.el('h3', { text: t.name }), U.el('p', { class: 'info-tag', text: t.tagline })]),
      Lab.statusBadge(t.status)
    ]);
    container.appendChild(head);
    if (t.statusNote) container.appendChild(U.el('p', { class: 'status-note', text: t.statusNote }));
    container.appendChild(U.el('p', { class: 'info-summary', text: t.summary }));

    var tabs = [
      ['How it works', function () { return para(t.how); }],
      ['Architecture', function () { return para(t.architecture); }]
    ];
    if (t.failure) tabs.push(['Failure behaviour', function () { return para(t.failure); }]);
    tabs.push(
      ['Advantages', function () { return list(t.pros); }],
      ['Disadvantages', function () { return list(t.cons); }],
      ['Suitable applications', function () { return list(t.applications); }],
      ['Multi-UAV limitations', function () { return para(t.limitations); }],
      ['Why select it', function () { return para(t.whySelect); }],
      ['Why reject it', function () { return para(t.whyReject); }]
    );
    if (t.scenario) tabs.push(['Practical scenario', function () { return para(t.scenario); }]);
    if (t.extraTabs) t.extraTabs.forEach(function (x) { tabs.push([x.title, function () { return U.el('div', { html: x.html }); }]); });

    var bar = U.el('div', { class: 'tabs', role: 'tablist' }), body = U.el('div', { class: 'tab-body' });
    tabs.forEach(function (tb, i) {
      var b = U.el('button', { class: 'tab' + (i === 0 ? ' on' : ''), type: 'button', role: 'tab', text: tb[0] });
      b.addEventListener('click', function () {
        Array.from(bar.children).forEach(function (x) { x.classList.toggle('on', x === b); });
        U.clear(body).appendChild(tb[1]());
      });
      bar.appendChild(b);
    });
    body.appendChild(tabs[0][1]());
    container.appendChild(U.el('div', { class: 'info-card' }, [bar, body]));

    if (t.terms && t.terms.length) {
      var terms = U.el('div', { class: 'terms' }, [U.el('h4', { text: 'Key terms' })]);
      var dl = U.el('dl');
      t.terms.forEach(function (id) {
        var g = Lab.glossaryById(id);
        if (!g) return;
        dl.appendChild(U.el('dt', { text: g.term }));
        dl.appendChild(U.el('dd', { text: g.def }));
      });
      terms.appendChild(dl);
      container.appendChild(terms);
    }
  };
})();
