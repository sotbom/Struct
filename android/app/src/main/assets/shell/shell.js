/* Runs before the prototype's own scripts, so the prototype's files stay as they are. It gives the page
   the phone's real vibration, tells the app which background to put behind the bars, and answers Back. */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  Object.defineProperty(navigator, 'vibrate', { configurable: true, value: p => { Shell.buzz([].concat(p).join()); return true; } });

  const shown = n => !!n && n.classList.contains('on') && !n.inert;
  const visible = n => !!n && getComputedStyle(n).visibility === 'visible';
  const backToScrolling = () => [...document.querySelectorAll('#pane button')].find(b => /Back to scrolling/.test(b.textContent) && b.getClientRects().length && visible(b));

  /* true: something closed. false: nothing left to close, so the app steps aside and keeps its state */
  window.shellBack = () => {
    const other = $('#other'), card = $('#card'), ask = $('#ask');
    if (shown($('#welcome'))) return false;
    if (shown(ask)) { $('[data-q=x]', ask)?.click(); return true; }
    if (shown(other)) { const no = $('[data-a=no]', card); if (shown(card)) { no?.click(); return !!no; } if (visible($('#fan'))) { $('#dot').click(); return true; } return false; }
    if (shown($('#sheet'))) { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return true; }
    const b = backToScrolling(); if (b) { b.click(); return true; }
    const tab = $('#tabs [aria-current=page]'); if (tab && tab.dataset.t !== 'today' && !$('#app').classList.contains('touring')) { $('#tabs [data-t=today]').click(); return true; }
    return false;
  };

  /* On a page longer than the phone, like Analytics, #app grew past the screen and took the tabs with it.
     This keeps it at the screen's height until the prototype does so itself */
  const fix = document.createElement('style'); fix.textContent = 'body{grid-template-rows:minmax(0,1fr)}'; document.head.append(fix);

  addEventListener('DOMContentLoaded', () => {
    const app = $('#app'), look = () => Shell.look(getComputedStyle(app).backgroundColor), plan = () => Shell.planning(!!$('#pane .armed'));
    look(); plan();
    new MutationObserver(look).observe(document.documentElement, { attributes: true });
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => requestAnimationFrame(look));
    new MutationObserver(plan).observe($('#pane'), { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });
  });
})();
