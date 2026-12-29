'use strict';

(function () {
  const STORAGE_KEY = 'wedding2027.organizer.seating.v1';
  const PIN_STORAGE_KEY = 'wedding2027.organizer.seating.pin.v1';
  const FLOOR_W = 1200;
  const FLOOR_H = 760;
  const PERSPECTIVE = 1450;

  let uidCounter = 1;
  const nextId = (prefix) => `${prefix}_${Date.now().toString(36)}_${uidCounter++}`;

  function normalizeName(name) {
    return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
  }

  function cleanName(name) {
    return String(name || '').trim().replace(/\s+/g, ' ');
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function normalizeAngle(deg) {
    let a = Math.round(deg) % 360;
    if (a > 180) a -= 360;
    if (a <= -180) a += 360;
    return a;
  }

  function makeSeats(count, names = []) {
    const seats = [];
    for (let i = 0; i < count; i++) {
      seats.push({
        id: nextId('s'),
        guest: cleanName(names[i] || ''),
        note: '',
        angle: 0,
        dx: 0,
        dy: 0
      });
    }
    return seats;
  }

  function createDefaultState() {
    let g = 1;
    const demoGuests = (n) => Array.from({ length: n }, () => `Гость ${g++}`);
    return {
      version: 1,
      view3d: true,
      tilt: 30,
      zoom: 1,
      masked: false,
      tables: [
        {
          id: 't_presidium',
          name: 'Президиум',
          kind: 'presidium',
          x: 600,
          y: 112,
          angle: 0,
          seats: makeSeats(2, ['Алтан', 'Тамара'])
        },
        {
          id: 't_1',
          name: 'Стол 1',
          kind: 'guest',
          x: 458,
          y: 332,
          angle: 0,
          seats: makeSeats(8, demoGuests(8))
        },
        {
          id: 't_2',
          name: 'Стол 2',
          kind: 'guest',
          x: 742,
          y: 332,
          angle: 0,
          seats: makeSeats(8, demoGuests(8))
        },
        {
          id: 't_3',
          name: 'Стол 3',
          kind: 'guest',
          x: 196,
          y: 282,
          angle: -14,
          seats: makeSeats(8, demoGuests(7))
        },
        {
          id: 't_4',
          name: 'Стол 4',
          kind: 'guest',
          x: 1004,
          y: 282,
          angle: 14,
          seats: makeSeats(8, demoGuests(7))
        },
        {
          id: 't_5',
          name: 'Стол 5',
          kind: 'guest',
          x: 268,
          y: 562,
          angle: -10,
          seats: makeSeats(8, demoGuests(7))
        },
        {
          id: 't_6',
          name: 'Стол 6',
          kind: 'guest',
          x: 932,
          y: 562,
          angle: 10,
          seats: makeSeats(8, demoGuests(7))
        }
      ],
      unseated: [
        { id: nextId('u'), name: `Гость ${g++}` },
        { id: nextId('u'), name: `Гость ${g++}` }
      ]
    };
  }

  function tableDimensions(table) {
    if (table.kind === 'presidium') {
      const count = table.seats.length;
      return { w: Math.max(210, count * 56 + 64), h: 66 };
    }
    const count = table.seats.length;
    if (count <= 6) return { w: 184, h: 78 };
    return { w: 222, h: 78 };
  }

  // Compute local chair base positions around the rectangular table
  function seatBasePose(table, idx) {
    const { w, h } = tableDimensions(table);
    const total = table.seats.length;
    if (table.kind === 'presidium') {
      const span = w - 52;
      const x = total === 1 ? w / 2 : 26 + (span * idx) / (total - 1);
      return { x, y: -24, baseRot: 0 };
    }
    const topCount = Math.ceil(total / 2);
    const bottomCount = total - topCount;
    if (idx < topCount) {
      const pad = topCount === 3 ? 34 : 28;
      const span = w - pad * 2;
      const x = topCount === 1 ? w / 2 : pad + (span * idx) / (topCount - 1);
      return { x, y: -24, baseRot: 0 };
    }
    const bIdx = idx - topCount;
    const pad = bottomCount === 3 ? 38 : 28;
    const span = w - pad * 2;
    const x = bottomCount === 1 ? w / 2 : pad + (span * bIdx) / (bottomCount - 1);
    return { x, y: h + 24, baseRot: 180 };
  }

  // State & History
  let state = loadState();
  let history = [];
  let selectedTableId = state.tables[1]?.id || state.tables[0]?.id || null;
  let selectedSeatId = null;

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.tables)) {
          return {
            version: 1,
            view3d: parsed.view3d !== false,
            tilt: typeof parsed.tilt === 'number' ? clamp(parsed.tilt, 0, 42) : 30,
            zoom: typeof parsed.zoom === 'number' ? clamp(parsed.zoom, 0.6, 1.5) : 1,
            masked: Boolean(parsed.masked),
            tables: parsed.tables,
            unseated: Array.isArray(parsed.unseated) ? parsed.unseated : []
          };
        }
      }
    } catch (_) {}
    return createDefaultState();
  }

  function snapshot() {
    history.push(JSON.stringify({ tables: state.tables, unseated: state.unseated }));
    if (history.length > 30) history.shift();
    el('btn-undo').disabled = history.length === 0;
  }

  function undo() {
    if (!history.length) return;
    const prev = JSON.parse(history.pop());
    state.tables = prev.tables;
    state.unseated = prev.unseated;
    if (!findTable(selectedTableId)) {
      selectedTableId = state.tables[0]?.id || null;
      selectedSeatId = null;
    }
    el('btn-undo').disabled = history.length === 0;
    persist(false);
    render();
    setStatus('Последнее действие отменено');
  }

  function persist(explicit = false) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      const now = new Date();
      const time = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      setStatus(explicit ? `Сохранено локально в ${time}` : `Автосохранение · ${time}`);
    } catch (_) {
      setStatus('Не удалось записать в localStorage — используйте «Экспорт JSON»');
    }
  }

  const el = (id) => document.getElementById(id);
  const floorEl = el('hall-floor');
  const viewportEl = el('stage-viewport');
  const tablesLayer = el('tables-layer');

  function setStatus(msg) {
    el('save-status').textContent = msg;
  }

  function findTable(id) {
    return state.tables.find((t) => t.id === id) || null;
  }

  function findSeat(tableId, seatId) {
    const table = findTable(tableId);
    if (!table) return null;
    const idx = table.seats.findIndex((s) => s.id === seatId);
    if (idx < 0) return null;
    return { table, seat: table.seats[idx], index: idx };
  }

  function displayGuest(name, fallbackIdx) {
    const clean = cleanName(name);
    if (!clean) return '';
    if (!state.masked) return clean;
    return `Гость #${fallbackIdx}`;
  }

  // Exact analytic inverse of CSS translate(-50%,-50%) perspective(1450px) rotateX(tilt) scale(zoom)
  function clientToFloor(clientX, clientY) {
    const vRect = viewportEl.getBoundingClientRect();
    const cx = vRect.left + vRect.width / 2;
    const cy = vRect.top + vRect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const tiltRad = ((state.view3d ? state.tilt : 0) * Math.PI) / 180;
    const s = state.zoom || 1;
    const cosT = Math.cos(tiltRad);
    const sinT = Math.sin(tiltRad);
    const denom = PERSPECTIVE * cosT + dy * sinT;
    const y1 = Math.abs(denom) > 1e-4 ? (dy * PERSPECTIVE) / denom : dy;
    const z2 = y1 * sinT;
    const scaleP = PERSPECTIVE / Math.max(120, PERSPECTIVE - z2);
    const x1 = dx / scaleP;
    const u = x1 / s;
    const v = y1 / s;
    return { x: FLOOR_W / 2 + u, y: FLOOR_H / 2 + v };
  }

  // Duplicate detection across ALL seated guests and unseated pool
  function computeStatsAndDuplicates() {
    let capacity = 0;
    let seated = 0;
    const occurrences = new Map();

    state.tables.forEach((table) => {
      capacity += table.seats.length;
      table.seats.forEach((seat, idx) => {
        const clean = cleanName(seat.guest);
        if (!clean) return;
        seated++;
        const key = normalizeName(clean);
        if (!occurrences.has(key)) occurrences.set(key, { label: clean, places: [] });
        occurrences.get(key).places.push({
          type: 'seat',
          tableId: table.id,
          seatId: seat.id,
          label: `${table.name}, место ${idx + 1}`
        });
      });
    });

    state.unseated.forEach((u) => {
      const clean = cleanName(u.name);
      if (!clean) return;
      const key = normalizeName(clean);
      if (!occurrences.has(key)) occurrences.set(key, { label: clean, places: [] });
      occurrences.get(key).places.push({
        type: 'unseated',
        unseatedId: u.id,
        label: 'Список без места'
      });
    });

    const dupKeys = new Set();
    const duplicates = [];
    occurrences.forEach((entry, key) => {
      if (entry.places.length > 1) {
        dupKeys.add(key);
        duplicates.push({ key, name: entry.label, places: entry.places });
      }
    });

    return {
      tables: state.tables.length,
      capacity,
      seated,
      free: Math.max(0, capacity - seated),
      unseated: state.unseated.length,
      dupKeys,
      duplicates
    };
  }

  function render() {
    const stats = computeStatsAndDuplicates();

    // Update top bar metrics
    el('m-tables').textContent = String(stats.tables);
    el('m-capacity').textContent = String(stats.capacity);
    el('m-seated').textContent = String(stats.seated);
    el('m-free').textContent = String(stats.free);
    el('m-unseated').textContent = String(stats.unseated);

    const dupBtn = el('m-dups-btn');
    const dupBanner = el('duplicate-banner');
    if (stats.duplicates.length > 0) {
      dupBtn.hidden = false;
      el('m-dups').textContent = String(stats.duplicates.length);
      dupBanner.hidden = false;
      const dupList = el('duplicate-list');
      dupList.innerHTML = '';
      stats.duplicates.forEach((d) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        const where = d.places.map((p) => p.label).join(' · ');
        btn.textContent = `${state.masked ? 'Повтор гостя' : d.name} (${d.places.length}): ${where}`;
        btn.addEventListener('click', () => {
          const firstSeat = d.places.find((p) => p.type === 'seat');
          if (firstSeat) {
            selectedTableId = firstSeat.tableId;
            selectedSeatId = firstSeat.seatId;
            render();
          }
        });
        li.appendChild(btn);
        dupList.appendChild(li);
      });
    } else {
      dupBtn.hidden = true;
      dupBanner.hidden = true;
    }

    // View mode & CSS variables
    const activeTilt = state.view3d ? state.tilt : 0;
    floorEl.style.setProperty('--tilt', `${activeTilt}deg`);
    floorEl.style.setProperty('--zoom', String(state.zoom));
    floorEl.classList.toggle('is-flat', !state.view3d || activeTilt === 0);
    el('view-3d').classList.toggle('is-active', state.view3d);
    el('view-3d').setAttribute('aria-pressed', String(state.view3d));
    el('view-2d').classList.toggle('is-active', !state.view3d);
    el('view-2d').setAttribute('aria-pressed', String(!state.view3d));
    el('tilt-range').value = String(state.tilt);
    el('tilt-range').disabled = !state.view3d;
    el('zoom-readout').textContent = `${Math.round(state.zoom * 100)}%`;
    el('btn-mask').setAttribute('aria-pressed', String(state.masked));
    el('btn-mask').textContent = state.masked ? 'Показать имена' : 'Скрыть имена';

    renderTables(stats.dupKeys);
    renderUnseated(stats.dupKeys);
    renderInspector(stats.dupKeys);
    renderPrintRoster(stats);
  }

  function renderTables(dupKeys) {
    tablesLayer.innerHTML = '';
    let maskSerial = 1;

    state.tables.forEach((table) => {
      const { w, h } = tableDimensions(table);
      const node = document.createElement('div');
      node.className = 'table-node';
      if (table.kind === 'presidium') node.classList.add('is-presidium');
      if (table.id === selectedTableId) node.classList.add('is-selected');
      node.dataset.tableId = table.id;
      node.style.width = `${w}px`;
      node.style.height = `${h}px`;
      node.style.transform = `translate(${table.x - w / 2}px, ${table.y - h / 2}px) rotate(${table.angle}deg)`;

      // Rotation stem + handle for table
      const stem = document.createElement('div');
      stem.className = 'rotate-stem';
      const rotHandle = document.createElement('button');
      rotHandle.type = 'button';
      rotHandle.className = 'rotate-handle';
      rotHandle.title = `Повернуть ${table.name} (Shift — шаг 15°)`;
      rotHandle.setAttribute('aria-label', `Повернуть ${table.name}`);
      rotHandle.innerHTML = '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"/></svg>';
      rotHandle.addEventListener('pointerdown', (e) => startTableRotate(e, table.id));
      node.appendChild(stem);
      node.appendChild(rotHandle);

      // Tabletop surface
      const occupiedCount = table.seats.filter((s) => cleanName(s.guest)).length;
      const surface = document.createElement('div');
      surface.className = 'table-surface';
      surface.tabIndex = 0;
      surface.setAttribute('role', 'button');
      surface.setAttribute('aria-label', `${table.name}, ${occupiedCount} из ${table.seats.length} мест, угол ${table.angle}°`);
      surface.innerHTML = `
        <div class="table-runner" aria-hidden="true"></div>
        <div class="table-decor-dots" aria-hidden="true"><i></i><i></i><i></i></div>
        <span class="table-label"></span>
        <span class="table-meta">${occupiedCount}/${table.seats.length} · ${table.angle}°</span>
      `;
      surface.querySelector('.table-label').textContent = table.name;
      surface.addEventListener('pointerdown', (e) => startTableDrag(e, table.id));
      surface.addEventListener('focus', () => {
        if (selectedTableId !== table.id || selectedSeatId !== null) {
          selectedTableId = table.id;
          selectedSeatId = null;
          render();
        }
      });
      node.appendChild(surface);

      // Chairs around the table
      table.seats.forEach((seat, idx) => {
        const pose = seatBasePose(table, idx);
        const cx = pose.x + (seat.dx || 0);
        const cy = pose.y + (seat.dy || 0);
        const totalSeatRot = pose.baseRot + (seat.angle || 0);
        const clean = cleanName(seat.guest);
        const isDup = clean && dupKeys.has(normalizeName(clean));
        const serial = clean ? maskSerial++ : 0;

        const chair = document.createElement('div');
        chair.className = 'chair-node';
        if (clean) chair.classList.add('is-occupied');
        if (isDup) chair.classList.add('is-duplicate');
        if (table.id === selectedTableId && seat.id === selectedSeatId) chair.classList.add('is-selected');
        chair.dataset.tableId = table.id;
        chair.dataset.seatId = seat.id;
        chair.tabIndex = 0;
        chair.setAttribute('role', 'button');
        chair.setAttribute(
          'aria-label',
          `${table.name}, место ${idx + 1}: ${clean ? displayGuest(clean, serial) : 'свободно'}${isDup ? ' (дубликат)' : ''}`
        );
        chair.style.left = `${cx - 21}px`;
        chair.style.top = `${cy - 15}px`;
        chair.style.transform = `rotate(${totalSeatRot}deg)`;

        const body = document.createElement('div');
        body.className = 'chair-body';
        const num = document.createElement('span');
        num.className = 'chair-num';
        num.textContent = String(idx + 1);
        num.style.transform = `rotate(${-(table.angle + totalSeatRot)}deg)`;
        body.appendChild(num);
        chair.appendChild(body);

        if (clean) {
          const tag = document.createElement('span');
          tag.className = 'chair-guest-tag';
          tag.textContent = displayGuest(clean, serial);
          tag.title = `${displayGuest(clean, serial)}${seat.note ? ' · ' + seat.note : ''}`;
          tag.style.transform = `translate(-50%, -50%) rotate(${-(table.angle + totalSeatRot)}deg)`;
          chair.appendChild(tag);
        }

        // Individual chair/guest rotation handle
        const cRot = document.createElement('button');
        cRot.type = 'button';
        cRot.className = 'chair-rotate-handle';
        cRot.title = 'Повернуть стул / гостя';
        cRot.setAttribute('aria-label', `Повернуть место ${idx + 1}`);
        cRot.innerHTML = '<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"/></svg>';
        cRot.addEventListener('pointerdown', (e) => startChairRotate(e, table.id, seat.id));
        chair.appendChild(cRot);

        chair.addEventListener('pointerdown', (e) => {
          if (e.target.closest('.chair-rotate-handle')) return;
          startChairPointer(e, table.id, seat.id);
        });
        chair.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            selectedTableId = table.id;
            selectedSeatId = seat.id;
            render();
            el('ins-seat-guest').focus();
          }
        });

        node.appendChild(chair);
      });

      tablesLayer.appendChild(node);
    });
  }

  function renderUnseated(dupKeys) {
    const list = el('unseated-list');
    const empty = el('unseated-empty');
    el('pool-count').textContent = String(state.unseated.length);
    list.innerHTML = '';
    empty.hidden = state.unseated.length > 0;

    state.unseated.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'guest-chip';
      const isDup = dupKeys.has(normalizeName(item.name));
      if (isDup) li.classList.add('is-duplicate');
      li.dataset.unseatedId = item.id;

      const span = document.createElement('span');
      span.className = 'guest-chip-name';
      span.textContent = state.masked ? `Ожидает #${idx + 1}` : item.name;
      span.title = state.masked ? 'Имя скрыто' : item.name;

      const actions = document.createElement('div');
      actions.className = 'guest-chip-actions';

      const seatBtn = document.createElement('button');
      seatBtn.type = 'button';
      seatBtn.className = 'mini-icon-btn';
      seatBtn.textContent = '→';
      seatBtn.title = 'Посадить на ближайшее свободное место';
      seatBtn.setAttribute('aria-label', `Посадить ${item.name} на свободное место`);
      seatBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        quickSeatGuest(item.id);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'mini-icon-btn';
      delBtn.textContent = '×';
      delBtn.title = 'Удалить из списка';
      delBtn.setAttribute('aria-label', `Удалить ${item.name}`);
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        snapshot();
        state.unseated = state.unseated.filter((u) => u.id !== item.id);
        persist();
        render();
      });

      actions.appendChild(seatBtn);
      actions.appendChild(delBtn);
      li.appendChild(span);
      li.appendChild(actions);

      li.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        startPoolGuestDrag(e, item);
      });

      list.appendChild(li);
    });
  }

  function renderInspector(dupKeys) {
    const emptySec = el('inspector-empty');
    const tableSec = el('inspector-table');
    const seatSec = el('inspector-seat');

    const table = findTable(selectedTableId);
    const seatInfo = table && selectedSeatId ? findSeat(table.id, selectedSeatId) : null;

    emptySec.hidden = Boolean(table);
    tableSec.hidden = !table || Boolean(seatInfo);
    seatSec.hidden = !seatInfo;

    // Populate quick tables list for empty state
    const qList = el('quick-tables-list');
    qList.innerHTML = '';
    state.tables.forEach((t) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      const occ = t.seats.filter((s) => cleanName(s.guest)).length;
      btn.innerHTML = `<span></span><span class="hint">${occ}/${t.seats.length} · ${t.angle}°</span>`;
      btn.firstElementChild.textContent = t.name;
      btn.addEventListener('click', () => {
        selectedTableId = t.id;
        selectedSeatId = null;
        render();
      });
      li.appendChild(btn);
      qList.appendChild(li);
    });

    if (table && !seatInfo) {
      el('ins-table-kind').textContent = table.kind === 'presidium' ? 'Президиум' : 'Прямоугольный';
      const nameInput = el('ins-table-name');
      if (document.activeElement !== nameInput) nameInput.value = table.name;
      el('ins-table-angle').value = String(table.angle);
      el('ins-table-angle-val').textContent = `${table.angle}°`;
      el('ins-table-x').value = String(Math.round(table.x));
      el('ins-table-y').value = String(Math.round(table.y));

      const occ = table.seats.filter((s) => cleanName(s.guest)).length;
      el('ins-table-fill').textContent = `${occ}/${table.seats.length}`;

      const countsWrap = el('ins-seat-counts');
      countsWrap.innerHTML = '';
      const options = table.kind === 'presidium' ? [2, 4, 6] : [6, 7, 8];
      options.forEach((cnt) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'seat-count-btn' + (table.seats.length === cnt ? ' is-active' : '');
        b.textContent = `${cnt} мест`;
        b.addEventListener('click', () => setTableSeatCount(table.id, cnt));
        countsWrap.appendChild(b);
      });

      const seatsList = el('ins-table-seats');
      seatsList.innerHTML = '';
      table.seats.forEach((seat, idx) => {
        const li = document.createElement('li');
        li.className = 'ins-seat-row';

        const num = document.createElement('span');
        num.className = 'ins-seat-idx';
        num.textContent = String(idx + 1);

        const inp = document.createElement('input');
        inp.type = 'text';
        inp.value = seat.guest;
        inp.placeholder = `Место ${idx + 1} (свободно)`;
        inp.setAttribute('aria-label', `${table.name}, место ${idx + 1}`);
        if (cleanName(seat.guest) && dupKeys.has(normalizeName(seat.guest))) {
          inp.classList.add('is-duplicate');
        }
        inp.addEventListener('change', () => {
          snapshot();
          seat.guest = cleanName(inp.value);
          persist();
          render();
        });

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'mini-icon-btn';
        editBtn.textContent = '↻';
        editBtn.title = 'Настроить стул (поворот, сдвиг, пересадка)';
        editBtn.addEventListener('click', () => {
          selectedSeatId = seat.id;
          render();
        });

        li.appendChild(num);
        li.appendChild(inp);
        li.appendChild(editBtn);
        seatsList.appendChild(li);
      });
    }

    if (seatInfo) {
      const { table: t, seat, index } = seatInfo;
      el('ins-seat-title').textContent = `${t.name} · Место ${index + 1}`;
      const gInp = el('ins-seat-guest');
      const nInp = el('ins-seat-note');
      if (document.activeElement !== gInp) gInp.value = seat.guest;
      if (document.activeElement !== nInp) nInp.value = seat.note || '';
      el('ins-seat-angle').value = String(seat.angle || 0);
      el('ins-seat-angle-val').textContent = `${seat.angle || 0}°`;
      el('ins-seat-dx').value = String(seat.dx || 0);
      el('ins-seat-dy').value = String(seat.dy || 0);

      const targetSelect = el('ins-seat-target');
      targetSelect.innerHTML = '';
      state.tables.forEach((otherT) => {
        otherT.seats.forEach((otherS, oIdx) => {
          if (otherT.id === t.id && otherS.id === seat.id) return;
          const opt = document.createElement('option');
          opt.value = `${otherT.id}|${otherS.id}`;
          const occupant = cleanName(otherS.guest);
          opt.textContent = `${otherT.name} · #${oIdx + 1} (${occupant ? occupant : 'свободно'})`;
          targetSelect.appendChild(opt);
        });
      });
    }
  }

  function renderPrintRoster(stats) {
    const roster = el('print-roster');
    const dupNote = stats.duplicates.length
      ? `<p style="color:#9a3b26;font-weight:600;margin-bottom:8px;">Внимание: есть повторяющиеся имена (${stats.duplicates.map((d) => d.name).join(', ')}).</p>`
      : '';
    const cards = state.tables
      .map((t) => {
        const items = t.seats
          .map((s, i) => {
            const g = cleanName(s.guest);
            const txt = g ? (state.masked ? `Гость #${i + 1}` : escapeHtml(g)) : '<span style="color:#8f7361;">Свободно</span>';
            const note = s.note && !state.masked ? ` <small>(${escapeHtml(s.note)})</small>` : '';
            return `<li>${txt}${note}</li>`;
          })
          .join('');
        return `<article class="print-table-card"><h3>${escapeHtml(t.name)} (${t.seats.filter((s) => cleanName(s.guest)).length}/${t.seats.length})</h3><ol>${items}</ol></article>`;
      })
      .join('');
    const unseatedHtml = state.unseated.length
      ? `<article class="print-table-card"><h3>Без места (${state.unseated.length})</h3><ol>${state.unseated.map((u, i) => `<li>${state.masked ? `Ожидает #${i + 1}` : escapeHtml(u.name)}</li>`).join('')}</ol></article>`
      : '';

    roster.innerHTML = `
      <h2>Список рассадки · Алтан и Тамара · 7 августа 2027 (Зал «На берегу», предварительный план)</h2>
      <p style="margin-bottom:10px;font-size:12px;">Столов: ${stats.tables} · Всего мест: ${stats.capacity} · Рассажено: ${stats.seated} · Свободно: ${stats.free} · Без места: ${stats.unseated}</p>
      ${dupNote}
      <div class="print-grid">${cards}${unseatedHtml}</div>
    `;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Table mutations
  function addTable(seatCount, kind = 'guest') {
    snapshot();
    const guestTables = state.tables.filter((t) => t.kind === 'guest');
    const idx = state.tables.length;
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const x = clamp(240 + col * 240 + (row % 2) * 35, 160, FLOOR_W - 160);
    const y = clamp(240 + row * 175, 120, FLOOR_H - 120);
    const newTable = {
      id: nextId('t'),
      name: kind === 'presidium' ? `Президиум ${state.tables.filter((t) => t.kind === 'presidium').length + 1}` : `Стол ${guestTables.length + 1}`,
      kind,
      x,
      y,
      angle: kind === 'presidium' ? 0 : col === 0 ? -12 : col === 3 ? 12 : 0,
      seats: makeSeats(seatCount)
    };
    state.tables.push(newTable);
    selectedTableId = newTable.id;
    selectedSeatId = null;
    persist();
    render();
    setStatus(`Добавлен ${newTable.name} (${seatCount} мест)`);
  }

  function setTableSeatCount(tableId, nextCount) {
    const table = findTable(tableId);
    if (!table || table.seats.length === nextCount) return;
    snapshot();
    if (nextCount > table.seats.length) {
      while (table.seats.length < nextCount) {
        table.seats.push({ id: nextId('s'), guest: '', note: '', angle: 0, dx: 0, dy: 0 });
      }
    } else {
      const removed = table.seats.splice(nextCount);
      removed.forEach((s) => {
        const g = cleanName(s.guest);
        if (g) state.unseated.push({ id: nextId('u'), name: g });
      });
    }
    persist();
    render();
  }

  function quickSeatGuest(unseatedId) {
    const idx = state.unseated.findIndex((u) => u.id === unseatedId);
    if (idx < 0) return;
    // Prefer currently selected table, otherwise first table with an empty seat
    const orderedTables = [
      ...state.tables.filter((t) => t.id === selectedTableId),
      ...state.tables.filter((t) => t.id !== selectedTableId && t.kind === 'guest'),
      ...state.tables.filter((t) => t.id !== selectedTableId && t.kind === 'presidium')
    ];
    for (const table of orderedTables) {
      const emptySeat = table.seats.find((s) => !cleanName(s.guest));
      if (emptySeat) {
        snapshot();
        const [guest] = state.unseated.splice(idx, 1);
        emptySeat.guest = guest.name;
        selectedTableId = table.id;
        selectedSeatId = emptySeat.id;
        persist();
        render();
        return;
      }
    }
    setStatus('Свободных мест нет — добавьте ещё стол');
  }

  // Pointer Dragging: Tables
  function startTableDrag(e, tableId) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const table = findTable(tableId);
    if (!table) return;

    selectedTableId = tableId;
    selectedSeatId = null;
    render();

    const startPt = clientToFloor(e.clientX, e.clientY);
    const origX = table.x;
    const origY = table.y;
    let moved = false;

    const onMove = (ev) => {
      const pt = clientToFloor(ev.clientX, ev.clientY);
      const dx = pt.x - startPt.x;
      const dy = pt.y - startPt.y;
      if (!moved && Math.hypot(dx, dy) < 4) return;
      if (!moved) {
        snapshot();
        moved = true;
        floorEl.classList.add('is-dragging');
      }
      let nx = origX + dx;
      let ny = origY + dy;
      if (ev.shiftKey) {
        nx = Math.round(nx / 10) * 10;
        ny = Math.round(ny / 10) * 10;
      }
      table.x = clamp(Math.round(nx), 90, FLOOR_W - 90);
      table.y = clamp(Math.round(ny), 80, FLOOR_H - 80);

      const node = tablesLayer.querySelector(`.table-node[data-table-id="${table.id}"]`);
      if (node) {
        const { w, h } = tableDimensions(table);
        node.classList.add('is-dragging');
        node.style.transform = `translate(${table.x - w / 2}px, ${table.y - h / 2}px) rotate(${table.angle}deg)`;
      }
      el('ins-table-x').value = String(table.x);
      el('ins-table-y').value = String(table.y);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      floorEl.classList.remove('is-dragging');
      if (moved) {
        persist();
        render();
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // Pointer Rotation: Tables
  function startTableRotate(e, tableId) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const table = findTable(tableId);
    if (!table) return;
    snapshot();
    floorEl.classList.add('is-dragging');

    const onMove = (ev) => {
      const pt = clientToFloor(ev.clientX, ev.clientY);
      let deg = (Math.atan2(pt.y - table.y, pt.x - table.x) * 180) / Math.PI + 90;
      if (ev.shiftKey) deg = Math.round(deg / 15) * 15;
      table.angle = normalizeAngle(deg);
      const node = tablesLayer.querySelector(`.table-node[data-table-id="${table.id}"]`);
      if (node) {
        const { w, h } = tableDimensions(table);
        node.style.transform = `translate(${table.x - w / 2}px, ${table.y - h / 2}px) rotate(${table.angle}deg)`;
        const meta = node.querySelector('.table-meta');
        if (meta) {
          const occ = table.seats.filter((s) => cleanName(s.guest)).length;
          meta.textContent = `${occ}/${table.seats.length} · ${table.angle}°`;
        }
      }
      el('ins-table-angle').value = String(table.angle);
      el('ins-table-angle-val').textContent = `${table.angle}°`;
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      floorEl.classList.remove('is-dragging');
      persist();
      render();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // Pointer Rotation: Individual Chair / Guest
  function startChairRotate(e, tableId, seatId) {
    if (e.button !== 0) return;
    e.stopPropagation();
    e.preventDefault();
    const info = findSeat(tableId, seatId);
    if (!info) return;
    snapshot();
    floorEl.classList.add('is-dragging');

    const { table, seat, index } = info;
    const chairEl = tablesLayer.querySelector(`.chair-node[data-table-id="${tableId}"][data-seat-id="${seatId}"]`);
    const rect = chairEl ? chairEl.getBoundingClientRect() : null;
    const centerX = rect ? rect.left + rect.width / 2 : e.clientX;
    const centerY = rect ? rect.top + rect.height / 2 : e.clientY;
    const pose = seatBasePose(table, index);

    const onMove = (ev) => {
      let worldDeg = (Math.atan2(ev.clientY - centerY, ev.clientX - centerX) * 180) / Math.PI + 90;
      let localDeg = worldDeg - table.angle - pose.baseRot;
      if (ev.shiftKey) localDeg = Math.round(localDeg / 15) * 15;
      seat.angle = normalizeAngle(localDeg);
      if (chairEl) {
        const totalSeatRot = pose.baseRot + seat.angle;
        chairEl.style.transform = `rotate(${totalSeatRot}deg)`;
      }
      el('ins-seat-angle').value = String(seat.angle);
      el('ins-seat-angle-val').textContent = `${seat.angle}°`;
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      floorEl.classList.remove('is-dragging');
      persist();
      render();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // Pointer Dragging: Chair / Guest (click to select, drag to swap/move guest, Alt+drag to shift chair offset)
  function startChairPointer(e, tableId, seatId) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const info = findSeat(tableId, seatId);
    if (!info) return;
    const { table, seat } = info;

    const startX = e.clientX;
    const startY = e.clientY;
    const altOffsetMode = e.altKey;
    const origDx = seat.dx || 0;
    const origDy = seat.dy || 0;
    const startPt = clientToFloor(e.clientX, e.clientY);
    let dragging = false;
    let ghost = null;
    let hoveredChair = null;
    const dropzone = el('unseated-dropzone');

    const cleanupTargets = () => {
      if (hoveredChair) hoveredChair.classList.remove('is-drop-target');
      hoveredChair = null;
      dropzone.classList.remove('is-drop-active');
    };

    const onMove = (ev) => {
      if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
      if (!dragging) {
        dragging = true;
        if (altOffsetMode) {
          snapshot();
          floorEl.classList.add('is-dragging');
        } else if (cleanName(seat.guest)) {
          ghost = document.createElement('div');
          ghost.className = 'drag-ghost';
          ghost.textContent = state.masked ? 'Перенос гостя' : seat.guest;
          document.body.appendChild(ghost);
        } else {
          // Empty chair dragged -> shift chair position slightly
          snapshot();
          floorEl.classList.add('is-dragging');
        }
      }

      if (altOffsetMode || !cleanName(seat.guest)) {
        const pt = clientToFloor(ev.clientX, ev.clientY);
        const rad = (-table.angle * Math.PI) / 180;
        const gx = pt.x - startPt.x;
        const gy = pt.y - startPt.y;
        const lx = gx * Math.cos(rad) - gy * Math.sin(rad);
        const ly = gx * Math.sin(rad) + gy * Math.cos(rad);
        seat.dx = clamp(Math.round(origDx + lx), -36, 36);
        seat.dy = clamp(Math.round(origDy + ly), -36, 36);
        const chairEl = tablesLayer.querySelector(`.chair-node[data-table-id="${tableId}"][data-seat-id="${seatId}"]`);
        if (chairEl) {
          const pose = seatBasePose(table, info.index);
          chairEl.style.left = `${pose.x + seat.dx - 21}px`;
          chairEl.style.top = `${pose.y + seat.dy - 15}px`;
        }
        return;
      }

      if (ghost) {
        ghost.style.left = `${ev.clientX}px`;
        ghost.style.top = `${ev.clientY}px`;
      }
      cleanupTargets();
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const targetChair = under?.closest?.('.chair-node');
      if (targetChair && !(targetChair.dataset.tableId === tableId && targetChair.dataset.seatId === seatId)) {
        hoveredChair = targetChair;
        hoveredChair.classList.add('is-drop-target');
      } else if (under?.closest?.('#unseated-dropzone')) {
        dropzone.classList.add('is-drop-active');
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      floorEl.classList.remove('is-dragging');
      if (ghost) ghost.remove();

      if (!dragging) {
        selectedTableId = tableId;
        selectedSeatId = seatId;
        render();
        return;
      }

      if (altOffsetMode || !cleanName(seat.guest)) {
        persist();
        render();
        return;
      }

      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const targetChair = under?.closest?.('.chair-node');
      if (targetChair && !(targetChair.dataset.tableId === tableId && targetChair.dataset.seatId === seatId)) {
        const targetInfo = findSeat(targetChair.dataset.tableId, targetChair.dataset.seatId);
        if (targetInfo) {
          snapshot();
          const tmpGuest = targetInfo.seat.guest;
          const tmpNote = targetInfo.seat.note;
          targetInfo.seat.guest = seat.guest;
          targetInfo.seat.note = seat.note;
          seat.guest = tmpGuest;
          seat.note = tmpNote;
          selectedTableId = targetInfo.table.id;
          selectedSeatId = targetInfo.seat.id;
          persist();
        }
      } else if (under?.closest?.('#unseated-dropzone')) {
        snapshot();
        state.unseated.push({ id: nextId('u'), name: seat.guest });
        seat.guest = '';
        seat.note = '';
        persist();
      }
      cleanupTargets();
      render();
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // Pointer Dragging: Unseated Pool Guest -> Chair
  function startPoolGuestDrag(e, item) {
    if (e.button !== 0) return;
    const startX = e.clientX;
    const startY = e.clientY;
    let dragging = false;
    let ghost = null;
    let hoveredChair = null;

    const onMove = (ev) => {
      if (!dragging && Math.hypot(ev.clientX - startX, ev.clientY - startY) < 6) return;
      if (!dragging) {
        dragging = true;
        ghost = document.createElement('div');
        ghost.className = 'drag-ghost';
        ghost.textContent = state.masked ? 'Гость' : item.name;
        document.body.appendChild(ghost);
      }
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;
      if (hoveredChair) hoveredChair.classList.remove('is-drop-target');
      hoveredChair = null;
      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const targetChair = under?.closest?.('.chair-node');
      if (targetChair) {
        hoveredChair = targetChair;
        hoveredChair.classList.add('is-drop-target');
      }
    };

    const onUp = (ev) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (ghost) ghost.remove();
      if (hoveredChair) hoveredChair.classList.remove('is-drop-target');
      if (!dragging) return;

      const under = document.elementFromPoint(ev.clientX, ev.clientY);
      const targetChair = under?.closest?.('.chair-node');
      if (targetChair) {
        const targetInfo = findSeat(targetChair.dataset.tableId, targetChair.dataset.seatId);
        if (targetInfo) {
          snapshot();
          const displaced = cleanName(targetInfo.seat.guest);
          targetInfo.seat.guest = item.name;
          state.unseated = state.unseated.filter((u) => u.id !== item.id);
          if (displaced) state.unseated.push({ id: nextId('u'), name: displaced });
          selectedTableId = targetInfo.table.id;
          selectedSeatId = targetInfo.seat.id;
          persist();
          render();
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  // Local PIN Lock (SHA-256)
  async function sha256Hex(str) {
    if (window.crypto?.subtle) {
      const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(str));
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    }
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return `fnv_${(h >>> 0).toString(16)}`;
  }

  function initPinLock() {
    const savedHash = localStorage.getItem(PIN_STORAGE_KEY);
    if (savedHash) {
      el('lock-screen').hidden = false;
      el('unlock-input').focus();
    }

    el('unlock-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const val = el('unlock-input').value;
      const hash = await sha256Hex(val);
      if (hash === localStorage.getItem(PIN_STORAGE_KEY)) {
        el('lock-screen').hidden = true;
        el('unlock-input').value = '';
        el('unlock-error').hidden = true;
      } else {
        el('unlock-error').textContent = 'Неверный код доступа.';
        el('unlock-error').hidden = false;
      }
    });

    const dialog = el('pin-dialog');
    el('btn-lock-open').addEventListener('click', () => {
      const hasPin = Boolean(localStorage.getItem(PIN_STORAGE_KEY));
      el('pin-remove').hidden = !hasPin;
      el('pin-input').value = '';
      el('pin-error').hidden = true;
      el('pin-dialog-title').textContent = hasPin ? 'Изменить или снять замок' : 'Локальный замок организатора';
      if (typeof dialog.showModal === 'function') dialog.showModal();
    });

    el('pin-cancel').addEventListener('click', () => dialog.close());
    el('pin-remove').addEventListener('click', () => {
      localStorage.removeItem(PIN_STORAGE_KEY);
      dialog.close();
      setStatus('Локальный замок снят');
    });

    el('pin-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const code = el('pin-input').value.trim();
      if (code.length < 4) {
        el('pin-error').textContent = 'Введите минимум 4 символа.';
        el('pin-error').hidden = false;
        return;
      }
      const hash = await sha256Hex(code);
      localStorage.setItem(PIN_STORAGE_KEY, hash);
      dialog.close();
      setStatus('Локальный замок установлен на этом устройстве');
    });
  }

  // Event Bindings
  function bindEvents() {
    // View mode & tilt
    el('view-3d').addEventListener('click', () => {
      state.view3d = true;
      if (state.tilt === 0) state.tilt = 30;
      persist();
      render();
    });
    el('view-2d').addEventListener('click', () => {
      state.view3d = false;
      persist();
      render();
    });
    el('tilt-range').addEventListener('input', (e) => {
      state.tilt = Number(e.target.value);
      state.view3d = state.tilt > 0;
      render();
    });
    el('tilt-range').addEventListener('change', () => persist());

    // Zoom
    el('zoom-in').addEventListener('click', () => {
      state.zoom = clamp(Number((state.zoom + 0.1).toFixed(2)), 0.6, 1.5);
      render();
    });
    el('zoom-out').addEventListener('click', () => {
      state.zoom = clamp(Number((state.zoom - 0.1).toFixed(2)), 0.6, 1.5);
      render();
    });
    el('zoom-fit').addEventListener('click', () => {
      fitZoom();
      render();
    });

    // Top bar actions
    el('btn-undo').addEventListener('click', undo);
    el('btn-save').addEventListener('click', () => persist(true));
    el('btn-print').addEventListener('click', () => window.print());
    el('btn-mask').addEventListener('click', () => {
      state.masked = !state.masked;
      persist();
      render();
    });
    el('m-dups-btn').addEventListener('click', () => {
      el('duplicate-banner').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });

    // Add tables
    document.querySelectorAll('[data-add-table]').forEach((btn) => {
      btn.addEventListener('click', () => addTable(Number(btn.dataset.addTable), 'guest'));
    });
    document.querySelectorAll('[data-add-presidium]').forEach((btn) => {
      btn.addEventListener('click', () => addTable(Number(btn.dataset.addPresidium), 'presidium'));
    });

    // Add guest(s)
    el('add-guest-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const input = el('new-guest-input');
      const lines = input.value
        .split(/\r?\n|,/)
        .map(cleanName)
        .filter(Boolean);
      if (!lines.length) return;
      snapshot();
      lines.forEach((name) => state.unseated.push({ id: nextId('u'), name }));
      input.value = '';
      persist();
      render();
      setStatus(`Добавлено гостей: ${lines.length}`);
    });

    // Presets & export/import
    el('btn-preset-central').addEventListener('click', () => {
      snapshot();
      const fresh = createDefaultState();
      state.tables = fresh.tables;
      state.unseated = fresh.unseated;
      selectedTableId = state.tables[1]?.id || null;
      selectedSeatId = null;
      persist();
      render();
      setStatus('Восстановлена центральная композиция (~50 мест, плейсхолдеры)');
    });

    el('btn-clear-names').addEventListener('click', () => {
      snapshot();
      state.tables.forEach((t) => {
        if (t.kind === 'presidium') return;
        t.seats.forEach((s) => { s.guest = ''; s.note = ''; });
      });
      state.unseated = [];
      persist();
      render();
      setStatus('Имена за гостевыми столами очищены');
    });

    el('btn-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'wedding-seating-2027-private.json';
      a.click();
      URL.revokeObjectURL(a.href);
      setStatus('Экспортирован локальный JSON-файл');
    });

    el('import-json-input').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!parsed || !Array.isArray(parsed.tables)) throw new Error('Неверный формат');
        snapshot();
        state.tables = parsed.tables;
        state.unseated = Array.isArray(parsed.unseated) ? parsed.unseated : [];
        selectedTableId = state.tables[0]?.id || null;
        selectedSeatId = null;
        persist(true);
        render();
        setStatus(`Импортирован план: ${file.name}`);
      } catch (_) {
        setStatus('Ошибка импорта: выберите корректный JSON-файл рассадки');
      } finally {
        e.target.value = '';
      }
    });

    el('btn-export-csv').addEventListener('click', () => {
      const rows = [['Стол', 'Место', 'Гость', 'Пометка']];
      state.tables.forEach((t) => {
        t.seats.forEach((s, i) => rows.push([t.name, String(i + 1), cleanName(s.guest), cleanName(s.note)]));
      });
      state.unseated.forEach((u) => rows.push(['Без места', '', cleanName(u.name), '']));
      const csv = '\uFEFF' + rows.map((r) => r.map((v) => `"${v.replace(/"/g, '""')}"`).join(';')).join('\r\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'wedding-seating-2027.csv';
      a.click();
      URL.revokeObjectURL(a.href);
      setStatus('Скачан CSV-список рассадки');
    });

    // Stage background deselect
    floorEl.addEventListener('pointerdown', (e) => {
      if (e.target === floorEl || e.target === tablesLayer) {
        selectedTableId = null;
        selectedSeatId = null;
        render();
      }
    });

    // Table Inspector controls
    el('ins-table-name').addEventListener('input', (e) => {
      const t = findTable(selectedTableId);
      if (!t) return;
      t.name = e.target.value;
      persist();
      render();
    });
    el('ins-table-angle').addEventListener('input', (e) => {
      const t = findTable(selectedTableId);
      if (!t) return;
      t.angle = normalizeAngle(Number(e.target.value));
      render();
    });
    el('ins-table-angle').addEventListener('change', () => persist());

    document.querySelectorAll('[data-table-rot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = findTable(selectedTableId);
        if (!t) return;
        snapshot();
        t.angle = normalizeAngle(t.angle + Number(btn.dataset.tableRot));
        persist();
        render();
      });
    });
    document.querySelectorAll('[data-table-rot-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const t = findTable(selectedTableId);
        if (!t) return;
        snapshot();
        t.angle = Number(btn.dataset.tableRotSet);
        persist();
        render();
      });
    });

    el('ins-table-x').addEventListener('change', (e) => {
      const t = findTable(selectedTableId);
      if (!t) return;
      snapshot();
      t.x = clamp(Number(e.target.value) || t.x, 90, FLOOR_W - 90);
      persist();
      render();
    });
    el('ins-table-y').addEventListener('change', (e) => {
      const t = findTable(selectedTableId);
      if (!t) return;
      snapshot();
      t.y = clamp(Number(e.target.value) || t.y, 80, FLOOR_H - 80);
      persist();
      render();
    });

    el('btn-dup-table').addEventListener('click', () => {
      const t = findTable(selectedTableId);
      if (!t) return;
      snapshot();
      const copy = {
        id: nextId('t'),
        name: `${t.name} (копия)`,
        kind: t.kind,
        x: clamp(t.x + 48, 90, FLOOR_W - 90),
        y: clamp(t.y + 48, 80, FLOOR_H - 80),
        angle: t.angle,
        seats: makeSeats(t.seats.length)
      };
      state.tables.push(copy);
      selectedTableId = copy.id;
      selectedSeatId = null;
      persist();
      render();
    });

    el('btn-del-table').addEventListener('click', () => {
      const t = findTable(selectedTableId);
      if (!t) return;
      snapshot();
      t.seats.forEach((s) => {
        const g = cleanName(s.guest);
        if (g) state.unseated.push({ id: nextId('u'), name: g });
      });
      state.tables = state.tables.filter((x) => x.id !== t.id);
      selectedTableId = state.tables[0]?.id || null;
      selectedSeatId = null;
      persist();
      render();
    });

    // Seat Inspector controls
    el('btn-back-to-table').addEventListener('click', () => {
      selectedSeatId = null;
      render();
    });
    el('ins-seat-guest').addEventListener('input', (e) => {
      const info = findSeat(selectedTableId, selectedSeatId);
      if (!info) return;
      info.seat.guest = e.target.value;
      persist();
      render();
    });
    el('ins-seat-note').addEventListener('input', (e) => {
      const info = findSeat(selectedTableId, selectedSeatId);
      if (!info) return;
      info.seat.note = e.target.value;
      persist();
      render();
    });
    el('ins-seat-angle').addEventListener('input', (e) => {
      const info = findSeat(selectedTableId, selectedSeatId);
      if (!info) return;
      info.seat.angle = normalizeAngle(Number(e.target.value));
      render();
    });
    el('ins-seat-angle').addEventListener('change', () => persist());

    document.querySelectorAll('[data-seat-rot]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const info = findSeat(selectedTableId, selectedSeatId);
        if (!info) return;
        snapshot();
        info.seat.angle = normalizeAngle((info.seat.angle || 0) + Number(btn.dataset.seatRot));
        persist();
        render();
      });
    });
    document.querySelectorAll('[data-seat-rot-set]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const info = findSeat(selectedTableId, selectedSeatId);
        if (!info) return;
        snapshot();
        info.seat.angle = Number(btn.dataset.seatRotSet);
        persist();
        render();
      });
    });

    el('ins-seat-dx').addEventListener('change', (e) => {
      const info = findSeat(selectedTableId, selectedSeatId);
      if (!info) return;
      snapshot();
      info.seat.dx = clamp(Number(e.target.value) || 0, -36, 36);
      persist();
      render();
    });
    el('ins-seat-dy').addEventListener('change', (e) => {
      const info = findSeat(selectedTableId, selectedSeatId);
      if (!info) return;
      snapshot();
      info.seat.dy = clamp(Number(e.target.value) || 0, -36, 36);
      persist();
      render();
    });
    el('btn-reset-seat-pose').addEventListener('click', () => {
      const info = findSeat(selectedTableId, selectedSeatId);
      if (!info) return;
      snapshot();
      info.seat.angle = 0;
      info.seat.dx = 0;
      info.seat.dy = 0;
      persist();
      render();
    });

    el('btn-move-seat').addEventListener('click', () => {
      const info = findSeat(selectedTableId, selectedSeatId);
      const val = el('ins-seat-target').value;
      if (!info || !val) return;
      const [tId, sId] = val.split('|');
      const target = findSeat(tId, sId);
      if (!target) return;
      snapshot();
      const tmpG = target.seat.guest;
      const tmpN = target.seat.note;
      target.seat.guest = info.seat.guest;
      target.seat.note = info.seat.note;
      info.seat.guest = tmpG;
      info.seat.note = tmpN;
      selectedTableId = target.table.id;
      selectedSeatId = target.seat.id;
      persist();
      render();
    });

    el('btn-unseat-guest').addEventListener('click', () => {
      const info = findSeat(selectedTableId, selectedSeatId);
      if (!info || !cleanName(info.seat.guest)) return;
      snapshot();
      state.unseated.push({ id: nextId('u'), name: cleanName(info.seat.guest) });
      info.seat.guest = '';
      info.seat.note = '';
      persist();
      render();
    });

    el('btn-clear-seat').addEventListener('click', () => {
      const info = findSeat(selectedTableId, selectedSeatId);
      if (!info) return;
      snapshot();
      info.seat.guest = '';
      info.seat.note = '';
      persist();
      render();
    });

    // Keyboard shortcuts (WCAG 2.5.7 non-drag alternative + productivity)
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        persist(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        if (!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) {
          e.preventDefault();
          undo();
          return;
        }
      }
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;

      const step = e.shiftKey ? 20 : 8;
      const table = findTable(selectedTableId);
      const seatInfo = table && selectedSeatId ? findSeat(table.id, selectedSeatId) : null;

      if (seatInfo) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); snapshot(); seatInfo.seat.dx = clamp((seatInfo.seat.dx || 0) - 4, -36, 36); persist(); render(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); snapshot(); seatInfo.seat.dx = clamp((seatInfo.seat.dx || 0) + 4, -36, 36); persist(); render(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); snapshot(); seatInfo.seat.dy = clamp((seatInfo.seat.dy || 0) - 4, -36, 36); persist(); render(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); snapshot(); seatInfo.seat.dy = clamp((seatInfo.seat.dy || 0) + 4, -36, 36); persist(); render(); }
        else if (e.key.toLowerCase() === 'q') { e.preventDefault(); snapshot(); seatInfo.seat.angle = normalizeAngle((seatInfo.seat.angle || 0) - 15); persist(); render(); }
        else if (e.key.toLowerCase() === 'e') { e.preventDefault(); snapshot(); seatInfo.seat.angle = normalizeAngle((seatInfo.seat.angle || 0) + 15); persist(); render(); }
      } else if (table) {
        if (e.key === 'ArrowLeft') { e.preventDefault(); snapshot(); table.x = clamp(table.x - step, 90, FLOOR_W - 90); persist(); render(); }
        else if (e.key === 'ArrowRight') { e.preventDefault(); snapshot(); table.x = clamp(table.x + step, 90, FLOOR_W - 90); persist(); render(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); snapshot(); table.y = clamp(table.y - step, 80, FLOOR_H - 80); persist(); render(); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); snapshot(); table.y = clamp(table.y + step, 80, FLOOR_H - 80); persist(); render(); }
        else if (e.key === '[') { e.preventDefault(); snapshot(); table.angle = normalizeAngle(table.angle - 5); persist(); render(); }
        else if (e.key === ']') { e.preventDefault(); snapshot(); table.angle = normalizeAngle(table.angle + 5); persist(); render(); }
      }
    });
  }

  function fitZoom() {
    const rect = viewportEl.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    // Account for bottom-edge perspective flare when tilted in pseudo-3D
    const flare = state.view3d ? 1.15 : 1.0;
    const scaleX = (rect.width - 40) / (FLOOR_W * flare);
    const scaleY = (rect.height - 44) / FLOOR_H;
    state.zoom = clamp(Number(Math.min(scaleX, scaleY, 1.05).toFixed(2)), 0.45, 1.05);
  }

  // Expose safe test hook for automated verification (no secrets)
  window.__seatingApi = {
    getState: () => JSON.parse(JSON.stringify(state)),
    getStats: () => computeStatsAndDuplicates(),
    clientToFloor,
    addTable,
    setTableSeatCount
  };

  bindEvents();
  initPinLock();
  fitZoom();
  render();
  window.addEventListener('resize', () => {
    fitZoom();
    render();
  });
})();
