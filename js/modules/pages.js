/* References page. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util;
  Lab.pages = Lab.pages || {};

  Lab.pages.references = function (main) {
    main.appendChild(U.el('header', { class: 'mod-head' }, [U.el('div', null, [U.el('p', { class: 'kicker', text: 'Sources' }), U.el('h2', { text: 'References' }),
      U.el('p', { class: 'mod-intro', text: 'The standards, papers and official documentation behind the explanations and models in this lab. Prefer these primary sources when you write the team\u2019s report. Links point to the publisher, the standard body or an author copy.' })])]));
    var n = 0;
    Lab.data.references.forEach(function (g) {
      var ol = U.el('ol', { class: 'ref-list', start: n + 1 });
      g.items.forEach(function (r) {
        n++;
        var title = r.url ? U.el('a', { href: r.url, target: '_blank', rel: 'noopener noreferrer', text: r.t }) : U.el('em', { text: r.t });
        ol.appendChild(U.el('li', { class: 'ref' }, [U.el('div', null, [r.a + '. ', title, '. ' + r.v + (r.y ? ', ' + r.y : '') + '.']), U.el('div', { class: 'tiny muted', text: 'Used for: ' + r.used })]));
      });
      main.appendChild(U.el('section', { class: 'dec-block' }, [U.el('h3', { class: 'section-title', text: g.group }), U.el('p', { class: 'section-sub', text: g.note }), ol]));
    });
    main.appendChild(U.el('div', { class: 'callout' }, [U.el('strong', { text: 'Note. ' }), U.el('span', { text: 'Documentation pages (ROS 2, PX4, Linux wireless) change between versions; check the version that matches your installed software. Standards marked superseded remain valid background, but cite the current edition in formal documents.' })]));
  };
})();
