/* ===== Novidades =====
   Ferramentas novas na aba Novidades: tradutor, dicionário, leitor RSS,
   calculadora de IMC e compressor de imagens. Também acrescenta a qualidade
   do ar à aba Tempo e a entrada por voz à pergunta do Helper.
   Tudo corre no navegador; só as APIs indicadas recebem os pedidos. */
(function () {
  'use strict';

  function $(s) { return document.querySelector(s); }
  function say(msg) { if (typeof toast === 'function') toast(msg); }
  function num(v, d) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    return Number(v).toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function addTR(rows) {
    if (typeof DICT === 'undefined') return;
    rows.forEach(function (r) {
      if (!r || r.length < 4) return;
      DICT.en[r[0]] = r[1];
      DICT.es[r[0]] = r[2];
      DICT.fr[r[0]] = r[3];
    });
  }

  addTR([
    ['Novidades', 'New tools', 'Novedades', 'Nouveautés'],
    ['Finanças', 'Finances', 'Finanzas', 'Finances'],
    ['Tradutor', 'Translator', 'Traductor', 'Traducteur'],
    ['Dicionário', 'Dictionary', 'Diccionario', 'Dictionnaire'],
    ['Leitor RSS', 'RSS reader', 'Lector RSS', 'Lecteur RSS'],
    ['IMC', 'BMI', 'IMC', 'IMC'],
    ['Comprimir imagens', 'Compress images', 'Comprimir imágenes', 'Compresser des images'],
    ['Qualidade do ar', 'Air quality', 'Calidad del aire', 'Qualité de l\'air'],
    ['Traduzir', 'Translate', 'Traducir', 'Traduire'],
    ['Copiar', 'Copy', 'Copiar', 'Copier'],
    ['Limpar', 'Clear', 'Limpiar', 'Effacer'],
    ['Procurar', 'Search', 'Buscar', 'Rechercher'],
    ['Adicionar', 'Add', 'Añadir', 'Ajouter'],
    ['Calcular', 'Calculate', 'Calcular', 'Calculer'],
    ['Descarregar', 'Download', 'Descargar', 'Télécharger'],
    ['Atualizar', 'Refresh', 'Actualizar', 'Actualiser'],
    ['Altura (cm)', 'Height (cm)', 'Altura (cm)', 'Taille (cm)'],
    ['Peso (kg)', 'Weight (kg)', 'Peso (kg)', 'Poids (kg)'],
    ['Largura máx. (px)', 'Max. width (px)', 'Ancho máx. (px)', 'Largeur max. (px)'],
    ['Qualidade', 'Quality', 'Calidad', 'Qualité']
  ]);

  var host = document.getElementById('novGrid');
  if (host) {
    host.insertAdjacentHTML('beforeend',
      '<div class="card tool" id="tool-traduzir">' +
        '<div class="toolh"><span class="ticon" aria-hidden="true">🌍</span><h2>Tradutor</h2></div>' +
        '<div class="trrow">' +
          '<select id="nvTrFrom" aria-label="Idioma de origem"></select>' +
          '<button id="nvTrSwap" class="mini" type="button" aria-label="Trocar os idiomas">⇄</button>' +
          '<select id="nvTrTo" aria-label="Idioma de destino"></select>' +
        '</div>' +
        '<textarea id="nvTrIn" rows="4" placeholder="Escreve ou cola o texto a traduzir…" aria-label="Texto a traduzir"></textarea>' +
        '<div class="row wrap"><button id="nvTrGo" class="primary" type="button">Traduzir</button>' +
          '<button id="nvTrCopy" type="button">Copiar</button><button id="nvTrClear" type="button">Limpar</button></div>' +
        '<div id="nvTrOut" class="ansbox trres" aria-live="polite"></div>' +
        '<p class="note" style="margin:0">Tradução automática através do MyMemory. Evita texto confidencial.</p>' +
      '</div>' +

      '<div class="card tool" id="tool-dicionario">' +
        '<div class="toolh"><span class="ticon" aria-hidden="true">📖</span><h2>Dicionário</h2></div>' +
        '<div class="row"><input id="nvDicIn" placeholder="Palavra em português…" aria-label="Palavra a procurar" autocomplete="off">' +
          '<button id="nvDicGo" class="primary" type="button">Procurar</button></div>' +
        '<div id="nvDicOut" class="dictres" aria-live="polite"></div>' +
        '<p class="note" style="margin:0">Definições do Wikcionário em português. Podes procurar outra palavra a qualquer momento.</p>' +
      '</div>' +

      '<div class="card tool" id="tool-rss">' +
        '<div class="toolh"><span class="ticon" aria-hidden="true">📡</span><h2>Leitor RSS</h2></div>' +
        '<div class="row"><input id="nvRssUrl" placeholder="Endereço do feed RSS ou Atom…" aria-label="Endereço do feed RSS" autocomplete="off">' +
          '<button id="nvRssAdd" class="primary" type="button">Adicionar</button></div>' +
        '<div id="nvRssList" class="rsslist"></div>' +
        '<div id="nvRssOut" class="rssout" aria-live="polite"></div>' +
        '<p class="note" style="margin:0">Os feeds ficam guardados neste aparelho. As notícias são lidas através do rss2json.</p>' +
      '</div>' +

      '<div class="card tool" id="tool-imc">' +
        '<div class="toolh"><span class="ticon" aria-hidden="true">⚖️</span><h2>IMC</h2></div>' +
        '<div class="row wrap">' +
          '<label class="field">Altura (cm) <input id="nvImcH" type="number" min="50" max="250" inputmode="decimal" placeholder="170"></label>' +
          '<label class="field">Peso (kg) <input id="nvImcW" type="number" min="20" max="300" inputmode="decimal" placeholder="70"></label>' +
        '</div>' +
        '<div class="row"><button id="nvImcGo" class="primary" type="button">Calcular</button><button id="nvImcClear" type="button">Limpar</button></div>' +
        '<div id="nvImcOut" class="ansbox imcres" aria-live="polite"></div>' +
        '<p class="note" style="margin:0">O IMC é uma referência geral e não substitui uma avaliação médica.</p>' +
      '</div>' +

      '<div class="card tool" id="tool-imagem">' +
        '<div class="toolh"><span class="ticon" aria-hidden="true">🖼️</span><h2>Comprimir imagens</h2></div>' +
        '<div class="row wrap"><label class="field">Imagem <input id="nvImgFile" type="file" accept="image/*" aria-label="Escolher imagem"></label>' +
          '<label class="field">Largura máx. (px) <input id="nvImgW" type="number" min="200" max="4000" value="1600"></label></div>' +
        '<div class="row wrap"><label class="field">Qualidade <input id="nvImgQ" type="range" min="0.4" max="0.95" step="0.05" value="0.8"></label>' +
          '<span id="nvImgQv" class="note" style="align-self:center">80%</span></div>' +
        '<div class="row"><button id="nvImgGo" class="primary" type="button">Comprimir</button>' +
          '<button id="nvImgDown" type="button" hidden>Descarregar</button></div>' +
        '<div id="nvImgOut" class="imgres" aria-live="polite"></div>' +
        '<p class="note" style="margin:0">A imagem é processada no teu navegador e não é enviada para nenhum servidor. Imagens com transparência passam a ter fundo branco.</p>' +
      '</div>'
    );
  }

  /* =========================================================
     Tradutor (MyMemory)
     ========================================================= */
  var LANGS = [
    ['pt', 'Português'], ['en', 'Inglês'], ['es', 'Espanhol'], ['fr', 'Francês'],
    ['de', 'Alemão'], ['it', 'Italiano'], ['nl', 'Neerlandês'], ['ja', 'Japonês'],
    ['zh-CN', 'Chinês'], ['ru', 'Russo'], ['uk', 'Ucraniano'], ['ar', 'Árabe'], ['tr', 'Turco']
  ];
  var trFrom = $('#nvTrFrom'), trTo = $('#nvTrTo'), trIn = $('#nvTrIn'), trOut = $('#nvTrOut');

  function fillLangs(sel, chosen) {
    sel.innerHTML = LANGS.map(function (l) {
      return '<option value="' + l[0] + '"' + (l[0] === chosen ? ' selected' : '') + '>' + l[1] + '</option>';
    }).join('');
  }
  if (trFrom && trTo) {
    fillLangs(trFrom, 'pt');
    fillLangs(trTo, 'en');

    function chunkText(t, max) {
      var parts = [], cur = '';
      String(t).split(/(?<=[.!?…])\s+/).forEach(function (sent) {
        if ((cur + ' ' + sent).trim().length > max && cur) { parts.push(cur.trim()); cur = sent; }
        else cur = (cur ? cur + ' ' : '') + sent;
      });
      if (cur.trim()) parts.push(cur.trim());
      var out = [];
      parts.forEach(function (p) {
        while (p.length > max) {
          var cut = p.lastIndexOf(' ', max);
          if (cut < 1) cut = max;
          out.push(p.slice(0, cut));
          p = p.slice(cut).trim();
        }
        if (p) out.push(p);
      });
      return out;
    }

    function trRender() {
      trOut.innerHTML = '<span class="note">A traduzir…</span>';
      var text = trIn.value.trim();
      if (!text) { trOut.innerHTML = '<span class="note">Escreve primeiro o texto a traduzir.</span>'; return; }
      if (text.length > 6000) { trOut.innerHTML = '<span class="err">O texto é demasiado longo. Usa até 6000 caracteres.</span>'; return; }
      var from = trFrom.value, to = trTo.value;
      if (from === to) { trOut.textContent = text; return; }
      var btn = $('#nvTrGo');
      btn.disabled = true;
      var chunks = chunkText(text, 450), out = [];
      var chain = Promise.resolve();
      chunks.forEach(function (c) {
        chain = chain.then(function () {
          var url = 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(c) +
            '&langpair=' + encodeURIComponent(from + '|' + to);
          return fetch(url, { cache: 'no-store' }).then(function (r) {
            if (!r.ok) throw new Error('HTTP ' + r.status);
            return r.json();
          }).then(function (j) {
            var tr = j && j.responseData && j.responseData.translatedText;
            if (!tr) throw new Error('sem tradução');
            if (/MYMEMORY WARNING/i.test(tr)) throw new Error('limite');
            out.push(String(tr));
          });
        });
      });
      chain.then(function () {
        trOut.textContent = out.join(' ');
      }).catch(function () {
        trOut.innerHTML = '<span class="err">Não consegui traduzir agora. Tenta outra vez daqui a pouco.</span>';
      }).then(function () {
        btn.disabled = false;
      });
    }

    $('#nvTrGo').onclick = trRender;
    $('#nvTrSwap').onclick = function () {
      var a = trFrom.value;
      trFrom.value = trTo.value;
      trTo.value = a;
      if (trIn.value.trim()) trRender();
    };
    $('#nvTrClear').onclick = function () { trIn.value = ''; trOut.innerHTML = ''; trIn.focus(); };
    $('#nvTrCopy').onclick = function () {
      var t = trOut.textContent || '';
      if (!t || /A traduzir|Escreve primeiro|Não consegui/.test(t)) { say('Não há tradução para copiar.'); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(t).then(function () { say('Tradução copiada.'); })
          .catch(function () { say('Não consegui copiar sozinho. Seleciona a tradução e usa Ctrl+C.'); });
      }
    };
    trIn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); trRender(); }
    });
  }

  /* =========================================================
     Dicionário (Wikcionário)
     ========================================================= */
  var dicIn = $('#nvDicIn'), dicOut = $('#nvDicOut'), DIC_RECENT = 'hl_dict_recent';
  var dicRecent = [];
  try { var dr = JSON.parse(store.get(DIC_RECENT, '[]')); if (Array.isArray(dr)) dicRecent = dr.filter(function (x) { return typeof x === 'string'; }).slice(0, 8); } catch (e) {}
  function dicSave(w) {
    dicRecent = [w].concat(dicRecent.filter(function (x) { return x !== w; })).slice(0, 8);
    store.set(DIC_RECENT, JSON.stringify(dicRecent));
  }
  function dicChips() {
    if (!dicRecent.length) return '';
    return '<div class="chips dicrecent" aria-label="Pesquisas recentes no dicionário">' + dicRecent.map(function (w) {
      return '<button type="button" data-dr="' + esc(w) + '">' + esc(w) + '</button>';
    }).join('') + '</div>';
  }
  function dicRender(html) { if (dicOut) dicOut.innerHTML = dicChips() + html; }

  function dicSearch(word) {
    var w = String(word || '').trim();
    if (!w) { dicRender('<span class="note">Escreve uma palavra para procurar.</span>'); return; }
    dicRender('<span class="note">A procurar «' + esc(w) + '»…</span>');
    var url = 'https://pt.wiktionary.org/w/api.php?action=query&prop=extracts&explaintext=1&redirects=1&titles=' +
      encodeURIComponent(w) + '&format=json&origin=*';
    fetch(url, { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (j) {
        var pages = (j && j.query && j.query.pages) || {};
        var page = Object.keys(pages).map(function (k) { return pages[k]; })[0];
        var text = page && page.extract ? String(page.extract).trim() : '';
        if (!text) return dicSuggest(w);
        var clean = text.replace(/\n{3,}/g, '\n\n');
        if (clean.length > 2200) clean = clean.slice(0, 2200).replace(/\s+\S*$/, '') + '…';
        dicSave(page.title || w);
        dicRender('<b class="dicword">' + esc(page.title || w) + '</b>' +
          '<div class="dictext">' + esc(clean).replace(/\n/g, '<br>') + '</div>' +
          '<p class="note" style="margin:8px 0 0"><a href="https://pt.wiktionary.org/wiki/' +
          encodeURIComponent(page.title || w) + '" target="_blank" rel="noopener">Ver a entrada completa no Wikcionário</a></p>');
      })
      .catch(function () {
        dicRender('<span class="err">Não consegui consultar o dicionário agora. Verifica a ligação e tenta outra vez.</span>');
      });
  }

  function dicSuggest(w) {
    var url = 'https://pt.wiktionary.org/w/api.php?action=opensearch&search=' + encodeURIComponent(w) +
      '&limit=6&namespace=0&format=json&origin=*';
    fetch(url, { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (j) {
        var titles = (j && j[1]) || [];
        if (!titles.length) {
          dicRender('<span class="note">Não encontrei «' + esc(w) + '» no Wikcionário. Confirma a ortografia ou tenta outra palavra.</span>');
          return;
        }
        dicRender('<p class="note" style="margin:0 0 6px">Não encontrei essa forma. Talvez queiras dizer:</p>' +
          '<div class="chips">' + titles.map(function (t) {
            return '<button type="button" data-dic="' + esc(t) + '">' + esc(t) + '</button>';
          }).join('') + '</div>');
      })
      .catch(function () {
        dicRender('<span class="note">Não encontrei «' + esc(w) + '» no Wikcionário.</span>');
      });
  }

  if (dicIn && dicOut) {
    $('#nvDicGo').onclick = function () { dicSearch(dicIn.value); };
    dicIn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); dicSearch(dicIn.value); }
    });
    dicOut.addEventListener('click', function (e) {
      var b = e.target.closest ? e.target.closest('[data-dic],[data-dr]') : null;
      if (!b) return;
      dicIn.value = b.getAttribute('data-dic') || b.getAttribute('data-dr');
      dicSearch(dicIn.value);
    });
    dicRender('<span class="note">Escreve uma palavra em português e carrega em «Procurar».</span>');
  }

  /* =========================================================
     Leitor RSS
     ========================================================= */
  var safeURL = function (u) {
    try { var x = new URL(String(u || ''), location.href); return x.protocol === 'http:' || x.protocol === 'https:' ? x.href : '#'; }
    catch (e) { return '#'; }
  };
  var rssUrl = $('#nvRssUrl'), rssList = $('#nvRssList'), rssOut = $('#nvRssOut');
  var feeds = [];
  try { var f = JSON.parse(store.get('hl_feeds', '[]')); if (Array.isArray(f)) feeds = f; } catch (e) {}
  var curFeed = store.get('hl_feed_cur', '');

  function feedName(url) {
    try { return new URL(url).hostname.replace(/^www\./, ''); } catch (e) { return 'Feed'; }
  }
  function saveFeeds() { store.set('hl_feeds', JSON.stringify(feeds)); store.set('hl_feed_cur', curFeed); }

  function rssRenderList() {
    if (!rssList) return;
    var html = feeds.map(function (f) {
      return '<span class="feedchip' + (f.url === curFeed ? ' on' : '') + '">' +
        '<button type="button" data-feed="' + esc(f.url) + '" aria-pressed="' + (f.url === curFeed) + '">' + esc(f.name) + '</button>' +
        '<button type="button" class="rm" data-rm="' + esc(f.url) + '" aria-label="Remover ' + esc(f.name) + '">×</button>' +
        '</span>';
    }).join('');
    html += '<span class="feedsug"><span class="note">Sugestões:</span> ' +
      '<button type="button" data-add="https://observador.pt/feed/">Observador</button>' +
      '<button type="button" data-add="https://feeds.feedburner.com/PublicoRSS">Público</button>' +
      '<button type="button" data-add="https://www.rtp.pt/noticias/rss">RTP Notícias</button></span>';
    rssList.innerHTML = html;
  }

  function rssRenderItems(j, url) {
    if (!rssOut) return;
    var items = (j && j.items) || [];
    if (!items.length) {
      rssOut.innerHTML = '<p class="note">Este feed não devolveu artigos. Confirma o endereço.</p>';
      return;
    }
    var title = (j.feed && j.feed.title) ? j.feed.title : feedName(url);
    rssOut.innerHTML = '<div class="rsshead"><b>' + esc(title) + '</b><span class="note">' +
      items.length + ' artigos · ' + esc(feedName(url)) + '</span></div>' +
      items.map(function (it) {
        var when = '';
        if (it.pubDate) {
          var d = new Date(it.pubDate);
          if (!isNaN(d)) when = d.toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
        }
        return '<div class="item rssitem"><b>' + esc(it.title || '(sem título)') + '</b>' +
          (it.description ? '<p>' + esc(String(it.description).replace(/<[^>]*>/g, '').slice(0, 220)) + '</p>' : '') +
          '<p class="srcline"><span class="src">' + esc(when || 'RSS') + '</span> · ' +
          '<a href="' + esc(safeURL(it.link)) + '" target="_blank" rel="noopener">ler a fonte</a></p></div>';
      }).join('');
  }

  function rssLoad(url) {
    if (!url || !rssOut) return;
    curFeed = url;
    saveFeeds();
    rssRenderList();
    rssOut.innerHTML = '<div class="skel small" aria-hidden="true"><span></span><span></span><span></span></div>';
    fetch('https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(url), { cache: 'no-store' })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (j) {
        if (!j || j.status !== 'ok') throw new Error('feed inválido');
        rssRenderItems(j, url);
      })
      .catch(function () {
        rssOut.innerHTML = '<p class="err">Não consegui ler este feed. Confirma se o endereço é um RSS ou Atom válido.</p>';
      });
  }

  function rssAdd(url) {
    var u = String(url || '').trim();
    if (!/^https?:\/\//i.test(u)) { say('O endereço do feed tem de começar por http:// ou https://.'); return; }
    if (feeds.some(function (f) { return f.url === u; })) { rssLoad(u); return; }
    feeds.push({ url: u, name: feedName(u) });
    saveFeeds();
    rssRenderList();
    rssLoad(u);
    say('Feed adicionado.');
  }

  if (rssUrl && rssList && rssOut) {
    $('#nvRssAdd').onclick = function () { rssAdd(rssUrl.value); rssUrl.value = ''; };
    rssUrl.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); rssAdd(rssUrl.value); rssUrl.value = ''; }
    });
    rssList.addEventListener('click', function (e) {
      var rm = e.target.closest ? e.target.closest('[data-rm]') : null;
      if (rm) {
        var u = rm.getAttribute('data-rm');
        feeds = feeds.filter(function (f) { return f.url !== u; });
        if (curFeed === u) { curFeed = feeds.length ? feeds[0].url : ''; }
        saveFeeds();
        rssRenderList();
        if (curFeed) rssLoad(curFeed); else rssOut.innerHTML = '';
        return;
      }
      var add = e.target.closest ? e.target.closest('[data-add]') : null;
      if (add) { rssAdd(add.getAttribute('data-add')); return; }
      var b = e.target.closest ? e.target.closest('[data-feed]') : null;
      if (b) rssLoad(b.getAttribute('data-feed'));
    });
    rssRenderList();
    if (curFeed) rssLoad(curFeed);
    else rssOut.innerHTML = '<p class="note">Adiciona um feed ou escolhe uma sugestão para começares.</p>';
  }

  /* =========================================================
     IMC
     ========================================================= */
  var imcH = $('#nvImcH'), imcW = $('#nvImcW'), imcOut = $('#nvImcOut');

  function imcRender() {
    if (!imcOut) return;
    var h = parseFloat(String(imcH.value).replace(',', '.'));
    var w = parseFloat(String(imcW.value).replace(',', '.'));
    if (!h || !w || h < 50 || h > 250 || w < 20 || w > 300) {
      imcOut.innerHTML = '<span class="note">Indica a altura em centímetros e o peso em quilogramas.</span>';
      return;
    }
    var m = h / 100, imc = w / (m * m);
    var cat, cls;
    if (imc < 18.5) { cat = 'Abaixo do peso'; cls = 'low'; }
    else if (imc < 25) { cat = 'Peso normal'; cls = 'ok'; }
    else if (imc < 30) { cat = 'Excesso de peso'; cls = 'mid'; }
    else if (imc < 35) { cat = 'Obesidade grau I'; cls = 'high'; }
    else if (imc < 40) { cat = 'Obesidade grau II'; cls = 'high'; }
    else { cat = 'Obesidade grau III'; cls = 'high'; }
    var lo = 18.5 * m * m, hi = 24.9 * m * m;
    var diff = 0;
    if (w < lo) diff = lo - w;
    else if (w > hi) diff = w - hi;
    var advice = diff
      ? (w < lo ? 'Para a faixa de peso normal, faltam cerca de ' + num(diff, 1) + ' kg.' : 'Para a faixa de peso normal, sobram cerca de ' + num(diff, 1) + ' kg.')
      : 'Estás dentro da faixa de peso normal para a tua altura.';
    imcOut.innerHTML = '<div class="imcval ' + cls + '"><b>' + num(imc, 1) + '</b><span>' + cat + '</span></div>' +
      '<p class="note" style="margin:6px 0 0">Peso normal para ' + num(h, 0) + ' cm: ' +
      num(lo, 1) + ' kg a ' + num(hi, 1) + ' kg. ' + esc(advice) + '</p>';
  }

  if (imcH && imcW && imcOut) {
    $('#nvImcGo').onclick = imcRender;
    $('#nvImcClear').onclick = function () { imcH.value = ''; imcW.value = ''; imcOut.innerHTML = ''; imcH.focus(); };
    [imcH, imcW].forEach(function (el) {
      el.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); imcRender(); } });
    });
  }

  /* =========================================================
     Compressor de imagens
     ========================================================= */
  var imgFile = $('#nvImgFile'), imgW = $('#nvImgW'), imgQ = $('#nvImgQ');
  var imgQv = $('#nvImgQv'), imgOut = $('#nvImgOut'), imgDown = $('#nvImgDown');
  var imgBlob = null, imgName = 'imagem-comprimida.jpg';

  function bytes(n) {
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return num(n / 1024, 0) + ' KB';
    return num(n / (1024 * 1024), 2) + ' MB';
  }

  if (imgQ && imgQv) {
    imgQ.addEventListener('input', function () { imgQv.textContent = Math.round(imgQ.value * 100) + '%'; });
  }

  if (imgFile && imgOut) {
    imgFile.addEventListener('change', function () {
      var f = imgFile.files && imgFile.files[0];
      if (!f) return;
      imgBlob = null;
      if (imgDown) imgDown.hidden = true;
      imgOut.innerHTML = '<div class="imgprev"><span class="note">' + esc(f.name) + ' · ' + bytes(f.size) + '</span></div>';
    });

    $('#nvImgGo').onclick = function () {
      var f = imgFile.files && imgFile.files[0];
      if (!f) { imgOut.innerHTML = '<span class="note">Escolhe primeiro uma imagem.</span>'; return; }
      if (!/^image\//.test(f.type)) { imgOut.innerHTML = '<span class="err">O ficheiro escolhido não é uma imagem.</span>'; return; }
      var maxW = Math.max(200, Math.min(4000, parseInt(imgW.value, 10) || 1600));
      var q = Math.max(0.4, Math.min(0.95, parseFloat(imgQ.value) || 0.8));
      var btn = this;
      btn.disabled = true;
      imgOut.innerHTML = '<span class="note">A processar a imagem…</span>';
      var url = URL.createObjectURL(f);
      var img = new Image();
      img.onload = function () {
        var scale = Math.min(1, maxW / img.naturalWidth);
        var w = Math.max(1, Math.round(img.naturalWidth * scale));
        var h = Math.max(1, Math.round(img.naturalHeight * scale));
        var canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        URL.revokeObjectURL(url);
        canvas.toBlob(function (blob) {
          if (!blob) {
            imgOut.innerHTML = '<span class="err">Não consegui comprimir esta imagem. Tenta outro formato.</span>';
            btn.disabled = false;
            return;
          }
          imgBlob = blob;
          imgName = (f.name.replace(/\.[^.]+$/, '') || 'imagem') + '-comprimida.jpg';
          var before = f.size, after = blob.size;
          var saved = before > 0 ? Math.round((1 - after / before) * 100) : 0;
          var prev = URL.createObjectURL(blob);
          imgOut.innerHTML = '<div class="imgprev"><img src="' + prev + '" alt="Pré-visualização da imagem comprimida" loading="lazy"></div>' +
            '<div class="imgstats"><div class="cbox"><b>' + bytes(before) + '</b><span>antes</span></div>' +
            '<div class="cbox"><b>' + bytes(after) + '</b><span>depois</span></div>' +
            '<div class="cbox"><b>' + (saved > 0 ? '-' + saved + '%' : '0%') + '</b><span>poupado</span></div>' +
            '<div class="cbox"><b>' + w + '×' + h + '</b><span>dimensões</span></div></div>' +
            '<p class="note" style="margin:6px 0 0">Formato JPEG, qualidade ' + Math.round(q * 100) + '%. A imagem original não foi alterada.</p>';
          if (imgDown) imgDown.hidden = false;
          btn.disabled = false;
        }, 'image/jpeg', q);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        imgOut.innerHTML = '<span class="err">Não consegui abrir esta imagem. O formato pode não ser suportado pelo navegador.</span>';
        btn.disabled = false;
      };
      img.src = url;
    };

    if (imgDown) imgDown.onclick = function () {
      if (!imgBlob) return;
      var a = document.createElement('a');
      a.href = URL.createObjectURL(imgBlob);
      a.download = imgName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
      say('Imagem descarregada.');
    };
  }

  /* =========================================================
     Qualidade do ar (Open-Meteo)
     ========================================================= */
  var airBox = document.getElementById('airBox');
  var airBusy = false;

  function aqiInfo(v) {
    if (v === null || v === undefined || isNaN(v)) return { t: 'Sem dados', c: '' };
    if (v <= 20) return { t: 'Bom', c: 'ok' };
    if (v <= 40) return { t: 'Razoável', c: 'ok' };
    if (v <= 60) return { t: 'Moderado', c: 'mid' };
    if (v <= 80) return { t: 'Mau', c: 'high' };
    if (v <= 100) return { t: 'Muito mau', c: 'high' };
    return { t: 'Extremamente mau', c: 'high' };
  }

  function airLoad() {
    if (!airBox || airBusy || typeof window.getWLoc !== 'function') return;
    var loc = window.getWLoc();
    if (!loc || loc.lat === undefined || loc.lon === undefined) return;
    airBusy = true;
    if (!airBox.innerHTML) {
      airBox.innerHTML = '<div class="skel small" aria-hidden="true"><span></span><span></span></div>';
    }
    var url = 'https://air-quality-api.open-meteo.com/v1/air-quality?latitude=' + loc.lat +
      '&longitude=' + loc.lon +
      '&current=european_aqi,pm2_5,pm10,ozone,nitrogen_dioxide&timezone=auto';
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 12000) : null;
    fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined })
      .then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      })
      .then(function (j) {
        var c = j && j.current;
        if (!c) throw new Error('sem dados');
        var info = aqiInfo(c.european_aqi);
        var when = c.time ? new Date(c.time) : new Date();
        var hora = isNaN(when) ? '—' : when.toLocaleTimeString('pt-PT', { hour: '2-digit', minute: '2-digit' });
        airBox.innerHTML = '<div class="aircard">' +
          '<div class="airhead"><span class="ticon" aria-hidden="true">🌬️</span>' +
          '<div><b>Qualidade do ar em ' + esc(loc.nome) + '</b>' +
          '<small>Open-Meteo · atualizado ' + hora + '</small></div>' +
          '<span class="aqi ' + info.c + '">' + (c.european_aqi === null || c.european_aqi === undefined ? '—' : Math.round(c.european_aqi)) +
          ' <small>' + info.t + '</small></span></div>' +
          '<div class="airgrid">' +
          '<div class="cbox"><b>' + (c.pm2_5 === null || c.pm2_5 === undefined ? '—' : num(c.pm2_5, 1)) + '</b><span>PM2,5 µg/m³</span></div>' +
          '<div class="cbox"><b>' + (c.pm10 === null || c.pm10 === undefined ? '—' : num(c.pm10, 1)) + '</b><span>PM10 µg/m³</span></div>' +
          '<div class="cbox"><b>' + (c.ozone === null || c.ozone === undefined ? '—' : num(c.ozone, 1)) + '</b><span>Ozono µg/m³</span></div>' +
          '<div class="cbox"><b>' + (c.nitrogen_dioxide === null || c.nitrogen_dioxide === undefined ? '—' : num(c.nitrogen_dioxide, 1)) + '</b><span>NO₂ µg/m³</span></div>' +
          '</div>' +
          '<p class="note" style="margin:6px 0 0">Índice europeu de qualidade do ar (0–20 bom, 20–40 razoável, 40–60 moderado, 60–100 mau).</p>' +
          '</div>';
      })
      .catch(function () {
        airBox.innerHTML = '<p class="note" style="margin:0">Qualidade do ar indisponível para esta localidade. Tenta outra vez mais tarde.</p>';
      })
      .finally(function () { if (timer) clearTimeout(timer); airBusy = false; });
  }

  if (airBox) {
    airLoad();
    window.airLoad = airLoad;
    var tempoBox = document.getElementById('c-tempo');
    if (tempoBox) {
      tempoBox.addEventListener('click', function (e) {
        if (e.target.closest && (e.target.closest('[data-wl]') || e.target.id === 'wlDel')) {
          setTimeout(airLoad, 500);
        }
      });
    }
    ['wlSearch', 'wlGeo'].forEach(function (id) {
      var b = document.getElementById(id);
      if (b) b.addEventListener('click', function () { setTimeout(airLoad, 900); });
    });
    var wlRes = document.getElementById('wlResults');
    if (wlRes) wlRes.addEventListener('click', function () { setTimeout(airLoad, 900); });
    setInterval(function () {
      if (!document.hidden) airLoad();
    }, 30 * 60 * 1000);
  }

  /* =========================================================
     Entrada por voz na pergunta
     ========================================================= */
  var micBtn = document.getElementById('btnMic');
  var q = document.getElementById('q');
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  if (micBtn && q) {
    if (!SR) {
      micBtn.hidden = true;
    } else {
      var rec = null, listening = false;
      var stopRec = function () {
        listening = false;
        micBtn.classList.remove('rec');
        micBtn.setAttribute('aria-pressed', 'false');
      };
      micBtn.onclick = function () {
        if (listening) { try { rec.stop(); } catch (e) {} return; }
        try {
          rec = new SR();
          rec.lang = 'pt-PT';
          rec.interimResults = true;
          rec.continuous = false;
          rec.maxAlternatives = 1;
          var base = q.value.trim() ? q.value.trim() + ' ' : '';
          rec.onresult = function (ev) {
            var txt = '';
            for (var i = ev.resultIndex; i < ev.results.length; i++) {
              txt += ev.results[i][0].transcript;
            }
            q.value = base + txt;
            q.dispatchEvent(new Event('input', { bubbles: true }));
          };
          rec.onstart = function () {
            listening = true;
            micBtn.classList.add('rec');
            micBtn.setAttribute('aria-pressed', 'true');
          };
          rec.onend = stopRec;
          rec.onerror = function (ev) {
            stopRec();
            if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') {
              say('Permite o acesso ao microfone nas definições do navegador.');
            } else if (ev.error !== 'aborted' && ev.error !== 'no-speech') {
              say('Não consegui ouvir. Tenta outra vez.');
            }
          };
          rec.start();
        } catch (e) {
          stopRec();
          say('O microfone não está disponível neste navegador.');
        }
      };
    }
  }

  if (typeof trAll === 'function') trAll();
})();
