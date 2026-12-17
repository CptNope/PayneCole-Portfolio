/* Page behaviour. Everything here is an enhancement: the page reads and links work without it. */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  /* ---- tiles: turn the plain link list into picture tiles ---- */
  $$('#tile-list a').forEach(function (a) {
    var s = a.dataset.s, name = a.textContent, look = a.dataset.look;
    a.textContent = '';
    var ph = document.createElement('span'); ph.className = 'ph';
    var img = document.createElement('img');
    img.src = 'assets/renders/' + (s === 'exterior-south-east' ? 'hero-1200' : s + '-800') + '.jpg';
    img.srcset = s === 'exterior-south-east' ? 'assets/renders/hero-1200.jpg 1200w, assets/renders/hero-2400.jpg 2400w'
      : 'assets/renders/' + s + '-800.jpg 800w, assets/renders/' + s + '-1600.jpg 1600w';
    img.sizes = '(max-width: 700px) 100vw, 46vw'; img.loading = 'lazy'; img.width = 1600; img.height = 1000;
    img.alt = name + ', ' + look.toLowerCase() + ' render';
    ph.appendChild(img); a.appendChild(ph);
    var cap = document.createElement('span'); cap.className = 'cap';
    cap.innerHTML = '<span></span><span></span>'; cap.firstChild.textContent = name; cap.lastChild.textContent = look;
    a.appendChild(cap); a.parentNode.classList.add('reveal');
  });

  /* ---- lightbox ---- */
  var lb = $('#lightbox');
  if (lb && lb.showModal) {
    $$('#tile-list a').forEach(function (a) {
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        $('#lb-img').src = a.href; $('#lb-img').alt = $('img', a).alt;
        $('#lb-cap').textContent = $('.cap', a).firstChild.textContent + ' · ' + a.dataset.look;
        lb.showModal();
      });
    });
    $('#lb-close').addEventListener('click', function () { lb.close(); });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target.id === 'lb-img') lb.close(); });
    lb.addEventListener('close', function () { $('#lb-img').src = ''; });
  }

  /* ---- entrances: each part rises as it comes into view, staggered with its neighbours ---- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      var n = 0;
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.style.setProperty('--d', Math.min(n++, 5) * 80 + 'ms'); en.target.classList.add('in'); io.unobserve(en.target);
      });
    }, { rootMargin: '0px 0px 6% 0px' });
    reveals.forEach(function (el) { if (el.getBoundingClientRect().top > window.innerHeight * 0.9) io.observe(el); });
  }

  /* ---- hero: slow crossfade between the three exteriors ---- */
  var heroImgs = $$('.hero-media img'), hi = 0, heroTimer = 0;
  function heroNext() { heroImgs[hi].classList.remove('on'); hi = (hi + 1) % heroImgs.length; heroImgs[hi].classList.add('on'); }
  function heroRun() { clearInterval(heroTimer); if (!reduce && !document.hidden && heroImgs.length > 1) heroTimer = setInterval(heroNext, 6500); }
  document.addEventListener('visibilitychange', heroRun); heroRun();

  /* ---- exteriors: the triptych rises with the scroll ---- */
  var trip = $('.triptych'), stage = $('.triptych-stage');
  if (trip && !reduce) {
    var ticking = false;
    var setP = function () {
      ticking = false;
      var r = trip.getBoundingClientRect(), span = r.height - window.innerHeight;
      var p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 1;
      stage.style.setProperty('--p', (p * p * (3 - 2 * p)).toFixed(4));
    };
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(setP); } }, { passive: true });
    window.addEventListener('resize', setP); setP();
  }

  /* ---- 360 rooms ---- */
  var box = $('#pano'), canvas = $('#pano-canvas'), note = $('#pano-note');
  if (box && window.Pano) {
    var pano = new window.Pano(canvas), started = false, current = 'kitchen', touched = false;
    var START = { kitchen: 0, living: 0.9, 'main-bedroom': 0, porch: 0 };
    var show = function (room) {
      current = room;
      $$('.room').forEach(function (b) { var on = b.dataset.room === room; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      $('#pano-fallback').src = 'assets/pano/' + room + '-poster.jpg';
      if (!pano.ok) return;
      var big = pano.maxTex >= 6000 && window.innerWidth > 900;
      note.textContent = 'Loading the room…';
      pano.load('assets/pano/' + room + (big ? '-6000' : '-4096') + '.jpg', function (ok, why) {
        if (current !== room) return;
        if (!ok) { box.classList.remove('ready'); note.textContent = why === 'blocked' ? 'The 360° view works once the page is served from a website, not opened from a folder.' : 'This view could not be loaded.'; return; }
        box.classList.add('ready'); pano.yaw = START[room] || 0; pano.pitch = 0; pano.fov = 70; pano.draw();
        note.textContent = touched ? '' : 'Drag to look around';
        if (!touched && !reduce) { pano.spin = 0.05; pano.run(); }
      });
    };
    pano.onuse = function () { touched = true; note.textContent = ''; };
    if (!pano.ok) note.textContent = 'Your browser cannot show the 360° view here. The pictures below are flat crops of each room.';
    $$('.room').forEach(function (b) { b.addEventListener('click', function () { started = true; show(b.dataset.room); }); });
    $('#pano-in').addEventListener('click', function () { pano.zoom(-10); });
    $('#pano-out').addEventListener('click', function () { pano.zoom(10); });
    var full = $('#pano-full');
    if (!box.requestFullscreen) full.hidden = true;
    else {
      full.addEventListener('click', function () { if (document.fullscreenElement) document.exitFullscreen(); else box.requestFullscreen(); });
      document.addEventListener('fullscreenchange', function () { full.textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen'; });
    }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (en) {
        pano.visible = en[0].isIntersecting;
        if (pano.visible && !started) { started = true; show(current); }
        pano.run();
      }, { rootMargin: '300px 0px' }).observe(box);
    } else { show(current); }
  }

})();
