// iPhone/iPad: stop the zoom on a quick double tap. `touch-action: manipulation` (in every page's CSS)
// does not cover every spot on iOS (empty space below the page, positioned overlays), so the second
// tap of a quick pair has its default action (the zoom) cancelled here, and the click it would have
// made is sent by hand so fast tapping in games still counts. Drags, pinches and text fields are left alone.
if (/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 0) {
  const QUICK = 350; // ms between taps that iOS treats as a double tap
  const SLOP = 10; // px a tap may wander
  let lastTap = -Infinity;
  let start = null;
  document.addEventListener('touchstart', (e) => {
    start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  document.addEventListener('touchend', (e) => {
    const touch = e.changedTouches[0];
    const tap = start && e.touches.length === 0 && e.changedTouches.length === 1
      && Math.hypot(touch.clientX - start.x, touch.clientY - start.y) <= SLOP;
    start = null;
    if (!tap) return;
    const quick = e.timeStamp - lastTap < QUICK;
    lastTap = e.timeStamp;
    if (!quick || e.target.closest?.('input, textarea, select, [contenteditable]')) return;
    e.preventDefault();
    const target = document.elementFromPoint(touch.clientX, touch.clientY) ?? e.target;
    target.dispatchEvent(new MouseEvent('click', {
      bubbles: true, cancelable: true, view: window, clientX: touch.clientX, clientY: touch.clientY,
    }));
  }, { passive: false });
}
