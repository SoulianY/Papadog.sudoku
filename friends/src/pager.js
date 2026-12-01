// Shows a long list PAGE items at a time with 이전 / 다음 under it; the buttons hide when one page fits.
export const PAGE = 20;

// list: the <ul>/<ol>; nav: <nav class="pager"> holding [이전 button, page label, 다음 button].
// Returns show(items, toElement, page): page defaults to the one shown before, kept in range.
export function pager(list, nav) {
  const [prev, label, next] = nav.children;
  let items = [], toElement = null, page = 0;
  const pages = () => Math.max(1, Math.ceil(items.length / PAGE));
  function draw() {
    page = Math.min(Math.max(page, 0), pages() - 1);
    list.replaceChildren(...items.slice(page * PAGE, (page + 1) * PAGE).map(toElement));
    nav.hidden = pages() === 1;
    label.textContent = `${page + 1} / ${pages()}`;
    prev.disabled = page === 0;
    next.disabled = page === pages() - 1;
  }
  const turn = (step) => {
    page += step;
    draw();
    if (list.getBoundingClientRect().top < 0) list.scrollIntoView();
  };
  prev.addEventListener('click', () => turn(-1));
  next.addEventListener('click', () => turn(1));
  return (newItems, newToElement, start = page) => {
    items = newItems;
    toElement = newToElement;
    page = start;
    draw();
  };
}
