(() => {
  'use strict';

  const STORAGE_KEY = 'meu-cantinho-v1';
  const DAY_NAMES = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  const DAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  const QUOTES = [
    'Um passo de cada vez já é progresso.',
    'Você não precisa dar conta de tudo hoje.',
    'Cuidar de você também é produtividade.',
    'O básico bem feito já é muita coisa.',
    'Seja gentil com você no caminho.',
    'Pequenas rotinas constroem dias leves.',
    'Descansar também faz parte do plano.'
  ];

  const DEFAULT_CARE = [
    { id: uid(), icon: '💧', text: 'Beber água', done: false },
    { id: uid(), icon: '🧴', text: 'Skincare', done: false },
    { id: uid(), icon: '💊', text: 'Vitaminas / remédios', done: false },
    { id: uid(), icon: '🥗', text: 'Comer bem', done: false },
    { id: uid(), icon: '🏃', text: 'Mexer o corpo', done: false },
    { id: uid(), icon: '🌙', text: 'Dormir bem', done: false },
    { id: uid(), icon: '🧘', text: 'Um momento pra mim', done: false }
  ];

  const DEFAULT_CATS = [
    { id: uid(), icon: '🍽️', text: 'Colocar ração', done: false },
    { id: uid(), icon: '💧', text: 'Trocar a água', done: false },
    { id: uid(), icon: '🧼', text: 'Limpar a caixinha de areia', done: false },
    { id: uid(), icon: '🧸', text: 'Brincar / carinho', done: false },
    { id: uid(), icon: '💊', text: 'Remédio / antipulgas (se tiver)', done: false }
  ];

  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function weekStartKey() {
    const d = new Date();
    const day = d.getDay();
    const diff = (day === 0 ? -6 : 1) - day; // Monday start
    d.setDate(d.getDate() + diff);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  }
  function dateForWeekIndex(idx) { // 0=Seg ... 6=Dom
    const [y,m,dd] = weekStartKey().split('-').map(Number);
    const d = new Date(y, m-1, dd + idx);
    return d;
  }
  function esc(s) { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch { return null; }
  }
  function save() { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }

  function freshState() {
    return {
      version: 2,
      today: { date: todayKey(), items: [
        { id: uid(), text: 'Definir minhas 3 prioridades', done: false },
        { id: uid(), text: 'Beber água ao longo do dia', done: false }
      ]},
      water: { date: todayKey(), cups: 0 },
      week: { start: weekStartKey(), selected: (new Date().getDay() === 0 ? 6 : new Date().getDay() - 1), days: Array.from({length:7}, () => []) },
      care: { date: todayKey(), items: DEFAULT_CARE.map(x => ({...x, id: uid()})), cycles: 0, lastCycleDate: null },
      cats: { date: todayKey(), items: DEFAULT_CATS.map(x => ({...x, id: uid()})), photos: [] },
      notes: '',
      energy: { date: todayKey(), level: 'media' },
      ui: { showAllTasks: false, lastVisit: todayKey() }
    };
  }

  let state = load() || freshState();
  migrate();

  function migrate() {
    // reset daily items if day changed
    if (state.today.date !== todayKey()) {
      state.today = { date: todayKey(), items: state.today.items.map(i => ({...i, done: false})) };
    }
    if (state.water.date !== todayKey()) {
      state.water = { date: todayKey(), cups: 0 };
    }
    if (state.care.date !== todayKey()) {
      state.care.date = todayKey();
      state.care.items = state.care.items.map(i => ({...i, done: false}));
    }
    if (!state.cats) {
      state.cats = { date: todayKey(), items: DEFAULT_CATS.map(x => ({...x, id: uid()})), photos: [] };
    }
    if (state.cats.date !== todayKey()) {
      state.cats.date = todayKey();
      state.cats.items = (state.cats.items || []).map(i => ({...i, done: false}));
    }
    // reset week if new week
    const ws = weekStartKey();
    if (state.week.start !== ws) {
      state.week.start = ws;
      state.week.days = Array.from({length:7}, () => []);
      state.week.selected = (new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
    }
    // ensure structure
    if (!Array.isArray(state.today.items)) state.today.items = [];
    if (!Array.isArray(state.week.days) || state.week.days.length !== 7) state.week.days = Array.from({length:7},()=>[]);
    if (!Array.isArray(state.care.items)) state.care.items = DEFAULT_CARE.map(x => ({...x, id: uid()}));
    if (typeof state.care.cycles !== 'number') state.care.cycles = 0;
    if (typeof state.notes !== 'string') state.notes = '';
    if (!Array.isArray(state.cats.items)) state.cats.items = DEFAULT_CATS.map(x => ({...x, id: uid()}));
    if (!Array.isArray(state.cats.photos)) state.cats.photos = [];
    if (!state.energy || state.energy.date !== todayKey()) state.energy = { date: todayKey(), level: (state.energy && state.energy.level) || 'media' };
    if (!['baixa','media','alta'].includes(state.energy.level)) state.energy.level = 'media';
    if (!state.ui) state.ui = { showAllTasks: false, lastVisit: todayKey() };
    if (typeof state.ui.showAllTasks !== 'boolean') state.ui.showAllTasks = false;
    save();
  }

  // --- Tabs ---
  const tabs = Array.from(document.querySelectorAll('.tab'));
  const panels = Array.from(document.querySelectorAll('.panel'));
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      tabs.forEach(t => { t.classList.toggle('active', t.dataset.tab === target); t.setAttribute('aria-selected', t.dataset.tab === target ? 'true' : 'false'); });
      panels.forEach(p => p.classList.toggle('active', p.id === 'panel-' + target));
    });
  });

  // --- Greeting ---
  function renderGreeting() {
    const now = new Date();
    const h = now.getHours();
    const label = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
    document.getElementById('greetingLabel').textContent = label;
    const fmt = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    document.getElementById('greetingDate').textContent = fmt.charAt(0).toUpperCase() + fmt.slice(1);
    const dayOfYear = Math.floor((now - new Date(now.getFullYear(),0,0)) / 86400000);
    document.getElementById('greetingQuote').textContent = '“' + QUOTES[dayOfYear % QUOTES.length] + '”';
  }

  function energyLimit() {
    return state.energy.level === 'baixa' ? 2 : state.energy.level === 'alta' ? 5 : 3;
  }
  function energyName() {
    return state.energy.level === 'baixa' ? 'leve' : state.energy.level === 'alta' ? 'com energia' : 'ok';
  }

  // --- Progress ring (today) ---
  function renderRing() {
    const total = state.today.items.length;
    const done = state.today.items.filter(i => i.done).length;
    const pct = total === 0 ? 0 : Math.round((done/total)*100);
    const circ = 113.1;
    document.getElementById('ringFill').style.strokeDashoffset = circ - (pct/100)*circ;
    document.getElementById('ringText').textContent = pct + '%';
    document.getElementById('todoCount').textContent = `${done}/${total}`;
  }

  function renderEnergy() {
    const level = state.energy.level;
    document.querySelectorAll('.energy-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.energy === level);
    });
    document.getElementById('energyLabel').textContent = energyName();
    const hint = document.getElementById('energyHint');
    const total = state.today.items.length;
    const limit = energyLimit();
    if (total > limit && !state.ui.showAllTasks) {
      hint.textContent = `Mostrando ${limit} de ${total} coisinhas — no ritmo de um dia ${energyName()}.`;
    } else if (level === 'baixa') {
      hint.textContent = 'Dia leve: foque só no que importa agora. O resto pode esperar.';
    } else {
      hint.textContent = '';
    }
  }

  function renderFocus() {
    const next = state.today.items.find(i => !i.done);
    const el = document.getElementById('focusTask');
    const status = document.getElementById('focusStatus');
    if (!next) {
      el.textContent = state.today.items.length ? 'Você já cuidou do que importava hoje. Orgulho de você. 💗' : 'Escolha uma coisinha lá embaixo ou despeje o que está na sua cabeça.';
      status.textContent = state.today.items.length ? 'feito por hoje' : 'sem pressa';
    } else {
      el.textContent = next.text;
      status.textContent = 'uma coisa de cada vez';
    }
  }

  // --- Today todos ---
  const todoList = document.getElementById('todoList');
  function renderTodos() {
    const items = state.today.items;
    const limit = energyLimit();
    const visible = (!state.ui.showAllTasks && items.length > limit) ? items.slice(0, limit) : items;
    if (items.length === 0) {
      todoList.innerHTML = '<li class="empty-state">Nenhuma coisinha por aqui. Comece leve ✨</li>';
    } else {
      todoList.innerHTML = visible.map(item => `
        <li class="todo-item ${item.done ? 'done' : ''}" data-id="${item.id}">
          <button class="check-btn" data-action="toggle" aria-label="${item.done ? 'Desmarcar' : 'Concluir'}">${item.done ? '✓' : ''}</button>
          <span class="todo-text">${esc(item.text)}</span>
          <button class="del-btn" data-action="delete" aria-label="Remover">×</button>
        </li>`).join('');
    }
    const moreWrap = document.getElementById('moreTasksWrap');
    const moreBtn = document.getElementById('moreTasksBtn');
    if (items.length > limit) {
      moreWrap.hidden = false;
      moreBtn.textContent = state.ui.showAllTasks ? 'Mostrar menos' : `Ver mais ${items.length - limit} coisinha${(items.length - limit) === 1 ? '' : 's'}`;
    } else {
      moreWrap.hidden = true;
    }
    renderRing();
    renderEnergy();
    renderFocus();
  }
  todoList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const li = btn.closest('.todo-item');
    const id = li.dataset.id;
    const item = state.today.items.find(i => i.id === id);
    if (!item) return;
    if (btn.dataset.action === 'toggle') item.done = !item.done;
    if (btn.dataset.action === 'delete') state.today.items = state.today.items.filter(i => i.id !== id);
    save(); renderTodos();
  });
  document.getElementById('todoForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('todoInput');
    const text = input.value.trim();
    if (!text) return;
    state.today.items.push({ id: uid(), text, done: false });
    input.value = ''; save(); renderTodos();
  });

  document.getElementById('moreTasksBtn').addEventListener('click', () => {
    state.ui.showAllTasks = !state.ui.showAllTasks;
    save(); renderTodos();
  });

  // --- Energy ---
  document.getElementById('energyRow').addEventListener('click', (e) => {
    const btn = e.target.closest('.energy-btn');
    if (!btn) return;
    state.energy.level = btn.dataset.energy;
    state.energy.date = todayKey();
    state.ui.showAllTasks = false;
    save(); renderTodos();
  });

  // --- Brain dump ---
  document.getElementById('dumpBtn').addEventListener('click', () => {
    const area = document.getElementById('dumpArea');
    const lines = area.value.split(/\n+/).map(l => l.replace(/^[\s\-\*•\d.\)]+/, '').trim()).filter(Boolean);
    if (!lines.length) return;
    lines.forEach(text => { state.today.items.push({ id: uid(), text: text.slice(0, 80), done: false }); });
    area.value = '';
    state.ui.showAllTasks = false;
    save(); renderTodos();
    document.getElementById('focusCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  document.getElementById('dumpClearBtn').addEventListener('click', () => {
    document.getElementById('dumpArea').value = '';
  });

  // --- Gentle timer ---
  const TIMER_CIRC = 113.1;
  let timerTotal = 10 * 60;
  let timerRemaining = timerTotal;
  let timerRunning = false;
  let timerEndAt = null;
  let timerInterval = null;

  function fmtTime(s) {
    s = Math.max(0, Math.round(s));
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return String(m).padStart(2,'0') + ':' + String(sec).padStart(2,'0');
  }
  function renderTimer() {
    const pct = timerTotal > 0 ? (timerRemaining / timerTotal) : 0;
    document.getElementById('timerFill').style.strokeDashoffset = TIMER_CIRC - (pct * TIMER_CIRC);
    document.getElementById('timerText').textContent = fmtTime(timerRemaining);
    const btn = document.getElementById('timerToggle');
    btn.textContent = timerRunning ? 'Pausar' : (timerRemaining < timerTotal ? 'Continuar' : 'Começar');
    document.getElementById('focusStatus').textContent = timerRunning ? 'no seu ritmo' : (timerRemaining === 0 ? 'pausa merecida' : 'sem pressa');
  }
  function stopTimerTick() { if (timerInterval) { clearInterval(timerInterval); timerInterval = null; } }
  function tickTimer() {
    if (!timerRunning || !timerEndAt) return;
    timerRemaining = Math.max(0, (timerEndAt - Date.now()) / 1000);
    if (timerRemaining <= 0) {
      timerRemaining = 0;
      timerRunning = false;
      timerEndAt = null;
      stopTimerTick();
      const st = document.getElementById('focusStatus');
      st.textContent = 'tempo concluído, com carinho';
      try { if (navigator.vibrate) navigator.vibrate([80,60,80]); } catch(e) {}
    }
    renderTimer();
  }
  function startTimer() {
    if (timerRemaining <= 0) timerRemaining = timerTotal;
    timerEndAt = Date.now() + timerRemaining * 1000;
    timerRunning = true;
    stopTimerTick();
    timerInterval = setInterval(tickTimer, 250);
    renderTimer();
  }
  function pauseTimer() {
    if (!timerRunning) return;
    tickTimer();
    timerRunning = false;
    timerEndAt = null;
    stopTimerTick();
    renderTimer();
  }
  function resetTimer() {
    timerRunning = false;
    timerEndAt = null;
    stopTimerTick();
    timerRemaining = timerTotal;
    renderTimer();
  }
  document.getElementById('timerToggle').addEventListener('click', () => {
    if (timerRunning) pauseTimer(); else startTimer();
  });
  document.getElementById('timerReset').addEventListener('click', resetTimer);
  document.getElementById('timerPresets').addEventListener('click', (e) => {
    const btn = e.target.closest('.chip-btn[data-min]');
    if (!btn) return;
    const min = Number(btn.dataset.min);
    timerTotal = min * 60;
    timerRemaining = timerTotal;
    timerRunning = false;
    timerEndAt = null;
    stopTimerTick();
    document.querySelectorAll('#timerPresets .chip-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderTimer();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && timerRunning) tickTimer(); });

  // --- Water ---
  const WATER_GOAL = 8;
  function renderWater() {
    const cups = Math.max(0, Math.min(12, state.water.cups || 0));
    const wrap = document.getElementById('waterCups');
    wrap.innerHTML = Array.from({length: WATER_GOAL}, (_, i) => {
      const filled = i < cups;
      return `<button type="button" class="cup ${filled ? 'filled' : ''}" data-cup="${i}" aria-label="Copo ${i+1} ${filled ? 'cheio' : 'vazio'}" aria-pressed="${filled}"><span>💧</span></button>`;
    }).join('');
    document.getElementById('waterCount').textContent = `${cups} copo${cups === 1 ? '' : 's'}`;
  }
  document.getElementById('waterCups').addEventListener('click', (e) => {
    const cup = e.target.closest('.cup');
    if (!cup) return;
    const idx = Number(cup.dataset.cup);
    // toggle: if clicking the last filled, unfill it; else fill up to idx
    if (idx === state.water.cups - 1) state.water.cups = idx;
    else state.water.cups = idx + 1;
    save(); renderWater();
  });

  // --- Week ---
  const weekGrid = document.getElementById('weekGrid');
  const dayList = document.getElementById('dayList');
  function renderWeek() {
    const todayIdx = (new Date().getDay() === 0 ? 6 : new Date().getDay() - 1);
    weekGrid.innerHTML = Array.from({length:7}, (_, i) => {
      const d = dateForWeekIndex(i);
      const items = state.week.days[i] || [];
      const total = items.length;
      const done = items.filter(x=>x.done).length;
      const allDone = total > 0 && done === total;
      const has = total > 0;
      const selected = state.week.selected === i;
      const isToday = i === todayIdx && state.week.start === weekStartKey();
      return `<button type="button" class="day-chip ${selected?'selected':''} ${isToday?'today':''} ${has?'has-items':''} ${allDone?'all-done':''}" data-day="${i}" aria-pressed="${selected}" aria-label="${DAY_NAMES[(i+1)%7]}">
        <span class="day-name">${DAY_SHORT[(i+1)%7]}</span>
        <span class="day-num">${d.getDate()}</span>
        <span class="day-dot"></span>
      </button>`;
    }).join('');
    renderDayEditor();
  }
  function renderDayEditor() {
    const i = state.week.selected;
    const d = dateForWeekIndex(i);
    const name = DAY_NAMES[(i+1)%7];
    document.getElementById('dayEditorTitle').textContent = `${name}, ${d.getDate()}/${String(d.getMonth()+1).padStart(2,'0')}`;
    const items = state.week.days[i] || [];
    const done = items.filter(x=>x.done).length;
    document.getElementById('dayCount').textContent = `${done}/${items.length}`;
    if (items.length === 0) {
      dayList.innerHTML = '<li class="empty-state">Nada planejado para este dia.</li>';
    } else {
      dayList.innerHTML = items.map(item => `
        <li class="todo-item ${item.done ? 'done' : ''}" data-id="${item.id}">
          <button class="check-btn" data-action="toggle" aria-label="${item.done ? 'Desmarcar' : 'Concluir'}">${item.done ? '✓' : ''}</button>
          <span class="todo-text">${esc(item.text)}</span>
          <button class="del-btn" data-action="delete" aria-label="Remover">×</button>
        </li>`).join('');
    }
  }
  weekGrid.addEventListener('click', (e) => {
    const chip = e.target.closest('.day-chip');
    if (!chip) return;
    state.week.selected = Number(chip.dataset.day);
    save(); renderWeek();
  });
  dayList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const li = btn.closest('.todo-item');
    const id = li.dataset.id;
    const items = state.week.days[state.week.selected];
    const item = items.find(i => i.id === id);
    if (!item) return;
    if (btn.dataset.action === 'toggle') item.done = !item.done;
    if (btn.dataset.action === 'delete') state.week.days[state.week.selected] = items.filter(i => i.id !== id);
    save(); renderWeek();
  });
  document.getElementById('dayForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('dayInput');
    const text = input.value.trim();
    if (!text) return;
    state.week.days[state.week.selected].push({ id: uid(), text, done: false });
    input.value = ''; save(); renderWeek();
  });
  document.getElementById('clearWeekBtn').addEventListener('click', () => {
    if (!confirm('Limpar o planejamento desta semana?')) return;
    state.week.days = Array.from({length:7}, () => []);
    save(); renderWeek();
  });

  // --- Care ---
  const careList = document.getElementById('careList');
  function renderCare() {
    const items = state.care.items;
    const total = items.length;
    const done = items.filter(i=>i.done).length;
    const pct = total === 0 ? 0 : Math.round((done/total)*100);
    document.getElementById('careCount').textContent = `${done}/${total}`;
    document.getElementById('careFill').style.width = pct + '%';
    document.getElementById('carePercent').textContent = pct + '%';
    document.getElementById('cycleBadge').textContent = `${state.care.cycles} ciclo${state.care.cycles === 1 ? '' : 's'}`;

    if (items.length === 0) {
      careList.innerHTML = '<li class="empty-state">Adicione um cuidado que faz bem pra você.</li>';
    } else {
      careList.innerHTML = items.map(item => `
        <li class="care-item ${item.done ? 'done' : ''}" data-id="${item.id}">
          <button class="check-btn" data-action="toggle" aria-label="${item.done ? 'Desmarcar' : 'Concluir'}">${item.done ? '✓' : ''}</button>
          <span class="care-icon" aria-hidden="true">${esc(item.icon || '🌸')}</span>
          <span class="todo-text">${esc(item.text)}</span>
          <button class="del-btn" data-action="delete" aria-label="Remover">×</button>
        </li>`).join('');
    }
    renderCycles();
  }
  function renderCycles() {
    const wrap = document.getElementById('cycleHearts');
    const n = state.care.cycles || 0;
    if (n === 0) { wrap.innerHTML = '<span class="cycle-empty">Complete seus cuidados para ganhar um coração.</span>'; return; }
    const show = Math.min(n, 30);
    let html = Array.from({length: show}, () => '<span class="cycle-heart">♥</span>').join('');
    if (n > show) html += `<span class="muted" style="font-size:13px;margin-left:4px;">+${n-show}</span>`;
    wrap.innerHTML = html;
  }
  function maybeAwardCycle() {
    const items = state.care.items;
    if (items.length === 0) return;
    const allDone = items.every(i => i.done);
    const today = todayKey();
    if (allDone && state.care.lastCycleDate !== today) {
      state.care.cycles = (state.care.cycles || 0) + 1;
      state.care.lastCycleDate = today;
    }
    if (!allDone && state.care.lastCycleDate === today) {
      // if they unchecked today, keep cycle (don't punish)
    }
  }
  careList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const li = btn.closest('[data-id]');
    const id = li.dataset.id;
    const item = state.care.items.find(i => i.id === id);
    if (!item) return;
    if (btn.dataset.action === 'toggle') { item.done = !item.done; maybeAwardCycle(); }
    if (btn.dataset.action === 'delete') state.care.items = state.care.items.filter(i => i.id !== id);
    save(); renderCare();
  });
  document.getElementById('careForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('careInput');
    const text = input.value.trim();
    if (!text) return;
    state.care.items.push({ id: uid(), icon: '🌸', text, done: false });
    input.value = ''; save(); renderCare();
  });
  document.getElementById('resetCareBtn').addEventListener('click', () => {
    state.care.items.forEach(i => i.done = false);
    state.care.lastCycleDate = null;
    save(); renderCare();
  });

  // --- Notes ---
  const notesArea = document.getElementById('notesArea');
  const noteSaved = document.getElementById('noteSaved');
  notesArea.value = state.notes || '';
  let noteTimer = null;
  notesArea.addEventListener('input', () => {
    noteSaved.textContent = 'salvando...';
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      state.notes = notesArea.value;
      save();
      noteSaved.textContent = 'salvo';
    }, 400);
  });

  // --- Cats ---
  const catList = document.getElementById('catList');
  function renderCats() {
    const items = state.cats.items;
    const total = items.length;
    const done = items.filter(i=>i.done).length;
    const pct = total === 0 ? 0 : Math.round((done/total)*100);
    document.getElementById('catCount').textContent = `${done}/${total}`;
    document.getElementById('catFill').style.width = pct + '%';
    document.getElementById('catPercent').textContent = pct + '%';
    if (items.length === 0) {
      catList.innerHTML = '<li class="empty-state">Adicione um cuidado para os gatinhos.</li>';
    } else {
      catList.innerHTML = items.map(item => `
        <li class="care-item ${item.done ? 'done' : ''}" data-id="${item.id}">
          <button class="check-btn" data-action="toggle" aria-label="${item.done ? 'Desmarcar' : 'Concluir'}">${item.done ? '✓' : ''}</button>
          <span class="care-icon" aria-hidden="true">${esc(item.icon || '🐱')}</span>
          <span class="todo-text">${esc(item.text)}</span>
          <button class="del-btn" data-action="delete" aria-label="Remover">×</button>
        </li>`).join('');
    }
  }
  catList.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const li = btn.closest('[data-id]');
    const id = li.dataset.id;
    const item = state.cats.items.find(i => i.id === id);
    if (!item) return;
    if (btn.dataset.action === 'toggle') item.done = !item.done;
    if (btn.dataset.action === 'delete') state.cats.items = state.cats.items.filter(i => i.id !== id);
    save(); renderCats();
  });
  document.getElementById('catForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('catInput');
    const text = input.value.trim();
    if (!text) return;
    state.cats.items.push({ id: uid(), icon: '🐱', text, done: false });
    input.value = ''; save(); renderCats();
  });

  // --- Cat photos ---
  const catPhotos = document.getElementById('catPhotos');
  const catPhotoHint = document.getElementById('catPhotoHint');
  function renderCatPhotos() {
    const photos = state.cats.photos || [];
    if (photos.length === 0) {
      catPhotos.innerHTML = '<div class="photo-empty">Nenhuma foto ainda. Toque em “+ Foto” para guardar um momento fofo 🐾</div>';
      catPhotoHint.textContent = '';
      return;
    }
    catPhotos.innerHTML = photos.map(p => `
      <div class="photo-card" data-pid="${p.id}">
        <img src="${p.data}" alt="Foto de gatinho" loading="lazy" />
        <button class="photo-del" data-action="del-photo" aria-label="Remover foto">×</button>
      </div>`).join('');
    catPhotoHint.textContent = photos.length === 1 ? '1 foto salva neste aparelho.' : photos.length + ' fotos salvas neste aparelho.';
  }
  function readPhotoFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('read'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('img'));
        img.onload = () => {
          const max = 900;
          let w = img.width, h = img.height;
          if (w > max || h > max) {
            if (w > h) { h = Math.round(h * max / w); w = max; }
            else { w = Math.round(w * max / h); h = max; }
          }
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0,0,w,h);
          ctx.drawImage(img, 0, 0, w, h);
          let data = canvas.toDataURL('image/jpeg', 0.82);
          resolve(data);
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }
  document.getElementById('catPhotoInput').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    catPhotoHint.textContent = 'Salvando foto...';
    for (const file of files) {
      try {
        const data = await readPhotoFile(file);
        state.cats.photos.unshift({ id: uid(), data, added: todayKey() });
      } catch (err) {
        console.warn('foto nao carregou', err);
      }
    }
    // keep storage reasonable (max 24 photos)
    if (state.cats.photos.length > 24) state.cats.photos = state.cats.photos.slice(0, 24);
    try { save(); } catch (err) {
      // storage full: drop oldest photos until it fits
      while (state.cats.photos.length > 1) {
        state.cats.photos.pop();
        try { save(); break; } catch(e2) { /* keep trimming */ }
      }
      catPhotoHint.textContent = 'Memória cheia: algumas fotos antigas podem não caber.';
    }
    e.target.value = '';
    renderCatPhotos();
  });
  catPhotos.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-action="del-photo"]');
    if (!btn) return;
    const card = btn.closest('[data-pid]');
    if (!card) return;
    if (!confirm('Remover esta foto?')) return;
    state.cats.photos = state.cats.photos.filter(p => p.id !== card.dataset.pid);
    save(); renderCatPhotos();
  });

  // --- PWA install ---
  let deferredPrompt = null;
  const installBtn = document.getElementById('installBtn');
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });
  installBtn.addEventListener('click', async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    await deferredPrompt.userChoice;
    deferredPrompt = null;
    installBtn.hidden = true;
  });
  window.addEventListener('appinstalled', () => { installBtn.hidden = true; });

  // --- Service worker ---
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./service-worker.js').catch(() => {});
    });
  }

  function renderWelcomeBack() {
    const el = document.getElementById('welcomeBack');
    const last = state.ui.lastVisit;
    const now = todayKey();
    if (last && last !== now) {
      el.hidden = false;
      el.textContent = 'Que bom te ver por aqui. Sem pressa: comece por uma coisinha só. 💗';
    } else {
      el.hidden = true;
    }
    state.ui.lastVisit = now;
    save();
  }

  // --- Init ---
  renderGreeting();
  renderWelcomeBack();
  renderTodos();
  renderWater();
  renderWeek();
  renderCare();
  renderCats();
  renderCatPhotos();
  renderTimer();
})();
