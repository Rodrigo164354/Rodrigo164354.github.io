/* ===== Ferramentas extra =====
   Cartões novos na aba Ferramentas: câmbio em direto, contador de texto com
   resumo por IA, calculadora de datas e código QR. Tudo no navegador. */
(function () {
  'use strict';

  var host = document.getElementById('toolsMore');
  if (!host) return;

  var CARD = '' +
    '<div class="card tool" id="tool-cambio">' +
      '<div class="toolh"><span class="ticon" aria-hidden="true">💱</span><h2>Câmbio em direto</h2>' +
        '<span class="livebadge tiny" id="fxBadge" hidden><span class="dot"></span>ao vivo</span></div>' +
      '<div class="fxrow">' +
        '<input id="fxIn" inputmode="decimal" value="100" aria-label="Valor a converter" autocomplete="off">' +
        '<select id="fxFrom" aria-label="Moeda de origem"></select>' +
        '<button id="fxSwap" class="mini fxswap" type="button" aria-label="Trocar as moedas">⇄</button>' +
        '<select id="fxTo" aria-label="Moeda de destino"></select>' +
      '</div>' +
      '<div id="fxOut" class="fxres" aria-live="polite"><span class="note">A obter câmbios…</span></div>' +
      '<div class="row" style="margin:0"><button id="fxRefresh" class="mini" type="button">Atualizar câmbios</button></div>' +
      '<p class="note" id="fxNote" style="margin:0">Taxas de referência do euro, via open.er-api.com.</p>' +
    '</div>' +

    '<div class="card tool" id="tool-texto">' +
      '<div class="toolh"><span class="ticon" aria-hidden="true">✍️</span><h2>Contador de texto</h2></div>' +
      '<textarea id="txIn" rows="5" placeholder="Cola ou escreve aqui o teu texto…" aria-label="Texto a analisar"></textarea>' +
      '<div class="counters" id="txStats" aria-live="polite">' +
        '<div class="cbox"><b id="txWords">0</b><span>palavras</span></div>' +
        '<div class="cbox"><b id="txChars">0</b><span>caracteres</span></div>' +
        '<div class="cbox"><b id="txNoSp">0</b><span>sem espaços</span></div>' +
        '<div class="cbox"><b id="txSent">0</b><span>frases</span></div>' +
        '<div class="cbox"><b id="txRead">0 min</b><span>leitura</span></div>' +
      '</div>' +
      '<div class="row wrap">' +
        '<button id="txCopy" type="button">Copiar</button>' +
        '<button id="txClear" type="button">Limpar</button>' +
        '<button id="txUpper" class="mini" type="button">MAIÚSCULAS</button>' +
        '<button id="txLower" class="mini" type="button">minúsculas</button>' +
        '<button id="txSlug" class="mini" type="button">url-amigável</button>' +
      '</div>' +
      '<div class="row" style="margin:2px 0 0"><button id="txAI" class="primary" type="button">Resumir com IA</button></div>' +
      '<div id="txAIout" class="ansbox" aria-live="polite"></div>' +
      '<p class="note" style="margin:0">O resumo é feito pela IA do Helper. Só o texto desta caixa é enviado para gerar o resumo.</p>' +
    '</div>' +

    '<div class="card tool" id="tool-datas">' +
      '<div class="toolh"><span class="ticon" aria-hidden="true">📅</span><h2>Calculadora de datas</h2></div>' +
      '<div class="row wrap">' +
        '<label class="field">De <input id="dtA" type="date" aria-label="Data inicial"></label>' +
        '<label class="field">Até <input id="dtB" type="date" aria-label="Data final"></label>' +
      '</div>' +
      '<div class="row wrap">' +
        '<button id="dtToday" class="mini" type="button">Hoje</button>' +
        '<button id="dtPlus7" class="mini" type="button">+7 dias</button>' +
        '<button id="dtPlus30" class="mini" type="button">+30 dias</button>' +
        '<button id="dtPlus365" class="mini" type="button">+1 ano</button>' +
      '</div>' +
      '<div id="dtOut" class="ansbox dtres" aria-live="polite"></div>' +
      '<p class="note" style="margin:0">Também calcula a idade se a primeira data for o teu nascimento.</p>' +
    '</div>' +

    '<div class="card tool" id="tool-qr">' +
      '<div class="toolh"><span class="ticon" aria-hidden="true">▦</span><h2>Código QR</h2></div>' +
      '<div class="row"><input id="qrIn" placeholder="Link ou texto…" aria-label="Conteúdo do código QR" autocomplete="off">' +
        '<button id="qrGo" class="primary" type="button">Gerar</button></div>' +
      '<div id="qrBox" class="qrbox"><p class="note">Escreve um link ou texto e carrega em «Gerar».</p></div>' +
      '<p class="note" style="margin:0">Gerado por api.qrserver.com. Evita dados sensíveis.</p>' +
    '</div>';

  host.insertAdjacentHTML('afterbegin', CARD);

  function $(s) { return document.querySelector(s); }
  function num(v, d) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    return Number(v).toLocaleString('pt-PT', { minimumFractionDigits: d, maximumFractionDigits: d });
  }
  function say(msg) {
    if (typeof toast === 'function') toast(msg);
  }

  /* ---------------- Câmbio ---------------- */
  var CUR = [
    ['EUR', 'Euro'], ['USD', 'Dólar americano'], ['GBP', 'Libra esterlina'],
    ['BRL', 'Real brasileiro'], ['JPY', 'Iene japonês'], ['CHF', 'Franco suíço'],
    ['CAD', 'Dólar canadiano'], ['AUD', 'Dólar australiano'], ['CNY', 'Yuan chinês'],
    ['INR', 'Rupia indiana'], ['MXN', 'Peso mexicano'], ['SEK', 'Coroa sueca'],
    ['NOK', 'Coroa norueguesa'], ['PLN', 'Złoty polaco'], ['ZAR', 'Rand sul-africano'],
    ['TRY', 'Lira turca']
  ];

  var fxIn = $('#fxIn'), fxFrom = $('#fxFrom'), fxTo = $('#fxTo');
  var fxOut = $('#fxOut'), fxNote = $('#fxNote'), fxBadge = $('#fxBadge');

  function fillCurrency(sel, chosen) {
    sel.innerHTML = CUR.map(function (c) {
      return '<option value="' + c[0] + '"' + (c[0] === chosen ? ' selected' : '') + '>' +
        c[1] + ' (' + c[0] + ')</option>';
    }).join('');
  }
  fillCurrency(fxFrom, 'EUR');
  fillCurrency(fxTo, 'USD');

  function fxRender() {
    var amt = parseFloat(String(fxIn.value).replace(',', '.'));
    var from = fxFrom.value, to = fxTo.value;
    if (isNaN(amt)) { fxOut.innerHTML = '<span class="note">Escreve um valor para converter.</span>'; return; }
    if (!window.FX || !window.FX.rates) {
      fxOut.innerHTML = '<span class="note">A obter câmbios…</span>';
      return;
    }
    var r = window.FX.convert(amt, from, to);
    if (r === null) { fxOut.innerHTML = '<span class="note">Câmbio indisponível para esta moeda.</span>'; return; }
    var one = window.FX.convert(1, from, to);
    fxOut.innerHTML = '<b>' + num(amt, 2) + ' ' + from + ' = ' + num(r, r < 1 ? 6 : 2) + ' ' + to + '</b>' +
      '<small>1 ' + from + ' = ' + num(one, 6) + ' ' + to + ' · atualizado ' + esc(window.FX.ago()) + '</small>';
    var falhou = !!window.FX.error;
    fxBadge.hidden = falhou;
    if (falhou) {
      fxNote.textContent = 'Não consegui atualizar os câmbios. A mostrar taxas guardadas neste aparelho.';
    } else if (window.FX.market) {
      var d = new Date(window.FX.market);
      if (!isNaN(d)) {
        fxNote.textContent = 'Taxas de referência atualizadas a ' +
          d.toLocaleString('pt-PT', { day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit' }) +
          '. Fonte: open.er-api.com.';
      }
    }
  }

  ['input', 'change'].forEach(function (ev) {
    fxIn.addEventListener(ev, fxRender);
    fxFrom.addEventListener(ev, fxRender);
    fxTo.addEventListener(ev, fxRender);
  });

  $('#fxSwap').onclick = function () {
    var a = fxFrom.value;
    fxFrom.value = fxTo.value;
    fxTo.value = a;
    fxRender();
  };

  $('#fxRefresh').onclick = function () {
    if (!window.FX || !window.FX.reload) return;
    this.disabled = true;
    this.textContent = 'A atualizar…';
    var btn = this;
    window.FX.reload().then(function () {
      btn.disabled = false;
      btn.textContent = 'Atualizar câmbios';
      fxRender();
      say(window.FX.error ? 'Não consegui atualizar os câmbios. A mostrar os últimos valores guardados.' : 'Câmbios atualizados.');
    });
  };

  if (window.FX) window.FX.subscribe(fxRender);
  fxRender();

  /* ---------------- Contador de texto ---------------- */
  var tx = $('#txIn');
  var txWords = $('#txWords'), txChars = $('#txChars'), txNoSp = $('#txNoSp');
  var txSent = $('#txSent'), txRead = $('#txRead'), txAIout = $('#txAIout');

  function txStats() {
    var v = tx.value;
    var words = v.trim() ? v.trim().split(/\s+/).length : 0;
    var sentences = (v.match(/[^.!?…]+[.!?…]+/g) || []).length;
    if (!sentences && v.trim()) sentences = 1;
    txWords.textContent = words.toLocaleString('pt-PT');
    txChars.textContent = v.length.toLocaleString('pt-PT');
    txNoSp.textContent = v.replace(/\s/g, '').length.toLocaleString('pt-PT');
    txSent.textContent = sentences.toLocaleString('pt-PT');
    txRead.textContent = words ? Math.max(1, Math.round(words / 200)) + ' min' : '0 min';
  }
  tx.addEventListener('input', txStats);
  txStats();

  function txReplace(fn) {
    tx.value = fn(tx.value);
    txStats();
  }
  $('#txUpper').onclick = function () { txReplace(function (s) { return s.toUpperCase(); }); };
  $('#txLower').onclick = function () { txReplace(function (s) { return s.toLowerCase(); }); };
  $('#txSlug').onclick = function () {
    txReplace(function (s) {
      return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    });
  };
  $('#txClear').onclick = function () {
    tx.value = '';
    txStats();
    txAIout.innerHTML = '';
    tx.focus();
  };
  $('#txCopy').onclick = function () {
    if (!tx.value) { say('Não há texto para copiar.'); return; }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(tx.value).then(function () { say('Texto copiado.'); })
        .catch(function () { tx.select(); say('Não consegui copiar sozinho. O texto está selecionado: usa Ctrl+C.'); });
    } else {
      tx.select();
      try { document.execCommand('copy'); say('Texto copiado.'); } catch (e) {}
    }
  };

  function aiFormat(t) {
    return esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
  }

  $('#txAI').onclick = function () {
    var t = tx.value.trim();
    if (!t) { txAIout.innerHTML = '<span class="note">Escreve ou cola primeiro um texto.</span>'; return; }
    if (t.length > 8000) t = t.slice(0, 8000);
    if (typeof pollAsk !== 'function') {
      txAIout.innerHTML = '<span class="err">A IA não está disponível neste momento.</span>';
      return;
    }
    var btn = this;
    btn.disabled = true;
    txAIout.innerHTML = '<span class="note">A resumir com IA…</span>';
    var msgs = [
      { role: 'system', content: 'Responde em português de Portugal. Sê claro, curto e não inventes informação que não esteja no texto.' },
      { role: 'user', content: 'Resume o texto seguinte em 3 a 5 frases. No fim, apresenta 3 pontos-chave em lista.\n\nTexto:\n' + t }
    ];
    // Uma segunda tentativa, com uma pequena pausa: o serviço gratuito às vezes
    // tem muitos pedidos ao mesmo tempo.
    pollAsk(msgs, null, 'openai-fast')
      .catch(function () {
        return new Promise(function (ok) { setTimeout(ok, 2500); })
          .then(function () { return pollAsk(msgs, null, 'openai-fast'); });
      })
      .then(function (r) {
        txAIout.innerHTML = r ? aiFormat(r) : '<span class="err">A IA não devolveu resposta. Tenta outra vez.</span>';
      })
      .catch(function () {
        txAIout.innerHTML = '<span class="err">Não consegui resumir agora. Tenta outra vez daqui a pouco.</span>';
      })
      .then(function () {
        btn.disabled = false;
      });
  };

  /* ---------------- Calculadora de datas ---------------- */
  var dtA = $('#dtA'), dtB = $('#dtB'), dtOut = $('#dtOut');

  function isoToday() { return new Date().toLocaleDateString('sv-SE'); }
  function isoAdd(iso, n) {
    var p = iso.split('-').map(Number);
    var d = new Date(Date.UTC(p[0], p[1] - 1, p[2]));
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }
  function toUTC(iso) {
    var p = iso.split('-').map(Number);
    return Date.UTC(p[0], p[1] - 1, p[2]);
  }
  function longDate(iso) {
    var p = iso.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]))
      .toLocaleDateString('pt-PT', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  function weekday(iso) {
    var p = iso.split('-').map(Number);
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]))
      .toLocaleDateString('pt-PT', { weekday: 'long', timeZone: 'UTC' });
  }
  function ymd(a, b) {
    var y = b.getUTCFullYear() - a.getUTCFullYear();
    var m = b.getUTCMonth() - a.getUTCMonth();
    var d = b.getUTCDate() - a.getUTCDate();
    if (d < 0) {
      m--;
      d += new Date(Date.UTC(b.getUTCFullYear(), b.getUTCMonth(), 0)).getUTCDate();
    }
    if (m < 0) { y--; m += 12; }
    return { y: y, m: m, d: d };
  }

  function humanYMD(x) {
    var p = [];
    if (x.y) p.push(x.y + (x.y === 1 ? ' ano' : ' anos'));
    if (x.m) p.push(x.m + (x.m === 1 ? ' mês' : ' meses'));
    if (x.d) p.push(x.d + (x.d === 1 ? ' dia' : ' dias'));
    if (!p.length) return 'menos de um dia';
    if (p.length === 1) return p[0];
    return p.slice(0, -1).join(', ') + ' e ' + p[p.length - 1];
  }

  function dtRender() {
    if (!dtA.value || !dtB.value) {
      dtOut.textContent = 'Escolhe as duas datas.';
      return;
    }
    var a = toUTC(dtA.value), b = toUTC(dtB.value);
    var ordered = a <= b;
    var lo = Math.min(a, b), hi = Math.max(a, b);
    var days = Math.round((hi - lo) / 864e5);
    var weeks = Math.floor(days / 7), rest = days % 7;
    var diff = ymd(new Date(lo), new Date(hi));
    var L = [];

    L.push('<b>' + days + (days === 1 ? ' dia' : ' dias') + '</b> entre ' +
      longDate(dtA.value) + ' e ' + longDate(dtB.value) + '.');
    if (days >= 7) {
      L.push('São ' + weeks + (weeks === 1 ? ' semana' : ' semanas') +
        (rest ? ' e ' + rest + (rest === 1 ? ' dia' : ' dias') : '') + '.');
    }
    if (diff.y || diff.m) {
      L.push('Ou ' + humanYMD(diff) + '.');
    }
    if (ordered) {
      L.push('Se a primeira data for o teu nascimento, tens ' + humanYMD(diff) + '.');
    }
    L.push(longDate(dtA.value) + ' é ' + weekday(dtA.value) + '; ' +
      longDate(dtB.value) + ' é ' + weekday(dtB.value) + '.');

    dtOut.innerHTML = L.join('<br>');
  }

  dtA.value = isoToday();
  dtB.value = isoAdd(isoToday(), 30);
  [dtA, dtB].forEach(function (el) { el.addEventListener('change', dtRender); });
  dtRender();

  $('#dtToday').onclick = function () {
    dtA.value = isoToday(); dtB.value = isoToday(); dtRender();
  };
  $('#dtPlus7').onclick = function () {
    if (!dtA.value) dtA.value = isoToday();
    dtB.value = isoAdd(dtA.value, 7); dtRender();
  };
  $('#dtPlus30').onclick = function () {
    if (!dtA.value) dtA.value = isoToday();
    dtB.value = isoAdd(dtA.value, 30); dtRender();
  };
  $('#dtPlus365').onclick = function () {
    if (!dtA.value) dtA.value = isoToday();
    dtB.value = isoAdd(dtA.value, 365); dtRender();
  };

  /* ---------------- Código QR ---------------- */
  var qrIn = $('#qrIn'), qrBox = $('#qrBox'), QR_KEY = 'hl_qr_recent';
  var qrRecent = [];
  try { var qrr = JSON.parse(store.get(QR_KEY, '[]')); if (Array.isArray(qrr)) qrRecent = qrr.filter(function (x) { return typeof x === 'string'; }).slice(0, 5); } catch (e) {}

  function qrRender(v) {
    v = String(v === undefined ? qrIn.value.trim() : v);
    if (!v) {
      qrBox.innerHTML = '<p class="note">Escreve um link ou texto e carrega em «Gerar».</p>' + qrChips();
      return;
    }
    qrRecent = [v].concat(qrRecent.filter(function (x) { return x !== v; })).slice(0, 5);
    store.set(QR_KEY, JSON.stringify(qrRecent));
    qrIn.value = v;
    var src = 'https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=' + encodeURIComponent(v);
    qrBox.innerHTML = '<img src="' + esc(src) + '" alt="Código QR com o conteúdo indicado" width="260" height="260" loading="lazy">' +
      '<div class="row wrap" style="justify-content:center"><a href="' + esc(src) + '" target="_blank" rel="noopener" class="note">Abrir em tamanho real</a></div>' + qrChips();
    var img = qrBox.querySelector('img');
    if (img) img.onerror = function () {
      img.replaceWith(Object.assign(document.createElement('p'), { className: 'note', textContent: 'Não consegui gerar o QR. Verifica a ligação à internet.' }));
    };
  }
  function qrChips() {
    if (!qrRecent.length) return '';
    return '<p class="note qrr">Recentes: ' + qrRecent.map(function (v, i) {
      return '<button type="button" class="mini" data-qr="' + i + '" title="' + esc(v.slice(0, 120)) + '">' + esc(v.length > 28 ? v.slice(0, 26) + '…' : v) + '</button>';
    }).join(' ') + '</p>';
  }

  qrIn.value = location.href;
  qrRender(location.href);
  $('#qrGo').onclick = function () { qrRender(); };
  qrBox.addEventListener('click', function (e) {
    var b = e.target.closest('[data-qr]');
    if (b) qrRender(qrRecent[+b.dataset.qr]);
  });
  qrIn.addEventListener('keydown', function (e) {
    if (e.key === 'Enter') { e.preventDefault(); qrRender(); }
  });
})();
