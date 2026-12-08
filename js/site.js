(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.remove('no-js');
  root.classList.add('js');
  var TITLES = {
    home: '云天明 · 踏屍前行',
    projects: '项目 · 云天明',
    focus: '关注 · 云天明',
    pulse: '动态 · 云天明',
  };
  /* ── 视图切换 ─────────────────────────── */
  var views = Object.create(null),
    current = '';
  document.querySelectorAll('.view').forEach(function (v) {
    views[v.dataset.view] = v;
  });
  var backdrops = document.querySelectorAll('[data-section-backdrop]');
  var motionPreference =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');

  function viewFromHash() {
    var match = /^#v-(\w+)$/.exec(location.hash);
    return match && views[match[1]] ? match[1] : 'home';
  }
  function goto(name, moveFocus, fromPointer) {
    if (!views[name] || name === current) return;
    var animateRoute =
      fromPointer && !(motionPreference && motionPreference.matches);
    current = name;
    Object.keys(views).forEach(function (key) {
      views[key].classList.toggle('active', key === name);
    });
    document.title = TITLES[name];
    document.body.dataset.routeMotion = animateRoute ? 'pointer' : 'instant';
    document.body.dataset.bg = name === 'home' ? 'cosmos' : name;
    backdrops.forEach(function (layer) {
      layer.classList.toggle(
        'is-current',
        layer.dataset.sectionBackdrop === name,
      );
    });
    document.querySelectorAll('.dock-nav-link').forEach(function (l) {
      var on = l.dataset.goto === name;
      l.classList.toggle('ui-glass-button--active', on);
      if (on) {
        l.setAttribute('aria-current', 'page');
      } else {
        l.removeAttribute('aria-current');
      }
    });
    if (moveFocus)
      views[name].querySelector('h1,h2').focus({ preventScroll: true });
    window.scrollTo(0, 0);
    updateIndicator(name);
    updateScroll();
    syncHomeEffects();
    if (name === 'pulse') {
      loadGitHubActivity();
    }
  }
  document.querySelectorAll('[data-goto]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      e.preventDefault();
      var name = a.dataset.goto;
      var hash = a.hash;
      if (location.hash !== hash && name !== current) {
        try {
          history.pushState(null, '', hash);
        } catch (error) {
          location.hash = hash;
        }
      }
      goto(name, true, e.detail > 0);
    });
  });
  function syncLocation() {
    if (location.hash !== '#main-content') goto(viewFromHash(), true);
  }
  window.addEventListener('popstate', syncLocation);
  window.addEventListener('hashchange', syncLocation);
  document.querySelector('.skip-link').addEventListener('click', function (e) {
    e.preventDefault();
    views[current].querySelector('h1,h2').focus();
  });

  /* ── Dock 指示器 ──────────────────────── */
  var dockNav = document.getElementById('dockNav'),
    dockActive = document.getElementById('dockActive'),
    dockHover = document.getElementById('dockHover');
  var dockByGoto = {};
  dockNav.querySelectorAll('.dock-nav-link').forEach(function (l) {
    dockByGoto[l.getAttribute('data-goto')] = l;
  });
  function updateIndicator(name) {
    var link = dockByGoto[name];
    if (!link) return;
    var navR = dockNav.getBoundingClientRect(),
      r = link.getBoundingClientRect();
    dockActive.style.left = Math.round(r.left - navR.left) + 'px';
    dockActive.style.width = Math.round(r.width) + 'px';
  }
  var hoverTimer = null;
  dockNav.addEventListener('mouseover', function (e) {
    var link = e.target.closest ? e.target.closest('.dock-nav-link') : null;
    if (!link) return;
    var navR = dockNav.getBoundingClientRect(),
      r = link.getBoundingClientRect();
    dockHover.style.left = Math.round(r.left - navR.left) + 'px';
    dockHover.style.width = Math.round(r.width) + 'px';
    dockHover.classList.add('dock-hover-indicator--visible');
    clearTimeout(hoverTimer);
  });
  dockNav.addEventListener('mouseleave', function () {
    hoverTimer = setTimeout(function () {
      dockHover.classList.remove('dock-hover-indicator--visible');
    }, 240);
  });
  window.addEventListener('resize', function () {
    updateIndicator(current);
    updateScroll();
  });

  /* ── 沉浸式滚动条 ─────────────────────── */
  var iScroll = document.getElementById('iScroll'),
    iThumb = document.getElementById('iThumb'),
    dragging = false;
  function updateScroll() {
    var doc = document.documentElement,
      body = document.body;
    var max =
      Math.max(doc.scrollHeight, body.scrollHeight) - window.innerHeight;
    var y = window.scrollY || doc.scrollTop;
    var trackH = iScroll.clientHeight,
      thumbH = Math.max(
        26,
        Math.round((trackH * window.innerHeight) / (max + window.innerHeight)),
      );
    iScroll.classList.toggle('has-scroll', max > 4);
    iThumb.style.height = thumbH + 'px';
    iThumb.style.top = (max > 0 ? (trackH - thumbH) * (y / max) : 0) + 'px';
  }
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', updateScroll);
  iScroll.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    dragging = true;
    iScroll.classList.add('immersive-scrollbar--dragging');
    var startY = e.clientY,
      startScroll = window.scrollY;
    var doc = document.documentElement,
      body = document.body;
    var max =
      Math.max(doc.scrollHeight, body.scrollHeight) - window.innerHeight;
    var trackH = iScroll.clientHeight,
      thumbH = iThumb.offsetHeight;
    function move(ev) {
      var dy = ev.clientY - startY;
      var py = startScroll + (max > 0 ? (dy / (trackH - thumbH)) * max : 0);
      window.scrollTo(0, Math.max(0, py));
    }
    function up() {
      dragging = false;
      iScroll.classList.remove('immersive-scrollbar--dragging');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    }
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  });

  const syncHomeEffects = initializeHomeEffects(
    () => current === 'home',
    motionPreference,
  );
  const loadGitHubActivity = initializeGitHubActivity(updateScroll);

  if (motionPreference && motionPreference.addEventListener)
    motionPreference.addEventListener('change', function () {
      if (motionPreference.matches) {
        document.body.dataset.routeMotion = 'instant';
      }
      syncHomeEffects();
    });
  document
    .getElementById('betterme-details')
    .addEventListener('toggle', updateScroll);

  goto(viewFromHash(), false);
})();
