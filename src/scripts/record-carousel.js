export function initialiseRecordCarousel(track, win = window) {
  const cards = [...track.querySelectorAll('[data-record-card]')];
  if (!cards.length) return;
  let active = cards[0];
  let settling;
  const mark = (card) => {
    active = card;
    cards.forEach((item) => item.classList.toggle('is-active', item === card));
  };
  const remember = (card) => {
    const url = new URL(win.location.href);
    url.hash = card.id;
    if (url.hash !== win.location.hash) win.history.replaceState(win.history.state, '', url);
  };
  const center = (card, behavior = 'instant') => {
    const rect = card.getBoundingClientRect();
    const left = track.scrollLeft + rect.left - track.getBoundingClientRect().left
      + rect.width / 2 - track.clientWidth / 2;
    mark(card);
    track.scrollTo({ left, behavior });
  };
  const restore = () => {
    win.clearTimeout(settling);
    let id;
    try { id = decodeURIComponent(win.location.hash.slice(1)); } catch { id = ''; }
    center(cards.find((card) => card.id === id) ?? cards[0]);
  };
  const nearest = () => {
    const middle = track.getBoundingClientRect().left + track.clientWidth / 2;
    return cards.reduce((best, card) => {
      const distance = (item) => {
        const rect = item.getBoundingClientRect();
        return Math.abs(rect.left + rect.width / 2 - middle);
      };
      return distance(card) < distance(best) ? card : best;
    });
  };
  track.addEventListener('scroll', () => {
    mark(nearest());
    win.clearTimeout(settling);
    settling = win.setTimeout(() => remember(nearest()), 150);
  }, { passive: true });
  // Save before the link navigates, even if its card has not finished scrolling.
  track.addEventListener('click', (event) => {
    if (event.target.closest('button')) return;
    const card = event.target.closest('[data-record-card]');
    if (!cards.includes(card)) return;
    win.clearTimeout(settling);
    remember(card);
    if (!event.target.closest('a')) center(card, 'smooth');
  });
  track.closest('.carousel-shell').querySelectorAll('[data-carousel]').forEach((control) => {
    control.addEventListener('click', () => {
      const direction = control.classList.contains('next') ? 1 : -1;
      const card = cards[(cards.indexOf(active) + direction + cards.length) % cards.length];
      remember(card);
      center(card, win.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
    });
  });
  win.addEventListener('pageshow', restore);
  win.addEventListener('load', restore, { once: true });
  win.addEventListener('hashchange', restore);
  win.addEventListener('resize', () => center(active));
  restore();
}

export function initialiseRecordCarousels(root = document) {
  root.querySelectorAll('[data-record-carousel]').forEach((track) => initialiseRecordCarousel(track));
}
