/* ===== Dados em direto =====
   Manchetes: Google News (Portugal) através do rss2json.
   Câmbios: open.er-api.com (base EUR).
   Tudo é pedido pelo próprio navegador, sem chaves e sem servidor.
   Os resultados ficam em cache no aparelho para abrir depressa e funcionar
   mesmo quando a rede falha. */
(function () {
  'use strict';

  var NEWS_KEY = 'hl_news_v3';
  var FX_KEY = 'hl_fx_v2';
  var NEWS_TTL = 10 * 60 * 1000;   // 10 minutos
  var FX_TTL = 30 * 60 * 1000;     // 30 minutos
  var NEWS_RSS = 'https://news.google.com/rss?hl=pt-PT&gl=PT&ceid=PT:pt-150';

  function cacheGet(k) {
    try { var v = store.get(k, ''); return v ? JSON.parse(v) : null; } catch (e) { return null; }
  }
  function cacheSet(k, v) {
    try { store.set(k, JSON.stringify(v)); } catch (e) {}
  }

  /* «há 3 min», «ontem»... */
  function ago(ts) {
    if (!ts) return '—';
    var s = Math.max(0, Math.round((Date.now() - ts) / 1000));
    if (s < 60) return 'agora mesmo';
    var m = Math.round(s / 60);
    if (m < 60) return 'há ' + m + ' min';
    var h = Math.round(m / 60);
    if (h < 24) return 'há ' + h + ' h';
    var d = Math.round(h / 24);
    return d === 1 ? 'ontem' : 'há ' + d + ' dias';
  }

  function fmtNum(v, d) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    return Number(v).toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  /* =========================================================
     1. Manchetes em direto
     ========================================================= */
  // Cada tema tem um feed principal e um de reserva. O Google News falha
  // de vez em quando; nesse caso usamos o Observador para não ficar sem nada.
  var NEWS_ALT = 'https://observador.pt/feed/';
  var NEWS_TOPICS = {
    geral: { label: 'Geral', topic: '' },
    pt: { label: 'País', topic: 'NATION' },
    mundo: { label: 'Mundo', topic: 'WORLD' },
    negocios: { label: 'Negócios', topic: 'BUSINESS' },
    tecnologia: { label: 'Tecnologia', topic: 'TECHNOLOGY' },
    ciencia: { label: 'Ciência', topic: 'SCIENCE' },
    saude: { label: 'Saúde', topic: 'HEALTH' },
    desporto: { label: 'Desporto', topic: 'SPORTS' }
  };
  // Edições do Google News. Cada país tem o seu idioma e a sua edição,
  // por isso as manchetes ficam no idioma desse país.
  var NEWS_COUNTRIES = [
    { id: 'pt', nome: 'Portugal', flag: '🇵🇹', hl: 'pt-PT', gl: 'PT', ceid: 'PT:pt-150' },
    { id: 'es', nome: 'Espanha', flag: '🇪🇸', hl: 'es', gl: 'ES', ceid: 'ES:es' },
    { id: 'fr', nome: 'França', flag: '🇫🇷', hl: 'fr', gl: 'FR', ceid: 'FR:fr' },
    { id: 'gb', nome: 'Reino Unido', flag: '🇬🇧', hl: 'en-GB', gl: 'GB', ceid: 'GB:en' },
    { id: 'de', nome: 'Alemanha', flag: '🇩🇪', hl: 'de', gl: 'DE', ceid: 'DE:de' },
    { id: 'it', nome: 'Itália', flag: '🇮🇹', hl: 'it', gl: 'IT', ceid: 'IT:it' },
    { id: 'br', nome: 'Brasil', flag: '🇧🇷', hl: 'pt-BR', gl: 'BR', ceid: 'BR:pt-150' },
    { id: 'us', nome: 'EUA', flag: '🇺🇸', hl: 'en-US', gl: 'US', ceid: 'US:en' },
    { id: 'nl', nome: 'Países Baixos', flag: '🇳🇱', hl: 'nl', gl: 'NL', ceid: 'NL:nl' },
    { id: 'ie', nome: 'Irlanda', flag: '🇮🇪', hl: 'en-IE', gl: 'IE', ceid: 'IE:en' },
    { id: 'ch', nome: 'Suíça', flag: '🇨🇭', hl: 'de', gl: 'CH', ceid: 'CH:de' },
    { id: 'jp', nome: 'Japão', flag: '🇯🇵', hl: 'ja', gl: 'JP', ceid: 'JP:ja' }
  ];
  function countryOf(id) {
    for (var i = 0; i < NEWS_COUNTRIES.length; i++) if (NEWS_COUNTRIES[i].id === id) return NEWS_COUNTRIES[i];
    return NEWS_COUNTRIES[0];
  }
  var newsCountry = store.get('newsc', 'pt');
  if (!NEWS_COUNTRIES.some(function (c) { return c.id === newsCountry; })) newsCountry = 'pt';
  var newsTopic = 'geral';
  var newsStates = {};
  function newsStateOf(c, t) {
    var k = c + '|' + t;
    if (!newsStates[k]) newsStates[k] = { items: [], ts: 0, loading: false, error: '', busy: null, src: '' };
    return newsStates[k];
  }
  function newsKey(c, t) { return NEWS_KEY + '_' + c + '_' + t; }
  function newsFeeds(c, t) {
    var co = countryOf(c), tp = NEWS_TOPICS[t] || NEWS_TOPICS.geral;
    var q = '?hl=' + co.hl + '&gl=' + co.gl + '&ceid=' + co.ceid;
    var topicUrl = function (topic) {
      return 'https://news.google.com/rss/headlines/section/topic/' + topic + q;
    };
    var feeds = [];
    if (c === 'pt') {
      // Portugal: o Observador é mais fiável. O Google News fica como reserva.
      if (t === 'geral') { feeds.push(NEWS_ALT); feeds.push(NEWS_RSS); }
      else { feeds.push(topicUrl(tp.topic)); feeds.push(NEWS_ALT); }
    } else if (t === 'geral') {
      // O feed «principal» do Google News falha em vários países. O tema
      // nacional é mais estável e dá as manchetes do país escolhido.
      feeds.push(topicUrl('NATION'));
      feeds.push('https://news.google.com/rss' + q);
    } else {
      feeds.push(topicUrl(tp.topic));
      feeds.push('https://news.google.com/rss' + q);
    }
    return feeds;
  }
  function newsLabel() {
    return (NEWS_TOPICS[newsTopic] || NEWS_TOPICS.geral).label + ' · ' + countryOf(newsCountry).nome;
  }

  function toNews(it) {
    var title = String(it.title || '').replace(/\s+/g, ' ').trim();
    var src = String(it.author || '').trim();
    // O Google News acrescenta « - Fonte» ao título.
    var m = title.match(/^(.*)\s+[-–—]\s+([^-–—]{2,42})$/);
    if (m) {
      title = m[1].trim();
      if (!src) src = m[2].trim();
    }
    var when = 0, rel = '';
    if (it.pubDate) {
      var t = new Date(it.pubDate);
      if (!isNaN(t)) { when = t.getTime(); rel = ago(when); }
    }
    return { t: title, f: src || 'Google News', d: rel, u: it.link || '#', when: when };
  }

  function safeURL(u) {
    try {
      var x = new URL(String(u || ''), location.href);
      return x.protocol === 'http:' || x.protocol === 'https:' ? x.href : '#';
    } catch (e) { return '#'; }
  }

  function newsBar(st) {
    var label = newsLabel();
    var stamp;
    if (st.example) stamp = 'exemplo de outubro de 2026 · ' + label;
    else if (st.ts) stamp = (st.src || 'Google News') + ' · ' + label + ' · atualizado ' + ago(st.ts);
    else if (st.error) stamp = 'sem ligação · ' + label;
    else stamp = 'a obter manchetes de ' + label + '…';
    var badge = st.example
      ? '<span class="livebadge tiny"><span class="dot"></span>Exemplo</span>'
      : st.error
        ? '<span class="livebadge tiny"><span class="dot"></span>Em cache</span>'
        : '<span class="livebadge"><span class="dot"></span>Em direto</span>';
    return '<div class="livebar">' + badge +
      '<span class="note" id="newsStamp">' + esc(stamp) + '</span>' +
      '<button type="button" class="mini" id="newsRefresh">Atualizar</button>' +
      '</div>';
  }

  var NEWS_READ = 'hl_news_read';
  var newsRead = [];
  try { var nr = JSON.parse(store.get(NEWS_READ, '[]')); if (Array.isArray(nr)) newsRead = nr.filter(function (x) { return typeof x === 'string'; }); } catch (e) {}
  function newsID(n) { return String(n.u || '') + '|' + String(n.t || ''); }
  function newsSaveRead() { store.set(NEWS_READ, JSON.stringify(newsRead.slice(-200))); }

  function newsItemsHTML(items) {
    return items.map(function (n) {
      var id = newsID(n), done = newsRead.indexOf(id) !== -1;
      return '<div class="item liveitem' + (done ? ' lida' : '') + '" data-nid="' + esc(id) + '">' +
        '<b>' + esc(n.t) + '</b>' +
        '<p class="srcline"><span class="src">' + esc(n.f) + '</span>' +
        (n.d ? ' · ' + esc(n.d) : '') +
        ' · <a href="' + esc(safeURL(n.u)) + '" target="_blank" rel="noopener">ler a fonte</a>' +
        ' · <button type="button" class="mini" data-nread="' + esc(id) + '" aria-pressed="' + done + '">' + (done ? '✓ lida' : 'marcar lida') + '</button></p>' +
        '</div>';
    }).join('');
  }

  function syncTopicChips() {
    var bar = document.getElementById('newsTopics');
    if (!bar) return;
    Array.prototype.forEach.call(bar.querySelectorAll('[data-nt]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-nt') === newsTopic));
    });
  }

  function buildCountryChips() {
    var bar = document.getElementById('newsCountries');
    if (!bar || bar.getAttribute('data-built') === '1') return;
    bar.innerHTML = NEWS_COUNTRIES.map(function (c) {
      return '<button type="button" data-nc="' + c.id + '" aria-pressed="' +
        (c.id === newsCountry) + '">' + c.flag + ' ' + esc(c.nome) + '</button>';
    }).join('');
    bar.setAttribute('data-built', '1');
  }
  function syncCountryChips() {
    var bar = document.getElementById('newsCountries');
    if (!bar) return;
    Array.prototype.forEach.call(bar.querySelectorAll('[data-nc]'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-nc') === newsCountry));
    });
  }

  function renderNews() {
    var box = $('#c-noticias');
    if (!box) return;
    var st = newsStateOf(newsCountry, newsTopic);
    var items = st.items;
    var body;
    if (st.loading && !items.length) {
      body = '<div class="skel" aria-hidden="true"><span></span><span></span><span></span><span></span></div>';
    } else if (items.length) {
      body = newsItemsHTML(items);
    } else {
      body = '<p class="note">' + (/429|demasiados/i.test(st.error || '')
        ? 'A fonte das notícias está a limitar os pedidos. Espera um minuto e carrega em «Atualizar».'
        : 'Não consegui obter as manchetes deste tema. Verifica a ligação e carrega em «Atualizar».') + '</p>';
    }
    var foot = st.example
      ? '<p class="stamp">Exemplo de outubro de 2026: não são manchetes atuais. Carrega em «Atualizar» quando tiveres ligação.</p>'
      : st.error && items.length
        ? '<p class="stamp">Sem ligação à fonte das notícias. A mostrar as últimas manchetes guardadas neste aparelho.</p>'
        : '<p class="stamp">Manchetes obtidas automaticamente. Clica em «ler a fonte» para abrir o artigo completo.</p>';
    var unread = items.filter(function (n) { return newsRead.indexOf(newsID(n)) === -1; }).length;
    box.innerHTML = newsBar(st) +
      (items.length ? '<div class="newsActions"><button type="button" class="mini" id="newsMarkAll"' + (!unread ? ' disabled' : '') + '>Marcar todas como lidas</button><button type="button" class="mini" id="newsMarkUnread"' + (unread === items.length ? ' disabled' : '') + '>Marcar todas por ler</button></div>' : '') +
      body + foot +
      (items.length ? '<p class="note nreadcount">' + (unread ? unread + ' de ' + items.length + ' manchetes por ler.' : 'Todas as ' + items.length + ' manchetes estão lidas.') + '</p>' : '');
    syncTopicChips();
    syncCountryChips();
  }

  /* Atualiza a notícia em destaque do Início e o resumo partilhável. */
  function syncHomeNews() {
    var st = newsStateOf('pt', 'geral');
    if (!st.items.length) return;
    try {
      DATA.noticias = st.items.map(function (n) {
        return { t: n.t, r: '', f: n.f, d: n.d, u: n.u };
      });
      if (typeof renderHome === 'function') renderHome();
    } catch (e) {}
  }

  function loadNews(force, topic, country) {
    var t = topic || newsTopic;
    var ctry = country || newsCountry;
    var st = newsStateOf(ctry, t);
    var isCur = (ctry === newsCountry && t === newsTopic);
    var c = cacheGet(newsKey(ctry, t));
    if (c && c.items && c.items.length) {
      st.items = c.items;
      st.ts = c.ts || 0;
      st.src = c.src || 'Google News';
      if (isCur) renderNews();
      if (ctry === 'pt' && t === 'geral') syncHomeNews();
      if (!force && Date.now() - (c.ts || 0) < NEWS_TTL) return;
    } else if (!st.items.length) {
      st.loading = true;
      if (isCur) renderNews();
    }
    if (st.busy) return;

    st.loading = true;
    var feeds = newsFeeds(ctry, t);
    var rateLimited = false;

    function fetchFeed(url) {
      return fetch(
        'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(url),
        { cache: 'no-store' }
      )
        .then(function (r) {
          if (r.status === 429) {
            rateLimited = true;
            throw new Error('demasiados pedidos (429)');
          }
          if (!r.ok) throw new Error('HTTP ' + r.status);
          return r.json();
        })
        .then(function (j) {
          if (!j || j.status !== 'ok' || !j.items || !j.items.length) throw new Error('sem manchetes');
          var items = j.items.map(toNews).filter(function (n) { return n.t; });
          if (!items.length) throw new Error('sem manchetes');
          return { items: items, src: /observador/i.test(url) ? 'Observador' : 'Google News' };
        });
    }

    // Tenta o feed principal e, se falhar, o de reserva. Se o serviço
    // estiver a limitar pedidos (429), não vale a pena insistir.
    var chain = Promise.reject(new Error('sem feed'));
    feeds.forEach(function (url) {
      chain = chain.catch(function (e) {
        if (rateLimited) throw e;
        return fetchFeed(url);
      });
    });

    st.busy = chain
      .then(function (res) {
        st.items = res.items.slice(0, 12);
        st.ts = Date.now();
        st.src = res.src;
        st.error = '';
        st.example = false;
        cacheSet(newsKey(ctry, t), { ts: st.ts, items: st.items, src: st.src });
        if (ctry === 'pt' && t === 'geral') syncHomeNews();
      })
      .catch(function (e) {
        st.error = String((e && e.message) || e);
        if (!st.items.length && ctry === 'pt' && t === 'geral') {
          try {
            if (typeof DATA !== 'undefined' && DATA.noticias && DATA.noticias.length) {
              st.example = true;
              st.items = DATA.noticias.map(function (n) {
                return { t: n.t, f: n.f, d: n.d, u: n.u, when: 0 };
              });
            }
          } catch (x) {}
        }
      })
      .then(function () {
        st.loading = false;
        st.busy = null;
        if (ctry === newsCountry && t === newsTopic) renderNews();
      });
  }

  var nbox = $('#c-noticias');
  if (nbox) {
    nbox.addEventListener('click', function (e) {
      var rd = e.target.closest ? e.target.closest('[data-nread]') : null;
      if (rd) {
        var id = rd.getAttribute('data-nread'), i = newsRead.indexOf(id);
        if (i >= 0) newsRead.splice(i, 1); else newsRead.push(id);
        newsSaveRead(); renderNews(); return;
      }
      var markAll = e.target.closest ? e.target.closest('#newsMarkAll') : null;
      if (markAll) {
        var stA = newsStateOf(newsCountry, newsTopic), added = 0;
        stA.items.forEach(function (n) { var id = newsID(n); if (newsRead.indexOf(id) === -1) { newsRead.push(id); added++; } });
        newsSaveRead(); renderNews(); if (typeof toast === 'function') toast(added ? added + ' manchete' + (added === 1 ? '' : 's') + ' marcada' + (added === 1 ? '' : 's') + ' como lida' + (added === 1 ? '' : 's') + '.' : 'As manchetes já estavam lidas.'); return;
      }
      var markUnread = e.target.closest ? e.target.closest('#newsMarkUnread') : null;
      if (markUnread) {
        var stU = newsStateOf(newsCountry, newsTopic), ids = {}, before = newsRead.length;
        stU.items.forEach(function (n) { ids[newsID(n)] = 1; });
        newsRead = newsRead.filter(function (id) { return !ids[id]; });
        newsSaveRead(); renderNews(); var removed = before - newsRead.length; if (typeof toast === 'function') toast(removed ? removed + ' manchete' + (removed === 1 ? '' : 's') + ' marcada' + (removed === 1 ? '' : 's') + ' por ler.' : 'As manchetes já estavam por ler.'); return;
      }
      var b = e.target.closest ? e.target.closest('#newsRefresh') : null;
      if (!b) return;
      b.disabled = true;
      b.textContent = 'A atualizar…';
      loadNews(true, newsTopic, newsCountry);
    });
  }

  var ntBar = document.getElementById('newsTopics');
  if (ntBar) {
    ntBar.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-nt]') : null;
      if (!b) return;
      var t = b.getAttribute('data-nt');
      if (!NEWS_TOPICS[t] || t === newsTopic) return;
      newsTopic = t;
      syncTopicChips();
      renderNews();
      loadNews(false, t, newsCountry);
    });
  }

  var ncBar = document.getElementById('newsCountries');
  if (ncBar) {
    buildCountryChips();
    ncBar.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-nc]') : null;
      if (!b) return;
      var c = b.getAttribute('data-nc');
      if (c === newsCountry) return;
      newsCountry = c;
      store.set('newsc', c);
      syncCountryChips();
      renderNews();
      loadNews(false, newsTopic, c);
    });
  }

  /* =========================================================
     2. Câmbios em direto
     ========================================================= */
  var FX = {
    base: 'EUR',
    rates: null,
    ts: 0,
    market: '',
    history: [],
    error: '',
    _subs: [],
    _busy: null
  };
  window.FX = FX;

  FX.rate = function (code) {
    if (code === FX.base) return 1;
    return FX.rates ? FX.rates[code] : null;
  };
  FX.convert = function (amount, from, to) {
    var a = FX.rate(from), b = FX.rate(to);
    if (a === null || b === null || !a) return null;
    return (amount / a) * b;
  };
  FX.ago = function () { return FX.ts ? ago(FX.ts) : '—'; };
  FX.subscribe = function (fn) {
    FX._subs.push(fn);
    if (FX.rates) { try { fn(FX); } catch (e) {} }
    return function () {
      FX._subs = FX._subs.filter(function (f) { return f !== fn; });
    };
  };
  function fxEmit() {
    FX._subs.slice().forEach(function (fn) { try { fn(FX); } catch (e) {} });
  }

  function applyFX(rates, ts, market, history, emit) {
    FX.rates = rates;
    FX.ts = ts;
    FX.market = market || '';
    FX.history = history || [];
    if (emit) fxEmit();
  }

  function loadFX(force) {
    var c = cacheGet(FX_KEY);
    if (c && c.rates) {
      applyFX(c.rates, c.ts, c.market, c.history || [], false);
      if (!force && Date.now() - (c.ts || 0) < FX_TTL) { FX.error = ''; return Promise.resolve(FX); }
    }
    if (FX._busy) return FX._busy;

    FX._busy = fetch('https://open.er-api.com/v6/latest/EUR', { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (j) {
        if (!j || j.result !== 'success' || !j.rates) throw new Error('resposta inválida');
        var ts = Date.now();
        var hist = (c && c.history) ? c.history.slice() : [];
        var day = new Date(ts).toISOString().slice(0, 10);
        if (j.rates.USD) {
          var last = hist[hist.length - 1];
          if (!last || last.d !== day) hist.push({ d: day, usd: j.rates.USD });
          else last.usd = j.rates.USD;
          hist = hist.slice(-30);
        }
        FX.error = '';
        applyFX(j.rates, ts, j.time_last_update_utc || '', hist, true);
        cacheSet(FX_KEY, { ts: ts, rates: j.rates, market: j.time_last_update_utc || '', history: hist });
        return FX;
      })
      .catch(function (e) {
        FX.error = String((e && e.message) || e);
        FX.failedAt = Date.now();
        return FX;
      })
      .then(function (v) { FX._busy = null; return v; });

    return FX._busy;
  }

  FX.reload = function () { return loadFX(true); };

  /* =========================================================
     3. Criptomoedas em direto (CoinGecko, sem chave)
     ========================================================= */
  var CRYPTO_KEY = 'hl_crypto_v1';
  var CRYPTO_TTL = 5 * 60 * 1000;
  var COINS = [
    { id: 'bitcoin', sym: 'BTC', name: 'Bitcoin' },
    { id: 'ethereum', sym: 'ETH', name: 'Ethereum' },
    { id: 'solana', sym: 'SOL', name: 'Solana' },
    { id: 'ripple', sym: 'XRP', name: 'XRP' },
    { id: 'cardano', sym: 'ADA', name: 'Cardano' },
    { id: 'dogecoin', sym: 'DOGE', name: 'Dogecoin' }
  ];
  var CRYPTO = { data: null, ts: 0, error: '', _busy: null, _subs: [] };
  window.CRYPTO = CRYPTO;

  CRYPTO.ago = function () { return CRYPTO.ts ? ago(CRYPTO.ts) : '—'; };
  CRYPTO.subscribe = function (fn) {
    CRYPTO._subs.push(fn);
    if (CRYPTO.data) { try { fn(CRYPTO); } catch (e) {} }
    return function () {
      CRYPTO._subs = CRYPTO._subs.filter(function (f) { return f !== fn; });
    };
  };
  function cryptoEmit() {
    CRYPTO._subs.slice().forEach(function (fn) { try { fn(CRYPTO); } catch (e) {} });
  }
  function coinPrice(v) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    var d = v >= 1000 ? 0 : v >= 1 ? 2 : 4;
    return fmtNum(v, d);
  }

  CRYPTO.load = function (force) {
    var c = cacheGet(CRYPTO_KEY);
    if (c && c.data) {
      CRYPTO.data = c.data;
      CRYPTO.ts = c.ts || 0;
      cryptoEmit();
      if (!force && Date.now() - (c.ts || 0) < CRYPTO_TTL) { CRYPTO.error = ''; return Promise.resolve(CRYPTO); }
    }
    if (CRYPTO._busy) return CRYPTO._busy;

    var ids = COINS.map(function (x) { return x.id; }).join(',');
    CRYPTO._busy = fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=' + ids +
      '&vs_currencies=eur&include_24hr_change=true',
      { cache: 'no-store' }
    )
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (j) {
        var d = {};
        COINS.forEach(function (coin) {
          var row = j && j[coin.id];
          if (row && typeof row.eur === 'number') {
            d[coin.id] = { eur: row.eur, chg: Number(row.eur_24h_change) };
          }
        });
        if (!Object.keys(d).length) throw new Error('sem cotações');
        CRYPTO.data = d;
        CRYPTO.ts = Date.now();
        CRYPTO.error = '';
        cacheSet(CRYPTO_KEY, { ts: CRYPTO.ts, data: d });
        cryptoEmit();
      })
      .catch(function (e) {
        CRYPTO.error = String((e && e.message) || e);
      })
      .then(function () {
        CRYPTO._busy = null;
        return CRYPTO;
      });
    return CRYPTO._busy;
  };
  CRYPTO.reload = function () { return CRYPTO.load(true); };

  function cryptoLine() {
    if (!CRYPTO.data) return '';
    var btc = CRYPTO.data.bitcoin, eth = CRYPTO.data.ethereum;
    if (!btc && !eth) return '';
    var p = [];
    if (btc) p.push('₿ ' + coinPrice(btc.eur) + ' €');
    if (eth) p.push('Ξ ' + coinPrice(eth.eur) + ' €');
    return '<small class="cryptoline">' + p.join(' · ') + '</small>';
  }

  /* Mini gráfico do dólar ao longo dos dias (quando já há histórico). */
  function spark() {
    var h = FX.history.slice(-14);
    if (h.length < 2) return '';
    var vals = h.map(function (x) { return x.usd; });
    var min = Math.min.apply(null, vals);
    var max = Math.max.apply(null, vals);
    var W = 132, H = 30, span = (max - min) || 1;
    var pts = vals.map(function (v, i) {
      var x = (i / (vals.length - 1)) * W;
      var y = H - 2 - ((v - min) / span) * (H - 6);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    return '<svg class="spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><polyline points="' + pts + '"/></svg>';
  }

  function marketsCard() {
    var box = $('#c-home');
    if (!box) return;
    var old = box.querySelector('.w.markets');
    if (old) old.remove();

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'w markets';
    b.setAttribute('data-go', 'ferr');

    var ic = typeof I === 'function' ? I('ferr') : '';
    var inner;
    if (FX.rates) {
      var usd = FX.rate('USD'), gbp = FX.rate('GBP'), brl = FX.rate('BRL');
      var fxState = FX.error ? 'em cache' : 'ao vivo';
      inner = '<div class="wh">' + ic + 'Mercados <span class="livebadge tiny"><span class="dot"></span>' + fxState + '</span></div>' +
        '<div class="wv wvfx">1 € = ' + fmtNum(usd, 4) + ' $</div>' +
        '<small>£ ' + fmtNum(gbp, 4) + ' · R$ ' + fmtNum(brl, 4) + ' · ' + esc(FX.ago()) + '</small>' +
        cryptoLine() + spark();
    } else {
      inner = '<div class="wh">' + ic + 'Mercados</div>' +
        '<div class="skel small" aria-hidden="true"><span></span><span></span></div>';
    }
    b.innerHTML = inner;
    b.onclick = function () {
      if (typeof goTab === 'function') goTab('ferr');
      if (typeof window.setToolGroup === 'function') window.setToolGroup('merc');
      setTimeout(function () {
        var el = document.getElementById('tool-cambio');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 90);
    };
    box.insertBefore(b, box.children[1] || null);
  }

  /* Cartão de criptomoedas na aba Ferramentas. */
  function cryptoRender() {
    var out = document.getElementById('cryptoOut');
    if (!out) return;
    if (!CRYPTO.data) {
      out.innerHTML = '<div class="skel small" aria-hidden="true"><span></span><span></span><span></span></div>';
      return;
    }
    out.innerHTML = COINS.map(function (c) {
      var d = CRYPTO.data[c.id];
      if (!d) return '';
      var chg = Number(d.chg);
      var cls = chg > 0 ? 'up' : chg < 0 ? 'down' : 'flat';
      var sign = chg > 0 ? '+' : '';
      return '<div class="crow">' +
        '<span class="csym">' + c.sym + '</span>' +
        '<span class="cname">' + esc(c.name) + '</span>' +
        '<b>' + coinPrice(d.eur) + ' €</b>' +
        '<span class="cchg ' + cls + '">' + sign + fmtNum(chg, 2) + '%</span>' +
        '</div>';
    }).join('');
    var badge = document.getElementById('cryptoBadge');
    if (badge) { badge.hidden = false; badge.innerHTML = '<span class="dot"></span>' + (CRYPTO.error ? 'em cache' : 'ao vivo'); }
    var note = document.getElementById('cryptoNote');
    if (note) note.textContent = (CRYPTO.error ? 'Últimos valores guardados, atualizados ' : 'Valores em euros, atualizados ') + CRYPTO.ago() + '. Fonte: CoinGecko.';
  }

  function cryptoCard() {
    var host = document.getElementById('toolsMore');
    if (!host || document.getElementById('tool-crypto')) return;
    var card = document.createElement('div');
    card.className = 'card tool';
    card.id = 'tool-crypto';
    card.innerHTML =
      '<div class="toolh"><span class="ticon" aria-hidden="true">₿</span><h2>Criptomoedas em direto</h2>' +
        '<span class="livebadge tiny" id="cryptoBadge" hidden><span class="dot"></span>ao vivo</span></div>' +
      '<div id="cryptoOut" class="cryptolist" aria-live="polite"></div>' +
      '<div class="row" style="margin:0"><button id="cryptoRefresh" class="mini" type="button">Atualizar cotações</button></div>' +
      '<p class="note" id="cryptoNote" style="margin:0">Valores em euros, via CoinGecko. Não é aconselhamento financeiro.</p>';
    var cambio = document.getElementById('tool-cambio');
    if (cambio && cambio.nextSibling) host.insertBefore(card, cambio.nextSibling);
    else host.insertBefore(card, host.firstChild);
    cryptoRender();
    var btn = card.querySelector('#cryptoRefresh');
    if (btn) btn.onclick = function () {
      btn.disabled = true;
      btn.textContent = 'A atualizar…';
      CRYPTO.reload().then(function () {
        btn.disabled = false;
        btn.textContent = 'Atualizar cotações';
        cryptoRender();
      });
    };
  }

  /* Cartão de resumo do dia com IA. */
  function aiCard() {
    var box = $('#c-home');
    if (!box) return;
    var old = box.querySelector('.w.ai-day');
    if (old) old.remove();

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'w ai-day';
    b.innerHTML = '<div class="wh">' + (typeof I === 'function' ? I('ferr') : '') + 'Resumo do dia com IA</div>' +
      '<small>Junta o tempo, as manchetes e a tua agenda num parágrafo.</small>';
    b.onclick = function () {
      var partes = [];
      try { partes.push('Tempo em ' + T.local + ': ' + T.agora + '°C, ' + T.cond + '.'); } catch (e) {}
      try {
        var tit = (DATA.noticias || []).slice(0, 5).map(function (n) { return n.t; });
        if (tit.length) partes.push('Manchetes: ' + tit.join('; ') + '.');
      } catch (e) {}
      try { if (typeof textoProximos === 'function') partes.push(textoProximos()); } catch (e) {}
      var q = 'Faz um resumo prático do meu dia em português de Portugal, em 3 a 5 frases. ' +
        'Usa apenas estes dados e não inventes o que faltar:\n' + partes.join('\n');
      if (typeof ask === 'function') {
        ask(q);
        setTimeout(function () {
          var a = document.getElementById('ans');
          if (a) a.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }, 80);
      }
    };
    box.insertBefore(b, box.children[2] || null);
  }

  function addHomeCards() {
    marketsCard();
    aiCard();
  }

  /* Envolve o renderHome original para os cartões novos sobreviverem
     a cada atualização do Início. */
  function hookHome() {
    if (!window.renderHome || window.renderHome.__hlWrapped) return;
    var base = window.renderHome;
    var wrapped = function () {
      base();
      addHomeCards();
    };
    wrapped.__hlWrapped = true;
    window.renderHome = wrapped;
  }

  /* =========================================================
     Arranque
     ========================================================= */
  function start() {
    hookHome();
    addHomeCards();
    cryptoCard();
    loadNews(false, newsTopic, newsCountry);
    loadFX(false);
    CRYPTO.load(false);

    // Quando os câmbios chegam (ou são atualizados), redesenha o cartão do Início.
    FX.subscribe(function () { marketsCard(); });
    CRYPTO.subscribe(function () { cryptoRender(); marketsCard(); });

    // Atualiza os «há X min» sem redesenhar tudo.
    setInterval(function () {
      var s = document.getElementById('newsStamp');
      var nsNow = newsStateOf(newsCountry, newsTopic);
      if (s && nsNow.ts) {
        s.textContent = (nsNow.src || 'Google News') + ' · ' + newsLabel() + ' · atualizado ' + ago(nsNow.ts);
      }
      var m = document.getElementById('marketsStamp');
      if (m && FX.ts) m.textContent = 'Atualizado ' + ago(FX.ts);
      var cn = document.getElementById('cryptoNote');
      if (cn && CRYPTO.ts) cn.textContent = 'Valores em euros, atualizados ' + CRYPTO.ago() + '. Fonte: CoinGecko.';
    }, 60000);

    // Ao voltar ao site, renova se os dados já estiverem velhos.
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      var nsNow = newsStateOf(newsCountry, newsTopic);
      if (nsNow.ts && Date.now() - nsNow.ts > NEWS_TTL) loadNews(false, newsTopic, newsCountry);
      if (FX.ts && Date.now() - FX.ts > FX_TTL) loadFX(false);
      if (CRYPTO.ts && Date.now() - CRYPTO.ts > CRYPTO_TTL) CRYPTO.load(false);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
