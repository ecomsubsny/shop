// Mobile menu
const toggle = document.querySelector('.menu-toggle');
const nav = document.getElementById('nav');
toggle.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  toggle.setAttribute('aria-expanded', open);
  toggle.innerHTML = open ? '<i class="fa-solid fa-xmark"></i>' : '<i class="fa-solid fa-bars"></i>';
});

// On small screens, tapping a menu item with a dropdown opens it instead of jumping
document.querySelectorAll('.nav-item > .nav-link').forEach(link => {
  link.addEventListener('click', e => {
    if (window.innerWidth <= 1000) {
      e.preventDefault();
      link.parentElement.classList.toggle('open');
    }
  });
});

// Close the mobile menu after choosing a link
nav.querySelectorAll('a:not(.nav-item > .nav-link)').forEach(a => {
  a.addEventListener('click', () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', false);
    toggle.innerHTML = '<i class="fa-solid fa-bars"></i>';
  });
});

// FAQ: keep only one answer open at a time
document.querySelectorAll('.faq details').forEach(d => {
  d.addEventListener('toggle', () => {
    if (d.open) document.querySelectorAll('.faq details').forEach(o => { if (o !== d) o.open = false; });
  });
});

// Current year in the footer
document.getElementById('year').textContent = new Date().getFullYear();

// Manhattan ZIP code guide: search + map pins
(function () {
  const input = document.getElementById('zip-filter');
  const rows = [...document.querySelectorAll('.zip-table tbody tr')];
  const empty = document.querySelector('.zip-empty');
  const pins = [...document.querySelectorAll('.map-pin')];
  if (!input || !rows.length) return;

  function setActive(hood) {
    rows.forEach(r => r.classList.toggle('is-active', r.dataset.hood === hood));
    pins.forEach(p => p.classList.toggle('is-active', p.dataset.hood === hood));
  }

  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    let shown = 0;
    rows.forEach(r => {
      const name = r.querySelector('th').textContent.toLowerCase();
      const zips = [...r.querySelectorAll('.zip')];
      const zipHit = q && /^\d+$/.test(q) && zips.some(z => z.textContent.startsWith(q));
      const hit = !q || name.includes(q) || zipHit;
      r.hidden = !hit;
      zips.forEach(z => z.classList.toggle('is-match', !!(zipHit && z.textContent.startsWith(q))));
      if (hit) shown++;
    });
    empty.hidden = shown > 0;
    setActive(null);
  });

  function pick(pin) {
    const hood = pin.dataset.hood;
    input.value = '';
    rows.forEach(r => { r.hidden = false; r.querySelectorAll('.zip').forEach(z => z.classList.remove('is-match')); });
    empty.hidden = true;
    setActive(hood);
    const row = rows.find(r => r.dataset.hood === hood);
    if (row) row.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  pins.forEach(pin => {
    pin.addEventListener('click', () => pick(pin));
    pin.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(pin); } });
  });
})();
