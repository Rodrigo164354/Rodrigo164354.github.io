/* ===== Arrumação da interface =====
   Carregado depois de todos os outros scripts. Só melhora a apresentação:
   mantém o essencial à vista no Início, cria atalhos com imagens e agrupa as
   ferramentas por tema. As ilustrações são SVG locais, sem pedidos externos. */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };

  /* ---------- Ilustrações leves, todas locais ---------- */
  var uid = 0;

  var ART = {
    home: {
      c: ['#2f5aa8', '#6a4fd0'], sunC: '#ffd36b', sunX: 250, sunY: 46,
      fg: '<g fill="#fff" opacity=".92"><path d="M72 124V86l42-32 42 32v38z"/></g>' +
        '<path d="M103 124V101h22v23z" fill="#5b86c9"/>' +
        '<path d="M176 124V96l28-20 28 20v28z" fill="#fff" opacity=".45"/>' +
        '<circle cx="52" cy="118" r="15" fill="#3fbf7f"/><rect x="47" y="120" width="10" height="16" fill="#2b7a55"/>' +
        '<circle cx="274" cy="114" r="18" fill="#3fbf7f"/><rect x="269" y="118" width="10" height="18" fill="#2b7a55"/>' +
        '<g fill="none" stroke="#fff" stroke-width="2" opacity=".5"><path d="M126 58c8-8 16-10 24-4M150 54c6-6 12-7 18-3"/></g>'
    },
    tempo: {
      c: ['#2b7fc4', '#7fc4ea'], sunC: '#ffe08a', sunX: 246, sunY: 44,
      fg: '<g fill="#fff" opacity=".92"><ellipse cx="132" cy="76" rx="46" ry="22"/><circle cx="110" cy="64" r="22"/><circle cx="140" cy="58" r="26"/><circle cx="166" cy="70" r="18"/></g>' +
        '<g stroke="#bfe7ff" stroke-width="5" stroke-linecap="round" opacity=".85"><path d="M108 112l-10 22M136 112l-10 22M164 112l-10 22"/></g>' +
        '<path d="M0 142c52-16 100-10 150 2s110 8 170-8v44H0z" fill="#0b2a4a" opacity=".22"/>'
    },
    mundo: {
      c: ['#1b3d7a', '#0f6f8f'], sunC: '#7fe4ff', sunX: 258, sunY: 38, sunR: 18,
      fg: '<circle cx="160" cy="86" r="48" fill="none" stroke="#fff" stroke-width="3" opacity=".9"/>' +
        '<path d="M112 86h96M160 38c14 14 22 30 22 48s-8 34-22 48M160 38c-14 14-22 30-22 48s8 34 22 48" fill="none" stroke="#fff" stroke-width="2" opacity=".55"/>' +
        '<path d="M160 86V62M160 86l18 12" stroke="#ffe08a" stroke-width="4" stroke-linecap="round"/>' +
        '<g fill="#ff8f6b"><circle cx="72" cy="58" r="6"/><circle cx="246" cy="110" r="6"/><circle cx="96" cy="128" r="5"/></g>' +
        '<g fill="none" stroke="#fff" stroke-width="2" opacity=".28"><circle cx="160" cy="86" r="60"/><circle cx="160" cy="86" r="72"/></g>'
    },
    noticias: {
      c: ['#4b3f9e', '#b34f7a'], sunC: '#ffd0e8', sunX: 264, sunY: 40,
      fg: '<g transform="rotate(-8 150 96)"><rect x="76" y="58" width="120" height="82" rx="8" fill="#fff" opacity=".92"/><rect x="90" y="72" width="62" height="8" rx="4" fill="#5b4bc4"/><rect x="90" y="88" width="90" height="5" rx="2.5" fill="#9aa7c7"/><rect x="90" y="99" width="84" height="5" rx="2.5" fill="#9aa7c7"/><rect x="90" y="110" width="58" height="5" rx="2.5" fill="#9aa7c7"/></g>' +
        '<g transform="rotate(7 206 92)"><rect x="166" y="48" width="84" height="64" rx="7" fill="#fff" opacity=".55"/><rect x="178" y="62" width="58" height="6" rx="3" fill="#3b2d7a"/><rect x="178" y="76" width="50" height="4" rx="2" fill="#8f9ac0"/><rect x="178" y="86" width="44" height="4" rx="2" fill="#8f9ac0"/></g>' +
        '<circle cx="238" cy="56" r="9" fill="#ff5a5f"/><circle cx="238" cy="56" r="15" fill="#ff5a5f" opacity=".25"/>'
    },
    desporto: {
      c: ['#0f7a58', '#5fbf6a'], sunC: '#fff2a8', sunX: 56, sunY: 38, sunR: 20,
      fg: '<g stroke="#fff" stroke-width="2" opacity=".45" fill="none"><path d="M0 126h320M160 126V60"/><circle cx="160" cy="126" r="42"/></g>' +
        '<circle cx="160" cy="92" r="26" fill="#fff" opacity=".95"/>' +
        '<path d="M160 76l10 7-4 12h-12l-4-12z" fill="#0f7a58"/><path d="M146 86l-9-3M174 86l9-3M151 104l-5 9M169 104l5 9" stroke="#0f7a58" stroke-width="4" stroke-linecap="round"/>' +
        '<g stroke="#fff" stroke-width="3" opacity=".65" fill="none"><path d="M228 126V92h54v34M228 100h54M240 126v-26M270 126v-26"/></g>'
    },
    jogos: {
      c: ['#5131a8', '#b64bb5'], sunC: '#7fe4ff', sunX: 262, sunY: 38,
      fg: '<g transform="translate(88 72)"><rect x="0" y="0" width="144" height="60" rx="26" fill="#fff" opacity=".92"/><rect x="22" y="20" width="8" height="22" rx="3" fill="#5131a8"/><rect x="15" y="27" width="22" height="8" rx="3" fill="#5131a8"/><circle cx="106" cy="24" r="6" fill="#5131a8"/><circle cx="122" cy="38" r="6" fill="#5131a8"/><rect x="94" y="34" width="14" height="5" rx="2.5" fill="#5131a8" opacity=".5"/></g>' +
        '<g fill="#fff" opacity=".6"><path d="M62 52l4 8 8 4-8 4-4 8-4-8-8-4 8-4z"/><path d="M258 92l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/></g>'
    },
    upd: {
      c: ['#146e8c', '#3fb8a0'], sunC: '#ffe08a', sunX: 58, sunY: 38,
      fg: '<rect x="96" y="58" width="128" height="72" rx="12" fill="#fff" opacity=".9"/>' +
        '<rect x="112" y="74" width="56" height="30" rx="5" fill="#146e8c" opacity=".55"/>' +
        '<circle cx="196" cy="84" r="5" fill="#146e8c"/><circle cx="212" cy="84" r="5" fill="#146e8c"/>' +
        '<path d="M160 34v34m0 0l-12-12m12 12l12-12" fill="none" stroke="#ffe08a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<rect x="112" y="112" width="52" height="6" rx="3" fill="#146e8c" opacity=".5"/>'
    },
    gratis: {
      c: ['#b23a6b', '#ff7a5c'], sunC: '#ffe08a', sunX: 262, sunY: 40,
      fg: '<rect x="108" y="84" width="104" height="56" rx="8" fill="#fff" opacity=".92"/>' +
        '<rect x="154" y="84" width="12" height="56" fill="#ff7a5c"/>' +
        '<rect x="100" y="70" width="120" height="18" rx="6" fill="#fff" opacity=".75"/>' +
        '<path d="M160 84c-18-2-30-14-26-28 14-2 26 8 26 28zM160 84c18-2 30-14 26-28-14-2-26 8-26 28z" fill="#ffe08a"/>' +
        '<g fill="#ffe08a"><circle cx="70" cy="52" r="4"/><circle cx="248" cy="94" r="4"/><circle cx="86" cy="112" r="3"/><circle cx="236" cy="48" r="3"/></g>'
    },
    mini: {
      c: ['#2a1f5e', '#8a3fb0'], sunC: '#67e8f9', sunX: 54, sunY: 42,
      fg: '<rect x="116" y="42" width="88" height="94" rx="10" fill="#fff" opacity=".9"/>' +
        '<rect x="126" y="54" width="68" height="48" rx="6" fill="#2a1f5e"/>' +
        '<rect x="136" y="64" width="8" height="8" fill="#67e8f9"/><rect x="148" y="64" width="8" height="8" fill="#f472b6"/><rect x="160" y="64" width="8" height="8" fill="#facc15"/>' +
        '<rect x="136" y="76" width="8" height="8" fill="#f472b6"/><rect x="148" y="76" width="8" height="8" fill="#67e8f9"/>' +
        '<circle cx="146" cy="118" r="12" fill="#8a3fb0"/><rect x="143" y="104" width="6" height="12" fill="#fff"/>' +
        '<circle cx="182" cy="118" r="7" fill="#f472b6"/><circle cx="198" cy="118" r="7" fill="#facc15"/>' +
        '<g fill="#fff" opacity=".5"><path d="M78 66l4 8 8 4-8 4-4 8-4-8-8-4 8-4z"/><circle cx="250" cy="86" r="3"/></g>'
    },
    pc: {
      c: ['#2b4d7a', '#4aa3c8'], sunC: '#9be7ff', sunX: 56, sunY: 38,
      fg: '<g transform="translate(70 60)"><rect x="0" y="0" width="138" height="78" rx="8" fill="#fff" opacity=".92"/><rect x="10" y="10" width="118" height="56" rx="4" fill="#2b4d7a"/><path d="M46 78h48l-6 12H52z" fill="#fff" opacity=".75"/></g>' +
        '<g transform="translate(214 82)"><rect x="0" y="0" width="34" height="56" rx="7" fill="#fff" opacity=".85"/><rect x="5" y="7" width="24" height="40" rx="3" fill="#2b4d7a"/><circle cx="17" cy="52" r="2" fill="#2b4d7a"/></g>' +
        '<g fill="none" stroke="#c7f3ff" stroke-width="3" stroke-linecap="round" opacity=".8"><path d="M228 54c8-8 16-8 24 0M220 44c12-12 28-12 40 0"/><circle cx="240" cy="62" r="2" fill="#c7f3ff" stroke="none"/></g>'
    },
    ferr: {
      c: ['#a85a1f', '#e8a23c'], sunC: '#ffe08a', sunX: 258, sunY: 40,
      fg: '<rect x="82" y="54" width="112" height="86" rx="10" fill="#fff" opacity=".92"/>' +
        '<rect x="82" y="54" width="112" height="22" rx="10" fill="#e8a23c"/>' +
        '<g fill="#a85a1f" opacity=".5"><circle cx="108" cy="96" r="5"/><circle cx="140" cy="96" r="5"/><circle cx="172" cy="96" r="5"/><circle cx="108" cy="120" r="5"/><circle cx="140" cy="120" r="5"/></g>' +
        '<path d="M160 104l6 6 12-14" fill="none" stroke="#12805a" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '<circle cx="234" cy="112" r="26" fill="#fff" opacity=".85"/><path d="M234 98v14l9 6" fill="none" stroke="#a85a1f" stroke-width="4" stroke-linecap="round"/>'
    },
    nov: {
      c: ['#5a35a8', '#a855c8'], sunC: '#ffe08a', sunX: 58, sunY: 38,
      fg: '<path d="M196 58l14 32 32 14-32 14-14 32-14-32-32-14 32-14z" fill="#fff" opacity=".5"/>' +
        '<path d="M104 76l6 14 14 6-14 6-6 14-6-14-14-6 14-6z" fill="#fff" opacity=".85"/>' +
        '<g transform="translate(132 96)"><rect x="0" y="0" width="84" height="48" rx="18" fill="#fff" opacity=".9"/><path d="M18 48l-6 14 20-14z" fill="#fff" opacity=".9"/><circle cx="26" cy="24" r="4" fill="#5a35a8"/><circle cx="42" cy="24" r="4" fill="#5a35a8"/><circle cx="58" cy="24" r="4" fill="#5a35a8"/></g>' +
        '<g fill="#ffe08a"><circle cx="238" cy="42" r="3"/><circle cx="256" cy="62" r="2"/><circle cx="78" cy="128" r="3"/></g>'
    },
    fin: {
      c: ['#0d6b4f', '#3fbf7f'], sunC: '#ffe08a', sunX: 258, sunY: 36,
      fg: '<g fill="#fff"><rect x="74" y="108" width="16" height="34" rx="3" opacity=".55"/><rect x="100" y="94" width="16" height="48" rx="3" opacity=".7"/><rect x="126" y="78" width="16" height="64" rx="3" opacity=".85"/><rect x="152" y="62" width="16" height="80" rx="3"/></g>' +
        '<g fill="#ffe08a"><circle cx="222" cy="104" r="18"/><circle cx="246" cy="92" r="18"/><circle cx="234" cy="116" r="18"/></g>' +
        '<path d="M70 138h210" stroke="#fff" stroke-width="3" opacity=".35"/>' +
        '<path d="M210 56l14 4 4 14-14-4z" fill="#fff" opacity=".7"/>'
    },
    ferrj: {
      c: ['#7a2f4a', '#c2543f'], sunC: '#ffd36b', sunX: 58, sunY: 40,
      fg: '<g transform="rotate(-10 130 100)"><rect x="92" y="62" width="76" height="76" rx="12" fill="#fff" opacity=".92"/><circle cx="116" cy="86" r="6" fill="#7a2f4a"/><circle cx="144" cy="86" r="6" fill="#7a2f4a"/><circle cx="130" cy="114" r="6" fill="#7a2f4a"/></g>' +
        '<g transform="rotate(12 210 100)"><rect x="178" y="66" width="64" height="64" rx="10" fill="#fff" opacity=".6"/><circle cx="198" cy="86" r="5" fill="#7a2f4a"/><circle cx="222" cy="86" r="5" fill="#7a2f4a"/><circle cx="198" cy="110" r="5" fill="#7a2f4a"/><circle cx="222" cy="110" r="5" fill="#7a2f4a"/></g>' +
        '<g fill="#ffe08a"><path d="M60 62h12v20H60zM76 62h12v20H76z"/></g>'
    }
  };

  function ground() {
    return '<path d="M0 138c46-20 84-12 126 4 42 16 82 8 112-4 30-12 56-8 82 4v38H0z" fill="#04101f" opacity=".27"/>' +
      '<path d="M0 154c56-16 104-8 152 4s104 10 168-6v28H0z" fill="#04101f" opacity=".36"/>';
  }

  function art(id) {
    var a = ART[id] || ART.home;
    var u = ++uid;
    var sx = a.sunX || 252, sy = a.sunY || 44, sr = a.sunR || 26, sc = a.sunC || '#ffd36b';
    return '<svg class="qsvg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="ga' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a.c[0] + '"/><stop offset="1" stop-color="' + a.c[1] + '"/></linearGradient></defs>' +
      '<rect width="320" height="180" fill="url(#ga' + u + ')"/>' +
      '<circle cx="' + sx + '" cy="' + sy + '" r="' + sr + '" fill="' + sc + '" opacity=".9"/>' +
      '<circle cx="' + sx + '" cy="' + sy + '" r="' + (sr + 18) + '" fill="' + sc + '" opacity=".13"/>' +
      ground() + a.fg +
      '</svg>';
  }

  function stripArt(icon, artKey) {
    var a = ART[artKey] || ART.home;
    var u = ++uid;
    var path = (typeof IC !== 'undefined' && IC[icon]) ? IC[icon] : '';
    return '<svg viewBox="0 0 320 90" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="gs' + u + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + a.c[0] + '"/><stop offset="1" stop-color="' + a.c[1] + '"/></linearGradient></defs>' +
      '<rect width="320" height="90" fill="url(#gs' + u + ')"/>' +
      '<circle cx="268" cy="18" r="34" fill="' + (a.sunC || '#ffd36b') + '" opacity=".13"/>' +
      '<path d="M0 70c46-14 84-8 126 2 42 10 84 4 114-4 28-8 54-4 80 4v18H0z" fill="#04101f" opacity=".25"/>' +
      '<g transform="translate(252 8) scale(2.9)" fill="none" stroke="#fff" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" opacity=".8"><path d="' + path + '"/></g>' +
      '<g fill="#fff" opacity=".25"><circle cx="24" cy="20" r="2"/><circle cx="64" cy="34" r="1.4"/><circle cx="104" cy="16" r="2"/><circle cx="144" cy="28" r="1.4"/></g>' +
      '</svg>';
  }

  function bannerArt() {
    var u = ++uid;
    return '<svg viewBox="0 0 900 150" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">' +
      '<defs><linearGradient id="gb' + u + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>' +
      '<circle cx="742" cy="30" r="46" fill="none" stroke="#fff" stroke-width="1.5" opacity=".18"/>' +
      '<circle cx="742" cy="30" r="30" fill="#fff" opacity=".1"/>' +
      '<path d="M0 118c90-26 160-8 240 8 84 17 152 10 232-10 82-21 152-18 228 0 70 16 140 20 200-4v38H0z" fill="#fff" opacity=".08"/>' +
      '<path d="M0 132c110-18 190-4 280 10 96 15 180 4 260-8 90-14 180-10 360 8v8H0z" fill="#04101f" opacity=".15"/>' +
      '<g fill="#fff" opacity=".35"><circle cx="70" cy="30" r="2"/><circle cx="140" cy="18" r="1.4"/><circle cx="210" cy="38" r="2"/><circle cx="300" cy="22" r="1.4"/><circle cx="430" cy="34" r="2"/><circle cx="520" cy="16" r="1.4"/><circle cx="650" cy="30" r="2"/><circle cx="820" cy="20" r="1.4"/></g>' +
      '<path d="M0 60c80-18 140-14 210 4s150 16 220 2 160-18 250 0" fill="none" stroke="#fff" stroke-width="1" opacity=".08"/>' +
      '</svg>';
  }

  /* ---------- Início: mostrar só o essencial ---------- */
  function allHomeCards() {
    try { return localStorage.getItem('homeAll') === '1'; } catch (e) { return false; }
  }
  function applyHomeFocus() {
    var dash = document.getElementById('c-home');
    if (!dash) return;
    var all = allHomeCards();
    dash.classList.toggle('focus', !all);
    var b = document.getElementById('homeMore');
    if (b) {
      b.textContent = all ? 'Mostrar só o essencial' : 'Ver todos os cartões';
      b.setAttribute('aria-expanded', String(all));
    }
  }
  window.applyHomeFocus = applyHomeFocus;
  var hm = document.getElementById('homeMore');
  if (hm) {
    hm.addEventListener('click', function () {
      try { localStorage.setItem('homeAll', allHomeCards() ? '0' : '1'); } catch (e) {}
      applyHomeFocus();
    });
  }
  applyHomeFocus();

  /* ---------- Mapa de separadores ---------- */
  var TILES = [
    ['home', 'Início', 'Resumo do teu dia'],
    ['tempo', 'Tempo', 'Previsão e qualidade do ar'],
    ['mundo', 'Horas', 'Fusos de vários países'],
    ['noticias', 'Notícias', 'Portugal, mundo e jogos'],
    ['desporto', 'Desporto', 'Resultados e próximos jogos'],
    ['jogos', 'Lançamentos', 'Videojogos mês a mês'],
    ['upd', 'Atualizações', 'Consolas e jogos'],
    ['gratis', 'Jogos grátis', 'Ofertas da semana'],
    ['mini', 'Arcade', 'Onze minijogos'],
    ['pc', 'Dispositivos', 'Portátil, telemóvel e consolas'],
    ['ferr', 'Ferramentas', 'Agenda, tarefas e utilidades'],
    ['nov', 'Novidades', 'Traduzir, dicionário e RSS'],
    ['fin', 'Finanças', 'Receitas, despesas e saldo'],
    ['ferrj', 'Ferramentas jogos', 'Frases e dados']
  ];

  function tileHtml(t) {
    return '<button type="button" class="qtile" data-qgo="' + t[0] + '"><span class="qart">' + art(t[0]) +
      '</span><span class="qlabel"><b>' + t[1] + '</b><small>' + t[2] + '</small></span></button>';
  }

  function openMap(opener) {
    if (typeof dlgOpen !== 'function') return;
    dlgOpen('#mapOv', opener || document.activeElement, '#mapGrid .qtile');
  }

  function buildMap() {
    var grid = document.getElementById('mapGrid');
    if (!grid) return;
    grid.innerHTML = TILES.map(tileHtml).join('');
  }

  function goTile(id) {
    var map = document.getElementById('mapOv');
    if (map && !map.hidden && typeof dlgClose === 'function') dlgClose('#mapOv');
    if (typeof goTab2 === 'function') goTab2(id);
    else {
      var tab = document.querySelector('.tabs [data-t="' + id + '"]');
      if (tab) tab.click();
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    var tb = document.querySelector('.tabs [data-t="' + id + '"]');
    if (tb) setTimeout(function () { tb.focus(); }, 0);
  }

  buildMap();

  var btnMap = document.getElementById('btnMap');
  if (!btnMap) {
    var wrap = document.querySelector('.tabwrap');
    if (wrap) {
      btnMap = document.createElement('button');
      btnMap.type = 'button';
      btnMap.id = 'btnMap';
      btnMap.className = 'tabmapbtn';
      btnMap.setAttribute('aria-haspopup', 'dialog');
      btnMap.setAttribute('aria-label', 'Tudo: ver todos os separadores');
      btnMap.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"/></svg><span>Tudo</span>';
      wrap.appendChild(btnMap);
    }
  }
  if (btnMap) btnMap.addEventListener('click', function () { openMap(btnMap); });
  var mapClose = document.getElementById('mapClose');
  if (mapClose) mapClose.addEventListener('click', function () {
    if (typeof dlgClose === 'function') dlgClose('#mapOv');
  });
  var mapOv = document.getElementById('mapOv');
  if (mapOv) mapOv.addEventListener('click', function (e) {
    if (e.target === mapOv && typeof dlgClose === 'function') dlgClose('#mapOv');
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-qgo]');
    if (b) goTile(b.dataset.qgo);
  });

  /* ---------- Imagens nos cartões do Início ---------- */
  var CARDICON = { 'noticias:jogos': 'gnews', markets: 'fin', 'ai-day': 'nov', cont: 'ferr' };
  function decorateHome() {
    var dash = document.getElementById('c-home');
    if (!dash) return;
    Array.prototype.forEach.call(dash.querySelectorAll('.w'), function (w) {
      if (w.firstElementChild && w.firstElementChild.classList.contains('wimg')) return;
      var key = w.getAttribute('data-go') || 'home';
      if (w.classList.contains('markets')) key = 'markets';
      if (w.classList.contains('ai-day')) key = 'ai-day';
      var artKey = key === 'markets' ? 'fin' : key === 'ai-day' ? 'nov' : key.split(':')[0];
      var icon = CARDICON[key] || key.split(':')[0];
      if (!(typeof IC !== 'undefined' && IC[icon])) icon = 'home';
      if (!ART[artKey]) artKey = 'home';
      w.classList.add('hasart');
      w.insertAdjacentHTML('afterbegin', '<span class="wimg" aria-hidden="true">' + stripArt(icon, artKey) + '</span>');
    });
  }
  decorateHome();
  var dashHome = document.getElementById('c-home');
  if (dashHome && window.MutationObserver) new MutationObserver(decorateHome).observe(dashHome, { childList: true, subtree: true });

  /* ---------- Banners ilustrados ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.banner'), function (b) {
    if (b.querySelector('.bimg')) return;
    b.insertAdjacentHTML('afterbegin', '<span class="bimg" aria-hidden="true">' + bannerArt() + '</span>');
  });

  /* ---------- Ferramentas: grupos ---------- */
  var host = document.getElementById('toolsMore');
  var nav = document.getElementById('toolNav');
  if (!host || !nav) return;

  var GROUPS = [
    ['dia', 'Dia a dia'],
    ['bem', 'Bem-estar'],
    ['dados', 'Texto e dados'],
    ['util', 'Utilidades'],
    ['merc', 'Mercados'],
    ['all', 'Todas']
  ];
  var current = 'dia';
  try {
    var saved = localStorage.getItem('toolGroup');
    if (GROUPS.some(function (g) { return g[0] === saved; })) current = saved;
  } catch (e) {}

  function groupOf(card) {
    var id = card.id || '';
    var txt = card.textContent || '';
    if (id === 'cMood' || id === 'cWater' || id === 'cFoco') return 'bem';
    if (id === 'tool-cambio' || id === 'tool-crypto') return 'merc';
    if (id === 'tool-texto' || id === 'tool-datas' || id === 'tool-qr') return 'dados';
    if (/divisor de contas|palavras-passe|conversor|calculadora|cópia de segurança/i.test(txt)) return 'util';
    return 'dia';
  }

  function tagCards() {
    Array.prototype.forEach.call(host.children, function (card) {
      if (!card.classList || !card.classList.contains('card')) return;
      if (!card.dataset.tgroup) card.dataset.tgroup = groupOf(card);
    });
  }

  function draw() {
    if (!nav.querySelector('[data-tg]')) {
      nav.innerHTML = GROUPS.map(function (g) {
        return '<button type="button" data-tg="' + g[0] + '" aria-pressed="false">' + g[1] + '</button>';
      }).join('');
    }
    Array.prototype.forEach.call(nav.querySelectorAll('[data-tg]'), function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.tg === current));
    });
    Array.prototype.forEach.call(host.children, function (card) {
      if (!card.classList || !card.classList.contains('card')) return;
      card.hidden = current !== 'all' && (card.dataset.tgroup || 'dia') !== current;
    });
  }

  function setGroup(group) {
    if (!GROUPS.some(function (g) { return g[0] === group; })) return;
    current = group;
    try { localStorage.setItem('toolGroup', current); } catch (e) {}
    draw();
  }
  window.setToolGroup = setGroup;

  tagCards();
  draw();

  nav.addEventListener('click', function (e) {
    var b = e.target.closest('[data-tg]');
    if (b) setGroup(b.dataset.tg);
  });

  new MutationObserver(function () {
    tagCards();
    draw();
  }).observe(host, { childList: true });
})();
