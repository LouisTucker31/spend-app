(() => {
  'use strict';

  // ---------- Config ----------
  const STORE_KEY = 'spend-app-v1';
  const EXPENSE_CATEGORIES = [
    'Coffee', 'Snacks', 'Groceries', 'Eating Out', 'Social & Entertainment',
    'Alcohol', 'Golf', 'Sports & Training', 'Competitions & Events', 'Shopping',
    'Gifts', 'Transport & Travel', 'Fuel', 'Bills', 'Other'
  ];
  const INCOME_CATEGORIES = ['Savings', 'Gift', 'Refund / Sale', 'Expenses repaid', 'Other income'];
  const OUTSIDE_BY_DEFAULT = ['Fuel'];
  const ICONS = {
    'Coffee': 'M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z M16 11h1.5a2 2 0 0 1 0 4H16 M8 3.5v2.5 M12 3.5v2.5',
    'Snacks': 'M12 3a9 9 0 1 0 9 9 3 3 0 0 1-3-3 3 3 0 0 1-3-3 3 3 0 0 1-3-3z M9 12.5h.01 M14 16h.01 M9.5 17h.01',
    'Groceries': 'M3.5 9.5h17l-1.8 9.2a2 2 0 0 1-2 1.6H7.3a2 2 0 0 1-2-1.6z M8 9.5l3-5.5 M16 9.5l-3-5.5 M9.5 13.5v3 M14.5 13.5v3',
    'Eating Out': 'M6 3v5a2 2 0 0 0 4 0V3 M8 10v11 M17 21V3c-2.2 1.2-3.5 4-3.5 8H17',
    'Social & Entertainment': 'M3.5 8a2 2 0 0 0 2-2h13a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2h-13a2 2 0 0 0-2-2z M14 6v2 M14 11v2 M14 16v2',
    'Alcohol': 'M6 4h12l-1.6 15.2a2 2 0 0 1-2 1.8H9.6a2 2 0 0 1-2-1.8z M6.6 9.5h10.8',
    'Golf': 'M7 21V3.5l10 4-10 4 M4 21h9',
    'Sports & Training': 'M6.5 6.5v11 M3.5 9v6 M17.5 6.5v11 M20.5 9v6 M6.5 12h11',
    'Competitions & Events': 'M8 3l4 6 4-6 M12 21a5.5 5.5 0 1 0 0-11 5.5 5.5 0 0 0 0 11z M12 13.5v4',
    'Shopping': 'M5 8h14l-1 12a1.5 1.5 0 0 1-1.5 1.3h-9A1.5 1.5 0 0 1 6 20z M9 8V6.5a3 3 0 0 1 6 0V8',
    'Gifts': 'M4.5 11h15v9.5h-15z M3.5 7.5h17V11h-17z M12 7.5v13 M12 7.5C10.5 4 7 4 7.3 6.2 7.5 7.5 12 7.5 12 7.5z M12 7.5c1.5-3.5 5-3.5 4.7-1.3C16.5 7.5 12 7.5 12 7.5z',
    'Transport & Travel': 'M5 15.5V11l1.8-4.5a1.5 1.5 0 0 1 1.4-1h7.6a1.5 1.5 0 0 1 1.4 1L19 11v4.5 M4 15.5h16v2.5H4z M6.5 18v2 M17.5 18v2 M5 11h14',
    'Fuel': 'M5 21V5a1.5 1.5 0 0 1 1.5-1.5h6A1.5 1.5 0 0 1 14 5v16 M3.5 21h12 M5 10h9 M14 8.5l3 2.2v7a1.5 1.5 0 0 0 3 0V9.5l-2.5-3',
    'Bills': 'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6 M9 16h3',
    'Other': 'M6 12h.01 M12 12h.01 M18 12h.01',
    _income: 'M12 19V5 M6 11l6-6 6 6'
  };
  const svgIcon = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const iconFor = (cat, type) => type === 'income' ? svgIcon(ICONS._income) : svgIcon(ICONS[cat] || ICONS.Other);
  const CHEV = '<svg class="chev" viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>';
  const TRASH = '<svg viewBox="0 0 24 24"><path d="M4 7h16 M9 7V4.5h6V7 M6.5 7l1 13h9l1-13 M10 11v5.5 M14 11v5.5"/></svg>';

  // ---------- State ----------
  let state = load();
  let mode = 'expense';
  let viewCycleStart = null; // ISO string of cycle start shown on Spending
  let lastAddedId = null;

  function load() {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        const s = JSON.parse(raw);
        return { budget: Number(s.budget) || 500, tx: Array.isArray(s.tx) ? s.tx : [] };
      }
    } catch (e) { /* ignore */ }
    return { budget: 500, tx: [] };
  }
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { toast('Could not save on this device'); }
  }
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

  // ---------- Dates ----------
  const DAY = 86400000;
  const mk = (y, m, d) => new Date(y, m, d, 12);
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const fromIso = s => { const [y, m, d] = s.split('-').map(Number); return mk(y, m - 1, d); };
  const today = () => { const n = new Date(); return mk(n.getFullYear(), n.getMonth(), n.getDate()); };
  const daysBetween = (a, b) => Math.round((b - a) / DAY);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const short = d => `${d.getDate()} ${MONTHS[d.getMonth()]}`;

  // UK (England & Wales) bank holidays
  const holidayCache = {};
  function easterSunday(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
    const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
    const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return mk(y, month - 1, day);
  }
  function firstMonday(y, m) { const d = mk(y, m, 1); while (d.getDay() !== 1) d.setDate(d.getDate() + 1); return d; }
  function lastMonday(y, m) { const d = mk(y, m + 1, 0); while (d.getDay() !== 1) d.setDate(d.getDate() - 1); return d; }
  function bankHolidays(y) {
    if (holidayCache[y]) return holidayCache[y];
    const set = new Set();
    // New Year's Day (substitute if weekend)
    let ny = mk(y, 0, 1);
    while (ny.getDay() === 0 || ny.getDay() === 6) ny.setDate(ny.getDate() + 1);
    set.add(iso(ny));
    const easter = easterSunday(y);
    set.add(iso(new Date(easter.getTime() - 2 * DAY)));
    set.add(iso(new Date(easter.getTime() + 1 * DAY)));
    set.add(iso(firstMonday(y, 4)));
    set.add(iso(lastMonday(y, 4)));
    set.add(iso(lastMonday(y, 7)));
    // Christmas & Boxing Day with substitutes
    const xmas = mk(y, 11, 25), box = mk(y, 11, 26);
    const xd = xmas.getDay();
    if (xd === 6) { set.add(iso(mk(y, 11, 27))); set.add(iso(mk(y, 11, 28))); }
    else if (xd === 0) { set.add(iso(mk(y, 11, 26))); set.add(iso(mk(y, 11, 27))); }
    else if (xd === 5) { set.add(iso(xmas)); set.add(iso(mk(y, 11, 28))); }
    else { set.add(iso(xmas)); set.add(iso(box)); }
    holidayCache[y] = set;
    return set;
  }
  const isWorkingDay = d => d.getDay() !== 0 && d.getDay() !== 6 && !bankHolidays(d.getFullYear()).has(iso(d));

  function payday(y, m) {
    // normalise month overflow
    const base = mk(y, m + 1, 0); // last day of month m
    const d = new Date(base);
    while (!isWorkingDay(d)) d.setDate(d.getDate() - 1);
    return d;
  }

  function cycleFor(date) {
    const y = date.getFullYear(), m = date.getMonth();
    const p = payday(y, m);
    let start, end;
    if (date >= p) { start = p; end = payday(y, m + 1); }
    else { start = payday(y, m - 1); end = p; }
    return makeCycle(start, end);
  }
  function makeCycle(start, end) {
    const totalDays = daysBetween(start, end);
    // Name cycle after the month most of it falls in (month of `end`, or end's month when it ends on 1st-ish)
    const nameDate = new Date(end.getTime() - DAY);
    return {
      start, end, totalDays,
      key: iso(start),
      name: `${MONTHS_LONG[nameDate.getMonth()]} ${nameDate.getFullYear()}`,
      range: `${short(start)} – ${short(new Date(end.getTime() - DAY))}`
    };
  }
  const cycleFromKey = key => cycleFor(fromIso(key));
  const prevCycle = c => cycleFor(new Date(c.start.getTime() - DAY));
  const nextCycle = c => cycleFor(c.end);

  // ---------- Money ----------
  const fmt = n => {
    const neg = n < 0;
    const s = Math.abs(n).toLocaleString('en-GB', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (neg ? '−£' : '£') + s;
  };
  const round2 = n => Math.round(n * 100) / 100;
  function parseAmount(v) {
    const n = parseFloat(String(v).replace(/[£,\s]/g, ''));
    return isFinite(n) && n > 0 ? round2(n) : null;
  }

  // ---------- Calculations ----------
  function txInCycle(c) {
    const a = iso(c.start), b = iso(c.end);
    return state.tx.filter(t => t.date >= a && t.date < b);
  }
  function stats(c, asOf) {
    const upTo = iso(asOf);
    const list = txInCycle(c).filter(t => t.date <= upTo);
    let spent = 0, income = 0, outside = 0;
    for (const t of list) {
      if (t.type === 'income') income += t.amount;
      else if (t.counts) spent += t.amount;
      else outside += t.amount;
    }
    const budget = state.budget + income;
    const remaining = budget - spent;
    const dayIndex = Math.min(c.totalDays, Math.max(1, daysBetween(c.start, asOf) + 1));
    const elapsed = dayIndex / c.totalDays;
    const daysLeft = c.totalDays - dayIndex + 1;
    const usedPct = budget > 0 ? spent / budget : 0;
    const expected = budget * elapsed;
    return {
      list, spent: round2(spent), income: round2(income), outside: round2(outside),
      budget: round2(budget), remaining: round2(remaining),
      elapsed, usedPct, daysLeft, dayIndex,
      diff: round2(spent - expected),
      safePerDay: Math.max(0, remaining) / daysLeft
    };
  }

  // ---------- Elements ----------
  const $ = id => document.getElementById(id);
  const els = {
    amount: $('amount'), category: $('category'), counts: $('counts'), countsField: $('counts-field'),
    addBtn: $('add-btn'), form: $('add-form')
  };

  // ---------- Navigation ----------
  document.querySelectorAll('.tab').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.dataset.view));
  });
  function showView(name) {
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.view === name));
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'view-' + name));
    if (name === 'spending') { viewCycleStart = cycleFor(today()).key; renderSpending(); }
    if (name === 'settings') renderSettings();
    if (name === 'home') renderHome();
    window.scrollTo(0, 0);
  }

  // ---------- Add form ----------
  function fillCategories() {
    const cats = mode === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
    els.category.innerHTML = cats.map(c => `<option>${c}</option>`).join('');
    els.countsField.style.display = mode === 'expense' ? '' : 'none';
    $('fields').classList.toggle('single', mode !== 'expense');
    els.counts.value = 'yes';
    els.addBtn.textContent = mode === 'expense' ? 'Add spend' : 'Add income';
  }
  document.querySelectorAll('.seg').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.type;
    document.querySelectorAll('.seg').forEach(x => x.classList.toggle('active', x === b));
    fillCategories();
  }));
  els.category.addEventListener('change', () => {
    if (mode === 'expense') els.counts.value = OUTSIDE_BY_DEFAULT.includes(els.category.value) ? 'no' : 'yes';
  });
  els.amount.addEventListener('input', () => {
    // keep digits and one dot, max 2dp
    let v = els.amount.value.replace(/[^\d.]/g, '');
    const parts = v.split('.');
    if (parts.length > 2) v = parts[0] + '.' + parts.slice(1).join('');
    const [w, d] = v.split('.');
    if (d !== undefined) v = w + '.' + d.slice(0, 2);
    els.amount.value = v;
  });
  els.form.addEventListener('submit', e => {
    e.preventDefault();
    const amount = parseAmount(els.amount.value);
    if (!amount) { els.amount.focus(); shake(els.amount.parentElement); return; }
    const t = {
      id: uid(),
      date: iso(today()),
      type: mode,
      category: els.category.value,
      amount,
      counts: mode === 'income' ? true : els.counts.value === 'yes',
      note: ''
    };
    state.tx.push(t);
    save();
    lastAddedId = t.id;
    els.amount.value = '';
    els.amount.blur();
    if (mode === 'expense') { els.category.selectedIndex = 0; els.counts.value = 'yes'; }
    renderHome();
    toast(`${mode === 'income' ? 'Added' : 'Spent'} ${fmt(amount)} · ${t.category}`, 'Undo', () => {
      state.tx = state.tx.filter(x => x.id !== lastAddedId);
      save(); renderHome(); toast('Removed');
    });
  });
  function shake(el) {
    el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 220 });
  }

  // ---------- Render: Home ----------
  function renderHome() {
    const now = today();
    const c = cycleFor(now);
    const s = stats(c, now);
    $('home-cycle').textContent = `${c.range} · Day ${s.dayIndex} of ${c.totalDays}`;
    $('home-title').textContent = c.name.split(' ')[0];
    const rem = $('home-remaining');
    rem.textContent = fmt(s.remaining);
    rem.classList.toggle('negative', s.remaining < 0);
    $('home-budget-line').textContent = `${fmt(s.spent)} spent of ${fmt(s.budget)}` +
      (s.income > 0 ? ` (incl. ${fmt(s.income)} added)` : '');

    const over = s.diff > 0;
    const fresh = s.spent === 0;
    const pill = $('home-status');
    pill.className = 'pill ' + (over ? 'bad' : 'good');
    pill.textContent = over ? 'Overspending' : 'On track';

    const mPct = Math.round(s.elapsed * 100), bPct = Math.round(s.usedPct * 100);
    $('home-month-pct').textContent = mPct + '%';
    $('home-budget-pct').textContent = bPct + '%';
    $('home-month-bar').style.left = Math.min(100, s.elapsed * 100) + '%';
    const bb = $('home-budget-bar');
    bb.style.width = Math.min(100, s.usedPct * 100) + '%';
    bb.classList.toggle('over', over);
    $('home-key').classList.toggle('over', over);
    $('home-safe-day').textContent = fmt(s.safePerDay).replace(/\.00$/, '');
    const days = `${s.daysLeft} ${s.daysLeft === 1 ? 'day' : 'days'} to payday`;
    $('home-pace').innerHTML = fresh
      ? `Nothing spent yet · ${days}`
      : over
        ? `<strong>${fmt(s.diff)} over</strong> budget pace · ${days}`
        : `<strong>${fmt(-s.diff)} under</strong> budget pace · ${days}`;
  }

  // ---------- Render: Spending ----------
  function earliestCycleKey() {
    if (!state.tx.length) return cycleFor(today()).key;
    const min = state.tx.reduce((m, t) => t.date < m ? t.date : m, state.tx[0].date);
    return cycleFor(fromIso(min)).key;
  }
  function renderSpending() {
    const current = cycleFor(today());
    const c = cycleFromKey(viewCycleStart);
    const isCurrent = c.key === current.key;
    const asOf = isCurrent ? today() : new Date(c.end.getTime() - DAY);
    const s = stats(c, asOf);

    $('cycle-title').textContent = c.name;
    $('cycle-range').textContent = c.range + (isCurrent ? ' · now' : '');
    $('prev-cycle').disabled = c.key <= earliestCycleKey();
    $('next-cycle').disabled = isCurrent;

    const leftLabel = isCurrent ? 'Left' : (s.remaining >= 0 ? 'Under' : 'Over');
    const leftClass = s.remaining >= 0 ? (isCurrent ? '' : 'under') : 'over';
    $('cycle-summary').innerHTML = `
      <div><p class="stat-label">Spent</p><p class="stat-value">${fmt(s.spent)}</p></div>
      <div><p class="stat-label">Budget</p><p class="stat-value">${fmt(s.budget)}</p></div>
      <div><p class="stat-label">${leftLabel}</p><p class="stat-value ${leftClass}">${fmt(isCurrent ? s.remaining : Math.abs(s.remaining))}</p></div>`;

    const inBudget = {}, outside = {};
    let incomeCount = 0;
    for (const t of s.list) {
      if (t.type === 'income') { incomeCount++; continue; }
      const bucket = t.counts ? inBudget : outside;
      bucket[t.category] = bucket[t.category] || { total: 0, n: 0 };
      bucket[t.category].total += t.amount;
      bucket[t.category].n++;
    }
    const rows = (obj, outsideFlag) => {
      const entries = Object.entries(obj).sort((a, b) => b[1].total - a[1].total);
      const max = entries.length ? entries[0][1].total : 1;
      return entries.map(([name, v]) => `
        <button class="row" data-cat="${esc(name)}" data-outside="${outsideFlag ? 1 : 0}">
          <div class="icon">${iconFor(name)}</div>
          <div class="row-main">
            <div class="row-name">${esc(name)}</div>
            <div class="row-meta">${v.n} ${v.n === 1 ? 'entry' : 'entries'}${outsideFlag ? '' : ' · ' + Math.round(v.total / (s.spent || 1) * 100) + '%'}</div>
            ${outsideFlag ? '' : `<div class="row-bar"><div style="width:${(v.total / max * 100).toFixed(1)}%"></div></div>`}
          </div>
          <span class="row-amount">${fmt(v.total)}</span>${CHEV}
        </button>`).join('');
    };

    let html = '';
    if (!s.list.length) {
      html = `<div class="tile empty">Nothing logged this month yet.</div>`;
    } else {
      if (Object.keys(inBudget).length) html += `<p class="section-label">Categories</p><div class="tile list">${rows(inBudget, false)}</div>`;
      if (Object.keys(outside).length) html += `<p class="section-label">Outside budget · ${fmt(s.outside)}</p><div class="tile list">${rows(outside, true)}</div>`;
      if (incomeCount) html += `<p class="section-label">Added to budget</p><div class="tile list">
        <button class="row" data-income="1">
          <div class="icon income">${iconFor('', 'income')}</div>
          <div class="row-main"><div class="row-name">Income</div><div class="row-meta">${incomeCount} ${incomeCount === 1 ? 'entry' : 'entries'}</div></div>
          <span class="row-amount plus">+${fmt(s.income)}</span>${CHEV}
        </button></div>`;
    }
    const lists = $('cycle-lists');
    lists.innerHTML = html;
    lists.querySelectorAll('.row').forEach(r => r.addEventListener('click', () => {
      if (r.dataset.income) openSheet(c, { income: true });
      else openSheet(c, { category: r.dataset.cat, outside: r.dataset.outside === '1' });
    }));
  }
  $('prev-cycle').addEventListener('click', () => { viewCycleStart = prevCycle(cycleFromKey(viewCycleStart)).key; renderSpending(); });
  $('next-cycle').addEventListener('click', () => { viewCycleStart = nextCycle(cycleFromKey(viewCycleStart)).key; renderSpending(); });

  // ---------- Sheet ----------
  let sheetCtx = null;
  const sheetEl = $('sheet'), backdropEl = $('sheet-backdrop'), sheetBody = $('sheet-body');
  function openSheet(c, opts) {
    sheetCtx = { cycleKey: c.key, ...opts };
    renderSheet();
    sheetBody.scrollTop = 0;
    document.documentElement.classList.add('locked');
    document.body.classList.add('sheet-open');
  }
  function closeSheet() {
    if (!document.body.classList.contains('sheet-open')) return;
    sheetEl.style.transition = '';
    backdropEl.style.transition = '';
    sheetEl.style.transform = '';
    backdropEl.style.opacity = '';
    document.body.classList.remove('sheet-open');
    document.documentElement.classList.remove('locked');
    sheetCtx = null;
  }
  backdropEl.addEventListener('click', closeSheet);
  $('sheet-close').addEventListener('click', closeSheet);

  // Swipe down to dismiss
  (() => {
    let startY = 0, lastY = 0, lastT = 0, velocity = 0, dy = 0, tracking = false, dragging = false, fromHandle = false;
    sheetEl.addEventListener('touchstart', e => {
      if (e.touches.length !== 1 || e.target.closest('button')) { tracking = false; return; }
      fromHandle = !!e.target.closest('#sheet-drag');
      tracking = fromHandle || sheetBody.scrollTop <= 0;
      dragging = false; dy = 0; velocity = 0;
      startY = lastY = e.touches[0].clientY; lastT = performance.now();
    }, { passive: true });
    sheetEl.addEventListener('touchmove', e => {
      if (!tracking) return;
      const y = e.touches[0].clientY;
      const d = y - startY;
      if (!dragging) {
        if (d < 4) { if (d < -4 && !fromHandle) tracking = false; return; }
        if (!fromHandle && sheetBody.scrollTop > 0) { tracking = false; return; }
        dragging = true;
        sheetEl.style.transition = 'none';
        backdropEl.style.transition = 'none';
      }
      e.preventDefault();
      const now = performance.now();
      velocity = (y - lastY) / Math.max(1, now - lastT);
      lastY = y; lastT = now;
      dy = Math.max(0, d);
      sheetEl.style.transform = `translateY(${dy}px)`;
      backdropEl.style.opacity = String(Math.max(0, 1 - dy / (sheetEl.offsetHeight || 400)));
    }, { passive: false });
    const end = () => {
      if (!dragging) { tracking = false; return; }
      dragging = tracking = false;
      sheetEl.style.transition = '';
      backdropEl.style.transition = '';
      if (dy > Math.min(140, sheetEl.offsetHeight * 0.28) || velocity > 0.55) {
        sheetEl.style.transform = 'translateY(105%)';
        backdropEl.style.opacity = '0';
        document.body.classList.remove('sheet-open');
        document.documentElement.classList.remove('locked');
        sheetCtx = null;
        setTimeout(() => { sheetEl.style.transform = ''; backdropEl.style.opacity = ''; }, 360);
      } else {
        sheetEl.style.transform = '';
        backdropEl.style.opacity = '';
      }
    };
    sheetEl.addEventListener('touchend', end);
    sheetEl.addEventListener('touchcancel', end);
  })();

  function renderSheet() {
    if (!sheetCtx) return;
    const c = cycleFromKey(sheetCtx.cycleKey);
    const items = txInCycle(c).filter(t => sheetCtx.income
      ? t.type === 'income'
      : t.type === 'expense' && t.category === sheetCtx.category && (!t.counts) === sheetCtx.outside
    ).sort((a, b) => b.date.localeCompare(a.date) || 0);
    if (!items.length) { closeSheet(); renderSpending(); return; }
    const total = items.reduce((sum, t) => sum + t.amount, 0);
    $('sheet-title').textContent = sheetCtx.income ? 'Income' : sheetCtx.category;
    const si = $('sheet-icon');
    si.className = 'icon' + (sheetCtx.income ? ' income' : '');
    si.innerHTML = iconFor(sheetCtx.category, sheetCtx.income ? 'income' : 'expense');
    $('sheet-sub').textContent = `${c.name}${sheetCtx.outside ? ' · outside budget' : ''}`;
    $('sheet-body').innerHTML = items.map(t => {
      const d = fromIso(t.date);
      const name = t.note || (sheetCtx.income ? t.category : t.category);
      const sub = `${DAYS[d.getDay()]} ${short(d)}${sheetCtx.income && t.note && t.note !== t.category ? ' · ' + esc(t.category) : ''}`;
      return `<div class="entry">
        <div class="entry-main">
          <div class="entry-name">${esc(name)}</div>
          <div class="entry-date">${sub}</div>
        </div>
        <span class="entry-amount ${t.type === 'income' ? 'plus' : ''}">${t.type === 'income' ? '+' : ''}${fmt(t.amount)}</span>
        <button class="del" data-id="${t.id}" aria-label="Delete">${TRASH}</button>
      </div>`;
    }).join('') + `<div class="sheet-total"><span>Total</span><span>${fmt(total)}</span></div>`;
    $('sheet-body').querySelectorAll('.del').forEach(b => b.addEventListener('click', () => {
      const t = state.tx.find(x => x.id === b.dataset.id);
      if (!t) return;
      if (!confirm(`Delete ${fmt(t.amount)} ${t.note ? '(' + t.note + ')' : t.category}?`)) return;
      state.tx = state.tx.filter(x => x.id !== t.id);
      save();
      renderSheet(); renderSpending(); renderHome();
    }));
  }

  // ---------- Settings ----------
  function renderSettings() {
    $('budget-input').value = state.budget.toFixed(2);
    const c = cycleFor(today());
    $('payday-note').textContent = `Your budget resets on the last working day of each month, skipping weekends and UK bank holidays. This month runs ${c.range}; next payday is ${DAYS[c.end.getDay()]} ${short(c.end)}.`;
    if ('caches' in window) {
      caches.keys().then(keys => {
        const k = keys.find(x => x.startsWith('spend-'));
        $('version').textContent = k ? 'Version ' + k.replace('spend-', '') + ' · works offline' : '';
      });
    }
  }
  $('budget-input').addEventListener('change', e => {
    const n = parseAmount(e.target.value);
    if (n) { state.budget = n; save(); toast('Budget set to ' + fmt(n)); }
    renderSettings(); renderHome();
  });
  $('budget-input').addEventListener('input', e => { e.target.value = e.target.value.replace(/[^\d.]/g, ''); });

  // CSV export
  const csvCell = v => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  $('export-btn').addEventListener('click', async () => {
    if (!state.tx.length) { toast('Nothing to export yet'); return; }
    const header = ['date', 'type', 'category', 'amount', 'counts_toward_budget', 'description'];
    const rows = [...state.tx].sort((a, b) => a.date.localeCompare(b.date)).map(t => [
      t.date, t.type === 'income' ? 'Income' : 'Expense', t.category, t.amount.toFixed(2), t.counts ? 'Yes' : 'No', t.note || ''
    ].map(csvCell).join(','));
    const csv = header.join(',') + '\n' + rows.join('\n') + '\n';
    const name = `spending-${iso(today())}.csv`;
    const file = new File([csv], name, { type: 'text/csv' });
    try {
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: name });
        return;
      }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url; a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  });

  // CSV import
  function parseCSV(text) {
    const rows = []; let row = [], cell = '', q = false;
    text = text.replace(/^﻿/, '');
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) {
        if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += ch;
      } else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') {
        if (ch === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); rows.push(row); row = []; cell = '';
      } else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim() !== ''));
  }
  function normDate(s) {
    s = s.trim();
    let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
    m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (m) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
    return null;
  }
  const sig = t => [t.date, t.type, t.category, t.amount.toFixed(2), t.counts ? 1 : 0, (t.note || '').toLowerCase()].join('|');

  $('import-input').addEventListener('change', async e => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    const existing = {};
    state.tx.forEach(t => { const k = sig(t); existing[k] = (existing[k] || 0) + 1; });
    let added = 0, dupes = 0, bad = 0;
    for (const f of files) {
      const rows = parseCSV(await f.text());
      if (!rows.length) continue;
      const head = rows[0].map(h => h.trim().toLowerCase());
      const col = name => head.findIndex(h => h.startsWith(name));
      const ix = { date: col('date'), type: col('type'), cat: col('category'), amt: col('amount'), counts: col('counts'), desc: col('desc') };
      if (ix.date < 0 || ix.amt < 0 || ix.cat < 0) { bad += rows.length; continue; }
      for (const r of rows.slice(1)) {
        const date = normDate(r[ix.date] || '');
        const amount = parseAmount(r[ix.amt] || '');
        const category = (r[ix.cat] || '').trim();
        if (!date || !amount || !category) { bad++; continue; }
        const type = ix.type >= 0 && /^inc/i.test((r[ix.type] || '').trim()) ? 'income' : 'expense';
        const countsRaw = ix.counts >= 0 ? (r[ix.counts] || '').trim() : 'yes';
        const t = {
          id: uid(), date, type, category, amount,
          counts: type === 'income' ? true : !/^(no|n|false|0)$/i.test(countsRaw),
          note: ix.desc >= 0 ? (r[ix.desc] || '').trim() : ''
        };
        const k = sig(t);
        if (existing[k] > 0) { existing[k]--; dupes++; continue; }
        state.tx.push(t); added++;
      }
    }
    save();
    renderHome(); renderSettings();
    toast(`Imported ${added} ${added === 1 ? 'entry' : 'entries'}` + (dupes ? ` · ${dupes} already there` : '') + (bad ? ` · ${bad} skipped` : ''));
  });

  $('clear-btn').addEventListener('click', () => {
    if (!state.tx.length) { toast('Nothing to delete'); return; }
    if (!confirm('Delete every entry? Export a CSV first if you want a copy.')) return;
    state.tx = []; save(); renderHome(); toast('All entries deleted');
  });

  // ---------- Toast ----------
  let toastTimer;
  function toast(text, actionLabel, action) {
    const t = $('toast'), btn = $('toast-action');
    $('toast-text').textContent = text;
    btn.textContent = actionLabel || '';
    btn.onclick = () => { t.classList.remove('show'); action && action(); };
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), actionLabel ? 4500 : 2600);
  }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- No zoom ----------
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(ev => document.addEventListener(ev, e => e.preventDefault(), { passive: false }));
  let lastTouch = 0;
  document.addEventListener('touchend', e => {
    const now = Date.now();
    if (now - lastTouch < 300 && !e.target.closest('input, select')) e.preventDefault();
    lastTouch = now;
  }, { passive: false });

  // ---------- Refresh when reopened ----------
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      state = load();
      renderHome();
      if ($('view-spending').classList.contains('active')) renderSpending();
      if (swReg) swReg.update().catch(() => {});
    }
  });

  // ---------- Service worker ----------
  let swReg = null;
  if ('serviceWorker' in navigator) {
    const hadController = !!navigator.serviceWorker.controller;
    let reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!hadController || reloaded) return;
      reloaded = true;
      location.reload();
    });
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then(r => { swReg = r; r.update().catch(() => {}); })
        .catch(() => {});
    });
  }

  // ---------- Start ----------
  fillCategories();
  renderHome();
})();
