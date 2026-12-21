// Movement only. The app works the same with this file missing: nothing here reads or changes your records.
(function () {
  'use strict';
  const root = document.documentElement;
  const still = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPRING = 'cubic-bezier(.2,.9,.25,1.12)', OUT = 'cubic-bezier(.2,.8,.2,1)';

  // ---- Figures: each digit that changes slides out, and the new one slides in ----
  // The element already holds the right text when this is called, so a stopped animation never shows a wrong amount.
  function digits(el, was, up) {
    const now = el.textContent;
    if (still() || !el.animate || document.hidden || was === now) return;
    const from = up ? 1 : -1, old = was.padStart(now.length, ' ').slice(-Math.max(now.length, 1));
    el.innerHTML = [...now].map((c, i) => `<span class="dg" style="position:relative;display:inline-block">${c}</span>`).join('');
    let last = null, order = 0;
    // Only the newest roll may put its number back.
    const turn = el.rollTurn = (el.rollTurn || 0) + 1;
    [...el.children].forEach((s, i) => {
      if (old[i] === now[i]) return;
      const delay = order++ * 34;
      last = s.animate([{ transform: `translateY(${from * 55}%)`, opacity: 0, filter: 'blur(5px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 460, delay, easing: SPRING, fill: 'backwards' });
      if (old[i] && old[i] !== ' ') {
        const g = document.createElement('span');
        g.textContent = old[i];
        g.setAttribute('aria-hidden', 'true');
        g.style.cssText = 'position:absolute;left:0;top:0;opacity:0';
        s.appendChild(g);
        g.animate([{ transform: 'none', opacity: 1, filter: 'blur(0)' }, { transform: `translateY(${-from * 55}%)`, opacity: 0, filter: 'blur(5px)' }], { duration: 260, delay, easing: 'ease-in', fill: 'backwards' });
      }
    });
    const rest = () => { if (turn === el.rollTurn && el.isConnected && el.querySelector('.dg')) el.textContent = now; };
    if (last) last.onfinish = rest; else rest();
    setTimeout(rest, 1600);
  }

  // ---- Switches between options: the white thumb slides to the one you chose ----
  const seen = {};
  function place(seg, glide) {
    const on = seg.querySelector('input:checked');
    if (!on || !seg.offsetWidth) return;
    let t = seg.querySelector('.thumb');
    if (!t) { t = document.createElement('i'); t.className = 'thumb'; t.setAttribute('aria-hidden', 'true'); seg.appendChild(t); seg.classList.add('slides'); }
    const l = on.closest('label'), to = { x: l.offsetLeft, w: l.offsetWidth }, was = seen[on.name];
    const put = p => { t.style.width = p.w + 'px'; t.style.transform = `translateX(${p.x}px)`; };
    if (glide && was && was.on !== on.value && !still()) {
      t.style.transition = 'none'; put(was); t.getBoundingClientRect(); t.style.transition = '';
    } else if (!glide) { t.style.transition = 'none'; put(to); t.getBoundingClientRect(); t.style.transition = ''; }
    put(to);
    seen[on.name] = { ...to, on: on.value };
  }
  const placeAll = () => document.querySelectorAll('.seg').forEach(s => { if (!s.classList.contains('slides')) place(s, true); });
  document.addEventListener('change', e => { const s = e.target.closest && e.target.closest('.seg'); if (s && s.isConnected) place(s, true); });
  window.addEventListener('resize', () => document.querySelectorAll('.seg').forEach(s => place(s, false)));

  // ---- Sheets ----
  // The real sheet closes at once. A copy without names or ids slides away in its place.
  function leave(dialog, at) {
    if (still() || !dialog.animate || document.hidden) return;
    const g = document.createElement('div');
    g.className = 'ghost-sheet';
    g.setAttribute('aria-hidden', 'true');
    g.innerHTML = dialog.innerHTML;
    g.querySelectorAll('[id],[name],[data-act],[for]').forEach(e => ['id', 'name', 'data-act', 'for'].forEach(a => e.removeAttribute(a)));
    g.querySelectorAll('.toast').forEach(e => e.remove());
    g.style.height = dialog.offsetHeight + 'px';
    const veil = document.createElement('div');
    veil.style.cssText = 'position:fixed;inset:0;z-index:89;background:var(--veil);pointer-events:none';
    document.body.append(veil, g);
    g.scrollTop = dialog.scrollTop;
    const o = { duration: 300, easing: 'cubic-bezier(.5,0,.9,.6)', fill: 'forwards' };
    veil.animate([{ opacity: 1 }, { opacity: 0 }], o);
    g.animate([{ transform: `translateY(${at || 0}px)` }, { transform: 'translateY(100%)' }], o).onfinish = () => { g.remove(); veil.remove(); };
    setTimeout(() => { g.remove(); veil.remove(); }, 700);
  }
  // ---- Notes ----
  // The piece itself travels from the note you tapped to its place on the pile. There is no copy to swap, so nothing can blink when it lands.
  const moves = e => !still() && !!e.animate && !document.hidden;
  function fly(from, piece) {
    if (!moves(piece)) return;
    const slot = piece.parentNode.getBoundingClientRect(), a = from.getBoundingClientRect(), x = a.left + a.width / 2 - slot.left - slot.width / 2, y = a.top + a.height / 2 - slot.top - slot.height / 2;
    piece.animate([{ transform: `translate(${x}px, ${y}px) scale(${a.width / piece.firstElementChild.offsetWidth}) rotate(0deg)` }, { transform: `translate(0px, 0px) scale(1) ${piece.style.transform}` }], { duration: 340, easing: 'cubic-bezier(.3,.7,.2,1)' });
  }
  function appear(e) { if (moves(e)) e.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: 'ease-out' }); }
  function vanish(e) {
    if (!moves(e)) { e.remove(); return; }
    e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, easing: 'ease-out', fill: 'forwards' }).onfinish = () => e.remove();
    setTimeout(() => e.remove(), 400);
  }
  // An amount that runs to its new value. Tapping again only moves the finish line, it never starts over.
  function count(el, to, say) {
    const from = el.at || 0, cents = to - Math.floor(to), turn = el.turn = (el.turn || 0) + 1;
    const end = () => { if (turn === el.turn) { el.at = to; el.textContent = say(to); } };
    if (!moves(el) || Math.abs(to - from) < 1) { end(); return; }
    let t0 = null;
    const step = t => {
      if (turn !== el.turn || !el.isConnected) return;
      if (t0 === null) t0 = t;
      const p = Math.min(1, (t - t0) / 260);
      if (p === 1) { end(); return; }
      el.at = Math.round(from + (to - from) * (1 - (1 - p) ** 3) - cents) + cents;
      el.textContent = say(el.at);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    setTimeout(end, 600);
  }
  function under() {
    const any = !!document.querySelector('dialog[open]');
    const shell = document.querySelector('.shell');
    if (any && !root.classList.contains('under')) shell.style.transformOrigin = `50% ${Math.round(window.scrollY + window.innerHeight * 0.4)}px`;
    root.classList.toggle('under', any);
  }
  document.querySelectorAll('dialog').forEach(d => {
    const close = d.close.bind(d);
    let dragged = 0, was = false;
    d.close = v => { if (d.open) leave(d, dragged); dragged = 0; d.style.transform = ''; close(v); under(); };
    d.addEventListener('close', under);
    new MutationObserver(() => {
      // New contents in a sheet that stays open come in from the side.
      if (d.open && was && !still() && d.children[1] && d.animate) [...d.children].slice(1).forEach(c => c.animate([{ transform: 'translateX(26px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: OUT }));
      was = d.open;
    }).observe(d, { childList: true });
    new MutationObserver(() => { was = d.open; under(); placeAll(); }).observe(d, { attributes: true, attributeFilter: ['open'] });

    // Pull the top of a sheet down to close it.
    let y0 = null;
    d.addEventListener('pointerdown', e => { const h = e.target.closest('.sheet-head'); if (h && !e.target.closest('button')) { y0 = e.clientY; h.setPointerCapture(e.pointerId); } });
    d.addEventListener('pointermove', e => { if (y0 === null) return; dragged = Math.max(0, e.clientY - y0); d.style.transform = `translateY(${dragged}px)`; });
    const end = () => {
      if (y0 === null) return;
      y0 = null;
      const at = dragged;
      const b = d.querySelector('.sheet-head button');
      if (at > 110 && b) { b.click(); if (d.open) { d.style.transform = ''; dragged = 0; } return; }
      dragged = 0;
      d.style.transform = '';
      if (at && !still()) d.animate([{ transform: `translateY(${at}px)` }, { transform: 'none' }], { duration: 380, easing: SPRING });
    };
    d.addEventListener('pointerup', end);
    d.addEventListener('pointercancel', end);
  });

  // Whatever the app draws, its option switches get their thumb.
  new MutationObserver(placeAll).observe(document.body, { childList: true, subtree: true });

  // ---- Start-up ----
  let ready;
  const started = new Promise(r => { ready = r; });
  const splash = document.getElementById('splash');
  function go() { root.classList.add('ready'); ready(); if (splash) { splash.classList.add('done'); setTimeout(() => splash.remove(), 460); } }
  if (!splash || still()) { if (splash) splash.remove(); root.classList.add('ready'); ready(); }
  else setTimeout(go, 1220);

  window.SikaFx = { fly, appear, vanish, count, digits, still, started };
})();
