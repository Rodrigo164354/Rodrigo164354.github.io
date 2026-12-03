/* ===== Router por URL + app instalável =====
   Permite abrir diretamente um separador, ex.: /#tempo ou /#noticias:jogos
   e mantém o histórico do navegador a funcionar (botão "voltar"). */
(function () {
  'use strict';

  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabs [data-t]'));
  if (!tabs.length) return;

  var syncing = false;

  function activate(t) {
    var parts = String(t).split(':');
    var id = parts[0];
    var sub = parts[1];
    var btn = tabs.filter(function (b) { return b.dataset.t === id; })[0];
    if (!btn) return false;
    syncing = true;
    try {
      // O goTab2 sabe abrir sub-separadores (país das notícias, liga,
      // dispositivo e jogo do Arcade). Usamo-lo quando existe.
      if (sub && typeof goTab2 === 'function') {
        goTab2(String(t));
      } else {
        if (btn.getAttribute('aria-selected') !== 'true') btn.click();
        if (sub && typeof window.setNSub === 'function') window.setNSub(sub);
        if (id === 'mini' && sub && typeof window.setMiniGame === 'function') window.setMiniGame(sub, true);
      }
    } finally {
      syncing = false;
    }
    return true;
  }

  function fromHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    if (!h) return;
    try { h = decodeURIComponent(h); } catch (e) { h = ''; }
    if (h) activate(h);
  }

  // Mantém o URL sincronizado quando se clica num separador.
  // pushState deixa o botão «voltar» navegar entre separadores.
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      if (syncing) return;
      var h = '#' + b.dataset.t;
      if (location.hash !== h) {
        try { history.pushState(null, '', h); } catch (e) { location.hash = h; }
      }
    });
  });

  window.addEventListener('hashchange', fromHash);
  window.addEventListener('popstate', fromHash);
  fromHash();

  // Aplicação instalável / funcionamento offline (só em https ou localhost).
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    var hadController = !!navigator.serviceWorker.controller;
    var reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* sem offline, sem problema */ });
    });
  }
})();
