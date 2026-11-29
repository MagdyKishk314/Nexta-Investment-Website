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
  // Services mega menu: categories on the left, their services on the right.
  var mega = nav.querySelector('.has-mega');
  var megaToggle = mega && mega.querySelector('.mega-toggle');
  var desktop = window.matchMedia('(min-width: 901px)');
  var hoverCapable = window.matchMedia('(hover: hover)');

  function setMega(open) {
    if (!mega) return;
    mega.classList.toggle('open', open);
    megaToggle.setAttribute('aria-expanded', String(open));
  }
  function activateGroup(group) {
    mega.querySelectorAll('.mega-group').forEach(function (g) {
      var on = g === group;
      g.classList.toggle('is-active', on);
      g.querySelector('.mega-cat').setAttribute('aria-expanded', String(on));
    });
  }

  if (megaToggle) {
    megaToggle.addEventListener('click', function () {
      setMega(megaToggle.getAttribute('aria-expanded') !== 'true');
    });

    mega.querySelectorAll('.mega-group').forEach(function (group) {
      var cat = group.querySelector('.mega-cat');
      // Desktop: pointing at or focusing a category shows its services.
      cat.addEventListener('mouseenter', function () { if (desktop.matches) activateGroup(group); });
      cat.addEventListener('focus', function () { if (desktop.matches) activateGroup(group); });
      // Click/tap: desktop switches category; phones expand/collapse it in place.
      cat.addEventListener('click', function () {
        if (desktop.matches) { activateGroup(group); return; }
        var open = !group.classList.contains('is-open');
        group.classList.toggle('is-open', open);
        cat.setAttribute('aria-expanded', String(open));
      });
    });

    // Desktop hover opens/closes the whole menu (with a short grace period).
    var closeTimer;
    mega.addEventListener('mouseenter', function () {
      if (!desktop.matches || !hoverCapable.matches) return;
      clearTimeout(closeTimer);
      setMega(true);
    });
    mega.addEventListener('mouseleave', function () {
      if (!desktop.matches || !hoverCapable.matches) return;
      closeTimer = setTimeout(function () { setMega(false); }, 180);
    });

    document.addEventListener('click', function (e) {
      if (!mega.contains(e.target)) setMega(false);
    });
    mega.addEventListener('focusout', function (e) {
      if (desktop.matches && !mega.contains(e.relatedTarget)) setMega(false);
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (mega && mega.classList.contains('open')) { setMega(false); megaToggle.focus(); return; }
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

  // Privacy page: change the cookie choice (window.nxConsent comes from track.js).
  document.addEventListener('click', function (e) {
    var btn = e.target.closest && e.target.closest('[data-consent]');
    if (!btn || !window.nxConsent) return;
    window.nxConsent(btn.getAttribute('data-consent'));
    var note = document.querySelector('.consent-change-status');
    if (note) note.textContent = btn.getAttribute('data-consent') === 'granted' ? 'Analytics cookies are on. Thank you.' : 'Analytics cookies are off.';
  });

  // Homepage "From the blog" strip: stays hidden until there are published posts.
  var strip = document.getElementById('blog-strip');
  if (strip && window.fetch) {
    fetch('/api/posts?limit=3', { headers: { Accept: 'application/json' } })
      .then(function (res) { return res.ok ? res.json() : { posts: [] }; })
      .then(function (data) {
        if (!data.posts || !data.posts.length) return;
        var list = strip.querySelector('.post-grid');
        data.posts.forEach(function (p) {
          var li = document.createElement('li');
          var card = document.createElement('article');
          card.className = 'post-card';
          var media = document.createElement('div');
          media.className = 'post-media' + (p.cover ? '' : ' post-media-empty');
          var img = document.createElement('img');
          img.alt = '';
          img.loading = 'lazy';
          img.src = p.cover || '/assets/logo-mark.svg';
          if (!p.cover) img.className = 'post-media-mark';
          media.appendChild(img);
          var text = document.createElement('div');
          text.className = 'post-text';
          var date = document.createElement('p');
          date.className = 'post-date';
          date.textContent = p.dateText;
          var h = document.createElement('h3');
          var a = document.createElement('a');
          a.href = p.url;
          a.textContent = p.title;
          h.appendChild(a);
          var sum = document.createElement('p');
          sum.textContent = p.summary;
          text.appendChild(date);
          text.appendChild(h);
          text.appendChild(sum);
          card.appendChild(media);
          card.appendChild(text);
          li.appendChild(card);
          list.appendChild(li);
        });
        strip.hidden = false;
      })
      .catch(function () {});
  }

  // Contact form
  var form = document.getElementById('contact-form');
  if (!form) return;

  // Pricing buttons preselect the matching option in the form
  document.querySelectorAll('[data-pricing]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (form.elements.pricing) form.elements.pricing.value = btn.getAttribute('data-pricing');
    });
  });
  // Service pages link here as /?pricing=Pay%20per%20hour#contact
  var wanted = new URLSearchParams(window.location.search).get('pricing');
  if (wanted && form.elements.pricing) {
    var match = Array.prototype.some.call(form.elements.pricing.options, function (o) { return o.value === wanted || o.text === wanted; });
    if (match) form.elements.pricing.value = wanted;
  }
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
    // Lets the admin's Leads view show where this visitor came from.
    if (window.nxSession) data.set('_sid', window.nxSession);
    data.set('_page', window.location.pathname);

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
        if (window.nxTrack) window.nxTrack('lead');
        if (window.fbq) window.fbq('track', 'Lead');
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
