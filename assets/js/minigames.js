/* ===== Minigames =====
   Onze jogos pequenos, sem servidor e sem contas. Os recordes ficam no
   localStorage deste aparelho. Cada jogo limpa os seus timers ao sair. */
(function () {
  'use strict';

  var panel = document.getElementById('p-mini');
  var menu = document.getElementById('mgMenu');
  var box = document.getElementById('c-mini');
  if (!panel || !menu || !box) return;

  var $ = function (s) { return document.querySelector(s); };
  var esc = function (s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>\"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  };
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  var games = ['dino', 'snake', 'mem', 'rps', 'fight', 'react', 'quiz', 'guess', 'simon', 'space', 'dice'];
  var current = store.get('mg_cur', 'dino');
  if (games.indexOf(current) < 0) current = 'dino';
  var cleanups = [];
  var timers = [];

  function later(fn, ms) { var t = setTimeout(fn, ms || 600); timers.push(t); return t; }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function bestKey(g) { return 'mg_best_' + g; }
  function getBest(g) { return +(store.get(bestKey(g), 0) || 0); }
  function setBest(g, v) {
    v = +v || 0;
    if (v > getBest(g)) { store.set(bestKey(g), v); renderRecords(); return true; }
    return false;
  }
  function setBestLow(g, v) {
    v = +v || 0;
    var b = getBest(g);
    if (v > 0 && (!b || v < b)) { store.set(bestKey(g), v); renderRecords(); return true; }
    return false;
  }
  var GLAB = {
    dino: 'Corrida', snake: 'Serpente', mem: 'Memória', rps: 'Pedra, papel e tesoura',
    fight: 'Luta', react: 'Reação', quiz: 'Quiz', guess: 'Adivinha',
    simon: 'Simon', space: 'Espaço', dice: 'Dados'
  };
  function renderRecords() {
    var host = document.getElementById('mgRecords');
    if (!host) return;
    var rows = games.map(function (g) {
      var b = getBest(g);
      return '<div class="mgrecrow"><span>' + esc(GLAB[g] || g) + '</span><b>' + (b ? esc(b) : '—') + '</b></div>';
    }).join('');
    host.innerHTML = '<p class="note">Recordes guardados só neste aparelho.</p><div class="mgrecgrid">' + rows + '</div>';
  }
  function colors() {
    var cs = getComputedStyle(document.documentElement);
    function v(n, f) { return cs.getPropertyValue(n).trim() || f; }
    return {
      acc: v('--accent', '#0b74c4'), acc2: v('--accent2', '#6a4fe0'),
      panel: v('--panel2', '#f3f7fc'), text: v('--text', '#0c2236'),
      dim: v('--dim', '#556f86'), line: v('--line', '#d3e0ee'),
      on: v('--on-accent', '#ffffff'), warn: v('--warn', '#c6381f'), ok: v('--ok', '#12805a')
    };
  }
  function typing(e) {
    var a = document.activeElement;
    if (!a) return false;
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable) return true;
    // Espaço/Enter em botões são ações do botão, não controlos do jogo.
    if (e && (e.code === 'Space' || e.key === 'Enter') && (/^(BUTTON|A)$/.test(a.tagName) || a.getAttribute('role') === 'button')) return true;
    return false;
  }
  function header(title, desc, scoreId, bestId, scoreLabel, bestLabel, bestVal) {
    return '<div class="mghead"><div><h3>' + esc(title) + '</h3><p class="note">' + esc(desc) + '</p></div>' +
      '<div class="mgscore"><span>' + esc(scoreLabel || 'Pontos') + ' <b id="' + scoreId + '">0</b></span>' +
      '<span>' + esc(bestLabel || 'Recorde') + ' <b id="' + bestId + '">' + (bestVal === undefined ? getBest(current) : bestVal) + '</b></span></div></div>';
  }
  function overlay(id, title) {
    return '<div class="mgover" id="' + id + '" hidden><b>' + esc(title) + '</b>' +
      '<span id="' + id + 'Msg"></span><button type="button" id="' + id + 'Again">Jogar outra vez</button></div>';
  }

  /* Caminho de retângulo com cantos redondos (compatível com browsers antigos). */
  function rrPath(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  /* Boneco Helper: robô redondo inspirado no orb do topo — órbita, antenna,
     viseira brilhante e dois olhos. Sem caras esquisitas. */
  function helper(ctx, cx, cy, r, c, opt) {
    opt = opt || {};
    var col = opt.color || c.acc;
    var t = opt.t || now();
    var a = t / 1500;
    ctx.save();
    if (opt.shake) ctx.translate((Math.random() - .5) * opt.shake, (Math.random() - .5) * opt.shake);
    ctx.translate(cx, cy);
    if (opt.flip) ctx.scale(-1, 1);

    // Órbita tracejada do símbolo, com ponto a girar.
    ctx.save();
    ctx.rotate(a);
    ctx.globalAlpha = .35; ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.2, r * .075);
    ctx.setLineDash([r * .62, r * .46]);
    ctx.beginPath(); ctx.arc(0, 0, r * 1.14, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = c.acc2;
    ctx.beginPath(); ctx.arc(r * 1.14, 0, Math.max(1.6, r * .13), 0, 7); ctx.fill();
    ctx.restore();

    // Antena com ponta luminosa.
    ctx.globalAlpha = 1;
    ctx.strokeStyle = col; ctx.lineWidth = Math.max(1.5, r * .085); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -r * .88); ctx.lineTo(0, -r * 1.24); ctx.stroke();
    ctx.shadowColor = c.acc2; ctx.shadowBlur = r * .55;
    ctx.fillStyle = c.acc2; ctx.beginPath(); ctx.arc(0, -r * 1.3, r * .15, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;

    // Corpo esférico com gradiente e brilho.
    var g = ctx.createLinearGradient(-r, -r, r, r);
    g.addColorStop(0, opt.hit ? '#ff9a7a' : col);
    g.addColorStop(.55, opt.hit ? '#e0563f' : col);
    g.addColorStop(1, opt.hit ? '#a92e24' : c.acc2);
    ctx.shadowColor = col; ctx.shadowBlur = r * .5;
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    ctx.beginPath(); ctx.ellipse(-r * .32, -r * .46, r * .38, r * .2, -.55, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, r * .055);
    ctx.beginPath(); ctx.arc(0, 0, r - r * .035, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();

    // Viseira: olhos simples e amigáveis (ou olhos de impacto).
    var vw = r * 1.34, vh = r * .62, vx = -vw / 2, vy = -r * .36;
    ctx.fillStyle = opt.hit ? '#4a1018' : '#0b2339';
    rrPath(ctx, vx, vy, vw, vh, vh * .45); ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = Math.max(.8, r * .035); ctx.stroke();
    var eyeY = vy + vh * .48, eyeR = Math.max(1.4, r * .11);
    if (opt.hit) {
      ctx.strokeStyle = '#ffd9c9'; ctx.lineWidth = Math.max(1.2, r * .075);
      for (var s = -1; s <= 1; s += 2) {
        var ex = s * r * .3;
        ctx.beginPath(); ctx.moveTo(ex - eyeR, eyeY - eyeR); ctx.lineTo(ex + eyeR, eyeY + eyeR);
        ctx.moveTo(ex + eyeR, eyeY - eyeR); ctx.lineTo(ex - eyeR, eyeY + eyeR); ctx.stroke();
      }
    } else {
      ctx.shadowColor = '#8fe9ff'; ctx.shadowBlur = r * .42;
      ctx.fillStyle = '#a9f0ff';
      rrPath(ctx, -r * .42, eyeY - eyeR, eyeR * 1.7, eyeR * 1.9, eyeR * .7); ctx.fill();
      rrPath(ctx, r * .1, eyeY - eyeR, eyeR * 1.7, eyeR * 1.9, eyeR * .7); ctx.fill();
      ctx.shadowBlur = 0;
    }
    // Sorriso discreto e núcleo luminoso (mesma ideia do ponto do orb).
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = Math.max(1, r * .05); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, r * .32, r * .23, Math.PI * 1.17, Math.PI * 1.83); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.9)';
    ctx.beginPath(); ctx.arc(0, r * .66, Math.max(1, r * .06), 0, 7); ctx.fill();
    ctx.restore();
  }

  /* ---------- Corredor Helper (antes "dinosauro") ---------- */
  function renderDino() {
    box.innerHTML = header('Corrida do Helper',
      'O boneco Helper salta cactos, caixas, cones e pássaros. A velocidade aumenta com os pontos.',
      'mgDS', 'mgDB') +
      '<div class="mgstage mgstage-dino"><canvas id="mgDinoC" width="640" height="190" role="img" aria-label="Jogo do corredor Helper: salta os obstáculos com o boneco do site"></canvas>' +
      overlay('mgDinoOver', 'Fim de corrida') + '</div>' +
      '<div class="mgctl"><button type="button" class="primary" id="mgDinoStart">Começar</button>' +
      '<button type="button" id="mgDinoJump">Saltar</button>' +
      '<span class="note">Espaço, seta para cima, W ou toca no jogo.</span></div>';

    var cv = $('#mgDinoC'), ctx = cv.getContext('2d');
    var W = cv.width, H = cv.height, ground = 154, c = colors(), r = 16;
    var hero = { x: 70, y: ground - r, vy: 0, jump: false };
    var obs = [], clouds = [{ x: 80, y: 40, s: 1 }, { x: 300, y: 62, s: .7 }, { x: 520, y: 32, s: 1.2 }];
    var dustP = [], speed = 5, score = 0, elapsed = 0, acc = 0, last = 0;
    var raf = 0, playing = false, over = false, startBtn = $('#mgDinoStart');

    function reset() {
      hero.y = ground - r; hero.vy = 0; hero.jump = false;
      obs = []; dustP = []; speed = 5; score = 0; elapsed = 0; acc = 0; over = false;
      $('#mgDS').textContent = '0';
      $('#mgDinoOver').hidden = true;
      draw();
    }
    function begin() {
      reset(); playing = true; last = 0;
      startBtn.textContent = 'Reiniciar';
      raf = requestAnimationFrame(loop);
    }
    function puff(n) {
      for (var i = 0; i < n; i++) dustP.push({
        x: hero.x - r * .5, y: ground - 2, vx: -1 - Math.random() * 2.2,
        vy: -Math.random() * 1.6, age: 0, life: 420 + Math.random() * 220, s: 2 + Math.random() * 3
      });
    }
    function jump() {
      if (over || !playing) begin();
      if (!hero.jump) { hero.vy = -10.2; hero.jump = true; puff(7); }
    }
    function end() {
      playing = false; over = true; cancelAnimationFrame(raf);
      var rec = setBest('dino', score);
      $('#mgDB').textContent = getBest('dino');
      $('#mgDinoMsg').textContent = 'Fizeste ' + score + ' pontos. ' + (rec ? 'Novo recorde!' : 'Recorde: ' + getBest('dino'));
      $('#mgDinoOver').hidden = false;
      startBtn.textContent = 'Jogar outra vez';
      draw();
    }
    function spawn() {
      var types = ['cactus', 'cactus', 'cactus2', 'caixa', 'cone', 'bird'];
      var t = types[Math.floor(Math.random() * types.length)], o;
      if (t === 'bird') o = { type: t, x: W + 24, y: ground - 58 - Math.random() * 34, w: 30, h: 18 };
      else if (t === 'cactus2') o = { type: t, x: W + 24, y: ground - 40, w: 27, h: 40 };
      else if (t === 'caixa') o = { type: t, x: W + 24, y: ground - 25, w: 25, h: 25 };
      else if (t === 'cone') o = { type: t, x: W + 24, y: ground - 24, w: 19, h: 24 };
      else { var h = 25 + Math.random() * 11; o = { type: t, x: W + 24, y: ground - h, w: 15, h: h }; }
      var gap = Math.max(250, 430 - score * 1.5);
      if (obs.length && obs[obs.length - 1].x > W - gap) return;
      obs.push(o);
    }
    function loop(ts) {
      if (!playing) return;
      var dt = Math.min(50, ts - last || 16);
      last = ts;
      var k = dt / 16.67;
      elapsed += dt; acc += dt;
      score = Math.floor(elapsed / 88);
      speed = 5 + Math.min(5.5, score / 38);
      hero.vy += .55 * k; hero.y += hero.vy * k;
      if (hero.y >= ground - r) {
        if (hero.jump) puff(5);
        hero.y = ground - r; hero.vy = 0; hero.jump = false;
      }
      if (acc >= Math.max(430, 1120 - score * 3.5)) { acc = 0; spawn(); }
      for (var i = obs.length - 1; i >= 0; i--) {
        obs[i].x -= speed * k;
        if (obs[i].x + obs[i].w < -12) obs.splice(i, 1);
      }
      for (var j = dustP.length - 1; j >= 0; j--) {
        var d = dustP[j];
        d.x += d.vx * k; d.y += d.vy * k; d.vy += .08 * k; d.age += dt;
        if (d.age > d.life) dustP.splice(j, 1);
      }
      for (var q = 0; q < clouds.length; q++) {
        clouds[q].x -= speed * k * .22 * clouds[q].s;
        if (clouds[q].x < -60) clouds[q].x = W + 60;
      }
      var hx = hero.x - r * .68, hy = hero.y - r * .72, hw = r * 1.35, hh = r * 1.45;
      for (var z = 0; z < obs.length; z++) {
        var o = obs[z];
        if (hx < o.x + o.w && hx + hw > o.x && hy < o.y + o.h && hy + hh > o.y) { end(); return; }
      }
      $('#mgDS').textContent = score;
      draw();
      raf = requestAnimationFrame(loop);
    }
    function drawObstacle(o) {
      if (o.type === 'bird') {
        var flap = Math.sin(elapsed / 90) * 6;
        ctx.fillStyle = c.acc2;
        ctx.beginPath(); ctx.ellipse(o.x + o.w / 2, o.y + o.h / 2, o.w * .38, o.h * .32, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(o.x + 5, o.y + 8); ctx.lineTo(o.x - 3, o.y + 2 - flap); ctx.lineTo(o.x + 14, o.y + 9); ctx.fill();
        ctx.beginPath(); ctx.moveTo(o.x + 18, o.y + 9); ctx.lineTo(o.x + 27, o.y + 2 + flap); ctx.lineTo(o.x + 27, o.y + 12); ctx.fill();
        ctx.fillStyle = c.on; ctx.beginPath(); ctx.arc(o.x + 24, o.y + 7, 2, 0, 7); ctx.fill();
        ctx.fillStyle = c.text; ctx.beginPath(); ctx.arc(o.x + 25, o.y + 7, 1, 0, 7); ctx.fill();
        return;
      }
      if (o.type === 'caixa') {
        ctx.fillStyle = '#c58a45'; ctx.fillRect(o.x, o.y, o.w, o.h);
        ctx.strokeStyle = '#8a5b25'; ctx.lineWidth = 2; ctx.strokeRect(o.x + 1, o.y + 1, o.w - 2, o.h - 2);
        ctx.beginPath(); ctx.moveTo(o.x + 2, o.y + 2); ctx.lineTo(o.x + o.w - 2, o.y + o.h - 2);
        ctx.moveTo(o.x + o.w - 2, o.y + 2); ctx.lineTo(o.x + 2, o.y + o.h - 2); ctx.stroke();
        return;
      }
      if (o.type === 'cone') {
        ctx.fillStyle = '#e8792b';
        ctx.beginPath(); ctx.moveTo(o.x + o.w / 2, o.y); ctx.lineTo(o.x + o.w, o.y + o.h); ctx.lineTo(o.x, o.y + o.h); ctx.closePath(); ctx.fill();
        ctx.fillStyle = c.on; ctx.fillRect(o.x + 3, o.y + o.h * .58, o.w - 6, 4);
        ctx.fillStyle = '#9b4b16'; ctx.fillRect(o.x - 2, o.y + o.h - 3, o.w + 4, 3);
        return;
      }
      ctx.fillStyle = '#1f9c63';
      var w = o.w, h = o.h, x = o.x, y = o.y;
      ctx.fillRect(x + w * .3, y, w * .4, h);
      ctx.fillRect(x, y + h * .42, w, Math.max(5, h * .16));
      if (o.type === 'cactus2') {
        ctx.fillRect(x + w * .64, y + h * .2, w * .22, h * .42);
        ctx.fillRect(x + w * .08, y + h * .55, w * .2, h * .25);
      } else {
        ctx.fillRect(x + w * .69, y + h * .5, w * .28, h * .2);
      }
      ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(x + w * .42, y + 4, 2, h - 10);
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var sky = ctx.createLinearGradient(0, 0, 0, ground);
      sky.addColorStop(0, c.panel); sky.addColorStop(.72, c.panel); sky.addColorStop(1, c.line);
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      var sun = ctx.createRadialGradient(548, 42, 4, 548, 42, 56);
      sun.addColorStop(0, 'rgba(255,214,110,.85)'); sun.addColorStop(.55, 'rgba(255,180,80,.28)'); sun.addColorStop(1, 'rgba(255,180,80,0)');
      ctx.fillStyle = sun; ctx.beginPath(); ctx.arc(548, 42, 56, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd16a'; ctx.globalAlpha = .85;
      ctx.beginPath(); ctx.arc(548, 42, 16, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
      ctx.fillStyle = c.dim; ctx.globalAlpha = .12;
      for (var i = 0; i < clouds.length; i++) {
        var cl = clouds[i], s = cl.s;
        ctx.beginPath(); ctx.arc(cl.x, cl.y, 13 * s, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(cl.x + 16 * s, cl.y + 4 * s, 18 * s, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(cl.x + 36 * s, cl.y, 12 * s, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.fillStyle = c.acc2; ctx.globalAlpha = .1;
      ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(90, ground - 44); ctx.lineTo(180, ground); ctx.fill();
      ctx.beginPath(); ctx.moveTo(360, ground); ctx.lineTo(470, ground - 58); ctx.lineTo(590, ground); ctx.fill();
      ctx.globalAlpha = 1;
      var floor = ctx.createLinearGradient(0, ground, 0, H);
      floor.addColorStop(0, c.panel); floor.addColorStop(1, c.line);
      ctx.fillStyle = floor; ctx.fillRect(0, ground, W, H - ground);
      ctx.fillStyle = c.dim; ctx.globalAlpha = .18;
      ctx.beginPath(); ctx.ellipse(hero.x, ground + 3, r * .95, 5, 0, 0, 7); ctx.fill();
      for (var k = 0; k < obs.length; k++) {
        var ob = obs[k];
        ctx.globalAlpha = .16;
        ctx.beginPath(); ctx.ellipse(ob.x + ob.w / 2, ground + 2, ob.w * .7, 4, 0, 0, 7); ctx.fill();
        ctx.globalAlpha = 1;
        drawObstacle(ob);
      }
      ctx.strokeStyle = c.acc; ctx.globalAlpha = .75; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, ground); ctx.lineTo(W, ground); ctx.stroke();
      var off = Math.floor(elapsed * speed / 8) % 24;
      ctx.fillStyle = c.acc2; ctx.globalAlpha = .35;
      for (var x = -off; x < W; x += 24) {
        ctx.fillRect(x, ground + 9, 12, 2);
        ctx.globalAlpha = .18; ctx.fillRect(x + 12, ground + 17, 8, 1); ctx.globalAlpha = .35;
      }
      ctx.globalAlpha = 1;
      if (playing && speed > 6.6) {
        ctx.strokeStyle = c.acc; ctx.globalAlpha = Math.min(.25, (speed - 6.6) * .25);
        for (var ln = 0; ln < 4; ln++) {
          var ly = 70 + ln * 22;
          ctx.beginPath(); ctx.moveTo((elapsed * speed / 3 + ln * 170) % (W + 120) - 60, ly); ctx.lineTo((elapsed * speed / 3 + ln * 170) % (W + 120) + 40, ly); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      for (var d = 0; d < dustP.length; d++) {
        var p = dustP[d];
        ctx.fillStyle = c.dim; ctx.globalAlpha = Math.max(0, 1 - p.age / p.life) * .45;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.s, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      helper(ctx, hero.x, hero.y, r, c, { color: c.acc, t: now(), shake: hero.jump ? 0 : (playing && Math.floor(elapsed / 120) % 2 ? .8 : 0) });
      if (!playing && !over) {
        ctx.fillStyle = c.text; ctx.font = '600 22px "Segoe UI",system-ui'; ctx.textAlign = 'center';
        ctx.fillText('Toca em «Começar» para correr', W / 2, 82);
      }
    }
    function key(e) {
      if (panel.hidden || typing(e)) return;
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); jump(); }
    }
    startBtn.onclick = begin;
    $('#mgDinoOverAgain').onclick = begin;
    $('#mgDinoJump').onclick = jump;
    cv.onclick = jump;
    document.addEventListener('keydown', key);
    cleanups.push(function () { playing = false; cancelAnimationFrame(raf); document.removeEventListener('keydown', key); });
    reset();
  }

  /* ---------- Serpente ---------- */
  function renderSnake() {
    box.innerHTML = header('Serpente',
      'Come a comida sem bater nas paredes nem em ti.',
      'mgSS', 'mgSB', 'Pontos', 'Recorde') +
      '<div class="mgstage mgstage-snake"><canvas id="mgSnakeC" width="320" height="320" role="img" aria-label="Jogo da serpente: come a comida com as setas do teclado"></canvas>' +
      overlay('mgSnakeOver', 'Fim de jogo') + '</div>' +
      '<div class="mgctl"><button type="button" class="primary" id="mgSnakeStart">Começar</button>' +
      '<button type="button" id="mgSnakePause">Pausa</button>' +
      '<div class="mgpad" role="group" aria-label="Direção da serpente">' +
      '<button type="button" data-md="up" aria-label="Cima">↑</button>' +
      '<button type="button" data-md="left" aria-label="Esquerda">←</button>' +
      '<button type="button" data-md="down" aria-label="Baixo">↓</button>' +
      '<button type="button" data-md="right" aria-label="Direita">→</button></div>' +
      '<span class="note">Setas, WASD ou os botões.</span></div>';

    var cv = $('#mgSnakeC'), ctx = cv.getContext('2d'), N = 16, cell = cv.width / N, c = colors();
    var snake, food, dir, next, score, acc, last, raf, playing, paused, over;
    var startBtn = $('#mgSnakeStart'), pauseBtn = $('#mgSnakePause');

    function placeFood() {
      do { food = { x: Math.floor(Math.random() * N), y: Math.floor(Math.random() * N) }; }
      while (snake.some(function (s) { return s.x === food.x && s.y === food.y; }));
    }
    function reset() {
      snake = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }];
      dir = { x: 1, y: 0 }; next = dir; score = 0; acc = 0; last = 0;
      playing = false; paused = false; over = false;
      placeFood();
      $('#mgSS').textContent = '0';
      $('#mgSnakeOver').hidden = true;
      startBtn.textContent = 'Começar';
      pauseBtn.textContent = 'Pausa';
      draw();
    }
    function begin() {
      reset(); playing = true; last = 0;
      startBtn.textContent = 'Reiniciar';
      raf = requestAnimationFrame(loop);
    }
    function end() {
      playing = false; over = true; cancelAnimationFrame(raf);
      var rec = setBest('snake', score);
      $('#mgSB').textContent = getBest('snake');
      $('#mgSnakeMsg').textContent = 'Fizeste ' + score + ' pontos. ' + (rec ? 'Novo recorde!' : 'Recorde: ' + getBest('snake'));
      $('#mgSnakeOver').hidden = false;
      startBtn.textContent = 'Jogar outra vez';
      draw();
    }
    function move() {
      dir = next;
      var h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
      if (h.x < 0 || h.x >= N || h.y < 0 || h.y >= N ||
          snake.some(function (s) { return s.x === h.x && s.y === h.y; })) { end(); return; }
      snake.unshift(h);
      if (h.x === food.x && h.y === food.y) {
        score += 10;
        $('#mgSS').textContent = score;
        if (score > getBest('snake')) { store.set(bestKey('snake'), score); $('#mgSB').textContent = score; }
        placeFood();
      } else snake.pop();
    }
    function loop(ts) {
      if (!playing) return;
      var dt = Math.min(100, ts - last || 16);
      last = ts;
      if (!paused) {
        acc += dt;
        if (acc >= 125) { acc = 0; move(); }
      }
      draw();
      raf = requestAnimationFrame(loop);
    }
    function draw() {
      ctx.fillStyle = c.panel; ctx.fillRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = c.acc2; ctx.globalAlpha = .035;
      for (var gy = 0; gy < N; gy++) for (var gx = 0; gx < N; gx++) {
        if ((gx + gy) % 2 === 0) ctx.fillRect(gx * cell, gy * cell, cell, cell);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.line; ctx.lineWidth = 1; ctx.globalAlpha = .3;
      for (var i = 0; i <= N; i++) {
        ctx.beginPath(); ctx.moveTo(i * cell, 0); ctx.lineTo(i * cell, cv.height); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, i * cell); ctx.lineTo(cv.width, i * cell); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      var fx = food.x * cell + cell / 2, fy = food.y * cell + cell / 2;
      var pulse = 1 + Math.sin(now() / 220) * .08;
      ctx.save(); ctx.shadowColor = '#ff6a55'; ctx.shadowBlur = 14;
      var fg = ctx.createRadialGradient(fx - 4, fy - 5, 1, fx, fy, cell * .38 * pulse);
      fg.addColorStop(0, '#ff9d7c'); fg.addColorStop(1, '#d8322e');
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(fx, fy + 1, cell * .33 * pulse, 0, 7); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#1f9c63';
      ctx.beginPath(); ctx.ellipse(fx + 4, fy - cell * .3, 4, 2, -.6, 0, 7); ctx.fill();
      ctx.strokeStyle = '#7b4a20'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(fx, fy - cell * .28); ctx.lineTo(fx + 1, fy - cell * .38); ctx.stroke();
      for (var k = snake.length - 1; k >= 0; k--) {
        var seg = snake[k], x = seg.x * cell + 2, y = seg.y * cell + 2;
        ctx.globalAlpha = k === 0 ? 1 : Math.max(.55, 1 - k / (snake.length + 3));
        var sg = ctx.createLinearGradient(x, y, x + cell, y + cell);
        sg.addColorStop(0, k === 0 ? c.acc : c.acc2);
        sg.addColorStop(1, k === 0 ? c.acc2 : c.acc);
        ctx.fillStyle = sg;
        if (k === 0) { ctx.shadowColor = c.acc; ctx.shadowBlur = 12; }
        rrPath(ctx, x + 1, y + 1, cell - 4, cell - 4, 7); ctx.fill();
        ctx.shadowBlur = 0;
        ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.stroke();
      }
      ctx.globalAlpha = 1;
      var hx = snake[0].x * cell, hy = snake[0].y * cell;
      ctx.fillStyle = '#0b2339';
      rrPath(ctx, hx + cell * .18, hy + cell * .3, cell * .64, cell * .3, cell * .12); ctx.fill();
      ctx.fillStyle = '#a9f0ff';
      rrPath(ctx, hx + cell * .27, hy + cell * .37, cell * .16, cell * .16, 3); ctx.fill();
      rrPath(ctx, hx + cell * .57, hy + cell * .37, cell * .16, cell * .16, 3); ctx.fill();
      if (paused) {
        ctx.fillStyle = 'rgba(10,25,45,.55)'; ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.fillStyle = c.text; ctx.font = '600 26px system-ui'; ctx.textAlign = 'center';
        ctx.fillText('Pausa', cv.width / 2, cv.height / 2);
      }
    }
    function turn(x, y) {
      if (over || !playing) begin();
      if (dir.x === -x && dir.y === -y) return;
      next = { x: x, y: y };
    }
    function key(e) {
      if (panel.hidden || typing(e)) return;
      var map = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] };
      var m = map[e.code];
      if (m) { e.preventDefault(); turn(m[0], m[1]); }
    }
    startBtn.onclick = begin;
    pauseBtn.onclick = function () {
      if (!playing || over) { begin(); return; }
      paused = !paused;
      pauseBtn.textContent = paused ? 'Continuar' : 'Pausa';
      draw();
    };
    $('#mgSnakeOverAgain').onclick = begin;
    box.querySelectorAll('[data-md]').forEach(function (b) {
      b.onclick = function () {
        var m = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[b.dataset.md];
        if (m) turn(m[0], m[1]);
      };
    });
    document.addEventListener('keydown', key);
    cleanups.push(function () { playing = false; cancelAnimationFrame(raf); document.removeEventListener('keydown', key); });
    reset();
  }

  /* ---------- Jogo da memória ---------- */
  function renderMem() {
    var best = getBest('mem');
    box.innerHTML = header('Jogo da memória',
      'Encontra os seis pares com o menor número de jogadas.',
      'mgMS', 'mgMB', 'Acertos', 'Menos jogadas', best || '—') +
      '<div class="mgmem" id="mgMemGrid" role="group" aria-label="Cartas do jogo da memória"></div>' +
      '<div class="mgctl"><button type="button" class="primary" id="mgMemReset">Nova partida</button>' +
      '<span class="note" id="mgMemNote" aria-live="polite">Vira duas cartas.</span></div>';

    var SYM = ['🤖', '🍄', '⭐', '💎', '🚀', '🎲'];
    var deck = [], first = null, matches = 0, moves = 0, lock = false;
    var grid = $('#mgMemGrid'), note = $('#mgMemNote');

    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    function deal() {
      deck = shuffle(SYM.concat(SYM).map(function (s, i) { return { s: s, id: i, open: false, done: false }; }));
      first = null; matches = 0; moves = 0; lock = false;
      $('#mgMS').textContent = '0';
      $('#mgMemNote').textContent = 'Vira duas cartas.';
      paint();
    }
    function paint() {
      grid.innerHTML = deck.map(function (card, i) {
        return '<button type="button" class="mgcard' + (card.open ? ' open' : '') + (card.done ? ' done' : '') +
          '" data-i="' + i + '" aria-label="' + (card.open || card.done ? 'Carta ' + card.s : 'Carta virada') + '">' +
          '<span>' + (card.open || card.done ? esc(card.s) : '?') + '</span></button>';
      }).join('');
    }
    grid.onclick = function (e) {
      var b = e.target.closest('[data-i]');
      if (!b || lock) return;
      var i = +b.dataset.i, card = deck[i];
      if (card.open || card.done) return;
      card.open = true; paint();
      if (!first) { first = card; return; }
      moves++;
      var a = first; first = null;
      if (a.s === card.s) {
        a.done = true; card.done = true; matches++;
        $('#mgMS').textContent = matches;
        note.textContent = 'Par encontrado!';
        paint();
        if (matches === SYM.length) {
          var rec = setBestLow('mem', moves);
          $('#mgMB').textContent = getBest('mem') || moves;
          note.textContent = 'Completaste com ' + moves + ' jogadas. ' + (rec ? 'Novo recorde!' : '');
        }
      } else {
        lock = true;
        note.textContent = 'Não são iguais…';
        later(function () { a.open = false; card.open = false; lock = false; paint(); note.textContent = 'Vira duas cartas.'; }, 720);
      }
    };
    $('#mgMemReset').onclick = deal;
    cleanups.push(function () { timers.forEach(clearTimeout); timers = []; });
    deal();
  }

  /* ---------- Pedra, papel e tesoura (com animação) ---------- */
  function renderRPS() {
    box.innerHTML = header('Pedra, papel e tesoura',
      'Escolhe uma jogada. O Helper escolhe ao acaso e as mãos animam o resultado.',
      'mgRS', 'mgRB', 'Vitórias', 'Recorde') +
      '<div class="mgrpsstage" aria-hidden="true">' +
      '<div class="mgduel"><div class="mgavatar helper"></div><div class="mghand" id="mgRpsYou">❓</div></div>' +
      '<div class="mgvs">VS</div>' +
      '<div class="mgduel"><div class="mgavatar rival"></div><div class="mghand" id="mgRpsCpu">❓</div></div></div>' +
      '<div class="mgrps" role="group" aria-label="Escolhe a tua jogada">' +
      '<button type="button" data-rps="rock"><span aria-hidden="true">✊</span>Pedra</button>' +
      '<button type="button" data-rps="paper"><span aria-hidden="true">✋</span>Papel</button>' +
      '<button type="button" data-rps="scissors"><span aria-hidden="true">✌️</span>Tesoura</button></div>' +
      '<div class="mgresult" id="mgRpsOut" aria-live="polite">Escolhe uma jogada para começar.</div>' +
      '<div class="mgtally"><span>Tu <b id="mgRpsW">0</b></span><span>Empates <b id="mgRpsT">0</b></span><span>Helper <b id="mgRpsL">0</b></span></div>';

    var CHO = { rock: '✊', paper: '✋', scissors: '✌️' };
    var NOMES = { rock: 'Pedra', paper: 'Papel', scissors: 'Tesoura' };
    var GANHA = { rock: 'scissors', paper: 'rock', scissors: 'paper' };
    var w = 0, t = 0, l = 0, busy = false;
    var youHand = $('#mgRpsYou'), cpuHand = $('#mgRpsCpu'), out = $('#mgRpsOut');

    box.querySelectorAll('[data-rps]').forEach(function (b) {
      b.onclick = function () {
        if (busy) return;
        busy = true;
        var you = b.dataset.rps;
        var cpu = ['rock', 'paper', 'scissors'][Math.floor(Math.random() * 3)];
        box.querySelectorAll('[data-rps]').forEach(function (x) { x.disabled = true; x.classList.toggle('pick', x === b); });
        youHand.textContent = CHO[you]; cpuHand.textContent = '❓';
        youHand.className = 'mghand shake'; cpuHand.className = 'mghand shake';
        out.className = 'mgresult';
        out.textContent = 'O Helper está a escolher…';
        later(function () {
          cpuHand.textContent = CHO[cpu];
          youHand.className = 'mghand pop'; cpuHand.className = 'mghand pop';
          var msg = 'Tu ' + NOMES[you] + ' ' + CHO[you] + ' · Helper ' + NOMES[cpu] + ' ' + CHO[cpu] + '. ';
          if (you === cpu) { t++; msg += 'Empate!'; $('#mgRpsT').textContent = t; out.className = 'mgresult tie'; }
          else if (GANHA[you] === cpu) {
            w++; setBest('rps', w);
            $('#mgRpsW').textContent = w; $('#mgRB').textContent = getBest('rps');
            msg += 'Ganhaste!'; out.className = 'mgresult win';
          } else { l++; msg += 'Perdeste.'; $('#mgRpsL').textContent = l; out.className = 'mgresult lose'; }
          $('#mgRS').textContent = w;
          out.textContent = msg;
          busy = false;
          box.querySelectorAll('[data-rps]').forEach(function (x) { x.disabled = false; });
        }, 520);
      };
    });
    cleanups.push(function () { timers.forEach(clearTimeout); timers = []; });
  }

  /* ---------- Reação ---------- */
  function renderReact() {
    var best = getBest('react');
    box.innerHTML = header('Reação',
      'Toca no botão assim que ficar verde. Quanto menos milissegundos, melhor.',
      'mgRcS', 'mgRcB', 'Último', 'Recorde', best ? best + ' ms' : '—') +
      '<button type="button" class="mgreactpad" id="mgReactPad">Toca para começar</button>' +
      '<p class="note" id="mgReactNote" aria-live="polite">Não adianta adivinhar: se tocares antes do verde, é falso arranque.</p>';
    var pad = $('#mgReactPad'), note = $('#mgReactNote'), state = 'idle', t0 = 0;

    function start() {
      state = 'wait';
      pad.className = 'mgreactpad wait';
      pad.textContent = 'Espera pelo verde…';
      note.textContent = 'Ainda não. Prepara o dedo.';
      later(function () {
        if (state !== 'wait') return;
        state = 'go'; t0 = now();
        pad.className = 'mgreactpad go';
        pad.textContent = 'AGORA!';
        note.textContent = 'Toca já!';
      }, 900 + Math.random() * 1800);
    }
    function early() {
      state = 'early';
      pad.className = 'mgreactpad early';
      pad.textContent = 'Muito cedo!';
      note.textContent = 'Falso arranque. Toca para repetir.';
    }
    function finish() {
      var ms = Math.max(1, Math.round(now() - t0));
      state = 'done';
      var rec = setBestLow('react', ms);
      $('#mgRcS').textContent = ms + ' ms';
      $('#mgRcB').textContent = getBest('react') + ' ms';
      pad.className = 'mgreactpad done';
      pad.textContent = ms + ' ms';
      note.textContent = (rec ? 'Novo recorde! ' : '') + 'Toca para repetir.';
    }
    pad.onclick = function () {
      if (state === 'idle' || state === 'done' || state === 'early') start();
      else if (state === 'wait') early();
      else if (state === 'go') finish();
    };
    cleanups.push(function () { timers.forEach(clearTimeout); timers = []; });
  }

  /* ---------- Quiz rápido ---------- */
  function renderQuiz() {
    box.innerHTML = header('Quiz rápido',
      'Uma pergunta de cada vez: sai do banco em português ou é gerada agora, sempre em ordem aleatória.',
      'mgQzS', 'mgQzB', 'Acertos', 'Recorde') +
      '<div class="seg sub mgquizmodes" id="mgQuizModes" role="group" aria-label="Tipo de perguntas">' +
      '<button type="button" data-qm="mix" aria-pressed="true">🎲 Misto</button>' +
      '<button type="button" data-qm="bank" aria-pressed="false">📚 Banco</button>' +
      '<button type="button" data-qm="gen" aria-pressed="false">➗ Geradas</button></div>' +
      '<div class="mgquizprogress" aria-hidden="true"><i id="mgQuizBar"></i></div>' +
      '<div class="mgquiz" id="mgQuiz">' +
      '<div class="mgquiztop"><span class="tag" id="mgQuizCat">Geral</span><span id="mgQuizNum">1/10</span></div>' +
      '<p class="mgquizq" id="mgQuizQ"></p>' +
      '<div class="mgquizopts" id="mgQuizOpts" role="group" aria-label="Respostas"></div>' +
      '<p class="mgquizfb" id="mgQuizFb" aria-live="polite"></p>' +
      '<div class="mgctl"><button type="button" class="primary" id="mgQuizNext">Próxima</button></div></div>';

    /* [pergunta, respostas, índice da correta, categoria, explicação] */
    var BANK = [
      ['Qual é a capital de Portugal?', ['Lisboa', 'Porto', 'Braga', 'Coimbra'], 0, 'Geral', 'Lisboa é a capital desde 1255.'],
      ['Quantos elementos tem a tabela periódica?', ['92', '108', '118', '126'], 2, 'Ciência', 'Estão reconhecidos 118 elementos.'],
      ['Qual planeta é conhecido como planeta vermelho?', ['Vénus', 'Marte', 'Júpiter', 'Mercúrio'], 1, 'Ciência', 'Marte deve a cor ao óxido de ferro no solo.'],
      ['Em que ano terminou a Segunda Guerra Mundial?', ['1918', '1939', '1945', '1961'], 2, 'História', 'A guerra terminou em 1945.'],
      ['Qual é o maior oceano da Terra?', ['Atlântico', 'Índico', 'Ártico', 'Pacífico'], 3, 'Geografia', 'O Pacífico cobre mais de um terço da superfície.'],
      ['Quem escreveu «Os Lusíadas»?', ['Camões', 'Pessoa', 'Saramago', 'Eça de Queirós'], 0, 'História', 'Luís de Camões publicou o poema em 1572.'],
      ['Qual é a unidade de força no Sistema Internacional?', ['Joule', 'Watt', 'Newton', 'Pascal'], 2, 'Ciência', 'Um newton acelera 1 kg a 1 m/s².'],
      ['Qual é o maior mamífero do mundo?', ['Elefante-africano', 'Baleia-azul', 'Girafa', 'Urso-polar'], 1, 'Ciência', 'A baleia-azul pode ultrapassar 30 metros.'],
      ['Qual é a fórmula química da água?', ['CO₂', 'O₂', 'H₂O', 'NaCl'], 2, 'Ciência', 'Cada molécula tem dois hidrogénios e um oxigénio.'],
      ['Quantos lados tem um heptágono?', ['5', '6', '7', '8'], 2, 'Matemática', 'Hepta vem do grego e significa sete.'],
      ['Qual é a capital de Espanha?', ['Madrid', 'Barcelona', 'Sevilha', 'Valência'], 0, 'Geografia', 'Madrid é a capital de Espanha.'],
      ['Qual é a capital de França?', ['Lyon', 'Paris', 'Marselha', 'Nice'], 1, 'Geografia', 'Paris é a capital de França.'],
      ['Qual é a capital do Japão?', ['Quioto', 'Osaca', 'Tóquio', 'Nagoya'], 2, 'Geografia', 'Tóquio é a capital do Japão.'],
      ['Qual é a capital do Brasil?', ['Rio de Janeiro', 'São Paulo', 'Salvador', 'Brasília'], 3, 'Geografia', 'Brasília é a capital desde 1960.'],
      ['Qual é o maior planeta do Sistema Solar?', ['Saturno', 'Júpiter', 'Vénus', 'Neptuno'], 1, 'Ciência', 'Júpiter é maior do que todos os outros planetas juntos.'],
      ['Qual é a estrela mais próxima da Terra?', ['Lua', 'Sol', 'Sirius', 'Estrela Polar'], 1, 'Ciência', 'O Sol é a estrela do nosso sistema.'],
      ['Em que galáxia vivemos?', ['Andrómeda', 'Via Láctea', 'Triângulo', 'Sombrero'], 1, 'Ciência', 'A Via Láctea contém o Sistema Solar.'],
      ['Qual é o órgão que bombeia o sangue?', ['Pulmão', 'Fígado', 'Coração', 'Rim'], 2, 'Ciência', 'O coração bombeia o sangue pelo corpo.'],
      ['Como se chama a mudança de sólido para líquido?', ['Fusão', 'Evaporação', 'Condensação', 'Solidificação'], 0, 'Ciência', 'A fusão acontece quando a matéria derrete.'],
      ['Qual é o valor de pH neutro?', ['0', '5', '7', '14'], 2, 'Ciência', 'Um pH de 7 é considerado neutro.'],
      ['Quantas horas tem um dia terrestre?', ['12', '24', '36', '48'], 1, 'Geral', 'Um dia completa uma rotação da Terra em 24 horas.'],
      ['Em que continente fica Portugal?', ['África', 'Ásia', 'América', 'Europa'], 3, 'Geografia', 'Portugal fica no sudoeste da Europa.'],
      ['Qual moeda portuguesa existiu antes do euro?', ['Real', 'Escudo', 'Libra', 'Peseta'], 1, 'História', 'O escudo foi substituído pelo euro em 2002.'],
      ['Qual é o rio mais longo em Portugal?', ['Douro', 'Mondego', 'Tejo', 'Guadiana'], 2, 'Geografia', 'O Tejo é o rio mais longo do país.'],
      ['Em que ano ocorreu a Revolução dos Cravos?', ['1933', '1961', '1974', '1986'], 2, 'História', 'A revolução aconteceu a 25 de abril de 1974.'],
      ['Em que ano o homem pisou a Lua pela primeira vez?', ['1957', '1969', '1972', '1981'], 1, 'História', 'A missão Apollo 11 chegou à Lua em 1969.'],
      ['Cristóvão Colombo chegou à América em que ano?', ['1492', '1519', '1600', '1750'], 0, 'História', 'A viagem chegou ao continente americano em 1492.'],
      ['Qual era a capital do Império Romano?', ['Atenas', 'Roma', 'Carthago', 'Bizâncio'], 1, 'História', 'Roma foi o centro do império.'],
      ['Qual é a montanha mais alta do mundo?', ['K2', 'Monte Evereste', 'Kilimanjaro', 'Aconcágua'], 1, 'Geografia', 'O Evereste tem cerca de 8849 metros.'],
      ['Qual é o maior deserto quente do mundo?', ['Gobi', 'Kalahari', 'Sara', 'Atacama'], 2, 'Geografia', 'O Sara cobre uma grande parte do norte de África.'],
      ['Quantos jogadores tem uma equipa de futebol em campo?', ['9', '10', '11', '12'], 2, 'Desporto', 'Incluindo o guarda-redes, são 11 jogadores.'],
      ['Em que modalidade se disputa a Volta a França?', ['Ciclismo', 'Atletismo', 'Natação', 'Esqui'], 0, 'Desporto', 'A Volta a França é uma prova de ciclismo.'],
      ['De quantos em quantos anos se realizam os Jogos Olímpicos de Verão?', ['2', '3', '4', '5'], 2, 'Desporto', 'Os Jogos de Verão realizam-se de quatro em quatro anos.'],
      ['O que significa a sigla HTML?', ['HyperText Markup Language', 'High Text Mode Line', 'Home Tool Markup Language', 'Hyperlink Text Markup'], 0, 'Tecnologia', 'HTML é a linguagem de marcação das páginas web.'],
      ['O que significa a sigla URL?', ['Universal Read Line', 'Uniform Resource Locator', 'User Resource Link', 'United Web Location'], 1, 'Tecnologia', 'URL é o endereço de um recurso na web.'],
      ['O que significa a sigla WWW?', ['World Wide Web', 'Wide Web World', 'Web Without Wires', 'World Web Wizard'], 0, 'Tecnologia', 'WWW quer dizer World Wide Web.'],
      ['Quantos megabytes tem 1 GB (aprox.)?', ['100', '512', '1024', '2048'], 2, 'Tecnologia', 'Por convenção, 1 GB corresponde a 1024 MB.'],
      ['Qual linguagem é usada para estilizar páginas web?', ['HTML', 'CSS', 'SQL', 'JSON'], 1, 'Tecnologia', 'CSS controla a apresentação das páginas.'],
      ['Quantos graus tem um ângulo reto?', ['45', '90', '180', '360'], 1, 'Matemática', 'Um ângulo reto mede 90 graus.'],
      ['Qual é o próximo número: 2, 4, 8, 16, …?', ['24', '30', '32', '64'], 2, 'Matemática', 'Cada termo é o dobro do anterior.'],
      ['Qual é a raiz quadrada de 81?', ['7', '8', '9', '10'], 2, 'Matemática', '9 × 9 = 81.'],
      ['Quanto é 15 + 27?', ['32', '42', '47', '52'], 1, 'Matemática', '15 + 27 = 42.']
    ];
    function shuffled(a) {
      var b = a.slice();
      for (var i = b.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = b[i]; b[i] = b[j]; b[j] = t; }
      return b;
    }
    function numOpts(correct) {
      var vals = [correct], deltas = shuffled([1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 10, -10, 20, -20]);
      for (var i = 0; i < deltas.length && vals.length < 4; i++) {
        var v = correct + deltas[i];
        if (v >= 0 && vals.indexOf(v) < 0) vals.push(v);
      }
      var extra = 1;
      while (vals.length < 4) { vals.push(correct + extra * 7); extra++; }
      vals = shuffled(vals);
      return { opts: vals.map(String), a: vals.indexOf(correct) };
    }
    function generated() {
      var type = Math.floor(Math.random() * 6), a, b, correct, text, exp;
      if (type === 0) {
        a = 10 + Math.floor(Math.random() * 90); b = 10 + Math.floor(Math.random() * 90);
        correct = a + b; text = 'Quanto é ' + a + ' + ' + b + '?'; exp = a + ' + ' + b + ' = ' + correct + '.';
      } else if (type === 1) {
        a = 40 + Math.floor(Math.random() * 120); b = 1 + Math.floor(Math.random() * (a - 1));
        correct = a - b; text = 'Quanto é ' + a + ' − ' + b + '?'; exp = a + ' − ' + b + ' = ' + correct + '.';
      } else if (type === 2) {
        a = 2 + Math.floor(Math.random() * 11); b = 2 + Math.floor(Math.random() * 11);
        correct = a * b; text = 'Quanto é ' + a + ' × ' + b + '?'; exp = a + ' × ' + b + ' = ' + correct + '.';
      } else if (type === 3) {
        b = 2 + Math.floor(Math.random() * 11); correct = 2 + Math.floor(Math.random() * 11);
        a = b * correct; text = 'Quanto é ' + a + ' ÷ ' + b + '?'; exp = a + ' ÷ ' + b + ' = ' + correct + '.';
      } else if (type === 4) {
        a = [50, 100, 200, 250, 400, 500][Math.floor(Math.random() * 6)];
        b = [10, 20, 25, 50][Math.floor(Math.random() * 4)];
        correct = a * b / 100;
        text = 'Quanto é ' + b + '% de ' + a + '?'; exp = b + '% de ' + a + ' = ' + correct + '.';
      } else {
        a = 3 + Math.floor(Math.random() * 20); b = 2 + Math.floor(Math.random() * 9);
        correct = a + b * 4;
        text = 'Qual é o 5.º termo da sequência ' + a + ', ' + (a + b) + ', ' + (a + b * 2) + ', …?';
        exp = 'Somas ' + b + ' a cada termo: ' + a + ' + 4 × ' + b + ' = ' + correct + '.';
      }
      var o = numOpts(correct);
      return [text, o.opts, o.a, 'Matemática', exp];
    }
    /* As perguntas são sorteadas uma a uma, no momento em que avançamos. */
    var TOTAL = 10;
    var mode = store.get('mg_qmode', 'mix');
    if (['mix', 'bank', 'gen'].indexOf(mode) < 0) mode = 'mix';
    var pool = [], plan = [], used = [], current = null;
    var idx = 0, hits = 0, answered = false, finished = false;
    var qEl = $('#mgQuizQ'), optsEl = $('#mgQuizOpts'), fb = $('#mgQuizFb'), nextBtn = $('#mgQuizNext');

    function freshGenerated() {
      var q, tries = 0;
      do { q = generated(); tries++; }
      while (used.indexOf(q[0]) >= 0 && tries < 12);
      return q;
    }
    function resetDeck() {
      pool = shuffled(BANK);
      plan = shuffled([true, true, true, true, true, true, false, false, false, false]);
      used = []; current = null;
      idx = 0; hits = 0; answered = false; finished = false;
    }
    function takeQuestion() {
      var fromBank;
      if (mode === 'gen') fromBank = false;
      else if (mode === 'bank') fromBank = true;
      else fromBank = plan[idx % plan.length];
      if (!fromBank) return freshGenerated();
      if (!pool.length) pool = shuffled(BANK);
      var q = pool.pop();
      if (used.indexOf(q[0]) >= 0) return freshGenerated();
      return q;
    }
    function paintMode() {
      $('#mgQuizModes').querySelectorAll('[data-qm]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b.dataset.qm === mode));
      });
    }
    function show() {
      current = takeQuestion();
      used.push(current[0]);
      answered = false; finished = false;
      $('#mgQuizCat').textContent = current[3];
      $('#mgQuizNum').textContent = (idx + 1) + '/' + TOTAL;
      $('#mgQuizBar').style.width = (idx * 100 / TOTAL) + '%';
      qEl.textContent = current[0];
      qEl.classList.remove('mgq-in');
      void qEl.offsetWidth;
      qEl.classList.add('mgq-in');
      fb.textContent = ''; fb.className = 'mgquizfb';
      var items = current[1].map(function (text, i) { return { text: text, ok: i === current[2] }; });
      items = shuffled(items);
      optsEl.innerHTML = items.map(function (it) {
        return '<button type="button" class="mgopt" data-ok="' + (it.ok ? '1' : '0') + '">' + esc(it.text) + '</button>';
      }).join('');
      nextBtn.textContent = idx === TOTAL - 1 ? 'Ver resultado' : 'Próxima';
    }
    function finish() {
      finished = true;
      var rec = setBest('quiz', hits);
      $('#mgQzB').textContent = getBest('quiz');
      $('#mgQuizBar').style.width = '100%';
      $('#mgQuizNum').textContent = TOTAL + '/' + TOTAL;
      $('#mgQuizCat').textContent = 'Resultado';
      qEl.textContent = 'Fim do quiz!';
      qEl.classList.remove('mgq-in');
      optsEl.innerHTML = '';
      fb.className = 'mgquizfb done';
      fb.textContent = 'Acertaste ' + hits + ' de ' + TOTAL + '. ' + (rec ? 'Novo recorde!' : '');
      nextBtn.textContent = 'Jogar outra vez';
    }
    optsEl.onclick = function (e) {
      var b = e.target.closest('.mgopt');
      if (!b || answered || finished) return;
      answered = true;
      var correct = b.dataset.ok === '1';
      if (correct) { hits++; b.className = 'mgopt correct'; $('#mgQzS').textContent = hits; }
      else { b.className = 'mgopt wrong'; }
      optsEl.querySelectorAll('.mgopt').forEach(function (x) { x.disabled = true; if (x.dataset.ok === '1') x.className = 'mgopt correct'; });
      fb.className = 'mgquizfb ' + (correct ? 'ok' : 'bad');
      fb.textContent = (correct ? 'Correto! ' : 'Errado. ') + current[4];
    };
    nextBtn.onclick = function () {
      if (finished) { resetDeck(); show(); return; }
      if (idx >= TOTAL - 1) { finish(); return; }
      idx++; show();
    };
    $('#mgQuizModes').onclick = function (e) {
      var b = e.target.closest('[data-qm]');
      if (!b || b.dataset.qm === mode) return;
      mode = b.dataset.qm; store.set('mg_qmode', mode);
      resetDeck(); paintMode(); show();
    };
    $('#mgQzB').textContent = getBest('quiz');
    resetDeck(); paintMode(); show();
  }

  /* ---------- Adivinha o número ---------- */
  function renderGuess() {
    var best = getBest('guess');
    box.innerHTML = header('Adivinha o número',
      'O Helper pensa num número entre 1 e 100. Quantas tentativas precisas?',
      'mgGsS', 'mgGsB', 'Tentativas', 'Menos tentativas', best || '—') +
      '<div class="mgguess"><label for="mgGuessInput">O teu palpite</label>' +
      '<input id="mgGuessInput" type="number" min="1" max="100" inputmode="numeric" placeholder="1–100">' +
      '<button type="button" class="primary" id="mgGuessBtn">Tentar</button>' +
      '<button type="button" id="mgGuessReset">Novo jogo</button></div>' +
      '<div class="mgheat" aria-hidden="true"><i id="mgHeatBar"></i></div>' +
      '<p class="note" id="mgHeatLabel">Quanto mais quente a barra, mais perto estás.</p>' +
      '<p class="mgfeedback" id="mgGuessFb" aria-live="polite">Escreve um número entre 1 e 100.</p>';

    var secret = 1 + Math.floor(Math.random() * 100), tries = 0, done = false;
    var input = $('#mgGuessInput'), fb = $('#mgGuessFb'), heat = $('#mgHeatBar'), heatLabel = $('#mgHeatLabel');
    function guess() {
      if (done) return;
      var n = +input.value;
      if (!(n >= 1 && n <= 100) || n % 1) { fb.className = 'mgfeedback bad'; fb.textContent = 'Escreve um número inteiro entre 1 e 100.'; return; }
      tries++; $('#mgGsS').textContent = tries;
      var near = Math.round((100 - Math.abs(n - secret)) / 100 * 100);
      heat.style.width = near + '%';
      heatLabel.textContent = near > 90 ? 'Muito quente — quase lá!' : near > 65 ? 'Quente! Estás perto.' : near > 35 ? 'Morno…' : 'Frio. Continua a tentar.';
      input.value = ''; input.focus();
      if (n === secret) {
        done = true;
        var rec = setBestLow('guess', tries);
        $('#mgGsB').textContent = getBest('guess') || tries;
        fb.className = 'mgfeedback ok';
        fb.textContent = 'Acertaste em ' + tries + ' tentativas! ' + (rec ? 'Novo recorde! ' : '') + 'Toca em «Novo jogo».';
      } else {
        fb.className = 'mgfeedback';
        fb.textContent = (n < secret ? 'Mais alto!' : 'Mais baixo!') + ' Tentativa ' + tries + '.';
      }
    }
    $('#mgGuessBtn').onclick = guess;
    $('#mgGuessReset').onclick = function () {
      secret = 1 + Math.floor(Math.random() * 100); tries = 0; done = false;
      $('#mgGsS').textContent = '0'; input.value = '';
      heat.style.width = '0%'; heatLabel.textContent = 'Quanto mais quente a barra, mais perto estás.';
      fb.className = 'mgfeedback'; fb.textContent = 'Novo número! Toca entre 1 e 100.'; input.focus();
    };
    input.onkeydown = function (e) { if (e.key === 'Enter') guess(); };
  }

  /* ---------- Luta do Helper (tipo street fighter) ---------- */
  function renderFight() {
    var wins = getBest('fight');
    box.innerHTML = header('Luta do Helper',
      'A/D mover, W saltar, F socar, G chutar, S defender e H dar o especial quando a barra encher.',
      'mgFtS', 'mgFtB', 'Vitórias', 'Recorde', wins, wins || '0') +
      '<div class="mgfightHud">' +
      '<div class="mgfside"><span>🤖 Helper</span><div class="mgbar"><i class="ghost" id="mgFightPGhost"></i><i id="mgFightPBar"></i></div>' +
      '<div class="mgmeter"><i id="mgFightPMeter"></i></div></div>' +
      '<div class="mground"><b id="mgFightRound">Ronda 1</b><span id="mgFightTime">60</span></div>' +
      '<div class="mgfside rival"><span>Rival 👾</span><div class="mgbar"><i class="ghost" id="mgFightEGhost"></i><i id="mgFightEBar"></i></div>' +
      '<div class="mgmeter"><i id="mgFightEMeter"></i></div></div></div>' +
      '<div class="mgstage mgfightstage"><canvas id="mgFightC" width="640" height="260" role="img" aria-label="Jogo de luta entre o boneco Helper e um rival num ringue com iluminação de arena"></canvas>' +
      overlay('mgFightOver', 'Fim de ronda') + '</div>' +
      '<div class="mgctl mgfightctl"><button type="button" class="primary" id="mgFightStart">Começar luta</button>' +
      '<div class="mgfightpad" role="group" aria-label="Controlos da luta">' +
      '<button type="button" data-fa="left" aria-label="Mover à esquerda">←</button>' +
      '<button type="button" data-fa="right" aria-label="Mover à direita">→</button>' +
      '<button type="button" data-fa="jump" aria-label="Saltar">↑</button>' +
      '<button type="button" data-fa="punch" aria-label="Socar">Soco</button>' +
      '<button type="button" data-fa="kick" aria-label="Chutar">Chute</button>' +
      '<button type="button" data-fa="block" aria-label="Defender">Defesa</button>' +
      '<button type="button" class="special" data-fa="special" aria-label="Ataque especial">⚡ Especial</button></div></div>';

    var cv = $('#mgFightC'), ctx = cv.getContext('2d'), c = colors();
    var W = cv.width, H = cv.height, G = 214, r = 25;
    var p, e, keys = {}, particles = [], rings = [], status = '', statusUntil = 0, shake = 0;
    var raf = 0, playing = false, over = false, started = false, round = 1, left = false, right = false;
    var phase = 'idle', introUntil = 0, timeLeft = 60, combo = 0, comboUntil = 0, flash = 0;
    var startBtn = $('#mgFightStart');

    function fresh(side, x) {
      return {
        x: x, y: G - r, vy: 0, hp: 100, ghost: 100, act: 'idle', until: 0,
        cool: 0, hitDone: false, dir: side === 'p' ? 1 : -1, flash: 0,
        meter: 0, moving: false, walk: Math.random() * 6
      };
    }
    function hud() {
      $('#mgFightPBar').style.width = clamp(p.hp, 0, 100) + '%';
      $('#mgFightEBar').style.width = clamp(e.hp, 0, 100) + '%';
      $('#mgFightPGhost').style.width = clamp(p.ghost, 0, 100) + '%';
      $('#mgFightEGhost').style.width = clamp(e.ghost, 0, 100) + '%';
      $('#mgFightPMeter').style.width = clamp(p.meter, 0, 100) + '%';
      $('#mgFightEMeter').style.width = clamp(e.meter, 0, 100) + '%';
      $('#mgFightRound').textContent = 'Ronda ' + round;
      $('#mgFightTime').textContent = Math.max(0, Math.ceil(timeLeft));
    }
    function reset() {
      p = fresh('p', 150); e = fresh('e', 480);
      particles = []; rings = []; status = ''; shake = 0; flash = 0;
      combo = 0; comboUntil = 0; timeLeft = 60; over = false;
      hud();
      $('#mgFightOver').hidden = true;
      draw();
    }
    function begin() {
      if (started) round++;
      started = true;
      reset(); playing = true; phase = 'intro';
      introUntil = now() + 2100; last = now();
      startBtn.textContent = 'Reiniciar';
      raf = requestAnimationFrame(loop);
    }
    function setStatus(text, ms) { status = text; statusUntil = now() + (ms || 800); }
    function attack(f, kind, ts) {
      if (phase !== 'fight' || f.cool > 0 || f.y < G - r - 4 || f.act === 'hit') return;
      if (kind === 'special') {
        if (f.meter < 100) { if (f === p) setStatus('Especial ainda a carregar', 500); return; }
        f.meter = 0;
      }
      f.act = kind;
      f.until = ts + (kind === 'special' ? 520 : kind === 'kick' ? 300 : 220);
      f.cool = kind === 'special' ? 1100 : kind === 'kick' ? 680 : 440;
      f.hitDone = false;
      setStatus(kind === 'special' ? 'ESPECIAL!' : kind === 'kick' ? 'Chute!' : 'Soco!', 420);
    }
    function guard(f, ts) {
      if (phase !== 'fight' || f.act === 'hit') return;
      f.act = 'block'; f.until = ts + 300;
    }
    function burst(x, y, color, n) {
      for (var i = 0; i < (n || 12); i++) particles.push({
        x: x, y: y, vx: (Math.random() - .5) * 7, vy: (Math.random() - .5) * 6,
        age: 0, life: 320 + Math.random() * 320, s: 2 + Math.random() * (n ? 6 : 4), color: color
      });
    }
    function resolve(att, def, ts) {
      if (phase !== 'fight' || att.hitDone || ['punch', 'kick', 'special'].indexOf(att.act) < 0) return;
      var range = att.act === 'special' ? 145 : att.act === 'kick' ? 74 : 58;
      if (Math.abs(p.x - e.x) > range || Math.abs(p.y - e.y) > (att.act === 'special' ? 80 : 42)) return;
      att.hitDone = true;
      var blocked = def.act === 'block';
      var base = att.act === 'special' ? 26 : att.act === 'kick' ? 15 : 9;
      var dmg = base * (blocked ? (att.act === 'special' ? .4 : .22) : 1);
      def.hp = Math.max(0, def.hp - dmg);
      var hitX = def.x - def.dir * 12;
      burst(hitX, def.y, blocked ? c.dim : (att.act === 'special' ? c.acc2 : c.warn), att.act === 'special' ? 26 : 12);
      rings.push({ x: hitX, y: def.y, r: 6, age: 0, life: 340, color: blocked ? c.dim : c.warn });
      if (blocked) {
        def.meter = Math.min(100, def.meter + 9);
        setStatus('Bloqueado!', 600); shake = 2;
      } else {
        def.act = 'hit'; def.until = ts + (att.act === 'special' ? 420 : 260);
        def.flash = ts + 220; shake = att.act === 'special' ? 12 : 6;
        flash = att.act === 'special' ? .5 : .18;
        if (att === p) {
          att.meter = Math.min(100, att.meter + (att.act === 'special' ? 0 : 15));
          combo = now() < comboUntil ? combo + 1 : 1;
          comboUntil = now() + 1400;
          if (combo > 1) setStatus('Combo ×' + combo + '!', 750);
        } else att.meter = Math.min(100, att.meter + 12);
        if (combo < 2) setStatus(att.act === 'special' ? 'Especial certeiro!' : att.act === 'kick' ? 'Chute certeiro!' : 'Soco certeiro!', 650);
      }
      hud();
      if (def.hp <= 0) end(att === p ? 'win' : 'lose');
    }
    function timeout() {
      if (p.hp > e.hp + 1) end('win');
      else if (e.hp > p.hp + 1) end('lose');
      else end('draw');
    }
    function end(result) {
      playing = false; over = true; phase = 'ended'; cancelAnimationFrame(raf);
      var msg, title;
      if (result === 'win') {
        var rec = setBest('fight', wins + 1);
        wins++;
        $('#mgFtS').textContent = wins; $('#mgFtB').textContent = wins;
        title = 'Vitória!'; msg = 'Ganhaste a ronda ' + round + ' com ' + Math.ceil(p.hp) + ' de vida. ' + (rec ? 'Novo recorde!' : '');
      } else if (result === 'lose') {
        title = 'Derrota'; msg = 'O rival ganhou a ronda ' + round + '. Toca para tentar outra vez.';
      } else {
        title = 'Empate'; msg = 'Acabou o tempo com vida igual. Toca para repetir.';
      }
      $('#mgFightOver b').textContent = title;
      $('#mgFightMsg').textContent = msg;
      $('#mgFightOver').hidden = false;
      startBtn.textContent = 'Nova ronda';
      draw();
    }
    var last = 0;
    function loop(ts) {
      if (!playing) return;
      var dt = Math.min(50, ts - last || 16);
      last = ts;
      var k = dt / 16.67;
      var t = now();

      if (phase === 'intro') {
        if (ts >= introUntil) { phase = 'fight'; setStatus('LUTA!', 700); }
      } else if (phase === 'fight') {
        timeLeft -= dt / 1000;
        if (timeLeft <= 0) { timeLeft = 0; hud(); timeout(); return; }

        [p, e].forEach(function (f) {
          if (ts > f.until && ['punch', 'kick', 'special', 'block', 'hit'].indexOf(f.act) >= 0) f.act = 'idle';
          f.cool = Math.max(0, f.cool - dt);
          f.ghost = Math.max(f.hp, f.ghost - .3 * k);
        });

        p.moving = false;
        if (p.act !== 'hit') {
          if (left) { p.x -= 3.4 * k; p.moving = true; }
          if (right) { p.x += 3.4 * k; p.moving = true; }
        }
        p.x = clamp(p.x, 34, W - 34);
        p.vy += .62 * k; p.y += p.vy * k;
        if (p.y > G - r) { p.y = G - r; p.vy = 0; }
        p.dir = e.x >= p.x ? 1 : -1;
        if (p.moving && p.y >= G - r) p.walk += .22 * k;

        var dist = Math.abs(p.x - e.x);
        e.dir = p.x >= e.x ? 1 : -1;
        e.moving = false;
        if (e.act === 'idle' || e.act === 'block') {
          if (dist > 108) { e.x += e.dir * 2.4 * k; e.moving = true; }
          else if (dist < 60) { e.x -= e.dir * 1.7 * k; e.moving = true; }
          if (e.moving && e.y >= G - r) e.walk += .22 * k;
        }
        e.x = clamp(e.x, 34, W - 34);
        if (e.cool <= 0 && e.act === 'idle' && e.y >= G - r - 4) {
          if (e.meter >= 100 && dist < 150 && Math.random() < .012 * k) attack(e, 'special', ts);
          else if (dist < 125 && Math.random() < .022 * k) attack(e, Math.random() < .6 ? 'punch' : 'kick', ts);
        }
        if ((p.act === 'punch' || p.act === 'kick') && e.act === 'idle' && dist < 110 && Math.random() < .014 * k) guard(e, ts);

        if (keys.KeyF) { attack(p, 'punch', ts); keys.KeyF = false; }
        if (keys.KeyG) { attack(p, 'kick', ts); keys.KeyG = false; }
        if (keys.KeyS) { guard(p, ts); keys.KeyS = false; }
        if (keys.KeyH) { attack(p, 'special', ts); keys.KeyH = false; }
        if (keys.KeyW && p.y >= G - r - 1) { p.vy = -11.5; keys.KeyW = false; }

        resolve(p, e, ts);
        resolve(e, p, ts);
        if (t > comboUntil) combo = 0;
        hud();
      }

      for (var i = particles.length - 1; i >= 0; i--) {
        var q = particles[i];
        q.x += q.vx * k; q.y += q.vy * k; q.vy += .16 * k; q.age += dt;
        if (q.age > q.life) particles.splice(i, 1);
      }
      for (var j = rings.length - 1; j >= 0; j--) {
        var ring = rings[j];
        ring.r += 2.4 * k; ring.age += dt;
        if (ring.age > ring.life) rings.splice(j, 1);
      }
      shake = Math.max(0, shake - .5 * k);
      flash = Math.max(0, flash - .02 * k);
      if (t > statusUntil && phase === 'fight') status = '';
      draw();
      raf = requestAnimationFrame(loop);
    }
    function limb(x1, y1, x2, y2, col, width) {
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(6,20,35,.55)'; ctx.lineWidth = width + 3;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = width;
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function drawFighter(f, mine) {
      var col = mine ? c.acc : c.warn;
      var air = (G - r - f.y);
      var sx = 1 - Math.min(.28, air / 260);
      ctx.save();
      ctx.fillStyle = '#061321'; ctx.globalAlpha = .28 * sx;
      ctx.beginPath(); ctx.ellipse(f.x, G + 5, r * 1.05 * sx, 6 * sx, 0, 0, 7); ctx.fill();
      ctx.restore();

      // Pernas com passo quando se move.
      var swing = f.moving && !air ? Math.sin(f.walk) * 6 : 0;
      limb(f.x - 7, f.y + r * .5, f.x - 8 - swing, G - 2, col, 6);
      limb(f.x + 7, f.y + r * .5, f.x + 8 + swing, G - 2, col, 6);

      if (f.act === 'special' && !f.hitDone) {
        ctx.save();
        ctx.strokeStyle = c.acc2; ctx.globalAlpha = .7; ctx.lineWidth = 3;
        for (var s = 0; s < 3; s++) {
          ctx.beginPath(); ctx.arc(f.x, f.y, r * (1.4 + s * .35), now() / 120 + s * 2, now() / 120 + s * 2 + 2.1); ctx.stroke();
        }
        ctx.restore();
      }

      helper(ctx, f.x, f.y, r, c, {
        color: col, flip: f.dir < 0, hit: f.act === 'hit',
        shake: f.act === 'hit' ? 4 : 0, t: now()
      });

      // Braços e ataques.
      var reach = f.act === 'special' ? 76 : f.act === 'kick' ? 52 : 46;
      if (f.act === 'punch' || f.act === 'special') {
        limb(f.x + f.dir * 8, f.y + 3, f.x + f.dir * reach, f.y + 3, col, 8);
        ctx.fillStyle = c.acc2; ctx.shadowColor = c.acc2; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.arc(f.x + f.dir * reach, f.y + 3, 7, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      } else if (f.act === 'kick') {
        limb(f.x + f.dir * 6, f.y + 11, f.x + f.dir * reach, f.y + 20, col, 9);
        ctx.fillStyle = c.acc2;
        ctx.beginPath(); ctx.arc(f.x + f.dir * reach, f.y + 20, 7, 0, 7); ctx.fill();
      } else if (f.act === 'block') {
        ctx.save();
        var sg = ctx.createLinearGradient(f.x, f.y - 30, f.x + f.dir * 28, f.y + 30);
        sg.addColorStop(0, 'rgba(169,240,255,.75)'); sg.addColorStop(1, 'rgba(11,35,57,.15)');
        ctx.strokeStyle = sg; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.arc(f.x + f.dir * 16, f.y, 28, -1.25, 1.25); ctx.stroke();
        ctx.restore();
      } else {
        limb(f.x + f.dir * 7, f.y + 2, f.x + f.dir * 15, f.y + 13, col, 6);
        limb(f.x - f.dir * 7, f.y + 2, f.x - f.dir * 14, f.y + 13, col, 6);
      }
      if (f.flash > now()) {
        ctx.save(); ctx.globalAlpha = .55; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(f.x, f.y, r, 0, 7); ctx.fill(); ctx.restore();
      }
      ctx.fillStyle = mine ? c.acc : c.warn;
      ctx.font = '700 11px "Segoe UI",system-ui'; ctx.textAlign = 'center';
      ctx.fillText(mine ? 'HELPER' : 'RIVAL', f.x, Math.max(24, f.y - r * 2 - 14));
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      // Arena nocturna com luzes, skyline e público.
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#0a1730'); bg.addColorStop(.62, '#152c4a'); bg.addColorStop(1, '#081426');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      var glow = ctx.createRadialGradient(W / 2, 90, 10, W / 2, 90, 320);
      glow.addColorStop(0, 'rgba(90,170,255,.28)'); glow.addColorStop(1, 'rgba(90,170,255,0)');
      ctx.fillStyle = glow; ctx.fillRect(0, 0, W, G);
      ctx.fillStyle = '#0b1c33';
      for (var b = 0; b < 13; b++) {
        var bw = 30 + (b * 17) % 34, bh = 45 + (b * 29) % 85;
        ctx.fillRect(b * 51 - 10, G - bh, bw, bh);
        ctx.fillStyle = 'rgba(255,214,120,.5)';
        for (var w = 0; w < 4; w++) {
          if ((b + w) % 3 !== 0) ctx.fillRect(b * 51 - 3 + w * 8, G - bh + 12 + (w % 2) * 16, 3, 5);
        }
        ctx.fillStyle = '#0b1c33';
      }
      ctx.save(); ctx.globalAlpha = .16;
      var beam = ctx.createLinearGradient(150, 0, 60, G);
      beam.addColorStop(0, '#8fd8ff'); beam.addColorStop(1, 'rgba(143,216,255,0)');
      ctx.fillStyle = beam;
      ctx.beginPath(); ctx.moveTo(150, 0); ctx.lineTo(40, G); ctx.lineTo(190, G); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(490, 0); ctx.lineTo(450, G); ctx.lineTo(600, G); ctx.closePath(); ctx.fill();
      ctx.restore();
      ctx.fillStyle = '#060f1d';
      for (var q = 0; q < 26; q++) {
        ctx.beginPath(); ctx.arc(12 + q * 25, G - 4 + Math.sin(q) * 4, 6, 0, 7); ctx.fill();
      }
      var floor = ctx.createLinearGradient(0, G, 0, H);
      floor.addColorStop(0, '#1c3a5c'); floor.addColorStop(1, '#0a1424');
      ctx.fillStyle = floor; ctx.fillRect(0, G, W, H - G);
      ctx.strokeStyle = 'rgba(143,216,255,.22)'; ctx.lineWidth = 1;
      for (var l = -2; l <= 8; l++) {
        ctx.beginPath(); ctx.moveTo(W / 2 + (l - 3) * 34, G); ctx.lineTo(W / 2 + (l - 3) * 140, H); ctx.stroke();
      }
      ctx.beginPath(); ctx.moveTo(0, G); ctx.lineTo(W, G); ctx.stroke();
      ctx.strokeStyle = c.acc2; ctx.globalAlpha = .8; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, G + 2); ctx.lineTo(W, G + 2); ctx.stroke(); ctx.globalAlpha = 1;

      for (var j = rings.length - 1; j >= 0; j--) {
        var ring = rings[j];
        ctx.strokeStyle = ring.color; ctx.globalAlpha = Math.max(0, 1 - ring.age / ring.life);
        ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, 7); ctx.stroke();
      }
      ctx.globalAlpha = 1;
      for (var d = particles.length - 1; d >= 0; d--) {
        var pt = particles[d];
        ctx.fillStyle = pt.color; ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.s, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.save();
      if (shake > .2) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
      drawFighter(p, true); drawFighter(e, false);
      ctx.restore();
      if (flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(.35, flash) + ')'; ctx.fillRect(0, 0, W, H); }
      if (phase === 'intro') {
        var leftSec = Math.max(0, Math.ceil((introUntil - now()) / 700));
        ctx.fillStyle = 'rgba(5,14,28,.45)'; ctx.fillRect(0, 0, W, H);
        ctx.textAlign = 'center';
        ctx.fillStyle = '#eaf6ff'; ctx.font = '700 22px "Segoe UI",system-ui';
        ctx.fillText('Ronda ' + round, W / 2, 96);
        ctx.font = '800 76px "Exo 2","Segoe UI",system-ui';
        ctx.fillText(leftSec > 0 ? String(leftSec) : 'LUTA!', W / 2, 170);
      }
      if (status && phase === 'fight') {
        ctx.save();
        ctx.shadowColor = c.warn; ctx.shadowBlur = 12;
        ctx.fillStyle = '#ffe6b0'; ctx.font = '800 22px "Exo 2","Segoe UI",system-ui'; ctx.textAlign = 'center';
        ctx.fillText(status, W / 2, 46);
        ctx.restore();
      }
      if (!playing && !over) {
        ctx.fillStyle = '#e7f3ff'; ctx.font = '600 20px "Segoe UI",system-ui'; ctx.textAlign = 'center';
        ctx.fillText('Toca em «Começar luta»', W / 2, 105);
      }
    }
    function keyDown(e) {
      if (panel.hidden || typing(e)) return;
      var map = { KeyA: 'left', KeyD: 'right', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'jump', ArrowUp: 'jump', KeyF: 'punch', KeyG: 'kick', KeyS: 'block', ArrowDown: 'block', KeyH: 'special' };
      var a = map[e.code];
      if (!a) return;
      e.preventDefault();
      keys[e.code] = true;
      if (a === 'left') left = true;
      if (a === 'right') right = true;
    }
    function keyUp(e) {
      keys[e.code] = false;
      if (e.code === 'KeyA' || e.code === 'ArrowLeft') left = false;
      if (e.code === 'KeyD' || e.code === 'ArrowRight') right = false;
    }
    startBtn.onclick = begin;
    $('#mgFightOverAgain').onclick = begin;
    box.querySelectorAll('[data-fa]').forEach(function (b) {
      var a = b.dataset.fa;
      if (a === 'left' || a === 'right') {
        b.onpointerdown = function (ev) { ev.preventDefault(); if (a === 'left') left = true; else right = true; };
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
          b.addEventListener(ev, function () { if (a === 'left') left = false; else right = false; });
        });
      } else {
        b.onclick = function () {
          var ts = now();
          if (a === 'jump') { if (p.y >= G - r - 1) p.vy = -11; }
          else if (a === 'punch') attack(p, 'punch', ts);
          else if (a === 'kick') attack(p, 'kick', ts);
          else if (a === 'block') guard(p, ts);
          else if (a === 'special') attack(p, 'special', ts);
        };
      }
    });
    document.addEventListener('keydown', keyDown);
    document.addEventListener('keyup', keyUp);
    cleanups.push(function () {
      playing = false; cancelAnimationFrame(raf);
      document.removeEventListener('keydown', keyDown);
      document.removeEventListener('keyup', keyUp);
    });
    reset();
  }

  /* ---------- Simon (sequência de cores) ---------- */
  function renderSimon() {
    box.innerHTML = header('Simon',
      'Repete a sequência de cores. A cada ronda aparece um passo novo e o ritmo acelera.',
      'mgSmS', 'mgSmB', 'Nível', 'Recorde') +
      '<div class="mgsimon"><div class="mgsimgrid" role="group" aria-label="Botões de cor">' +
      '<button type="button" data-si="0" aria-label="Verde" class="s0"></button>' +
      '<button type="button" data-si="1" aria-label="Vermelho" class="s1"></button>' +
      '<button type="button" data-si="2" aria-label="Amarelo" class="s2"></button>' +
      '<button type="button" data-si="3" aria-label="Azul" class="s3"></button></div>' +
      '<p class="mgsimstatus" id="mgSimStatus" aria-live="polite">Toca em «Começar».</p>' +
      '<div class="mgctl"><button type="button" class="primary" id="mgSimStart">Começar</button>' +
      '<button type="button" id="mgSimRetry" hidden>Tentar outra vez</button>' +
      '<span class="note">Memoriza a ordem em que as cores brilham.</span></div></div>';

    var pads = [].slice.call(box.querySelectorAll('[data-si]'));
    var status = $('#mgSimStatus'), retry = $('#mgSimRetry'), start = $('#mgSimStart');
    var seq = [], idx = 0, accepting = false, gen = 0, own = [];

    /* Timers próprios: um reinício cancela sempre os disparos antigos. */
    function st(fn, ms) {
      var g = gen;
      var t = setTimeout(function () { if (g === gen) fn(); }, ms);
      own.push(t);
      return t;
    }
    function cancel() {
      own.forEach(clearTimeout); own = []; gen++;
      accepting = false;
    }
    function clear() { pads.forEach(function (p) { p.classList.remove('on', 'bad', 'tap'); }); }
    function play(newStep) {
      cancel(); clear(); retry.hidden = true;
      if (newStep) seq.push(Math.floor(Math.random() * 4));
      idx = 0;
      var gap = Math.max(330, 620 - seq.length * 12);
      var lit = Math.max(220, gap * .66);
      status.textContent = 'Ronda ' + seq.length + ': observa a sequência…';
      for (var i = 0; i < seq.length; i++) {
        (function (n) {
          st(function () { pads[n].classList.add('on'); }, 320 + n * gap);
          st(function () { pads[n].classList.remove('on'); }, 320 + n * gap + lit);
        })(i);
      }
      st(function () {
        accepting = true;
        status.textContent = 'A tua vez: repete ' + seq.length + (seq.length === 1 ? ' cor.' : ' cores.');
      }, 320 + seq.length * gap + 170);
    }
    function record(v) {
      var rec = setBest('simon', v);
      $('#mgSmB').textContent = getBest('simon');
      return rec;
    }
    pads.forEach(function (p, i) {
      p.onclick = function () {
        if (!accepting) return;
        p.classList.add('tap');
        st(function () { p.classList.remove('tap'); }, 180);
        if (i !== seq[idx]) {
          cancel();
          p.classList.add('bad');
          var done = seq.length - 1;
          var rec = record(done);
          $('#mgSmS').textContent = done;
          status.textContent = (done ? 'Erro no nível ' + (done + 1) : 'Erro logo à primeira') +
            '. Chegaste ao nível ' + done + '. ' + (rec ? 'Novo recorde! ' : '') + 'Repete esta ronda.';
          retry.hidden = false;
          return;
        }
        idx++;
        if (idx < seq.length) return;
        accepting = false;
        var reached = seq.length;
        var r = record(reached);
        $('#mgSmS').textContent = reached;
        status.textContent = 'Correto! Nível ' + reached + ' concluído. ' + (r ? 'Novo recorde! ' : '') + 'Prepara-te…';
        st(function () { play(true); }, 850);
      };
    });
    retry.onclick = function () { play(false); };
    start.onclick = function () {
      seq = []; idx = 0;
      $('#mgSmS').textContent = '0';
      start.textContent = 'Reiniciar';
      play(true);
    };
    cleanups.push(function () { cancel(); });
  }

  /* ---------- Defesa espacial ---------- */
  function renderSpace() {
    box.innerHTML = header('Defesa espacial',
      'Move a nave e abate os meteoros. Três vidas e pontos por cada acerto.',
      'mgSpS', 'mgSpB', 'Pontos', 'Recorde') +
      '<div class="mgstage mgspacestage"><canvas id="mgSpaceC" width="640" height="300" role="img" aria-label="Jogo de defesa espacial: move a nave e dispara contra os meteoros"></canvas>' +
      overlay('mgSpaceOver', 'Fim de jogo') + '</div>' +
      '<div class="mgctl"><button type="button" class="primary" id="mgSpStart">Começar</button>' +
      '<button type="button" id="mgSpShoot">Disparar</button>' +
      '<div class="mgfightpad" role="group" aria-label="Controlos da nave">' +
      '<button type="button" data-sp="left" aria-label="Mover à esquerda">←</button>' +
      '<button type="button" data-sp="right" aria-label="Mover à direita">→</button></div>' +
      '<span class="note" id="mgSpLives">Vidas: 3 · setas/A/D para mover, Espaço para disparar.</span></div>';

    var cv = $('#mgSpaceC'), ctx = cv.getContext('2d'), c = colors();
    var W = cv.width, H = cv.height, ground = H - 12;
    var ship = { x: W / 2, y: H - 34 }, bullets = [], rocks = [], bits = [];
    var stars = [], score = 0, lives = 3, acc = 0, elapsed = 0, last = 0;
    var raf = 0, playing = false, over = false, left = false, right = false;
    var startBtn = $('#mgSpStart');
    for (var s = 0; s < 55; s++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: .5 + Math.random() * 1.5, p: Math.random() * 6 });

    function reset() {
      ship.x = W / 2; bullets = []; rocks = []; bits = [];
      score = 0; lives = 3; acc = 0; elapsed = 0; over = false;
      $('#mgSpS').textContent = '0';
      $('#mgSpLives').textContent = 'Vidas: 3 · setas/A/D para mover, Espaço para disparar.';
      $('#mgSpaceOver').hidden = true;
      draw();
    }
    function begin() {
      reset(); playing = true; last = 0;
      startBtn.textContent = 'Reiniciar';
      raf = requestAnimationFrame(loop);
    }
    function end() {
      playing = false; over = true; cancelAnimationFrame(raf);
      var rec = setBest('space', score);
      $('#mgSpB').textContent = getBest('space');
      $('#mgSpaceMsg').textContent = 'Fizeste ' + score + ' pontos. ' + (rec ? 'Novo recorde!' : 'Recorde: ' + getBest('space'));
      $('#mgSpaceOver').hidden = false;
      startBtn.textContent = 'Jogar outra vez';
      draw();
    }
    function shoot() {
      if (!playing) begin();
      if (bullets.length < 5) bullets.push({ x: ship.x, y: ship.y - 12 });
    }
    function boom(x, y, color) {
      for (var i = 0; i < 14; i++) bits.push({
        x: x, y: y, vx: (Math.random() - .5) * 6, vy: (Math.random() - .5) * 6,
        age: 0, life: 300 + Math.random() * 320, s: 1.5 + Math.random() * 3.5, color: color
      });
    }
    function loop(ts) {
      if (!playing) return;
      var dt = Math.min(50, ts - last || 16), k = dt / 16.67;
      last = ts; elapsed += dt; acc += dt;
      ship.x = clamp(ship.x + ((right ? 1 : 0) - (left ? 1 : 0)) * 4.2 * k, 28, W - 28);
      if (acc > Math.max(480, 1150 - score * 2.5)) {
        acc = 0;
        var size = 12 + Math.random() * 14;
        var pts = [];
        for (var q = 0; q < 7; q++) pts.push(.7 + Math.random() * .5);
        rocks.push({ x: 24 + Math.random() * (W - 48), y: -24, r: size, v: 2.2 + Math.random() * 2.4 + score / 260, pts: pts, spin: Math.random() * 6 });
      }
      for (var i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= 9 * k;
        if (bullets[i].y < -10) bullets.splice(i, 1);
      }
      for (var j = rocks.length - 1; j >= 0; j--) {
        var o = rocks[j];
        o.y += o.v * k; o.spin += .02 * k;
        var hit = false;
        for (var b = bullets.length - 1; b >= 0; b--) {
          if (Math.abs(bullets[b].x - o.x) < o.r && Math.abs(bullets[b].y - o.y) < o.r + 8) {
            bullets.splice(b, 1); hit = true; break;
          }
        }
        if (hit) {
          score += 10; $('#mgSpS').textContent = score;
          if (score > getBest('space')) { store.set(bestKey('space'), score); $('#mgSpB').textContent = score; }
          boom(o.x, o.y, '#e8792b'); rocks.splice(j, 1); continue;
        }
        if (o.y > ground + 20) {
          lives--; boom(o.x, ground, c.warn); rocks.splice(j, 1);
          $('#mgSpLives').textContent = 'Vidas: ' + lives + ' · setas/A/D para mover, Espaço para disparar.';
          if (lives <= 0) { end(); return; }
        }
      }
      for (var d = bits.length - 1; d >= 0; d--) {
        var p = bits[d];
        p.x += p.vx * k; p.y += p.vy * k; p.vy += .12 * k; p.age += dt;
        if (p.age > p.life) bits.splice(d, 1);
      }
      draw();
      raf = requestAnimationFrame(loop);
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#081426'); bg.addColorStop(1, '#122b46');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      for (var i = 0; i < stars.length; i++) {
        var st = stars[i];
        ctx.fillStyle = '#dceeff';
        ctx.globalAlpha = .35 + Math.abs(Math.sin(elapsed / 420 + st.p)) * .55;
        ctx.fillRect(st.x, st.y, st.r, st.r);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.acc; ctx.globalAlpha = .12;
      for (var g = 0; g < 5; g++) { ctx.beginPath(); ctx.moveTo(0, 40 + g * 52); ctx.lineTo(W, 40 + g * 52); ctx.stroke(); }
      ctx.globalAlpha = 1;
      for (var k = 0; k < rocks.length; k++) {
        var o = rocks[k];
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.spin);
        var rg = ctx.createRadialGradient(-o.r / 3, -o.r / 3, 2, 0, 0, o.r);
        rg.addColorStop(0, '#b9a58f'); rg.addColorStop(1, '#5b4a3d');
        ctx.fillStyle = rg; ctx.beginPath();
        for (var q = 0; q < o.pts.length; q++) {
          var ang = q / o.pts.length * Math.PI * 2, rr = o.r * o.pts[q];
          var px = Math.cos(ang) * rr, py = Math.sin(ang) * rr;
          if (q === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill(); ctx.restore();
        ctx.fillStyle = '#e8792b'; ctx.globalAlpha = .45;
        ctx.fillRect(o.x - 1, o.y - o.r - 14, 2, 12); ctx.globalAlpha = 1;
      }
      for (var b = 0; b < bullets.length; b++) {
        var bu = bullets[b];
        var lg = ctx.createLinearGradient(bu.x, bu.y, bu.x, bu.y + 18);
        lg.addColorStop(0, 'rgba(255,255,255,0)'); lg.addColorStop(1, c.acc);
        ctx.fillStyle = lg; ctx.fillRect(bu.x - 2, bu.y - 18, 4, 20);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bu.x, bu.y, 3, 0, 7); ctx.fill();
      }
      for (var d = 0; d < bits.length; d++) {
        var p = bits[d];
        ctx.fillStyle = p.color; ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
        ctx.fillRect(p.x, p.y, p.s, p.s);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = c.acc2; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(ship.x - 20, ship.y + 12); ctx.lineTo(ship.x - 30, ship.y + 24); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ship.x + 20, ship.y + 12); ctx.lineTo(ship.x + 30, ship.y + 24); ctx.stroke();
      ctx.fillStyle = '#ffb03a';
      if (playing) {
        var flame = 8 + Math.sin(elapsed / 70) * 4;
        ctx.beginPath(); ctx.moveTo(ship.x - 7, ship.y + 14); ctx.lineTo(ship.x, ship.y + 14 + flame); ctx.lineTo(ship.x + 7, ship.y + 14); ctx.fill();
      }
      helper(ctx, ship.x, ship.y, 15, c, { color: c.acc });
      if (!playing && !over) {
        ctx.fillStyle = '#e5f2fb'; ctx.font = '600 20px "Segoe UI",system-ui'; ctx.textAlign = 'center';
        ctx.fillText('Toca em «Começar» para defender a base', W / 2, H / 2 + 50);
      }
    }
    function keyDown(e) {
      if (panel.hidden || typing(e)) return;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); left = true; }
      else if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); right = true; }
      else if (e.code === 'Space' || e.code === 'KeyK') { e.preventDefault(); shoot(); }
    }
    function keyUp(e) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') right = false;
    }
    startBtn.onclick = begin;
    $('#mgSpaceOverAgain').onclick = begin;
    $('#mgSpShoot').onclick = shoot;
    cv.onclick = shoot;
    box.querySelectorAll('[data-sp]').forEach(function (b) {
      var a = b.dataset.sp;
      b.onpointerdown = function (ev) { ev.preventDefault(); if (a === 'left') left = true; else right = true; };
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) {
        b.addEventListener(ev, function () { if (a === 'left') left = false; else right = false; });
      });
    });
    document.addEventListener('keydown', keyDown);
    document.addEventListener('keyup', keyUp);
    cleanups.push(function () {
      playing = false; cancelAnimationFrame(raf);
      document.removeEventListener('keydown', keyDown);
      document.removeEventListener('keyup', keyUp);
    });
    reset();
  }

  /* ---------- Dados rápidos ---------- */
  function renderDice() {
    var best = getBest('dice');
    box.innerHTML = header('Dados rápidos',
      'Escolhe de um a três dados. São sorteados ao acaso e fica registada a maior soma.',
      'mgDiS', 'mgDiB', 'Última soma', 'Maior soma', best || '—') +
      '<div class="mgdice"><div class="mgdicepick seg sub" id="mgDicePick" role="group" aria-label="Quantidade de dados">' +
      '<button type="button" data-dn="1" aria-pressed="false">1 dado</button>' +
      '<button type="button" data-dn="2" aria-pressed="true">2 dados</button>' +
      '<button type="button" data-dn="3" aria-pressed="false">3 dados</button></div>' +
      '<div class="mgdicefaces" id="mgDiceFaces" aria-hidden="true"></div>' +
      '<p class="mgdiceout" id="mgDiceOut" aria-live="polite">Toca em «Rolar».</p>' +
      '<div class="mgctl"><button type="button" class="primary" id="mgDiceRoll">Rolar dados</button></div></div>';

    var FACE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    var count = +store.get('mg_dice_n', '2');
    if (count < 1 || count > 3) count = 2;
    var rolling = false, faces = $('#mgDiceFaces'), out = $('#mgDiceOut'), rollBtn = $('#mgDiceRoll');
    function paint(vals, cls) {
      faces.innerHTML = [0, 1, 2].map(function (i) {
        return i < count ? '<div class="mgdie ' + (cls || '') + '">' + FACE[(vals[i] || 1) - 1] + '</div>' : '';
      }).join('');
    }
    function pick() {
      $('#mgDicePick').querySelectorAll('[data-dn]').forEach(function (b) {
        b.setAttribute('aria-pressed', String(+b.dataset.dn === count));
      });
    }
    function roll() {
      if (rolling) return;
      rolling = true; rollBtn.disabled = true;
      out.textContent = 'A rolar…';
      var step = 0, final = [];
      for (var i = 0; i < count; i++) final.push(1 + Math.floor(Math.random() * 6));
      function tick() {
        step++;
        if (step <= 9) {
          paint([].slice.call(final).map(function () { return 1 + Math.floor(Math.random() * 6); }), 'rolling');
          later(tick, 85);
        } else {
          paint(final, 'done');
          var sum = final.reduce(function (a, b) { return a + b; }, 0);
          var rec = setBest('dice', sum);
          $('#mgDiS').textContent = sum;
          $('#mgDiB').textContent = getBest('dice');
          out.textContent = 'Somaste ' + sum + (rec ? '. Novo recorde!' : '.');
          rolling = false; rollBtn.disabled = false;
        }
      }
      tick();
    }
    $('#mgDicePick').onclick = function (e) {
      var b = e.target.closest('[data-dn]');
      if (!b || rolling) return;
      count = +b.dataset.dn; store.set('mg_dice_n', String(count));
      pick(); paint([1, 1, 1]);
      out.textContent = 'Toca em «Rolar».';
    };
    rollBtn.onclick = roll;
    cleanups.push(function () { timers.forEach(clearTimeout); timers = []; });
    pick(); paint([1, 1, 1]);
  }

  /* ---------- Troca de jogo ---------- */
  var RENDER = {
    dino: renderDino, snake: renderSnake, mem: renderMem, rps: renderRPS,
    fight: renderFight, react: renderReact, quiz: renderQuiz, guess: renderGuess,
    simon: renderSimon, space: renderSpace, dice: renderDice
  };
  function render() {
    cleanups.forEach(function (fn) { try { fn(); } catch (e) {} });
    cleanups = [];
    timers.forEach(clearTimeout); timers = [];
    (RENDER[current] || renderDino)();
  }
  function syncMenu() {
    menu.querySelectorAll('[data-mg]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(b.dataset.mg === current));
    });
  }
  function selectGame(g, quiet) {
    if (games.indexOf(g) < 0) g = 'dino';
    current = g;
    store.set('mg_cur', g);
    syncMenu();
    render();
    if (!quiet) {
      var tab = document.querySelector('[data-t="mini"]');
      if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();
      try { history.replaceState(null, '', '#mini:' + g); } catch (e) {}
    }
  }
  window.setMiniGame = selectGame;

  menu.onclick = function (e) {
    var b = e.target.closest('[data-mg]');
    if (b) selectGame(b.dataset.mg);
  };
  var surprise = $('#mgSurprise');
  if (surprise) surprise.onclick = function () {
    var r = new Uint32Array(1);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(r);
    else r[0] = Math.floor(Math.random() * 4294967295);
    var pool = games.filter(function (g) { return g !== current; });
    selectGame(pool[r[0] % pool.length]);
    if (typeof toast === 'function') toast('Jogo surpresa: ' + (GLAB[current] || current));
  };
  var clearRec = $('#mgClearRec');
  if (clearRec) clearRec.onclick = function () {
    if (!confirm('Apagar todos os recordes do arcade neste aparelho?')) return;
    games.forEach(function (g) { try { localStorage.removeItem(bestKey(g)); } catch (e) {} });
    renderRecords(); render();
    if (typeof toast === 'function') toast('Recordes apagados.');
  };
  var arcade = $('#btnArcade');
  if (arcade) arcade.onclick = function () {
    var tab = document.querySelector('[data-t="mini"]');
    if (tab) tab.click();
    try { window.scrollTo({ top: 0, behavior: 'smooth' }); } catch (e) {}
  };

  syncMenu();
  renderRecords();
  render();
})();
