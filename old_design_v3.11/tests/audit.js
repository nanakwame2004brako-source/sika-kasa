// Paste into the console on tests/phone.html, or load it there. Returns what breaks on the screen that is showing:
// text under 4.5:1, controls under 44 px, anything wider than the screen, and text cut off.
window.sikaAudit = () => {
  const lum = c => { const [r, g, b] = c.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
  const rgba = s => (s.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number);
  const back = e => { for (; e; e = e.parentElement) { const c = rgba(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > .99) return c.slice(0, 3); } return [255, 250, 241]; };
  const root = document.querySelector('dialog[open]') || document.body;
  const seen = e => e.checkVisibility() && !e.closest('.sr,.skip,[aria-hidden="true"]') && e.getBoundingClientRect().width > 1;
  const low = new Set(), small = new Set(), wide = new Set(), cut = new Set();
  root.querySelectorAll('*').forEach(e => {
    if (!seen(e)) return;
    const r = e.getBoundingClientRect(), cs = getComputedStyle(e), name = `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(' ')[0]} "${(e.textContent || '').trim().slice(0, 24)}"`;
    if (r.right > innerWidth + 1 || r.left < -1) wide.add(name + ' ' + Math.round(r.right));
    if ([...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest(':disabled')) {
      const a = lum(rgba(cs.color).slice(0, 3)), b = lum(back(e)), k = (Math.max(a, b) + .05) / (Math.min(a, b) + .05);
      if (k < 4.5) low.add(`${name} ${k.toFixed(2)}`);
      if (e.scrollWidth > e.clientWidth + 1 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis') cut.add(name);
    }
    if (e.matches('button,select,summary,input:not([type=radio]):not([type=file]),textarea,label:has(input[type=radio])') && (r.height < 43.5 || r.width < 43.5)) small.add(`${name} ${Math.round(r.width)}x${Math.round(r.height)}`);
  });
  return { low: [...low], small: [...small], wide: [...wide], cut: [...cut], scrolls: document.documentElement.scrollWidth > innerWidth };
};
