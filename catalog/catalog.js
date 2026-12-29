'use strict';

(function () {
  const FAV_KEY = 'wedding2027.catalog.favorites.v1';
  const data = window.CATALOG_DATA;
  const zones = data.zones;

  let activeZoneId = zones[0].id;
  let activeTag = 'all';
  let searchQuery = '';
  let onlyFavorites = false;
  let favorites = loadFavorites();
  let modalItems = [];
  let modalIndex = -1;

  const el = (id) => document.getElementById(id);

  function loadFavorites() {
    try {
      const raw = localStorage.getItem(FAV_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return new Set(Array.isArray(arr) ? arr : []);
    } catch (_) {
      return new Set();
    }
  }

  function saveFavorites() {
    try {
      localStorage.setItem(FAV_KEY, JSON.stringify([...favorites]));
    } catch (_) {}
  }

  function toggleFavorite(variantId) {
    if (favorites.has(variantId)) favorites.delete(variantId);
    else favorites.add(variantId);
    saveFavorites();
    render();
    if (el('detail-dialog').open && modalItems[modalIndex]) {
      renderModalContent(modalItems[modalIndex]);
    }
  }

  function matchesFilters(variant, zone) {
    if (onlyFavorites && !favorites.has(variant.id)) return false;
    if (activeTag !== 'all' && !(variant.tags || []).includes(activeTag)) return false;
    if (searchQuery) {
      const hay = `${zone.title} ${variant.title} ${variant.desc} ${variant.materials || ''} ${variant.placement || ''} ${variant.rules || ''}`.toLowerCase();
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  }

  function getVisibleEntries() {
    if (onlyFavorites || searchQuery) {
      const all = [];
      zones.forEach((z) => {
        z.variants.forEach((v, idx) => {
          if (matchesFilters(v, z)) all.push({ zone: z, variant: v, index: idx });
        });
      });
      return all;
    }
    const zone = zones.find((z) => z.id === activeZoneId) || zones[0];
    return zone.variants
      .map((v, idx) => ({ zone, variant: v, index: idx }))
      .filter((entry) => matchesFilters(entry.variant, entry.zone));
  }

  function renderNav() {
    const menu = el('zone-menu');
    menu.innerHTML = '';

    zones.forEach((zone) => {
      const li = document.createElement('li');
      if (zone.isFinale) li.className = 'zone-divider';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.zoneId = zone.id;
      if (!onlyFavorites && !searchQuery && zone.id === activeZoneId) btn.classList.add('is-active');

      const matchingCount = zone.variants.filter((v) => {
        if (activeTag !== 'all' && !(v.tags || []).includes(activeTag)) return false;
        return true;
      }).length;

      btn.innerHTML = `<span></span><span class="zone-count">${matchingCount}</span>`;
      btn.firstElementChild.textContent = zone.shortTitle;
      btn.addEventListener('click', () => {
        activeZoneId = zone.id;
        onlyFavorites = false;
        searchQuery = '';
        el('catalog-search').value = '';
        el('btn-shortlist-toggle').setAttribute('aria-pressed', 'false');
        render();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      li.appendChild(btn);
      menu.appendChild(li);
    });

    const decorZones = zones.filter((z) => !z.isFinale);
    const totalDecor = decorZones.reduce((acc, z) => acc + z.variants.length, 0);
    const finaleCount = zones.find((z) => z.isFinale)?.variants.length || 0;
    el('nav-summary').textContent = `Всего в каталоге: ${decorZones.length} зон декора (${totalDecor} вариантов) + ${finaleCount} концепций праздничного финала.`;
    el('fav-count').textContent = String(favorites.size);
  }

  function renderHeader(entries) {
    const header = el('zone-header');
    if (onlyFavorites) {
      header.innerHTML = `
        <div class="zone-header-top">
          <h2>Избранная подборка</h2>
          <span class="zone-badge">Выбрано: ${entries.length}</span>
        </div>
        <p class="zone-lead">Варианты, отмеченные для финального обсуждения Алтаном и Тамарой. Используйте «Экспорт подборки» или «Печать» для передачи декоратору.</p>
      `;
      return;
    }
    if (searchQuery) {
      header.innerHTML = `
        <div class="zone-header-top">
          <h2>Результаты поиска: «${escapeHtml(searchQuery)}»</h2>
          <span class="zone-badge">Найдено: ${entries.length}</span>
        </div>
        <p class="zone-lead">Показаны подходящие варианты по всем 11 зонам оформления и праздничному финалу.</p>
      `;
      return;
    }

    const zone = zones.find((z) => z.id === activeZoneId) || zones[0];
    const callout = zone.note
      ? `<div class="zone-callout ${zone.note.kind === 'info' ? 'is-info' : ''}">${escapeHtml(zone.note.text)}</div>`
      : '';
    header.innerHTML = `
      <div class="zone-header-top">
        <h2>${escapeHtml(zone.title)}</h2>
        <span class="zone-badge">${entries.length} из ${zone.variants.length} вариантов</span>
      </div>
      <p class="zone-lead">${escapeHtml(zone.lead)}</p>
      ${callout}
    `;
  }

  function renderGrid(entries) {
    const grid = el('catalog-grid');
    const empty = el('empty-results');
    grid.innerHTML = '';
    empty.hidden = entries.length > 0;
    modalItems = entries;

    entries.forEach((entry, idxInGrid) => {
      const { zone, variant, index } = entry;
      const isFav = favorites.has(variant.id);

      const card = document.createElement('article');
      card.className = 'variant-card' + (isFav ? ' is-fav' : '');
      card.dataset.variantId = variant.id;
      card.dataset.zoneId = zone.id;

      const visualBtn = document.createElement('button');
      visualBtn.type = 'button';
      visualBtn.className = 'card-visual-btn';
      visualBtn.setAttribute('aria-label', `Открыть подробности: ${variant.title}`);
      visualBtn.innerHTML = window.renderCatalogIllustration(zone.id, variant, index);
      visualBtn.addEventListener('click', () => openDetail(idxInGrid));

      const body = document.createElement('div');
      body.className = 'card-body';

      const head = document.createElement('div');
      head.className = 'card-head';

      const titleWrap = document.createElement('div');
      const numLabel = onlyFavorites || searchQuery ? `${zone.shortTitle} · #${index + 1}` : `Вариант ${String(index + 1).padStart(2, '0')}`;
      titleWrap.innerHTML = `<div class="card-num">${escapeHtml(numLabel)}</div><h3 class="card-title"></h3>`;
      titleWrap.querySelector('.card-title').textContent = variant.title;

      const favBtn = document.createElement('button');
      favBtn.type = 'button';
      favBtn.className = 'fav-btn' + (isFav ? ' is-active' : '');
      favBtn.setAttribute('aria-pressed', String(isFav));
      favBtn.setAttribute('aria-label', isFav ? `Убрать «${variant.title}» из избранного` : `Добавить «${variant.title}» в избранное`);
      favBtn.innerHTML = '<svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6"><path d="M12 17.3l-5.6 3.2 1.4-6.2L3 10.1l6.3-.6L12 3.7l2.7 5.8 6.3.6-4.8 4.2 1.4 6.2z"/></svg>';
      favBtn.addEventListener('click', () => toggleFavorite(variant.id));

      head.appendChild(titleWrap);
      head.appendChild(favBtn);

      const desc = document.createElement('p');
      desc.className = 'card-desc';
      desc.textContent = variant.desc;

      const meta = document.createElement('div');
      meta.className = 'card-meta-row';
      const swatches = (variant.palette || []).map((hex) => `<i style="background:${hex}" title="${hex}"></i>`).join('');
      const rightMeta = variant.budget
        ? `<span class="card-budget-pill">${escapeHtml(variant.budget)}</span>`
        : `<span>${escapeHtml(variant.placement || '')}</span>`;
      meta.innerHTML = `<span class="card-palette" aria-hidden="true">${swatches}</span>${rightMeta}`;

      body.appendChild(head);
      body.appendChild(desc);
      body.appendChild(meta);

      card.appendChild(visualBtn);
      card.appendChild(body);
      grid.appendChild(card);
    });
  }

  function openDetail(idx) {
    if (!modalItems[idx]) return;
    modalIndex = idx;
    renderModalContent(modalItems[idx]);
    const dlg = el('detail-dialog');
    if (typeof dlg.showModal === 'function' && !dlg.open) dlg.showModal();
  }

  function renderModalContent(entry) {
    const { zone, variant, index } = entry;
    const isFav = favorites.has(variant.id);
    el('detail-zone').textContent = `${zone.title} · Вариант ${index + 1}`;
    el('detail-title').textContent = variant.title;
    el('detail-visual').innerHTML = window.renderCatalogIllustration(zone.id, variant, index);
    el('detail-desc').textContent = variant.desc;

    const specs = [
      ['Материалы', variant.materials || 'По согласованию с декоратором'],
      ['Размещение', variant.placement || 'Зал «На берегу» (предварительно)']
    ];
    if (variant.budget) specs.push(['Ориентир бюджета', variant.budget]);
    if (variant.rules) specs.push(['Правила и безопасность', variant.rules]);

    el('detail-specs').innerHTML = specs.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join('');

    const tagNames = { silk: 'Текстиль и шёлк', glass: 'Стекло и свет', wood: 'Дерево и бумага', flora: 'Флористика' };
    el('detail-tags').innerHTML = (variant.tags || [])
      .map((t) => `<span>${escapeHtml(tagNames[t] || t)}</span>`)
      .join('');

    const favBtn = el('detail-fav-btn');
    favBtn.textContent = isFav ? 'Убрать из избранного' : 'Добавить в избранное';
    favBtn.onclick = () => toggleFavorite(variant.id);

    el('detail-prev').disabled = modalIndex <= 0;
    el('detail-next').disabled = modalIndex >= modalItems.length - 1;
  }

  function exportShortlist() {
    const items = [];
    zones.forEach((z) => {
      z.variants.forEach((v) => {
        if (favorites.has(v.id)) {
          items.push({
            zone: z.title,
            id: v.id,
            title: v.title,
            materials: v.materials,
            placement: v.placement,
            budget: v.budget || null
          });
        }
      });
    });
    const payload = {
      wedding: 'Алтан и Тамара · 7 августа 2027 (Зал «На берегу», ~50 гостей, предварительно)',
      exportedAt: new Date().toISOString(),
      zadachnikStatus: 'Требуется сверка после входа в Задачник (особенно голосовое про стол с угощениями)',
      shortlistCount: items.length,
      items
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'wedding-decor-shortlist-2027.json';
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function render() {
    const entries = getVisibleEntries();
    renderNav();
    renderHeader(entries);
    renderGrid(entries);
  }

  // Event bindings
  el('catalog-search').addEventListener('input', (e) => {
    searchQuery = e.target.value.trim().toLowerCase();
    render();
  });

  document.querySelectorAll('#material-filters .filter-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTag = btn.dataset.tag;
      document.querySelectorAll('#material-filters .filter-chip').forEach((b) => b.classList.toggle('is-active', b === btn));
      render();
    });
  });

  el('btn-shortlist-toggle').addEventListener('click', () => {
    onlyFavorites = !onlyFavorites;
    el('btn-shortlist-toggle').setAttribute('aria-pressed', String(onlyFavorites));
    render();
  });

  el('btn-reset-filters').addEventListener('click', () => {
    activeTag = 'all';
    searchQuery = '';
    onlyFavorites = false;
    el('catalog-search').value = '';
    el('btn-shortlist-toggle').setAttribute('aria-pressed', 'false');
    document.querySelectorAll('#material-filters .filter-chip').forEach((b) => b.classList.toggle('is-active', b.dataset.tag === 'all'));
    render();
  });

  el('btn-export-shortlist').addEventListener('click', exportShortlist);
  el('btn-print').addEventListener('click', () => window.print());
  el('detail-close').addEventListener('click', () => el('detail-dialog').close());
  el('detail-prev').addEventListener('click', () => {
    if (modalIndex > 0) openDetail(modalIndex - 1);
  });
  el('detail-next').addEventListener('click', () => {
    if (modalIndex < modalItems.length - 1) openDetail(modalIndex + 1);
  });

  // Expose safe verification hook
  window.__catalogApi = {
    getZones: () => zones,
    selectZone: (id) => {
      activeZoneId = id;
      onlyFavorites = false;
      searchQuery = '';
      render();
    },
    getFavorites: () => [...favorites]
  };

  render();
})();
