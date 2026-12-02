/* ======================================================================
   LOGPLANEJADOS — App Shell v2 (abas, ícones, título, seletor de cenário,
   tooltips). Sem dependências; reaproveitado em todos os módulos.
   ====================================================================== */
(function () {
  'use strict';

  var FADE_MS = 200;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var ICONS = {
    dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.2"/>',
    sliders: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    list: '<path d="M9 6h12M9 12h12M9 18h12"/><path d="m3 6 1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M9 7h6"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    truck: '<path d="M2 6h11v10H2zM13 10h4l3 3v3h-7"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
    box: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    flask: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4A2 2 0 0 0 19 18l-5-9V3"/>',
    leaf: '<path d="M5 19c0-9 5-14 15-14 0 10-5 15-14 15"/><path d="M5 19c3-5 6-8 10-10"/>',
    pin: '<path d="M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
    flow: '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7 6h10M6 8l5 8M18 8l-5 8"/>'
  };

  function injectIcons() {
    Array.prototype.slice.call(document.querySelectorAll('[data-icon]')).forEach(function (el) {
      var path = ICONS[el.getAttribute('data-icon')] || ICONS.dash;
      el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + path + '</svg>';
    });
  }

  function fadeOut(panel, done) {
    if (!panel) { done(); return; }
    if (reduceMotion) {
      panel.classList.remove('is-active', 'is-visible');
      panel.setAttribute('hidden', 'hidden');
      done();
      return;
    }
    panel.classList.remove('is-visible');
    window.setTimeout(function () {
      panel.classList.remove('is-active');
      panel.setAttribute('hidden', 'hidden');
      done();
    }, FADE_MS);
  }

  function fadeIn(panel) {
    if (!panel) return;
    panel.removeAttribute('hidden');
    panel.classList.add('is-active');
    if (reduceMotion) { panel.classList.add('is-visible'); return; }
    panel.classList.remove('is-visible');
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () { panel.classList.add('is-visible'); });
    });
  }

  /* Cada [role="tablist"] é um grupo independente; só o marcado com
     data-sync-hash grava o #hash e atualiza o título da barra superior. */
  function initTabGroup(group) {
    var tabs = Array.prototype.slice.call(group.querySelectorAll('.app-tab'));
    if (!tabs.length) return;
    var panels = tabs.map(function (tab) { return document.getElementById(tab.getAttribute('data-tab-target')); });
    var syncHash = group.hasAttribute('data-sync-hash');

    function activate(tab, opts) {
      opts = opts || {};
      var targetId = tab.getAttribute('data-tab-target');
      var panel = document.getElementById(targetId);
      if (!panel) return;
      var current = panels.find(function (item) { return item && item.classList.contains('is-active') && item !== panel; });

      tabs.forEach(function (item) {
        var isActive = item === tab;
        item.setAttribute('aria-selected', isActive ? 'true' : 'false');
        item.tabIndex = isActive ? 0 : -1;
      });

      if (syncHash) {
        var title = document.getElementById('app-title');
        var label = tab.getAttribute('data-title') || (tab.querySelector('.app-tab-label') || tab).textContent.trim();
        if (title) title.textContent = label;
      }

      function announce() {
        document.dispatchEvent(new CustomEvent('appshell:tabchange', { detail: { id: targetId } }));
      }

      if (opts.instant) {
        panels.forEach(function (item) {
          if (!item) return;
          var isActive = item === panel;
          item.classList.toggle('is-active', isActive);
          item.classList.toggle('is-visible', isActive);
          if (!isActive) item.setAttribute('hidden', 'hidden');
          else item.removeAttribute('hidden');
        });
        announce();
      } else {
        fadeOut(current, function () { fadeIn(panel); announce(); });
      }

      if (syncHash && opts.updateHash !== false && history.replaceState) history.replaceState(null, '', '#' + targetId);
      if (opts.scrollTop) window.scrollTo({ top: 0, behavior: 'auto' });
    }

    tabs.forEach(function (tab, index) {
      tab.addEventListener('click', function (event) {
        event.preventDefault();
        if (tab.getAttribute('aria-selected') === 'true') return;
        activate(tab, { scrollTop: syncHash });
      });
      tab.addEventListener('keydown', function (event) {
        var key = event.key;
        var vertical = group.getAttribute('aria-orientation') === 'vertical' && window.innerWidth >= 992;
        var next = vertical ? 'ArrowDown' : 'ArrowRight';
        var prev = vertical ? 'ArrowUp' : 'ArrowLeft';
        if ([next, prev, 'Home', 'End'].indexOf(key) === -1) return;
        event.preventDefault();
        var n = index;
        if (key === next) n = (index + 1) % tabs.length;
        if (key === prev) n = (index - 1 + tabs.length) % tabs.length;
        if (key === 'Home') n = 0;
        if (key === 'End') n = tabs.length - 1;
        tabs[n].focus();
        activate(tabs[n], { scrollTop: false });
      });
    });

    var initial = tabs[0];
    if (syncHash) {
      var hash = (window.location.hash || '').replace('#', '');
      initial = tabs.find(function (tab) { return tab.getAttribute('data-tab-target') === hash; }) || tabs[0];
    }
    activate(initial, { updateHash: false, scrollTop: false, instant: true });
    if (syncHash) {
      if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
      var top = function () { window.scrollTo(0, 0); };
      top(); window.requestAnimationFrame(top); window.addEventListener('load', top);
    }
  }

  function initTabs() {
    Array.prototype.slice.call(document.querySelectorAll('[role="tablist"]')).forEach(initTabGroup);
  }

  /* Seletor rápido de cenário na barra superior: espelha os botões
     [data-preset] e dispara o clique neles (que carrega dados e simula). */
  function initScenarioPicker() {
    var select = document.getElementById('scenario-quick');
    var cards = Array.prototype.slice.call(document.querySelectorAll('.scenario-card[data-preset]'));
    if (!select || !cards.length) return;
    select.innerHTML = cards.map(function (card) {
      var name = (card.querySelector('strong') || card).textContent.trim();
      var num = (card.querySelector('.sc-num') || {}).textContent || '';
      return '<option value="' + card.getAttribute('data-preset') + '">' + (num ? num + ' · ' : '') + name + '</option>';
    }).join('');
    function sync() {
      var active = cards.find(function (card) { return card.classList.contains('active'); });
      if (active) select.value = active.getAttribute('data-preset');
    }
    select.addEventListener('change', function () {
      var card = cards.find(function (item) { return item.getAttribute('data-preset') === select.value; });
      if (card) card.click();
    });
    cards.forEach(function (card) { card.addEventListener('click', function () { window.setTimeout(sync, 0); }); });
    window.setTimeout(sync, 0);
  }

  function initCollapse() {
    var btn = document.getElementById('app-collapse');
    var layout = document.querySelector('.app-layout');
    if (!btn || !layout) return;
    btn.addEventListener('click', function () {
      var collapsed = layout.classList.toggle('is-collapsed');
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
      window.setTimeout(function () { window.dispatchEvent(new Event('resize')); }, 260);
    });
  }

  function initHints() {
    var hints = Array.prototype.slice.call(document.querySelectorAll('.hint'));
    if (!hints.length) return;

    function closeAll(except) {
      hints.forEach(function (hint) {
        if (hint === except) return;
        hint.classList.remove('is-open');
        var icon = hint.querySelector('.hint-icon');
        if (icon) icon.setAttribute('aria-expanded', 'false');
      });
    }

    function positionTip(hint) {
      var tip = hint.querySelector('.hint-tip');
      if (!tip) return;
      tip.classList.remove('align-right');
      var rect = tip.getBoundingClientRect();
      if (rect.right > window.innerWidth - 12) tip.classList.add('align-right');
    }

    hints.forEach(function (hint) {
      var icon = hint.querySelector('.hint-icon');
      if (!icon) return;
      icon.setAttribute('aria-expanded', 'false');
      if (!icon.getAttribute('aria-label')) icon.setAttribute('aria-label', 'Ajuda sobre este campo');
      icon.addEventListener('click', function (event) {
        event.preventDefault();
        event.stopPropagation();
        var willOpen = !hint.classList.contains('is-open');
        closeAll(willOpen ? hint : null);
        hint.classList.toggle('is-open', willOpen);
        icon.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
        if (willOpen) positionTip(hint);
      });
      icon.addEventListener('mouseenter', function () { positionTip(hint); });
      icon.addEventListener('focus', function () { positionTip(hint); });
    });

    document.addEventListener('click', function () { closeAll(); });
    document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeAll(); });
  }

  function initGoto() {
    Array.prototype.slice.call(document.querySelectorAll('[data-goto]')).forEach(function (el) {
      el.addEventListener('click', function (event) {
        var tab = document.querySelector('.app-tab[data-tab-target="' + el.getAttribute('data-goto') + '"]');
        if (!tab) return;
        event.preventDefault();
        tab.click();
      });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    injectIcons();
    initTabs();
    initScenarioPicker();
    initCollapse();
    initHints();
    initGoto();
  });
})();
