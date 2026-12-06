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
  const ios = (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) && !standalone && !app;
  const btn = document.getElementById('fsBtn'), upd = () => { if (btn) btn.style.display = (canFS && !isFS()) || ios ? '' : 'none'; };
  document.addEventListener('fullscreenchange', upd); document.addEventListener('webkitfullscreenchange', upd);
  document.addEventListener('click', e => { if (e.target.closest('[data-act="fullscreen"]')) { if (canFS) goFS(); else if (ios) iosHelp(true); } });
  // on a phone, the first tap anywhere switches to full screen by itself
  if (canFS && matchMedia('(pointer:coarse)').matches) { const once = () => { window.removeEventListener('pointerup', once, true); goFS(); }; window.addEventListener('pointerup', once, true); }
  upd();
  // Android Chrome: offer "Install app" (opens full screen from its own icon, no browser bar at all)
  let instEv = null; const ib = document.getElementById('instBtn');
  window.addEventListener('beforeinstallprompt', e => { if (app || standalone) return; e.preventDefault(); instEv = e; if (ib) ib.style.display = ''; });
  window.addEventListener('appinstalled', () => { instEv = null; if (ib) ib.style.display = 'none'; });
  document.addEventListener('click', e => { if (!e.target.closest('[data-act="install"]') || !instEv) return; instEv.prompt(); instEv.userChoice.finally(() => { instEv = null; if (ib) ib.style.display = 'none'; }); });
  // iPhone / iPad in Safari: only Add to Home Screen gives full screen
  function iosHelp(big) {
    const old = document.getElementById('a2hs'); if (old) old.remove();
    if (big) { const m = document.createElement('div'); m.id = 'a2hsBig';
      m.innerHTML = '<div><h3>PLAY FULL SCREEN ON IPHONE</h3><ol><li>Tap the <b>Share</b> button in Safari (square with an arrow up)</li><li>Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b></li><li>Open <b>Idikkalam</b> from the new icon on your Home Screen</li></ol><p>It opens like an app, with no bars at the top.</p><button class="btn small gold">GOT IT</button></div>';
      m.querySelector('button').onclick = () => m.remove(); document.body.appendChild(m); return; }
  }
  if (ios && !localStorage.getItem('kk_a2hs_hide')) {
    const b = document.createElement('div'); b.id = 'a2hs';
    b.innerHTML = 'For full screen: tap <b>Share</b> <svg viewBox="0 0 24 24" width="16" height="16" style="vertical-align:-3px"><path d="M12 3v12M7 8l5-5 5 5" fill="none" stroke="#ffd84a" stroke-width="2.4"/><path d="M5 12v8h14v-8" fill="none" stroke="#ffd84a" stroke-width="2.4"/></svg> then <b>Add to Home Screen</b><button aria-label="Close">&times;</button>';
    b.querySelector('button').onclick = () => { b.remove(); try { localStorage.setItem('kk_a2hs_hide', '1'); } catch (e) {} };
    document.body.appendChild(b);
  }
})();
