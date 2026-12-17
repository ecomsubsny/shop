/* Service-page photo gallery: opens a photo larger in an overlay, with previous/next and keyboard support. */
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.gallery .gal-link'));
  if (!links.length) return;
  var box = document.createElement('div');
  box.className = 'gal-box';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Photo viewer');
  box.innerHTML =
    '<button class="gal-close" aria-label="Close">&times;</button>' +
    '<button class="gal-prev" aria-label="Previous photo">&#8249;</button>' +
    '<figure><figcaption></figcaption></figure>' +
    '<button class="gal-next" aria-label="Next photo">&#8250;</button>';
  document.body.appendChild(box);
  var cap = box.querySelector('figcaption'), img = null, cur = 0, last = null;

  function show(i) {
    cur = (i + links.length) % links.length;
    var a = links[cur], t = a.parentNode.querySelector('figcaption');
    if (!img) { img = document.createElement('img'); cap.parentNode.insertBefore(img, cap); }
    img.src = a.getAttribute('href');
    img.alt = a.querySelector('img').alt;
    cap.textContent = (t ? t.textContent : '') + '  ·  ' + (cur + 1) + ' / ' + links.length;
  }
  function open(i) { last = document.activeElement; show(i); box.classList.add('open'); document.body.style.overflow = 'hidden'; box.querySelector('.gal-close').focus(); }
  function close() { box.classList.remove('open'); document.body.style.overflow = ''; if (last) last.focus(); }

  links.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); open(i); }); });
  box.querySelector('.gal-close').addEventListener('click', close);
  box.querySelector('.gal-prev').addEventListener('click', function () { show(cur - 1); });
  box.querySelector('.gal-next').addEventListener('click', function () { show(cur + 1); });
  box.addEventListener('click', function (e) { if (e.target === box) close(); });
  document.addEventListener('keydown', function (e) {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(cur - 1);
    else if (e.key === 'ArrowRight') show(cur + 1);
  });
  var x0 = null;
  box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  box.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
  });
})();
