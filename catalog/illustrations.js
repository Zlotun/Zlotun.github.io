'use strict';

// Parametric editorial SVG illustrator for every wedding zone & variant.
// Uses strictly the reference palette: Espresso #331F17, Cocoa #694633, Mocha #8F7361, Champagne #CAB299, Pearl #E6D6C7, Paper #FAF7F2.
window.renderCatalogIllustration = function renderCatalogIllustration(zoneId, variant, index) {
  const P = {
    ink: '#331F17',
    cocoa: '#694633',
    mocha: '#8F7361',
    champ: '#CAB299',
    pearl: '#E6D6C7',
    paper: '#FAF7F2',
    white: '#FFFFFF',
    sand: '#F1E8DC',
    sage: '#6E7B68'
  };

  const v = variant.visual || {};
  const tone = v.tone || [P.ink, P.cocoa, P.champ, P.pearl][index % 4];
  const accent = v.accent || [P.champ, P.mocha, P.cocoa, P.ink][(index + 1) % 4];
  const bgTop = v.dark ? '#3A251C' : index % 3 === 0 ? '#FBF9F5' : index % 3 === 1 ? '#F6EFE6' : '#F9F5EE';
  const bgBot = v.dark ? '#261711' : '#EFE5D8';
  const strokeMain = v.dark ? P.champ : P.ink;
  const uid = `g_${zoneId}_${index}`.replace(/[^a-z0-9_]/gi, '');

  const candle = (x, y, h = 24, glass = false) => {
    const flame = `<ellipse cx="${x}" cy="${y - h - 4}" rx="2.4" ry="4.5" fill="#F4C983"/><ellipse cx="${x}" cy="${y - h - 3.5}" rx="1.2" ry="2.2" fill="#FFF8E8"/>`;
    const body = `<rect x="${x - 3.2}" y="${y - h}" width="6.4" height="${h}" rx="1.5" fill="${P.white}" stroke="${P.mocha}" stroke-width="0.7"/>`;
    const cyl = glass ? `<rect x="${x - 7.5}" y="${y - h - 10}" width="15" height="${h + 10}" rx="2" fill="rgba(255,255,255,0.22)" stroke="${P.mocha}" stroke-width="0.9"/>` : '';
    return body + flame + cyl;
  };

  const photoPlaceholder = (x, y, w, h, label = 'Фото · placeholder', rounded = 2) => `
    <g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rounded}" fill="${P.sand}" stroke="${P.mocha}" stroke-width="1"/>
      <rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="${Math.max(0, rounded - 1)}" fill="${P.pearl}" opacity="0.55"/>
      <path d="M${x + 6} ${y + h - 8} L${x + w * 0.36} ${y + h * 0.56} L${x + w * 0.58} ${y + h * 0.74} L${x + w * 0.78} ${y + h * 0.48} L${x + w - 6} ${y + h - 8} Z" fill="${P.mocha}" opacity="0.34"/>
      <circle cx="${x + w * 0.3}" cy="${y + h * 0.34}" r="${Math.min(w, h) * 0.085}" fill="${P.white}" opacity="0.8"/>
      <text x="${x + w / 2}" y="${y + h - 10}" text-anchor="middle" font-size="${Math.max(7.2, Math.min(9.5, w * 0.085))}" fill="${P.ink}" opacity="0.72" font-family="sans-serif">${label}</text>
    </g>
  `;

  const floralCluster = (cx, cy, scale = 1, colorA = P.white, colorB = P.pearl) => `
    <g transform="translate(${cx},${cy}) scale(${scale})">
      <ellipse cx="-14" cy="4" rx="12" ry="5" transform="rotate(-24 -14 4)" fill="${P.sage}" opacity="0.62"/>
      <ellipse cx="14" cy="5" rx="12" ry="5" transform="rotate(22 14 5)" fill="${P.sage}" opacity="0.58"/>
      <circle cx="-8" cy="-1" r="7.5" fill="${colorB}" stroke="${P.mocha}" stroke-width="0.6"/>
      <circle cx="8" cy="0" r="7" fill="${colorA}" stroke="${P.mocha}" stroke-width="0.6"/>
      <circle cx="0" cy="-6" r="8.5" fill="${colorA}" stroke="${P.mocha}" stroke-width="0.7"/>
      <circle cx="0" cy="-6" r="3" fill="${P.champ}" opacity="0.65"/>
    </g>
  `;

  const silkDrape = (x1, y1, x2, y2, fill = P.champ, op = 0.75) => `
    <path d="M${x1} ${y1} Q${(x1 + x2) / 2 - 14} ${(y1 + y2) / 2 + 12} ${x2} ${y2} L${x2 + 14} ${y2} Q${(x1 + x2) / 2 + 4} ${(y1 + y2) / 2 + 4} ${x1 + 12} ${y1} Z" fill="${fill}" opacity="${op}"/>
  `;

  let scene = '';

  if (zoneId === 'welcome') {
    const shapes = [
      // 0: Monolith + draped silk
      () => `<rect x="132" y="34" width="96" height="172" rx="4" fill="${P.white}" stroke="${P.cocoa}" stroke-width="1.4"/>
        ${silkDrape(132, 42, 114, 206, P.champ, 0.82)}
        <text x="180" y="96" text-anchor="middle" font-size="16" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Алтан &amp; Тамара</text>
        <text x="180" y="114" text-anchor="middle" font-size="9" fill="${P.mocha}" font-family="sans-serif">07 · 08 · 2027</text>
        <line x1="158" y1="126" x2="202" y2="126" stroke="${P.champ}" stroke-width="1"/>
        ${floralCluster(224, 198, 1.05)}`,
      // 1: Tall arched bronze mirror
      () => `<path d="M132 208 V86 A48 48 0 0 1 228 86 V208 Z" fill="url(#${uid}_m)" stroke="${P.cocoa}" stroke-width="3"/>
        <path d="M140 76 L216 142" stroke="${P.white}" stroke-width="10" opacity="0.22"/>
        <text x="180" y="98" text-anchor="middle" font-size="13.5" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Добро пожаловать</text>
        <text x="180" y="116" text-anchor="middle" font-size="10.5" fill="${P.cocoa}" font-family="Cormorant,serif">Алтан и Тамара</text>
        ${candle(108, 208, 28, true)}${candle(252, 208, 22, true)}`,
      // 2: Two-panel espresso & ivory screen
      () => `<rect x="86" y="42" width="88" height="164" rx="2" fill="${P.ink}" stroke="${P.cocoa}" stroke-width="1.2"/>
        <rect x="178" y="34" width="96" height="172" rx="2" fill="${P.white}" stroke="${P.mocha}" stroke-width="1.2"/>
        <text x="130" y="120" text-anchor="middle" font-size="15" font-style="italic" fill="${P.champ}" font-family="Cormorant,serif">A &amp; T</text>
        <text x="226" y="96" text-anchor="middle" font-size="15" fill="${P.ink}" font-family="Cormorant,serif">Добро</text>
        <text x="226" y="114" text-anchor="middle" font-size="15" fill="${P.ink}" font-family="Cormorant,serif">пожаловать</text>
        ${floralCluster(176, 198, 1.2, P.pearl, P.champ)}`,
      // 3: 3 fluted plinths + sign + candles
      () => `<rect x="82" y="126" width="44" height="82" fill="${P.pearl}" stroke="${P.mocha}" stroke-width="1"/>
        <rect x="152" y="98" width="56" height="110" fill="${P.white}" stroke="${P.mocha}" stroke-width="1"/>
        <rect x="234" y="138" width="42" height="70" fill="${P.sand}" stroke="${P.mocha}" stroke-width="1"/>
        <rect x="142" y="44" width="76" height="54" rx="3" fill="${P.white}" stroke="${P.ink}" stroke-width="1.2"/>
        <text x="180" y="75" text-anchor="middle" font-size="13" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Алтан и Тамара</text>
        ${candle(104, 126, 26)}${candle(255, 138, 22)}${floralCluster(180, 96, 0.85)}`,
      // 4: Hanging linen banner in bronze frame
      () => `<rect x="112" y="30" width="136" height="178" fill="none" stroke="${P.cocoa}" stroke-width="2.6"/>
        <path d="M126 38 H234 V178 Q180 188 126 178 Z" fill="${P.paper}" stroke="${P.champ}" stroke-width="1"/>
        <text x="180" y="96" text-anchor="middle" font-size="17" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Добро пожаловать</text>
        <text x="180" y="118" text-anchor="middle" font-size="11" fill="${P.cocoa}" font-family="sans-serif">7 августа 2027</text>
        ${floralCluster(248, 198, 1.1)}`,
      // 5: Glass panel on travertine blocks
      () => `<rect x="104" y="176" width="48" height="32" fill="${P.champ}" stroke="${P.mocha}"/>
        <rect x="208" y="176" width="48" height="32" fill="${P.champ}" stroke="${P.mocha}"/>
        <rect x="116" y="48" width="128" height="132" rx="3" fill="rgba(255,255,255,0.62)" stroke="${P.mocha}" stroke-width="1.3"/>
        <text x="180" y="106" text-anchor="middle" font-size="18" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Алтан и Тамара</text>
        <text x="180" y="128" text-anchor="middle" font-size="10" fill="${P.cocoa}" font-family="sans-serif">Зал «На берегу»</text>
        ${floralCluster(128, 174, 0.9)}`,
      // 6: Candle corridor + minimal welcome plaque
      () => `<path d="M148 56 H212 V188 H148 Z" fill="${P.white}" stroke="${P.ink}" stroke-width="1.2"/>
        <text x="180" y="106" text-anchor="middle" font-size="14" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Добро</text>
        <text x="180" y="124" text-anchor="middle" font-size="14" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">пожаловать</text>
        ${candle(92, 208, 34, true)}${candle(120, 208, 22, true)}${candle(240, 208, 24, true)}${candle(268, 208, 36, true)}`,
      // 7: Espresso architectural portal
      () => `<rect x="104" y="34" width="152" height="174" rx="2" fill="${P.ink}"/>
        <rect x="120" y="50" width="120" height="142" fill="${P.sand}"/>
        <rect x="132" y="64" width="96" height="114" fill="${P.white}" stroke="${P.champ}"/>
        <text x="180" y="114" text-anchor="middle" font-size="16" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Алтан &amp; Тамара</text>
        <text x="180" y="134" text-anchor="middle" font-size="9.5" fill="${P.cocoa}" font-family="sans-serif">07.08.2027</text>`,
      // 8: Sculptural cylinder podium + champagne tower accent
      () => `<rect x="106" y="118" width="68" height="90" rx="8" fill="${P.pearl}" stroke="${P.mocha}"/>
        <rect x="200" y="64" width="76" height="144" rx="38" fill="${P.white}" stroke="${P.cocoa}" stroke-width="1.2"/>
        <path d="M126 118 L140 94 L154 118 Z" fill="${P.champ}" opacity="0.7" stroke="${P.cocoa}"/>
        <text x="238" y="124" text-anchor="middle" font-size="13" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Welcome</text>
        <text x="238" y="142" text-anchor="middle" font-size="9.5" fill="${P.cocoa}" font-family="sans-serif">А &amp; Т</text>`,
      // 9: Three floating silk ribbons + slim board
      () => `${silkDrape(102, 34, 94, 208, P.cocoa, 0.78)}${silkDrape(126, 34, 120, 208, P.mocha, 0.72)}${silkDrape(150, 34, 146, 208, P.pearl, 0.85)}
        <rect x="174" y="48" width="96" height="156" rx="3" fill="${P.white}" stroke="${P.ink}" stroke-width="1.2"/>
        <text x="222" y="110" text-anchor="middle" font-size="15" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Алтан и Тамара</text>
        <text x="222" y="130" text-anchor="middle" font-size="9" fill="${P.mocha}" font-family="sans-serif">Рады видеть вас</text>`,
      // 10: Cotton paper scroll on bronze rod
      () => `<line x1="108" y1="44" x2="252" y2="44" stroke="${P.cocoa}" stroke-width="3.5" stroke-linecap="round"/>
        <path d="M124 44 H236 V186 Q180 198 124 186 Z" fill="${P.white}" stroke="${P.champ}" stroke-width="1.2"/>
        <text x="180" y="102" text-anchor="middle" font-size="18" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Добро пожаловать</text>
        <text x="180" y="126" text-anchor="middle" font-size="10.5" fill="${P.cocoa}" font-family="sans-serif">7 августа 2027</text>
        ${floralCluster(180, 198, 0.95)}`,
      // 11: Slim espresso console at entrance
      () => `<rect x="86" y="124" width="188" height="10" fill="${P.ink}"/>
        <rect x="98" y="134" width="7" height="74" fill="${P.ink}"/><rect x="255" y="134" width="7" height="74" fill="${P.ink}"/>
        <rect x="140" y="54" width="80" height="70" fill="${P.white}" stroke="${P.cocoa}" stroke-width="1.5"/>
        <text x="180" y="92" text-anchor="middle" font-size="15" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">А &amp; Т</text>
        ${floralCluster(114, 118, 0.85)}${candle(244, 124, 24)}`
    ];
    scene = shapes[index % shapes.length]();
  } else if (zoneId === 'presidium') {
    const backdrop = [
      // layered arches, silk wall, open water window, candle wall, bronze frame, dark cocoa panel
      `<path d="M104 146 V68 A76 48 0 0 1 256 68 V146" fill="${P.pearl}" opacity="0.55" stroke="${P.mocha}"/>`,
      `<path d="M74 146 V74 A46 34 0 0 1 166 74 V146 M134 146 V56 A46 38 0 0 1 226 56 V146 M194 146 V74 A46 34 0 0 1 286 74 V146" fill="${P.sand}" stroke="${P.cocoa}" stroke-width="1.1"/>`,
      `<rect x="52" y="36" width="256" height="96" fill="rgba(255,255,255,0.45)" stroke="${P.champ}"/><path d="M52 108 Q180 96 308 110" fill="none" stroke="${P.mocha}" opacity="0.45"/>`,
      `<rect x="88" y="36" width="184" height="108" fill="none" stroke="${P.cocoa}" stroke-width="2"/>${silkDrape(92, 38, 118, 146, P.pearl, 0.85)}${silkDrape(254, 38, 228, 146, P.pearl, 0.85)}`,
      `<rect x="108" y="38" width="144" height="108" rx="4" fill="${P.ink}" opacity="0.9"/><text x="180" y="84" text-anchor="middle" font-size="22" font-style="italic" fill="${P.champ}" font-family="Cormorant,serif">А &amp; Т</text>`,
      `${candle(88, 144, 48, true)}${candle(118, 144, 34, true)}${candle(242, 144, 34, true)}${candle(272, 144, 48, true)}`
    ][index % 6];

    const tableColor = index % 4 === 1 ? P.cocoa : index % 4 === 3 ? P.ink : P.white;
    const skirtDetail = index % 3 === 0
      ? silkDrape(76, 146, 108, 206, P.champ, 0.65) + silkDrape(262, 146, 232, 206, P.champ, 0.65)
      : index % 3 === 1
      ? `<g stroke="${P.mocha}" opacity="0.35">${Array.from({ length: 14 }, (_, k) => `<line x1="${82 + k * 15}" y1="148" x2="${82 + k * 15}" y2="206"/>`).join('')}</g>`
      : `<rect x="74" y="146" width="212" height="14" fill="${P.champ}" opacity="0.5"/>`;

    const florals = index % 2 === 0
      ? floralCluster(112, 144, 0.95) + floralCluster(180, 146, 1.15) + floralCluster(248, 144, 0.95)
      : floralCluster(88, 198, 1.25) + floralCluster(180, 144, 0.85) + candle(248, 146, 24) + candle(264, 146, 18);

    // Two couple chairs peeking behind
    const chairs = `<rect x="134" y="114" width="32" height="32" rx="8" fill="${P.cocoa}" opacity="0.82"/><rect x="194" y="114" width="32" height="32" rx="8" fill="${P.cocoa}" opacity="0.82"/>`;
    scene = `${backdrop}${chairs}
      <rect x="74" y="146" width="212" height="60" rx="${index === 9 ? 22 : 4}" fill="${tableColor}" stroke="${P.cocoa}" stroke-width="1.4"/>
      ${skirtDetail}${florals}
      ${candle(144, 146, 20)}${candle(216, 146, 20)}`;
  } else if (zoneId === 'guest-tables') {
    // Top-angled 3/4 rectangular table (6-8 seats) with distinct runner, florals, candles, napkins
    const runnerCol = [P.mocha, P.champ, P.ink, P.pearl][index % 4];
    const napkinCol = [P.cocoa, P.pearl, P.ink, P.champ][(index + 1) % 4];
    const seatN = index % 3 === 0 ? 4 : 3;
    const seats = [];
    for (let i = 0; i < seatN; i++) {
      const x = 92 + (176 * i) / (seatN - 1);
      seats.push(`<rect x="${x - 14}" y="58" width="28" height="16" rx="5" fill="${P.cocoa}" opacity="0.82"/>`);
      seats.push(`<rect x="${x - 14}" y="182" width="28" height="16" rx="5" fill="${P.cocoa}" opacity="0.82"/>`);
      seats.push(`<circle cx="${x}" cy="96" r="11" fill="${P.white}" stroke="${P.champ}" stroke-width="1.2"/>`);
      seats.push(`<rect x="${x - 5}" y="91" width="10" height="10" rx="1" fill="${napkinCol}" opacity="0.85"/>`);
      seats.push(`<circle cx="${x}" cy="160" r="11" fill="${P.white}" stroke="${P.champ}" stroke-width="1.2"/>`);
      seats.push(`<rect x="${x - 5}" y="155" width="10" height="10" rx="1" fill="${napkinCol}" opacity="0.85"/>`);
    }
    const centerDecor = index % 3 === 0
      ? floralCluster(125, 128, 0.78) + floralCluster(180, 128, 0.92) + floralCluster(235, 128, 0.78)
      : index % 3 === 1
      ? candle(106, 134, 22, true) + floralCluster(155, 128, 0.85) + candle(205, 134, 26, true) + floralCluster(254, 128, 0.85)
      : `<rect x="166" y="114" width="28" height="28" rx="4" fill="${P.ink}"/><text x="180" y="132" text-anchor="middle" font-size="13" fill="${P.champ}" font-family="Cormorant,serif">0${(index % 6) + 1}</text>${candle(118, 134, 20)}${candle(242, 134, 20)}`;

    scene = `${seats.join('')}
      <rect x="64" y="80" width="232" height="96" rx="6" fill="${P.white}" stroke="${P.cocoa}" stroke-width="1.5"/>
      <rect x="64" y="176" width="232" height="8" rx="2" fill="${P.pearl}"/>
      <rect x="74" y="116" width="212" height="24" rx="3" fill="${runnerCol}" opacity="0.34"/>
      ${centerDecor}`;
  } else if (zoneId === 'easel') {
    const isTwin = index === 9;
    const isArched = index === 3;
    const darkBoard = index === 8;
    const boardFill = darkBoard ? P.ink : P.white;
    const easelLegs = isTwin
      ? `<path d="M110 44 L82 212 M110 44 L138 212 M250 44 L222 212 M250 44 L278 212" stroke="${P.cocoa}" stroke-width="3.2" stroke-linecap="round"/>`
      : `<path d="M180 28 L112 214 M180 28 L248 214 M180 28 V194" stroke="${P.ink}" stroke-width="3.8" stroke-linecap="round"/>
         <line x1="112" y1="168" x2="248" y2="168" stroke="${P.cocoa}" stroke-width="4" stroke-linecap="round"/>`;

    let board = '';
    if (isTwin) {
      board = `<rect x="66" y="64" width="88" height="106" rx="3" fill="${P.white}" stroke="${P.cocoa}"/>
        ${photoPlaceholder(76, 76, 68, 72, 'Алтан · детство')}
        <rect x="206" y="64" width="88" height="106" rx="3" fill="${P.white}" stroke="${P.cocoa}"/>
        ${photoPlaceholder(216, 76, 68, 72, 'Тамара · детство')}`;
    } else if (isArched) {
      board = `<path d="M120 166 V84 A60 44 0 0 1 240 84 V166 Z" fill="${P.white}" stroke="${P.cocoa}" stroke-width="1.4"/>
        ${photoPlaceholder(132, 76, 44, 36, 'Фото 1')}${photoPlaceholder(184, 76, 44, 36, 'Фото 2')}
        ${photoPlaceholder(132, 120, 44, 36, 'Фото 3')}${photoPlaceholder(184, 120, 44, 36, 'Фото 4')}`;
    } else if (index % 3 === 0) {
      board = `<rect x="116" y="48" width="128" height="118" rx="3" fill="${boardFill}" stroke="${P.cocoa}" stroke-width="1.5"/>
        ${photoPlaceholder(126, 64, 50, 74, 'Он · фото')}${photoPlaceholder(184, 64, 50, 74, 'Она · фото')}
        <text x="180" y="156" text-anchor="middle" font-size="9" fill="${darkBoard ? P.champ : P.cocoa}" font-family="Cormorant,serif">Наши детские кадры</text>`;
    } else if (index % 3 === 1) {
      board = `<rect x="112" y="46" width="136" height="120" rx="3" fill="${boardFill}" stroke="${P.cocoa}" stroke-width="1.5"/>
        ${photoPlaceholder(120, 56, 36, 44, '1')}${photoPlaceholder(162, 56, 36, 44, '2')}${photoPlaceholder(204, 56, 36, 44, '3')}
        ${photoPlaceholder(120, 108, 36, 44, '4')}${photoPlaceholder(162, 108, 36, 44, '5')}${photoPlaceholder(204, 108, 36, 44, '6')}`;
    } else {
      board = `<rect x="116" y="46" width="128" height="120" rx="3" fill="${boardFill}" stroke="${P.cocoa}" stroke-width="1.5"/>
        ${silkDrape(116, 48, 104, 170, P.champ, 0.72)}
        ${photoPlaceholder(132, 58, 96, 44, 'Детство · placeholder')}
        ${photoPlaceholder(132, 110, 96, 44, 'Детство · placeholder')}`;
    }
    const extras = index === 11 ? candle(86, 212, 30, true) + candle(274, 212, 24, true) : floralCluster(234, 166, 0.85);
    scene = `${easelLegs}${board}${extras}`;
  } else if (zoneId === 'stand-150x100') {
    const portrait = index === 3;
    const dark = index === 4;
    const panelFill = dark ? P.ink : index === 7 ? P.sand : P.white;
    const textCol = dark ? P.champ : P.ink;
    const subCol = dark ? P.pearl : P.cocoa;
    const tableBlock = (x, y, w, h, title) => `
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${dark ? P.paper : P.paper}" stroke="${P.champ}" stroke-width="0.8"/>
      <text x="${x + w / 2}" y="${y + 10}" text-anchor="middle" font-size="6.8" font-weight="600" fill="${P.ink}" font-family="sans-serif">${title}</text>
      <line x1="${x + 5}" y1="${y + 16}" x2="${x + w - 5}" y2="${y + 16}" stroke="${P.mocha}" stroke-width="0.9"/>
      <line x1="${x + 5}" y1="${y + 22}" x2="${x + w - 8}" y2="${y + 22}" stroke="${P.mocha}" stroke-width="0.9"/>
      <line x1="${x + 5}" y1="${y + 28}" x2="${x + w - 6}" y2="${y + 28}" stroke="${P.mocha}" stroke-width="0.9"/>
    `;

    if (portrait) {
      scene = `<rect x="116" y="24" width="128" height="190" rx="3" fill="${panelFill}" stroke="${P.cocoa}" stroke-width="1.6"/>
        ${photoPlaceholder(136, 36, 88, 54, 'Пара · 100×150', 22)}
        <text x="180" y="106" text-anchor="middle" font-size="13" font-style="italic" fill="${textCol}" font-family="Cormorant,serif">Алтан и Тамара · Рассадка</text>
        ${tableBlock(128, 114, 48, 38, 'Стол 1')}${tableBlock(184, 114, 48, 38, 'Стол 2')}
        ${tableBlock(128, 158, 48, 38, 'Стол 3')}${tableBlock(184, 158, 48, 38, 'Стол 4')}
        <text x="180" y="228" text-anchor="middle" font-size="8.5" fill="${P.mocha}" font-family="sans-serif">Пропорция 100 × 150 см</text>`;
    } else {
      // Exact 3:2 proportion (252 × 168 px => 150×100 cm!)
      let inner = '';
      if (index % 3 === 0) {
        // Left photos, right seating plan
        inner = `${photoPlaceholder(66, 48, 72, 62, 'Пара · фото 1')}
          ${photoPlaceholder(66, 118, 72, 62, 'Пара · фото 2')}
          <text x="224" y="64" text-anchor="middle" font-size="14" font-style="italic" fill="${textCol}" font-family="Cormorant,serif">Алтан и Тамара</text>
          <text x="224" y="76" text-anchor="middle" font-size="7.5" fill="${subCol}" font-family="sans-serif">ПЛАН РАССАДКИ · 07.08.2027</text>
          ${tableBlock(152, 86, 44, 42, 'Стол 1')}${tableBlock(202, 86, 44, 42, 'Стол 2')}${tableBlock(252, 86, 44, 42, 'Стол 3')}
          ${tableBlock(152, 134, 44, 42, 'Стол 4')}${tableBlock(202, 134, 44, 42, 'Стол 5')}${tableBlock(252, 134, 44, 42, 'Стол 6')}`;
      } else if (index % 3 === 1) {
        // Center couple portrait + flanking seating columns
        inner = `<text x="180" y="56" text-anchor="middle" font-size="14" font-style="italic" fill="${textCol}" font-family="Cormorant,serif">Алтан и Тамара · 7 августа 2027</text>
          ${photoPlaceholder(144, 68, 72, 110, 'Совместное фото')}
          ${tableBlock(66, 68, 66, 32, 'Стол 1')}${tableBlock(66, 106, 66, 32, 'Стол 2')}${tableBlock(66, 144, 66, 32, 'Стол 3')}
          ${tableBlock(228, 68, 66, 32, 'Стол 4')}${tableBlock(228, 106, 66, 32, 'Стол 5')}${tableBlock(228, 144, 66, 32, 'Стол 6')}`;
      } else {
        // Top photo gallery strip + inscription + seating grid below
        inner = `${photoPlaceholder(68, 44, 50, 44, 'Фото 1')}${photoPlaceholder(124, 44, 50, 44, 'Фото 2')}${photoPlaceholder(186, 44, 50, 44, 'Фото 3')}${photoPlaceholder(242, 44, 50, 44, 'Фото 4')}
          <text x="180" y="104" text-anchor="middle" font-size="13" font-style="italic" fill="${textCol}" font-family="Cormorant,serif">Добро пожаловать на наш ужин</text>
          ${tableBlock(68, 114, 34, 68, 'С1')}${tableBlock(106, 114, 34, 68, 'С2')}${tableBlock(144, 114, 34, 68, 'С3')}
          ${tableBlock(182, 114, 34, 68, 'С4')}${tableBlock(220, 114, 34, 68, 'С5')}${tableBlock(258, 114, 34, 68, 'С6')}`;
      }
      scene = `<rect x="54" y="34" width="252" height="168" rx="3" fill="${panelFill}" stroke="${P.cocoa}" stroke-width="1.6"/>
        ${index === 6 ? silkDrape(54, 34, 82, 198, P.champ, 0.6) : ''}
        ${inner}
        <line x1="54" y1="214" x2="306" y2="214" stroke="${P.mocha}" stroke-width="0.9"/>
        <text x="180" y="226" text-anchor="middle" font-size="8.5" fill="${P.mocha}" font-family="sans-serif">Формат 150 × 100 см (3:2)</text>`;
    }
  } else if (zoneId === 'ceremony') {
    // Open horizon shore backdrop + distinct ceremony architectures + guest rows
    const horizon = `<path d="M24 148 Q180 138 336 148 L336 216 L24 216 Z" fill="${P.sand}" opacity="0.65"/>
      <path d="M24 118 Q180 112 336 118" fill="none" stroke="${P.mocha}" opacity="0.35" stroke-dasharray="4 4"/>`;
    const aisle = `<polygon points="154,142 206,142 238,216 122,216" fill="${index === 10 ? P.champ : P.white}" opacity="${index === 10 ? 0.45 : 0.72}" stroke="${P.champ}" stroke-width="0.8"/>`;
    const archTypes = [
      `${floralCluster(122, 108, 1.3)}${floralCluster(238, 114, 1.15)}<rect x="114" y="114" width="16" height="32" fill="${P.pearl}"/><rect x="230" y="120" width="16" height="26" fill="${P.pearl}"/>`,
      `<path d="M116 144 Q180 162 244 144" fill="none" stroke="${P.sage}" stroke-width="5" opacity="0.5"/>${floralCluster(128, 140, 1.0)}${floralCluster(180, 148, 1.15)}${floralCluster(232, 140, 1.0)}`,
      `<path d="M126 144 V66 A54 44 0 0 1 234 66 V144" fill="none" stroke="${P.cocoa}" stroke-width="2.4"/>${silkDrape(124, 62, 114, 144, P.white, 0.88)}${silkDrape(224, 62, 232, 144, P.champ, 0.72)}`,
      `<rect x="110" y="54" width="140" height="90" fill="none" stroke="${P.ink}" stroke-width="3.2"/>${floralCluster(116, 58, 1.1)}${floralCluster(246, 140, 1.0)}`
    ];
    const chairs = Array.from({ length: 4 }, (_, r) => {
      const y = 158 + r * 14;
      const spread = r * 7;
      return `<rect x="${92 - spread}" y="${y}" width="20" height="8" rx="2" fill="${P.cocoa}" opacity="0.72"/>
        <rect x="${66 - spread}" y="${y}" width="20" height="8" rx="2" fill="${P.cocoa}" opacity="0.55"/>
        <rect x="${248 + spread}" y="${y}" width="20" height="8" rx="2" fill="${P.cocoa}" opacity="0.72"/>
        <rect x="${274 + spread}" y="${y}" width="20" height="8" rx="2" fill="${P.cocoa}" opacity="0.55"/>`;
    }).join('');
    scene = `${horizon}${aisle}${archTypes[index % archTypes.length]}${chairs}`;
  } else if (zoneId === 'treats-table') {
    const linen = index % 3 === 1 ? P.sand : P.white;
    const tierStyle = index % 4;
    let tops = '';
    if (tierStyle === 0) {
      tops = `<rect x="92" y="110" width="54" height="10" rx="3" fill="${P.pearl}" stroke="${P.mocha}"/>
        <rect x="115" y="120" width="8" height="22" fill="${P.mocha}"/>
        <rect x="150" y="92" width="60" height="10" rx="3" fill="${P.white}" stroke="${P.cocoa}"/>
        <rect x="176" y="102" width="8" height="40" fill="${P.cocoa}"/>
        <rect x="218" y="114" width="52" height="10" rx="3" fill="${P.champ}" stroke="${P.mocha}"/>
        <circle cx="108" cy="105" r="5" fill="${P.cocoa}"/><circle cx="122" cy="105" r="5" fill="${P.champ}"/>
        <circle cx="168" cy="87" r="6" fill="${P.pearl}" stroke="${P.mocha}"/><circle cx="184" cy="87" r="6" fill="${P.cocoa}"/>
        <circle cx="234" cy="109" r="5" fill="${P.ink}"/><circle cx="248" cy="109" r="5" fill="${P.pearl}"/>`;
    } else if (tierStyle === 1) {
      tops = `<path d="M104 142 A26 26 0 0 1 156 142 Z" fill="rgba(255,255,255,0.55)" stroke="${P.mocha}"/>
        <path d="M158 142 A28 28 0 0 1 214 142 Z" fill="rgba(255,255,255,0.55)" stroke="${P.mocha}"/>
        <path d="M216 142 A22 22 0 0 1 260 142 Z" fill="rgba(255,255,255,0.55)" stroke="${P.mocha}"/>
        <circle cx="130" cy="134" r="8" fill="${P.cocoa}"/><circle cx="186" cy="132" r="10" fill="${P.champ}"/><circle cx="238" cy="135" r="7" fill="${P.ink}"/>`;
    } else if (tierStyle === 2) {
      tops = `<rect x="92" y="128" width="76" height="12" rx="4" fill="${P.cocoa}" opacity="0.82"/>
        <rect x="192" y="128" width="76" height="12" rx="4" fill="${P.champ}"/>
        <circle cx="112" cy="122" r="6" fill="${P.pearl}"/><circle cx="130" cy="120" r="7" fill="${P.champ}"/><circle cx="148" cy="122" r="6" fill="${P.ink}"/>
        <rect x="208" y="88" width="38" height="40" rx="6" fill="rgba(255,255,255,0.68)" stroke="${P.mocha}"/>
        <rect x="211" y="102" width="32" height="24" rx="4" fill="${P.champ}" opacity="0.55"/>`;
    } else {
      tops = `<polygon points="180,74 156,142 204,142" fill="${P.champ}" stroke="${P.cocoa}" stroke-width="1"/>
        ${candle(104, 142, 26)}${candle(256, 142, 26)}
        <rect x="116" y="128" width="26" height="14" rx="2" fill="${P.ink}"/><text x="129" y="138" text-anchor="middle" font-size="7" fill="${P.pearl}">Меню</text>`;
    }
    scene = `<rect x="66" y="142" width="228" height="64" rx="4" fill="${linen}" stroke="${P.cocoa}" stroke-width="1.4"/>
      ${silkDrape(68, 144, 92, 206, P.champ, 0.52)}${tops}${floralCluster(86, 142, 0.72)}`;
  } else if (zoneId === 'interactive-table') {
    const mode = index % 4;
    let props = '';
    if (mode === 0) {
      // Guestbook + Polaroid placeholder
      props = `<rect x="96" y="96" width="78" height="48" rx="3" fill="${P.ink}" stroke="${P.champ}"/>
        <line x1="135" y1="96" x2="135" y2="144" stroke="${P.champ}" stroke-width="1"/>
        <text x="116" y="122" text-anchor="middle" font-size="8" fill="${P.champ}" font-family="Cormorant,serif">Пожелания</text>
        ${photoPlaceholder(194, 94, 62, 50, 'Полароид')}`;
    } else if (mode === 1) {
      // Keepsake box + 3 envelopes
      props = `<rect x="92" y="96" width="84" height="48" rx="3" fill="${P.white}" stroke="${P.cocoa}" stroke-width="1.4"/>
        <path d="M92 96 L134 122 L176 96" fill="none" stroke="${P.mocha}"/>
        <rect x="192" y="102" width="24" height="42" rx="2" fill="${P.pearl}" stroke="${P.mocha}"/>
        <rect x="220" y="94" width="24" height="50" rx="2" fill="${P.champ}" stroke="${P.cocoa}"/>
        <rect x="248" y="106" width="24" height="38" rx="2" fill="${P.sand}" stroke="${P.mocha}"/>`;
    } else if (mode === 2) {
      // Quiz cards / Bingo / Jenga
      props = `<rect x="94" y="88" width="54" height="56" rx="3" fill="${P.white}" stroke="${P.ink}"/>
        <text x="121" y="108" text-anchor="middle" font-size="8.5" font-weight="600" fill="${P.ink}">КВИЗ</text>
        <line x1="104" y1="118" x2="138" y2="118" stroke="${P.mocha}"/><line x1="104" y1="128" x2="138" y2="128" stroke="${P.mocha}"/>
        <rect x="172" y="84" width="52" height="60" rx="3" fill="${P.sand}" stroke="${P.cocoa}"/>
        <rect x="180" y="94" width="36" height="10" fill="${P.champ}"/><rect x="180" y="108" width="36" height="10" fill="${P.mocha}" opacity="0.6"/><rect x="180" y="122" width="36" height="10" fill="${P.champ}"/>
        <rect x="240" y="108" width="26" height="36" rx="3" fill="${P.cocoa}"/>`;
    } else {
      // Audio retro phone / map / wheel
      props = `<rect x="108" y="108" width="54" height="36" rx="8" fill="${P.pearl}" stroke="${P.cocoa}" stroke-width="1.4"/>
        <circle cx="135" cy="126" r="10" fill="${P.white}" stroke="${P.mocha}"/>
        <path d="M106 106 Q135 90 164 106" fill="none" stroke="${P.ink}" stroke-width="6" stroke-linecap="round"/>
        <rect x="188" y="88" width="76" height="56" rx="3" fill="${P.white}" stroke="${P.mocha}"/>
        <text x="226" y="112" text-anchor="middle" font-size="9.5" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Оставьте тост</text>
        <text x="226" y="128" text-anchor="middle" font-size="7.5" fill="${P.mocha}">или игру-совет</text>`;
    }
    scene = `<rect x="66" y="144" width="228" height="62" rx="4" fill="${P.white}" stroke="${P.cocoa}" stroke-width="1.3"/>
      <rect x="76" y="154" width="208" height="42" fill="${P.sand}" opacity="0.5"/>${props}`;
  } else if (zoneId === 'tears-basket') {
    const vesselCol = [P.champ, P.ink, P.pearl, P.white][index % 4];
    const strokeV = index % 4 === 1 ? P.champ : P.cocoa;
    const isRound = index === 4 || index === 5;
    const tissuePacks = Array.from({ length: 5 }, (_, k) => {
      const tx = 114 + k * 28;
      const rot = (k - 2) * 5;
      return `<g transform="translate(${tx},124) rotate(${rot})">
        <rect x="-11" y="-26" width="22" height="34" rx="3" fill="${P.white}" stroke="${P.mocha}" stroke-width="1"/>
        <line x1="-11" y1="-10" x2="11" y2="-10" stroke="${P.champ}" stroke-width="3"/>
      </g>`;
    }).join('');
    const sign = `<rect x="138" y="42" width="84" height="44" rx="3" fill="${P.white}" stroke="${P.cocoa}"/>
      <text x="180" y="62" text-anchor="middle" font-size="11" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Для слёз счастья</text>
      <text x="180" y="76" text-anchor="middle" font-size="7.5" fill="${P.mocha}">А &amp; Т · 07.08.2027</text>`;
    const basket = isRound
      ? `<path d="M98 134 H262 Q250 198 180 198 Q110 198 98 134 Z" fill="${vesselCol}" stroke="${strokeV}" stroke-width="1.5"/>`
      : `<rect x="96" y="132" width="168" height="64" rx="10" fill="${vesselCol}" stroke="${strokeV}" stroke-width="1.5"/>
         <rect x="96" y="156" width="168" height="12" fill="${P.cocoa}" opacity="0.28"/>`;
    scene = `${sign}${tissuePacks}${basket}`;
  } else if (zoneId === 'kids-corner') {
    const variantType = index % 4;
    if (variantType === 0) {
      // Ivory teepee + cushions + mat
      scene = `<ellipse cx="180" cy="196" rx="116" ry="22" fill="${P.pearl}" stroke="${P.mocha}" stroke-width="0.9"/>
        <polygon points="180,38 112,190 248,190" fill="${P.white}" stroke="${P.cocoa}" stroke-width="1.5"/>
        <polygon points="180,96 154,190 206,190" fill="${P.sand}"/>
        <circle cx="144" cy="186" r="14" fill="${P.champ}"/><circle cx="218" cy="186" r="14" fill="${P.mocha}" opacity="0.75"/>
        <rect x="256" y="158" width="38" height="32" rx="4" fill="${P.cocoa}" opacity="0.82"/>`;
    } else if (variantType === 1) {
      // Low kids drawing table + 4 stools + paper roll
      scene = `<rect x="88" y="128" width="184" height="12" rx="4" fill="${P.champ}" stroke="${P.cocoa}"/>
        <rect x="102" y="140" width="8" height="58" fill="${P.cocoa}"/><rect x="250" y="140" width="8" height="58" fill="${P.cocoa}"/>
        <rect x="106" y="114" width="148" height="14" rx="2" fill="${P.white}" stroke="${P.mocha}"/>
        <circle cx="122" cy="176" r="16" fill="${P.pearl}" stroke="${P.mocha}"/>
        <circle cx="180" cy="182" r="16" fill="${P.sand}" stroke="${P.mocha}"/>
        <circle cx="238" cy="176" r="16" fill="${P.pearl}" stroke="${P.mocha}"/>
        <rect x="164" y="88" width="32" height="26" rx="3" fill="${P.cocoa}"/><line x1="172" y1="88" x2="170" y2="74" stroke="${P.ink}" stroke-width="2"/><line x1="184" y1="88" x2="188" y2="72" stroke="${P.mocha}" stroke-width="2"/>`;
    } else if (variantType === 2) {
      // Mini easels + crafts
      scene = `<path d="M126 70 L98 196 M126 70 L154 196 M234 70 L206 196 M234 70 L262 196" stroke="${P.cocoa}" stroke-width="3" stroke-linecap="round"/>
        <rect x="92" y="84" width="68" height="62" rx="3" fill="${P.white}" stroke="${P.mocha}"/>
        <rect x="200" y="84" width="68" height="62" rx="3" fill="${P.white}" stroke="${P.mocha}"/>
        <circle cx="126" cy="112" r="14" fill="${P.champ}" opacity="0.65"/>
        <path d="M214 128 Q234 94 254 128" fill="none" stroke="${P.cocoa}" stroke-width="2.5"/>`;
    } else {
      // Soft mat + wooden blocks + games crate
      scene = `<rect x="64" y="156" width="232" height="46" rx="14" fill="${P.pearl}" stroke="${P.mocha}"/>
        <rect x="96" y="118" width="44" height="44" rx="4" fill="${P.champ}" stroke="${P.cocoa}"/>
        <rect x="148" y="132" width="34" height="30" rx="4" fill="${P.white}" stroke="${P.mocha}"/>
        <rect x="192" y="106" width="68" height="56" rx="4" fill="${P.cocoa}" opacity="0.85"/>
        <text x="226" y="138" text-anchor="middle" font-size="10" fill="${P.pearl}" font-family="sans-serif">Игры</text>`;
    }
  } else if (zoneId === 'selfie-mirror') {
    const mirrorType = index % 4;
    const glassGrad = `url(#${uid}_m)`;
    const frameCol = index % 3 === 1 ? P.ink : P.cocoa;
    const halo = index === 7 ? `<path d="M122 214 V82 A58 56 0 0 1 238 82 V214" fill="none" stroke="#F6D59A" stroke-width="9" opacity="0.55"/>` : '';
    let mirror = '';
    if (mirrorType === 0) {
      mirror = `${halo}<path d="M126 212 V84 A54 52 0 0 1 234 84 V212 Z" fill="${glassGrad}" stroke="${frameCol}" stroke-width="4"/>`;
    } else if (mirrorType === 1) {
      mirror = `<rect x="122" y="34" width="116" height="178" rx="3" fill="${glassGrad}" stroke="${frameCol}" stroke-width="4.5"/>`;
    } else if (mirrorType === 2) {
      mirror = `<path d="M126 212 Q114 150 128 92 Q142 36 180 34 Q218 36 232 92 Q246 150 234 212 Z" fill="${glassGrad}" stroke="${P.pearl}" stroke-width="8"/>
        <path d="M126 212 Q114 150 128 92 Q142 36 180 34 Q218 36 232 92 Q246 150 234 212 Z" fill="none" stroke="${P.mocha}" stroke-width="1"/>`;
    } else {
      mirror = `<rect x="94" y="38" width="84" height="174" rx="2" fill="${glassGrad}" stroke="${frameCol}" stroke-width="3"/>
        <rect x="182" y="38" width="84" height="174" rx="2" fill="${glassGrad}" stroke="${frameCol}" stroke-width="3"/>`;
    }
    const drape = index === 3 ? silkDrape(124, 52, 108, 210, P.champ, 0.8) : '';
    const decor = index === 5 ? floralCluster(134, 206, 1.1) + floralCluster(226, 206, 1.0) : candle(96, 212, 28, true) + floralCluster(250, 206, 0.9);
    scene = `${mirror}${drape}
      <path d="M138 72 L214 140" stroke="${P.white}" stroke-width="12" opacity="0.22"/>
      <text x="180" y="92" text-anchor="middle" font-size="14" font-style="italic" fill="${P.ink}" font-family="Cormorant,serif">Алтан &amp; Тамара</text>
      <text x="180" y="108" text-anchor="middle" font-size="8.5" fill="${P.cocoa}" font-family="sans-serif">07 · 08 · 2027</text>
      ${decor}`;
  } else if (zoneId === 'finale') {
    // Evening waterfront finale scenes (NO drones!)
    const water = `<rect x="0" y="166" width="360" height="74" fill="#251711"/>
      <path d="M20 184 Q180 176 340 184 M40 202 Q180 196 320 202" stroke="${P.champ}" opacity="0.24" fill="none"/>`;
    const stars = Array.from({ length: 12 }, (_, k) => `<circle cx="${30 + k * 28}" cy="${24 + (k % 3) * 18}" r="${k % 2 ? 1.3 : 0.9}" fill="${P.champ}" opacity="0.65"/>`).join('');
    let fx = '';
    if (index === 0 || index === 3) {
      // Sparkler corridor
      fx = [84, 118, 152, 208, 242, 276]
        .map(
          (x, i) => `<line x1="${x}" y1="164" x2="${x + (i < 3 ? 10 : -10)}" y2="112" stroke="${P.champ}" stroke-width="1.6"/>
          <circle cx="${x + (i < 3 ? 10 : -10)}" cy="108" r="10" fill="#F8D89C" opacity="0.32"/>
          <circle cx="${x + (i < 3 ? 10 : -10)}" cy="108" r="3.5" fill="#FFF7E2"/>`
        )
        .join('');
    }
    if (index === 1 || index === 3) {
      // Cold sparkler fountains (2 pro floor boxes)
      fx += [118, 242]
        .map(
          (x) => `<rect x="${x - 10}" y="156" width="20" height="10" rx="2" fill="${P.cocoa}"/>
          <path d="M${x} 156 Q${x - 18} 102 ${x - 26} 64 M${x} 156 V56 M${x} 156 Q${x + 18} 102 ${x + 26} 64" stroke="#F5CF86" stroke-width="2" fill="none" stroke-dasharray="3 4"/>
          <ellipse cx="${x}" cy="96" rx="18" ry="38" fill="#F6D59A" opacity="0.22"/>`
        )
        .join('');
    }
    if (index === 2) {
      // Candle path by the water
      fx = [76, 108, 140, 220, 252, 284].map((x) => candle(x, 166, 22 + (x % 14), true)).join('');
    }
    if (index === 4) {
      // Biodegradable petals / ribbons under warm uplight
      fx = `<polygon points="180,166 96,44 264,44" fill="#F5CF86" opacity="0.14"/>` +
        Array.from({ length: 18 }, (_, k) => `<ellipse cx="${92 + ((k * 37) % 176)}" cy="${52 + ((k * 29) % 104)}" rx="5" ry="2.6" transform="rotate(${k * 35} ${92 + ((k * 37) % 176)} ${52 + ((k * 29) % 104)})" fill="${k % 2 ? P.pearl : P.champ}" opacity="0.82"/>`).join('');
    }
    if (index === 5) {
      // Warm amber fairy wands & waterfront toast
      fx = Array.from({ length: 10 }, (_, k) => `<circle cx="${64 + k * 26}" cy="${118 + (k % 3) * 14}" r="6" fill="#F6D59A" opacity="0.45"/><circle cx="${64 + k * 26}" cy="${118 + (k % 3) * 14}" r="2.2" fill="#FFF8E6"/>`).join('');
    }
    scene = `${stars}${water}${fx}
      <text x="180" y="208" text-anchor="middle" font-size="11" font-style="italic" fill="${P.champ}" font-family="Cormorant,serif">Ориентир бюджета: ${variant.budget || '7–8 тыс. ₽'} · Без дронов</text>`;
  }

  return `<svg viewBox="0 0 360 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${variant.title.replace(/"/g, '&quot;')}">
    <defs>
      <linearGradient id="${uid}_bg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${bgTop}"/>
        <stop offset="100%" stop-color="${bgBot}"/>
      </linearGradient>
      <linearGradient id="${uid}_m" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#F6F1EA"/>
        <stop offset="50%" stop-color="#DFD3C6"/>
        <stop offset="100%" stop-color="#C9B7A6"/>
      </linearGradient>
    </defs>
    <rect width="360" height="240" fill="url(#${uid}_bg)"/>
    <line x1="20" y1="212" x2="340" y2="212" stroke="${strokeMain}" stroke-opacity="0.14" stroke-width="1"/>
    ${scene}
  </svg>`;
};
