/* English / Türkçe switch. Pages are written in English; when Turkish is on,
 * every visible text node and title/aria-label/placeholder is swapped for its
 * entry in Lab.trText (js/data/tr.js). Numbers are matched through {#}.
 * Text with no entry stays in English. */
(function () {
  'use strict';
  var Lab = window.Lab, NUM = /\d+(?:\.\d+)?/g, ATTRS = ['title', 'aria-label', 'placeholder', 'data-label'];
  var orig = new WeakMap(), lang = 'en', busy = false;
  try { lang = localStorage.getItem('lab-lang') === 'tr' ? 'tr' : 'en'; } catch (e) { /* storage blocked: default English */ }

  function lookup(s) {
    var D = Lab.trText || {}, t = s.trim();
    if (!t) return null;
    if (D[t]) return D[t];
    var nums = t.match(NUM);
    if (!nums) return null;
    var k = D[t.replace(NUM, '{#}')], i = 0;
    // {#2} picks the 2nd English number, for Turkish word order
    return k ? k.replace(/\{#(\d*)\}/g, function (_, n) { return n ? nums[n - 1] : nums[i++]; }) : null;
  }
  function swap(s) { var r = lookup(s); return r == null ? s : s.replace(s.trim(), r); }

  function apply(root) {
    if (lang !== 'tr' || !root) return;
    busy = true;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE|CODE|PRE)$/.test(p.tagName) || p.closest('pre, code')) continue;
      var v = swap(n.nodeValue);
      if (v !== n.nodeValue) { if (!orig.has(n)) orig.set(n, n.nodeValue); n.nodeValue = v; }
    }
    var els = root.querySelectorAll ? root.querySelectorAll('[' + ATTRS.join('],[') + ']') : [];
    Array.prototype.forEach.call(els, function (e) {
      ATTRS.forEach(function (a) {
        var v = e.getAttribute(a); if (!v) return;
        var t = swap(v);
        if (t !== v) { e.setAttribute('data-en-' + a, v); e.setAttribute(a, t); }
      });
    });
    busy = false;
  }
  function restore() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) if (orig.has(n)) { n.nodeValue = orig.get(n); orig.delete(n); }
    ATTRS.forEach(function (a) {
      document.querySelectorAll('[data-en-' + a + ']').forEach(function (e) { e.setAttribute(a, e.getAttribute('data-en-' + a)); e.removeAttribute('data-en-' + a); });
    });
  }

  new MutationObserver(function (list) {
    if (busy || lang !== 'tr') return;
    list.forEach(function (m) {
      if (m.type === 'characterData') { if (m.target.parentNode) apply(m.target.parentNode); }
      else if (m.type === 'attributes') apply(m.target.parentNode || m.target);
      else m.addedNodes.forEach(function (x) { apply(x.nodeType === 3 ? x.parentNode : x); });
    });
  }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });

  function set(l) {
    lang = l;
    try { localStorage.setItem('lab-lang', l); } catch (e) { /* storage blocked */ }
    document.documentElement.lang = l;
    if (l === 'tr') apply(document.body); else restore();
    btn.textContent = l === 'tr' ? 'English' : 'Türkçe';
    btn.setAttribute('aria-label', l === 'tr' ? 'Switch to English' : 'Türkçe’ye geç');
  }
  var btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'btn sm lang-btn';
  btn.addEventListener('click', function () { set(lang === 'tr' ? 'en' : 'tr'); });
  Lab.i18n = { set: set, lang: function () { return lang; } };
  document.addEventListener('DOMContentLoaded', function () {
    var side = document.querySelector('.sidebar'); side.insertBefore(btn, side.querySelector('nav'));
    set(lang);
  });
})();
