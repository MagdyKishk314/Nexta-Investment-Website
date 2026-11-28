(function () {
  'use strict';

  // Footer year
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  // Header border on scroll
  var header = document.querySelector('.site-header');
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
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('open')) { setNav(false); toggle.focus(); }
  });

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
