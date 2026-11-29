(function () {
  'use strict';

  // Footer year
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Header border on scroll
  var header = document.querySelector('.site-header');

  // Expose the real navbar height so CSS can size the hero to (screen height - navbar).
  function setHeaderHeight() {
    document.documentElement.style.setProperty('--header-h', header.offsetHeight + 'px');
  }
  setHeaderHeight();
  if ('ResizeObserver' in window) new ResizeObserver(setHeaderHeight).observe(header);
  else window.addEventListener('resize', setHeaderHeight);
  function onScroll() { header.classList.toggle('scrolled', window.scrollY > 8); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  // Mobile nav
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('site-nav');
  function setNav(open) {
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    nav.classList.toggle('open', open);
  }
  toggle.addEventListener('click', function () {
    setNav(toggle.getAttribute('aria-expanded') !== 'true');
  });
  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) setNav(false);
  });
  // Services dropdown (click/tap; desktop also opens on hover via CSS)
  var dropdown = nav.querySelector('.has-dropdown');
  var dropdownBtn = dropdown && dropdown.querySelector('.dropdown-toggle');
  function setDropdown(open) {
    if (!dropdown) return;
    dropdown.classList.toggle('open', open);
    dropdownBtn.setAttribute('aria-expanded', String(open));
  }
  if (dropdownBtn) {
    dropdownBtn.addEventListener('click', function () {
      setDropdown(dropdownBtn.getAttribute('aria-expanded') !== 'true');
    });
    document.addEventListener('click', function (e) {
      if (!dropdown.contains(e.target)) setDropdown(false);
    });
    dropdown.addEventListener('focusout', function (e) {
      if (!dropdown.contains(e.relatedTarget)) setDropdown(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (dropdown && dropdown.classList.contains('open')) { setDropdown(false); dropdownBtn.focus(); return; }
    if (nav.classList.contains('open')) { setNav(false); toggle.focus(); }
  });

  // Hero background video
  var hero = document.querySelector('.hero');
  var video = hero && hero.querySelector('.hero-video');
  if (video) {
    var videoToggle = hero.querySelector('.hero-video-toggle');
    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    var setPaused = function (paused) {
      videoToggle.classList.toggle('paused', paused);
      videoToggle.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
    };

    var showVideo = function () {
      hero.classList.add('has-video');
      videoToggle.hidden = false;
      if (reduceMotion.matches) { video.pause(); setPaused(true); }
    };

    if (video.readyState >= 2) showVideo();
    else video.addEventListener('loadeddata', showVideo, { once: true });

    // If no source can be played, keep the waveform fallback.
    var sources = video.querySelectorAll('source');
    var last = sources[sources.length - 1];
    if (last) last.addEventListener('error', function () { video.remove(); });

    videoToggle.addEventListener('click', function () {
      if (video.paused) { video.play(); setPaused(false); }
      else { video.pause(); setPaused(true); }
    });
  }

  // Contact form
  var form = document.getElementById('contact-form');
  if (!form) return;
  var status = form.querySelector('.form-status');
  var button = form.querySelector('button[type="submit"]');

  var messages = {
    name: 'Please enter your name.',
    email: 'Please enter a valid email address.',
    message: 'Please tell us what you need.'
  };

  function validateField(input) {
    var error = input.parentElement.querySelector('.error');
    var valid = input.checkValidity() && input.value.trim() !== '' || !input.required;
    input.setAttribute('aria-invalid', valid ? 'false' : 'true');
    if (error) error.textContent = valid ? '' : messages[input.name] || 'Please fill in this field.';
    return valid;
  }

  form.querySelectorAll('[required]').forEach(function (input) {
    input.addEventListener('blur', function () { validateField(input); });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    status.className = 'form-status';
    status.textContent = '';

    var fields = Array.prototype.slice.call(form.querySelectorAll('[required]'));
    var firstInvalid = null;
    fields.forEach(function (input) {
      if (!validateField(input) && !firstInvalid) firstInvalid = input;
    });
    if (firstInvalid) { firstInvalid.focus(); return; }

    var data = new URLSearchParams(new FormData(form));

    button.disabled = true;
    button.textContent = 'Sending…';
    fetch(form.action, { method: 'POST', body: data, headers: { Accept: 'application/json' } })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (json) {
          if (res.ok && json.ok) return json;
          var err = new Error(json.error || 'Request failed');
          err.fields = json.errors;
          throw err;
        });
      })
      .then(function () {
        form.reset();
        status.className = 'form-status ok';
        status.textContent = 'Thanks. We received your message and will get back to you about your campaign.';
      })
      .catch(function (err) {
        if (err.fields) {
          Object.keys(err.fields).forEach(function (name) {
            var input = form.elements[name];
            if (!input) return;
            input.setAttribute('aria-invalid', 'true');
            var slot = input.parentElement.querySelector('.error');
            if (slot) slot.textContent = err.fields[name];
          });
        }
        status.className = 'form-status err';
        status.textContent = err.fields
          ? 'Please check the highlighted fields.'
          : (err.message && err.message !== 'Request failed' && err.message !== 'Failed to fetch'
              ? err.message
              : 'Something went wrong sending your message. Please try again or contact us by email.');
      })
      .finally(function () {
        button.disabled = false;
        button.textContent = 'Send message';
      });
  });
})();
