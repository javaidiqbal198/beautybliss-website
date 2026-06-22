/* BeautyBliss — progressive enhancement (vanilla JS, no framework) */
(function () {
  'use strict';

  // Dropdown menus (user menu in header)
  document.querySelectorAll('[data-dropdown]').forEach(function (root) {
    var toggle = root.querySelector('[data-dropdown-toggle]');
    var menu = root.querySelector('[data-dropdown-menu]');
    if (!toggle || !menu) return;
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      var open = !menu.classList.contains('hidden');
      menu.classList.toggle('hidden');
      toggle.setAttribute('aria-expanded', String(!open));
    });
    document.addEventListener('click', function (e) {
      if (!root.contains(e.target)) {
        menu.classList.add('hidden');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  });

  // Dismissible flash messages
  document.querySelectorAll('[data-flash-close]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var flash = btn.closest('[data-flash]');
      if (flash) flash.remove();
    });
  });

  // Auto-dismiss flash after 6s
  setTimeout(function () {
    document.querySelectorAll('[data-flash]').forEach(function (el) {
      el.style.transition = 'opacity .4s';
      el.style.opacity = '0';
      setTimeout(function () { el.remove(); }, 400);
    });
  }, 6000);

  // Product image gallery (thumbnail → main)
  var mainImg = document.querySelector('[data-gallery-main]');
  if (mainImg) {
    document.querySelectorAll('[data-gallery-thumb]').forEach(function (thumb) {
      thumb.addEventListener('click', function () {
        mainImg.src = thumb.dataset.full || thumb.src;
        document.querySelectorAll('[data-gallery-thumb]').forEach(function (t) {
          t.classList.remove('ring-2', 'ring-brand-500');
        });
        thumb.classList.add('ring-2', 'ring-brand-500');
      });
    });
  }

  // Quantity steppers
  document.querySelectorAll('[data-qty]').forEach(function (wrap) {
    var input = wrap.querySelector('input');
    wrap.querySelectorAll('[data-qty-btn]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var step = parseInt(btn.dataset.qtyBtn, 10) || 1;
        var val = Math.max(1, (parseInt(input.value, 10) || 1) + step);
        input.value = val;
        if (wrap.dataset.autosubmit !== undefined) {
          var form = wrap.closest('form');
          if (form) form.submit();
        }
      });
    });
  });

  // Star-rating widget on review form
  document.querySelectorAll('[data-rating-input]').forEach(function (group) {
    var hidden = group.querySelector('input[type=hidden]');
    var stars = group.querySelectorAll('[data-star]');
    function paint(value) {
      stars.forEach(function (s) {
        s.classList.toggle('text-amber-400', parseInt(s.dataset.star, 10) <= value);
        s.classList.toggle('text-stone-300', parseInt(s.dataset.star, 10) > value);
      });
    }
    stars.forEach(function (star) {
      star.addEventListener('mouseenter', function () { paint(parseInt(star.dataset.star, 10)); });
      star.addEventListener('click', function () {
        hidden.value = star.dataset.star;
        paint(parseInt(star.dataset.star, 10));
      });
    });
    group.addEventListener('mouseleave', function () { paint(parseInt(hidden.value, 10) || 0); });
  });
})();
