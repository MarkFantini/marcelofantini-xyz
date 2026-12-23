// Without this script every note is open. With it, a note under the line opens by its number; a
// note at the side is always open, and the number only takes the reader there.
(() => {
  const isAtSide = (note) => getComputedStyle(note).float === 'right';
  const find = (link) => document.getElementById(decodeURIComponent(link.hash.slice(1)));
  const refs = () => document.querySelectorAll('.note-ref');

  const update = () => {
    for (const ref of refs()) {
      const note = find(ref);
      if (isAtSide(note)) ref.removeAttribute('aria-expanded');
      else ref.setAttribute('aria-expanded', note.classList.contains('open'));
    }
  };

  /** An address that ends in a note, as in a shared link, opens that note. */
  const openFromAddress = () => {
    const note = location.hash && find(location);
    if (note && note.classList.contains('side-note')) {
      note.classList.add('open');
      note.scrollIntoView({ block: 'nearest' });
    }
    update();
  };

  document.documentElement.classList.add('notes-close');
  document.addEventListener('DOMContentLoaded', openFromAddress);
  addEventListener('hashchange', openFromAddress);
  matchMedia('(width >= 64rem)').addEventListener('change', update);

  document.addEventListener('click', (event) => {
    const link = event.target.closest('.note-ref, .note-back');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = find(link);
    if (link.matches('.note-back')) {
      link.closest('.side-note').classList.remove('open');
      target.focus();
    } else if (isAtSide(target)) {
      target.querySelector('.note-back').focus({ preventScroll: true });
      target.scrollIntoView({ block: 'nearest' });
    } else if (target.classList.toggle('open')) {
      target.scrollIntoView({ block: 'nearest' });
    }
    update();
  });

  // On paper each note comes after its paragraph, not in the middle of it.
  let moved = [];
  addEventListener('beforeprint', () => {
    moved = [...document.querySelectorAll('.p > .side-note')].map((note) => {
      const place = document.createComment('');
      note.replaceWith(place);
      place.parentElement.append(note);
      return [note, place];
    });
  });
  addEventListener('afterprint', () => {
    for (const [note, place] of moved) place.replaceWith(note);
    moved = [];
  });
})();
