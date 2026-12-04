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
