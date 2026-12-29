/* Runs before the prototype's own scripts, so the prototype's files stay as they are. It gives the page
   the phone's real vibration, tells the app which background to put behind the bars, and answers Back. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { Shell.buzz([].concat(p).join()); return true; } });

  // the only way to the internet that the page's own rules can't close
  for (const k of ['RTCPeerConnection', 'webkitRTCPeerConnection']) delete window[k];

  const shown = n => !!n && n.classList.contains('on') && !n.inert;
  const visible = n => !!n && getComputedStyle(n).visibility === 'visible';
  const backToScrolling = () => [...document.querySelectorAll('#pane button')].find(b => /Back to scrolling/.test(b.textContent) && b.getClientRects().length && visible(b));

  const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

  /* Back goes one step back in whatever is on top. true: something closed. false: nothing left to close, so the
     app steps aside and keeps its state */
  window.shellBack = () => {
    const other = $('#other'), card = $('#card'), ask = $('#ask'), sheet = $('#sheet');
    if (shown($('#rout'))) { escape(); return true; }
    if (shown($('#welcome'))) { if (!visible($('.w-top', $('#welcome')))) return false; escape(); return true; }
    if (shown(ask)) { ($('[data-q=back]:not([disabled])', ask) ?? $('[data-q=x]', ask))?.click(); return true; }
    if (shown($('#fold'))) { $('#fold').click(); return true; }
    if (shown(other)) {
      if (shown(card)) { const x = $('[data-a=x],[data-a=no]', card); x?.click(); return !!x; }
      if (other.classList.contains('fanned')) { $('#dot').click(); return true; } return false;
    }
    if (shown(sheet)) { const x = $('[data-a=x]', sheet); x ? x.click() : escape(); return true; }
    const b = backToScrolling(); if (b) { b.click(); return true; }
    if ($('#app').classList.contains('touring')) return false;
    const tab = $('#tabs [aria-current=page]'); if (tab && tab.dataset.t !== 'today') { $('#tabs [data-t=today]').click(); return true; }
    return false;
  };

  addEventListener('DOMContentLoaded', () => {
    const app = $('#app'), look = () => Shell.look(getComputedStyle(app).backgroundColor), plan = () => Shell.planning(!!$('#pane .armed'));
    look(); plan();
    // version 15 leaves the picture of a box you opened standing over the other screens once its sheet has closed. Goes when sheets.js hides it itself
    const sheet = $('#sheet'), hero = $('#hero'); new MutationObserver(() => { if (!sheet.classList.contains('on')) hero.style.visibility = 'hidden'; }).observe(sheet, { attributes: true, attributeFilter: ['class'] });
    new MutationObserver(look).observe(document.documentElement, { attributes: true });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(look));
    new MutationObserver(plan).observe($('#pane'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
})();
