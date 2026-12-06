/* Website only: full screen on phones (hides the browser's address bar), a FULL SCREEN button to get back in,
   and on iPhone Safari (which has no full-screen mode) a hint to use Add to Home Screen. Does nothing inside the Android app. */
(() => {
  const app = location.protocol === 'file:' || /; wv\)/.test(navigator.userAgent);
  const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone === true;
  const de = document.documentElement, req = de.requestFullscreen || de.webkitRequestFullscreen;
  const canFS = !app && !standalone && !!req && (document.fullscreenEnabled || document.webkitFullscreenEnabled);
  const isFS = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const goFS = () => {
    if (!canFS || isFS()) return;
    try { const r = req.call(de, { navigationUI: 'hide' }); if (r && r.then) r.then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {}
  };
  const btn = document.getElementById('fsBtn'), upd = () => { if (btn) btn.style.display = canFS && !isFS() ? '' : 'none'; };
  document.addEventListener('fullscreenchange', upd); document.addEventListener('webkitfullscreenchange', upd);
  document.addEventListener('click', e => { if (e.target.closest('[data-act="fullscreen"]')) goFS(); });
  // on a phone, the first tap anywhere switches to full screen by itself
  if (canFS && matchMedia('(pointer:coarse)').matches) { const once = () => { window.removeEventListener('pointerup', once, true); goFS(); }; window.addEventListener('pointerup', once, true); }
  upd();
  // iPhone / iPad in Safari: only Add to Home Screen gives full screen
  const ios = (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !standalone && !app;
  if (ios && !localStorage.getItem('kk_a2hs_hide')) {
    const b = document.createElement('div'); b.id = 'a2hs';
    b.innerHTML = 'For full screen: tap <b>Share</b> <svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px"><path d="M12 3v12M7 8l5-5 5 5" fill="none" stroke="#ffd84a" stroke-width="2.4"/><path d="M5 12v8h14v-8" fill="none" stroke="#ffd84a" stroke-width="2.4"/></svg> then <b>Add to Home Screen</b><button aria-label="Close">&times;</button>';
    b.querySelector('button').onclick = () => { b.remove(); try { localStorage.setItem('kk_a2hs_hide', '1'); } catch (e) {} };
    document.body.appendChild(b);
  }
})();
