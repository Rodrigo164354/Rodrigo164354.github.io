/* ===== Finanças pessoais =====
   Registo simples de receitas e despesas por mês. Tudo fica no localStorage
   deste aparelho. Sem contas, sem servidor. */
(function () {
  'use strict';

  var host = document.getElementById('finApp');
  if (!host) return;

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
    ['Finanças pessoais', 'Personal finances', 'Finanzas personales', 'Finances personnelles'],
    ['Receitas, despesas e saldo do mês', 'Income, expenses and monthly balance', 'Ingresos, gastos y saldo del mes', 'Revenus, dépenses et solde du mois'],
    ['Receitas', 'Income', 'Ingresos', 'Revenus'],
    ['Despesas', 'Expenses', 'Gastos', 'Dépenses'],
    ['Saldo', 'Balance', 'Saldo', 'Solde'],
    ['Taxa de poupança', 'Savings rate', 'Tasa de ahorro', 'Taux d\'épargne'],
    ['Orçamento mensal (€)', 'Monthly budget (€)', 'Presupuesto mensual (€)', 'Budget mensuel (€)'],
    ['Define um limite para veres o progresso das despesas.', 'Set a limit to track spending.', 'Define un límite para ver el progreso.', 'Définissez une limite pour suivre les dépenses.'],
    ['Despesa', 'Expense', 'Gasto', 'Dépense'],
    ['Receita', 'Income', 'Ingreso', 'Revenu'],
    ['Descrição', 'Description', 'Descripción', 'Description'],
    ['Valor (€)', 'Amount (€)', 'Importe (€)', 'Montant (€)'],
    ['Categoria', 'Category', 'Categoría', 'Catégorie'],
    ['Adicionar movimento', 'Add entry', 'Añadir movimiento', 'Ajouter une opération'],
    ['Exportar CSV', 'Export CSV', 'Exportar CSV', 'Exporter CSV'],
    ['Limpar mês', 'Clear month', 'Borrar mes', 'Effacer le mois'],
    ['Sem movimentos neste mês.', 'No entries this month.', 'Sin movimientos este mes.', 'Aucune opération ce mois-ci.'],
    ['Casa', 'Home', 'Casa', 'Maison'],
    ['Alimentação', 'Food', 'Alimentación', 'Alimentation'],
    ['Transporte', 'Transport', 'Transporte', 'Transport'],
    ['Saúde', 'Health', 'Salud', 'Santé'],
    ['Lazer', 'Leisure', 'Ocio', 'Loisirs'],
    ['Educação', 'Education', 'Educación', 'Éducation'],
    ['Compras', 'Shopping', 'Compras', 'Achats'],
    ['Salário', 'Salary', 'Salario', 'Salaire'],
    ['Extra', 'Extra', 'Extra', 'Extra'],
    ['Investimentos', 'Investments', 'Inversiones', 'Investissements'],
    ['Outros', 'Other', 'Otros', 'Autres']
  ]);

  var KEY = 'hl_fin_v1';
  var BUDGET_KEY = 'hl_fin_budget_v1';
  var tx = [];
  try { tx = JSON.parse(store.get(KEY, '[]')) || []; } catch (e) { tx = []; }
  if (!Array.isArray(tx)) tx = [];

  var today = new Date();
  var month = today.getFullYear() + '-' + String(today.getMonth() + 1).padStart(2, '0');
  var CATS = {
    despesa: ['Casa', 'Alimentação', 'Transporte', 'Saúde', 'Lazer', 'Educação', 'Compras', 'Outros'],
    receita: ['Salário', 'Extra', 'Investimentos', 'Outros']
  };

  function save() { store.set(KEY, JSON.stringify(tx)); }
  function getBudget() {
    var v = parseFloat(String(store.get(BUDGET_KEY, '')).replace(',', '.'));
    return isFinite(v) && v > 0 ? v : 0;
  }
  function setBudget(v) {
    if (v > 0) store.set(BUDGET_KEY, String(v));
    else { try { localStorage.removeItem(BUDGET_KEY); } catch (e) {} }
  }

  function monthLabel(m) {
    var p = m.split('-').map(Number);
    return new Date(p[0], p[1] - 1, 1).toLocaleDateString('pt-PT', { month: 'long', year: 'numeric' });
  }
  function shiftMonth(m, n) {
    var p = m.split('-').map(Number);
    var d = new Date(p[0], p[1] - 1 + n, 1);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
  }
  function isoToday() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  function shortDate(iso) {
    var p = iso.split('-').map(Number);
    return new Date(p[0], p[1] - 1, p[2]).toLocaleDateString('pt-PT', { day: 'numeric', month: 'short' });
  }
  function inMonth(t) { return String(t.date || '').slice(0, 7) === month; }
  function sum(type) {
    return tx.filter(function (t) { return inMonth(t) && t.type === type; })
      .reduce(function (a, t) { return a + (Number(t.amount) || 0); }, 0);
  }

  function fillCats() {
    var sel = $('#finCat');
    if (!sel) return;
    var type = $('#finType').value;
    var list = CATS[type] || CATS.despesa;
    var cur = sel.value;
    sel.innerHTML = list.map(function (c) {
      return '<option value="' + esc(c) + '">' + esc(c) + '</option>';
    }).join('');
    if (list.indexOf(cur) !== -1) sel.value = cur;
  }

  host.innerHTML =
    '<div class="finbar">' +
      '<button type="button" id="finPrev" aria-label="Mês anterior">‹</button>' +
      '<b id="finMonth"></b>' +
      '<button type="button" id="finNext" aria-label="Mês seguinte">›</button>' +
      '<button type="button" id="finToday">Este mês</button>' +
    '</div>' +
    '<div class="finbudget" id="finBudgetBox">' +
      '<label class="field">Orçamento mensal (€) <input id="finBudget" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Sem orçamento" aria-label="Orçamento mensal em euros"></label>' +
      '<div class="budgetbar" id="finBudgetBar" role="img" aria-label="Progresso das despesas"><i></i></div>' +
      '<p class="note" id="finBudgetTxt" style="margin:0">Define um limite para veres o progresso das despesas.</p>' +
    '</div>' +
    '<div class="finstats" id="finStats"></div>' +
    '<form class="finform" id="finForm" autocomplete="off">' +
      '<div class="row wrap">' +
        '<select id="finType" aria-label="Tipo de movimento"><option value="despesa">Despesa</option><option value="receita">Receita</option></select>' +
        '<input id="finDesc" placeholder="Descrição (ex.: compras do mês)" aria-label="Descrição" maxlength="80">' +
        '<input id="finAmt" type="number" min="0.01" step="0.01" inputmode="decimal" placeholder="Valor (€)" aria-label="Valor em euros">' +
      '</div>' +
      '<div class="row wrap">' +
        '<select id="finCat" aria-label="Categoria"></select>' +
        '<input id="finDate" type="date" aria-label="Data">' +
        '<button class="primary" type="submit">Adicionar movimento</button>' +
      '</div>' +
    '</form>' +
    '<div class="finlist" id="finList"></div>' +
    '<div class="fincats" id="finCats"></div>' +
    '<div class="row" style="margin-top:10px"><button id="finCsv" type="button">Exportar CSV</button>' +
      '<button id="finClear" type="button">Limpar mês</button></div>' +
    '<p class="note" style="margin:0">Os movimentos ficam guardados só neste navegador e neste aparelho. Exporta um CSV para teres uma cópia.</p>';

  fillCats();
  $('#finDate').value = isoToday();
  $('#finBudget').value = getBudget() ? String(getBudget()) : '';
  $('#finBudget').addEventListener('change', function () {
    var v = parseFloat(String(this.value).replace(',', '.'));
    setBudget(isFinite(v) && v > 0 ? Math.round(v * 100) / 100 : 0);
    this.value = getBudget() ? String(getBudget()) : '';
    render();
    say(getBudget() ? 'Orçamento guardado neste aparelho.' : 'Orçamento removido.');
  });

  function renderBudget(exp) {
    var box = $('#finBudgetBox'), b = getBudget(), bar = $('#finBudgetBar');
    var pct = b ? Math.min(100, Math.round((exp / b) * 100)) : 0;
    bar.firstElementChild.style.width = pct + '%';
    box.classList.toggle('over', !!b && exp > b);
    bar.setAttribute('aria-label', b
      ? 'Gastaste ' + num(exp, 2) + ' euros de ' + num(b, 2) + ' euros: ' + pct + '%'
      : 'Sem orçamento definido');
    $('#finBudgetTxt').textContent = !b
      ? 'Define um limite para veres o progresso das despesas.'
      : exp <= b
        ? 'Gastaste ' + num(exp, 2) + ' € de ' + num(b, 2) + ' € (' + pct + '%). Restam ' + num(b - exp, 2) + ' €.'
        : 'Ultrapassaste o orçamento em ' + num(exp - b, 2) + ' €.';
  }

  function render() {
    $('#finMonth').textContent = monthLabel(month);
    var inc = sum('receita'), exp = sum('despesa'), bal = inc - exp;
    var rate = inc > 0 ? Math.round((bal / inc) * 100) : null;
    renderBudget(exp);
    $('#finStats').innerHTML =
      '<div class="sc finin"><b>' + num(inc, 2) + ' €</b><span>Receitas</span></div>' +
      '<div class="sc finout"><b>' + num(exp, 2) + ' €</b><span>Despesas</span></div>' +
      '<div class="sc ' + (bal >= 0 ? 'finok' : 'finbad') + '"><b>' + num(bal, 2) + ' €</b><span>Saldo</span></div>' +
      '<div class="sc"><b>' + (rate === null ? '—' : rate + '%') + '</b><span>Taxa de poupança</span></div>';

    var rows = tx.filter(inMonth).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || '')) ||
        String(b.id || '').localeCompare(String(a.id || ''));
    });
    if (!rows.length) {
      $('#finList').innerHTML = '<p class="note" style="margin:12px 0 0">Sem movimentos neste mês. Adiciona o primeiro acima.</p>';
    } else {
      $('#finList').innerHTML = rows.map(function (t) {
        var income = t.type === 'receita';
        return '<div class="finrow">' +
          '<span class="findate">' + esc(shortDate(t.date || '')) + '</span>' +
          '<span class="fincat">' + esc(t.cat || 'Outros') + '</span>' +
          '<span class="findesc">' + esc(t.desc || '(sem descrição)') + '</span>' +
          '<b class="finamt ' + (income ? 'in' : 'out') + '">' + (income ? '+' : '−') + num(t.amount, 2) + ' €</b>' +
          '<button type="button" class="finrm" data-del="' + esc(t.id) + '" aria-label="Remover movimento">×</button>' +
          '</div>';
      }).join('');
    }

    var by = {};
    tx.filter(function (t) { return inMonth(t) && t.type === 'despesa'; }).forEach(function (t) {
      var c = t.cat || 'Outros';
      by[c] = (by[c] || 0) + (Number(t.amount) || 0);
    });
    var cats = Object.keys(by).sort(function (a, b) { return by[b] - by[a]; });
    if (!cats.length) {
      $('#finCats').innerHTML = '';
    } else {
      var total = exp || 1;
      $('#finCats').innerHTML = '<h3 class="mt">Despesas por categoria</h3>' + cats.map(function (c) {
        var v = by[c], pct = Math.round((v / total) * 100);
        return '<div class="catrow"><span>' + esc(c) + '</span>' +
          '<div class="catbar" role="img" aria-label="' + esc(c) + ': ' + pct + '%"><i style="width:' + pct + '%"></i></div>' +
          '<b>' + num(v, 2) + ' €</b></div>';
      }).join('');
    }
  }

  $('#finType').addEventListener('change', fillCats);
  $('#finPrev').onclick = function () {
    month = shiftMonth(month, -1);
    $('#finDate').value = month + '-01';
    render();
  };
  $('#finNext').onclick = function () {
    month = shiftMonth(month, 1);
    $('#finDate').value = month + '-01';
    render();
  };
  $('#finToday').onclick = function () {
    var d = new Date();
    month = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    $('#finDate').value = isoToday();
    render();
  };

  $('#finForm').onsubmit = function (e) {
    e.preventDefault();
    var desc = $('#finDesc').value.trim();
    var amt = parseFloat(String($('#finAmt').value).replace(',', '.'));
    var date = $('#finDate').value || isoToday();
    if (!desc) { say('Escreve uma descrição.'); $('#finDesc').focus(); return; }
    if (!amt || amt <= 0) { say('Indica um valor maior do que zero.'); $('#finAmt').focus(); return; }
    tx.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      type: $('#finType').value,
      desc: desc,
      amount: Math.round(amt * 100) / 100,
      cat: $('#finCat').value,
      date: date
    });
    save();
    $('#finDesc').value = '';
    $('#finAmt').value = '';
    if (date.slice(0, 7) !== month) {
      month = date.slice(0, 7);
    }
    render();
    say('Movimento adicionado.');
  };

  $('#finList').addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-del]') : null;
    if (!b) return;
    var id = b.getAttribute('data-del');
    tx = tx.filter(function (t) { return t.id !== id; });
    save();
    render();
  });

  $('#finClear').onclick = function () {
    var n = tx.filter(inMonth).length;
    if (!n) { say('Não há movimentos neste mês.'); return; }
    if (!confirm('Apagar os ' + n + ' movimentos de ' + monthLabel(month) + '?')) return;
    tx = tx.filter(function (t) { return !inMonth(t); });
    save();
    render();
    say('Mês limpo.');
  };

  $('#finCsv').onclick = function () {
    var rows = tx.slice().sort(function (a, b) {
      return String(a.date || '').localeCompare(String(b.date || ''));
    });
    if (!rows.length) { say('Ainda não há movimentos para exportar.'); return; }
    var q = function (s) { return '"' + String(s == null ? '' : s).replace(/"/g, '""') + '"'; };
    var lines = ['Data;Tipo;Categoria;Descrição;Valor (€)'];
    rows.forEach(function (t) {
      var raw = String(Number(t.amount) || 0).replace('.', ',');
      lines.push([t.date, t.type === 'receita' ? 'Receita' : 'Despesa', t.cat, t.desc, raw].map(q).join(';'));
    });
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'financas-helper.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    say('CSV exportado.');
  };

  render();
  if (typeof trAll === 'function') trAll();
})();
