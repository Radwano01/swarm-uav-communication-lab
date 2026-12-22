/* Parts and Support page. Uses the helpers in radio-pages.js. */
(function () {
  'use strict';
  var Lab = window.Lab, U = Lab.util, R = Lab.rp, table = R.table, section = R.section;


  /* ---------- Parts and Support ---------- */
  function bom(list) {
    return table(['Part', 'Responsibility', 'Quantity'], list.map(function (p) { var pic = p.img ? '<button type="button" class="part-zoom" aria-label="Open photo: ' + p.part + '"><img class="part-img" src="' + p.img + '" alt="' + p.part + '" width="72" height="72"></button>' : '<span class="part-img part-none">No photo</span>';
      return ['<div class="part-row">' + pic + '<div>' + p.part + '<span class="why">' + p.maker + '</span></div></div>', p.role, String(p.n)]; }));
  }
  /** Click a part photo to see it large; click or Escape closes it. */
  function zoom(e) {
    var b = e.target.closest('.part-zoom'); if (!b) return;
    var img = b.querySelector('img'), box = U.el('div', { class: 'part-lightbox', role: 'dialog', 'aria-label': img.alt, tabindex: '-1' }, [
      U.el('img', { src: img.src, alt: img.alt }), U.el('div', { class: 'part-lightbox-cap', text: img.alt + ' \u00b7 click or press Esc to close' })]);
    function close() { box.remove(); document.removeEventListener('keydown', key); b.focus(); }
    function key(ev) { if (ev.key === 'Escape') close(); }
    box.addEventListener('click', close); document.addEventListener('keydown', key);
    document.body.appendChild(box); box.focus();
  }
  Lab.pages.budget = function (main) {
    var B = Lab.data.budget;
    if (!zoom.on) { document.addEventListener('click', zoom); zoom.on = true; }
    R.head(main, 'Parts', 'Parts and Support', 'The parts for each UAV and the ground station.');
    R.jumps(main, 'budget', [['bom', 'Parts for one UAV'], ['gcs', 'Ground station']]);
    section(main, 'budget-bom', 'Parts for one UAV communication node', 'The flight controller, battery and RC link are not part of this list.', [
      U.el('p', { class: 'tiny muted', text: B.credit }),
      bom(B.uav)]);
    section(main, 'budget-gcs', 'Parts for the ground station', 'The laptop is one the team already owns.', [bom(B.gcs)]);
  };

})();
