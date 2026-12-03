// ==========================================================================
// 1. GEOGRAPHIC DATA, SURROUNDING REGIONS, 3D ISOMETRIC LANDMARKS & ITINERARY
// ==========================================================================
const COS_LAT = Math.cos((23.0 * Math.PI) / 180);
const SVG_W = 1440;
const SVG_H = 900;

const THEME_PALETTES = {
  dark: {
    // Deep Midnight Blue-Teal Shaded Relief Palette (inspired by dark satellite relief)
    land: '#0f2533',
    landChina: '#0c1f2b',
    landCaoBang: '#102634',
    landTuyenQuang: '#0e2430',
    landLaoCai: '#112530',
    landBacKan: '#0e2531',
    regionText: 'rgba(186,214,232,0.42)',
    cbText: 'rgba(196,181,253,0.52)',
    tqText: 'rgba(125,211,252,0.50)',
    lcText: 'rgba(253,230,138,0.48)',
    bkText: 'rgba(110,231,183,0.50)',
    grid: 'rgba(148,197,225,0.04)',
    contour: 'rgba(148,197,225,0.08)',
    peakText: '#a5c3d6',
    urbanStreet: 'rgba(148, 197, 225, 0.24)',
    // Deep natural rivers & lakes (matching dark relief aesthetic)
    riverBank: '#061119',
    riverLoOuter: '#0b2f47',
    riverLoInner: '#134d70',
    riverLoGlow: '#38bdf8',
    riverNQOuter: '#0a3a3d',
    riverNQInner: '#126468',
    riverNQGlow: '#34d399',
    riverGamOuter: '#0b354a',
    riverGamInner: '#145873',
    riverGamGlow: '#22d3ee',
    lakeFill: '#081d2b',
    lakeStroke: '#1c5373',
    riverText: 'rgba(130,185,214,0.68)',
    riverTextNQ: 'rgba(104,196,178,0.74)',
    adminBorder: '#47687d',
    natBorder: '#c75264',
    natBorderText: '#e07a8a',
    roadCasing: '#07131c',
    roadMajor: '#3b647d',
    roadMinor: '#264659',
    routeCasing: '#050c12',
    passStroke: '#cbd5e1',
    passText: '#c5dce8',
    poiBg: '#0c1d29',
    poiText: '#a6c1d1',
    townDot1: '#ffffff',
    townDot2: '#d5e6f0',
    townDot3: '#9cb8c9',
    townDot4: '#7696ab',
    townText1: '#ffffff',
    townText2: '#e2eff7',
    townText3: '#b9d1e0',
    townText4: '#8da9bc',
    halo: '#0b1c26',
    // Authentic Highway Shields (Blue VN QL, Yellow CN S, Red CN G)
    shieldBg: '#1c4f7a',
    shieldStroke: '#60a5fa',
    shieldText: '#f0f9ff',
    shieldYellowBg: '#856414',
    shieldYellowStroke: '#eab308',
    shieldYellowText: '#fef9c3',
    shieldRedBg: '#882028',
    shieldRedStroke: '#f87171',
    shieldRedText: '#fee2e2',
    pillBg: '#0b1b26',
    pillBgIdle: 'rgba(11,27,38,0.88)',
    pillText: '#ffffff',
    pillTextIdle: '#cbd5e1',
    optFill: '#12222e',
    optText: '#b9d1e0',
    optTextSel: '#fde68a',
    // Sculpted 3D Mountain Biomes (harmonious with midnight teal relief)
    karstSun: '#4d6f82',
    karstMid: '#345263',
    karstShade: '#1c3342',
    karstCap: '#8eb1c4',
    forestMtnSun: '#2f6b5f',
    forestMtnMid: '#1f4f47',
    forestMtnShade: '#12322e',
    forestMtnCap: '#5da191',
    goldMtnSun: '#7a6c45',
    goldMtnMid: '#594e31',
    goldMtnShade: '#362f1d',
    goldMtnCap: '#ad9c6a',
    // Muted 3D Trees & Towns
    pineTop: '#3c7d65',
    pineLeft: '#295c4a',
    pineRight: '#183b30',
    leafTop: '#367560',
    leafLeft: '#245446',
    leafRight: '#15362d',
    blossomTop: '#b56c8a',
    blossomLeft: '#8f4f6b',
    blossomRight: '#633449',
    wallTop: '#9cb2c2',
    wallLeft: '#738b9c',
    wallRight: '#465b6b',
    roofRed: '#9e4c4c',
    roofAmber: '#9c7848',
    roofBlue: '#437099',
    roofSlate: '#4a5f70',
    windowGlow: '#e8d282',
    terrace: 'rgba(74,168,136,0.30)',
    terraceGold: 'rgba(196,160,82,0.36)',
  },
  light: {
    // Daylight Crisp Alpine Shaded Relief Palette
    land: '#dce6d5',
    landChina: '#d6dee6',
    landCaoBang: '#d4e2dc',
    landTuyenQuang: '#d2e3cf',
    landLaoCai: '#e5decb',
    landBacKan: '#cfe2da',
    regionText: 'rgba(51,65,85,0.48)',
    cbText: 'rgba(109,40,217,0.52)',
    tqText: 'rgba(3,105,161,0.52)',
    lcText: 'rgba(161,98,7,0.52)',
    bkText: 'rgba(4,120,87,0.52)',
    grid: 'rgba(15,23,42,0.04)',
    contour: 'rgba(71,85,105,0.16)',
    peakText: '#334155',
    urbanStreet: 'rgba(100, 116, 139, 0.34)',
    riverBank: '#9ab3a8',
    riverLoOuter: '#7cc4e8',
    riverLoInner: '#3ba3d6',
    riverLoGlow: '#e0f2fe',
    riverNQOuter: '#6ec9b3',
    riverNQInner: '#2da38b',
    riverNQGlow: '#d1fae5',
    riverGamOuter: '#6fc5d6',
    riverGamInner: '#2e9ab0',
    riverGamGlow: '#cffafe',
    lakeFill: '#5bb4db',
    lakeStroke: '#2b8ab8',
    riverText: 'rgba(28,116,166,0.72)',
    riverTextNQ: 'rgba(20,128,118,0.76)',
    adminBorder: '#64748b',
    natBorder: '#d6335c',
    natBorderText: '#be123c',
    roadCasing: '#94a3b8',
    roadMajor: '#ffffff',
    roadMinor: '#f1f5f9',
    routeCasing: '#ffffff',
    passStroke: '#64748b',
    passText: '#475569',
    poiBg: '#ffffff',
    poiText: '#475569',
    townDot1: '#0f172a',
    townDot2: '#334155',
    townDot3: '#475569',
    townDot4: '#64748b',
    townText1: '#0f172a',
    townText2: '#1e293b',
    townText3: '#334155',
    townText4: '#475569',
    halo: '#eef3ea',
    shieldBg: '#1d4ed8',
    shieldStroke: '#93c5fd',
    shieldText: '#ffffff',
    shieldYellowBg: '#ca8a04',
    shieldYellowStroke: '#fef08a',
    shieldYellowText: '#ffffff',
    shieldRedBg: '#dc2626',
    shieldRedStroke: '#fecaca',
    shieldRedText: '#ffffff',
    pillBg: '#ffffff',
    pillBgIdle: 'rgba(255,255,255,0.92)',
    pillText: '#0f172a',
    pillTextIdle: '#334155',
    optFill: '#ffffff',
    optText: '#334155',
    optTextSel: '#b45309',
    karstSun: '#99a8b5',
    karstMid: '#7d8e9c',
    karstShade: '#5d6e7d',
    karstCap: '#d6dfe6',
    forestMtnSun: '#74a382',
    forestMtnMid: '#5a8a69',
    forestMtnShade: '#426b4f',
    forestMtnCap: '#b2d1bb',
    goldMtnSun: '#c4a66a',
    goldMtnMid: '#a88a50',
    goldMtnShade: '#826939',
    goldMtnCap: '#e3cf9f',
    pineTop: '#6b9c74',
    pineLeft: '#53825c',
    pineRight: '#3c6344',
    leafTop: '#669e7c',
    leafLeft: '#4e8564',
    leafRight: '#39664b',
    blossomTop: '#d68da8',
    blossomLeft: '#ba6c8a',
    blossomRight: '#944f6b',
    wallTop: '#f1f5f9',
    wallLeft: '#dce3eb',
    wallRight: '#b8c4d1',
    roofRed: '#bd6b6b',
    roofAmber: '#bd9259',
    roofBlue: '#6389b5',
    roofSlate: '#788596',
    windowGlow: '#5fa4c7',
    terrace: 'rgba(45,128,74,0.28)',
    terraceGold: 'rgba(181,132,42,0.34)',
  },
};

// Expanded bounds so surrounding provinces (Hoàng Su Phì, Lào Cai, Tuyên Quang, Cao Bằng, Bắc Kạn, Vân Nam, Quảng Tây) are clearly drawn
const BOUNDS = {
  loop: { minLat: 22.46, maxLat: 23.54, minLng: 104.32, maxLng: 105.98 },
  overview: { minLat: 20.85, maxLat: 23.58, minLng: 104.10, maxLng: 106.45 },
};

const ICONS = {
  bus: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M3 10h18"/><circle cx="7.5" cy="19" r="1.5"/><circle cx="16.5" cy="19" r="1.5"/><path d="M6 16v1.5M18 16v1.5"/>',
  moto: '<circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M15 6h3l2 5-3 3h-5l-2-4H7"/><path d="M12 10l-3 7.5"/>',
  coffee: '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/>',
  food: '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2v0a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>',
  bed: '<path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v9"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
  mountain: '<path d="m8 3 4 8 5-5 5 15H2L8 3z"/>',
  boat: '<path d="M2 20a2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1 2.4 2.4 0 0 1 2-1 2.4 2.4 0 0 1 2 1 2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1 2.4 2.4 0 0 1 2-1 2.4 2.4 0 0 1 2 1 2.4 2.4 0 0 0 2 1 2.4 2.4 0 0 0 2-1"/><path d="M4 18 3 12h18l-1 6"/><path d="M12 12V4l5 4-5 1"/>',
  market: '<path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/>',
  camera: '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>',
  palace: '<path d="M3 21h18"/><path d="M5 21V9l7-5 7 5v12"/><path d="M9 21v-6h6v6"/>',
  pin: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  docs: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',
  warm: '<path d="M12 2v20"/><path d="m4.93 4.93 14.14 14.14"/><path d="M2 12h20"/><path d="m19.07 4.93-14.14 14.14"/>',
  med: '<path d="M12 6v12"/><path d="M6 12h12"/><rect x="3" y="3" width="18" height="18" rx="3"/>',
  tech: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  group: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  route: '<circle cx="6" cy="19" r="3"/><path d="M9 19h8.5a3.5 3.5 0 0 0 0-7h-11a3.5 3.5 0 0 1 0-7H15"/><circle cx="18" cy="5" r="3"/>',
  ticket: '<path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2M13 17v2M13 11v2"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  fuel: '<path d="M3 22V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16"/><path d="M14 10h2a2 2 0 0 1 2 2v5a2 2 0 0 0 4 0v-7l-3-3"/><path d="M3 22h11"/><rect x="6" y="7" width="5" height="4"/>',
  viewpoint: '<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z"/><circle cx="12" cy="12" r="2.5"/>',
  hospital: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 8v8M8 12h8"/>',
  gate: '<path d="M3 21h18M5 21V8l7-4 7 4v13M9 21v-6h6v6"/>',
};

const PIN_STYLES = {
  bus:      { bg: '#2563eb', ring: '#93c5fd', label: 'Xe khách' },
  moto:     { bg: '#0284c7', ring: '#7dd3fc', label: 'Xe máy' },
  coffee:   { bg: '#d97706', ring: '#fcd34d', label: 'Cafe' },
  food:     { bg: '#ea580c', ring: '#fdba74', label: 'Ăn uống' },
  bed:      { bg: '#7c3aed', ring: '#c4b5fd', label: 'Lưu trú' },
  flag:     { bg: '#dc2626', ring: '#fca5a5', label: 'Cột cờ / Cực Bắc' },
  mountain: { bg: '#059669', ring: '#6ee7b7', label: 'Đèo núi' },
  boat:     { bg: '#0891b2', ring: '#67e8f9', label: 'Sông / Thuyền' },
  market:   { bg: '#ca8a04', ring: '#fde047', label: 'Chợ phiên' },
  camera:   { bg: '#0d9488', ring: '#5eead4', label: 'Check-in' },
  palace:   { bg: '#b45309', ring: '#fcd34d', label: 'Di tích' },
  pin:      { bg: '#3b82f6', ring: '#93c5fd', label: 'Địa điểm' },
};

function iconSvg(name, cls = 'w-3.5 h-3.5') {
  const body = ICONS[name] || ICONS.pin;
  return `<svg class="${cls} shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
}

// Vietnam - China National Border (Extended West -> East across Lào Cai, Hà Giang, Cao Bằng)
const BORDER_VN_CN = [
  [22.78, 103.85], [22.84, 104.05], [22.88, 104.22], [22.92, 104.38],
  [23.02, 104.48], [23.16, 104.55], [23.22, 104.72], [23.24, 104.88],
  [23.20, 105.00], [23.24, 105.10], [23.29, 105.17], [23.35, 105.24],
  [23.39, 105.31], [23.38, 105.38], [23.33, 105.44], [23.26, 105.48],
  [23.21, 105.55], [23.15, 105.62], [23.09, 105.75], [23.02, 105.95],
  [22.98, 106.20], [22.94, 106.55],
];

// Provincial Boundaries surrounding Hà Giang
const PROVINCE_BORDERS = [
  // Hà Giang <-> Cao Bằng
  [
    [23.15, 105.62], [23.10, 105.56], [23.05, 105.51], [23.01, 105.49],
    [22.96, 105.46], [22.91, 105.42], [22.86, 105.38], [22.81, 105.36],
    [22.75, 105.38], [22.68, 105.42], [22.60, 105.45],
  ],
  // Hà Giang <-> Tuyên Quang
  [
    [22.68, 105.42], [22.63, 105.34], [22.60, 105.22], [22.58, 105.08],
    [22.54, 104.96], [22.48, 104.88], [22.38, 104.82],
  ],
  // Hà Giang <-> Lào Cai & Yên Bái (West)
  [
    [22.88, 104.22], [22.80, 104.30], [22.70, 104.36], [22.60, 104.44],
    [22.48, 104.52], [22.38, 104.64], [22.36, 104.82],
  ],
  // Tuyên Quang <-> Cao Bằng / Bắc Kạn (South-East)
  [
    [22.60, 105.45], [22.52, 105.52], [22.42, 105.58], [22.32, 105.62],
  ],
  // Cao Bằng <-> Bắc Kạn (East-South)
  [
    [22.60, 105.45], [22.58, 105.62], [22.56, 105.82], [22.55, 106.05],
  ],
];

// Geopark, Reserves, Valleys & Surrounding Landcover Polygons
const MAP_ZONES = [
  {
    name: 'CÔNG VIÊN ĐỊA CHẤT TOÀN CẦU CAO NGUYÊN ĐÁ ĐỒNG VĂN',
    type: 'karst',
    fill: 'rgba(148, 163, 184, 0.05)',
    stroke: 'rgba(148, 163, 184, 0.14)',
    labelPos: [23.205, 105.315],
    pts: [
      [23.02, 104.93], [23.12, 104.95], [23.23, 105.05], [23.35, 105.24],
      [23.39, 105.33], [23.32, 105.45], [23.18, 105.52], [23.06, 105.46],
      [23.02, 105.28], [23.04, 105.10],
    ],
  },
  {
    name: 'KBT THIÊN NHIÊN DU GIÀ',
    type: 'forest',
    fill: 'rgba(16, 185, 129, 0.06)',
    stroke: 'rgba(16, 185, 129, 0.16)',
    labelPos: [22.935, 105.205],
    pts: [
      [22.99, 105.12], [23.01, 105.26], [22.94, 105.31], [22.86, 105.25], [22.88, 105.13],
    ],
  },
  {
    name: 'KBT TÂY CÔN LĨNH',
    type: 'forest',
    fill: 'rgba(16, 185, 129, 0.06)',
    stroke: 'rgba(16, 185, 129, 0.15)',
    labelPos: [22.79, 104.81],
    pts: [
      [22.88, 104.72], [22.89, 104.88], [22.76, 104.91], [22.68, 104.82], [22.74, 104.70],
    ],
  },
  {
    name: 'RUỘNG BẬC THANG HOÀNG SU PHÌ',
    type: 'terrace',
    fill: 'rgba(245, 158, 11, 0.06)',
    stroke: 'rgba(245, 158, 11, 0.18)',
    labelPos: [22.74, 104.64],
    pts: [
      [22.81, 104.54], [22.82, 104.70], [22.70, 104.72], [22.65, 104.58], [22.71, 104.50],
    ],
  },
  {
    name: 'RỪNG THÔNG YÊN MINH',
    type: 'forest',
    fill: 'rgba(22, 163, 74, 0.09)',
    stroke: 'rgba(34, 197, 94, 0.2)',
    labelPos: [23.112, 105.098],
    pts: [
      [23.132, 105.068], [23.136, 105.128], [23.095, 105.134], [23.092, 105.072],
    ],
  },
  {
    name: 'THUNG LŨNG SỦNG LÀ',
    type: 'valley',
    fill: 'rgba(244, 114, 182, 0.055)',
    stroke: 'rgba(244, 114, 182, 0.16)',
    labelPos: [23.255, 105.242],
    pts: [
      [23.274, 105.222], [23.272, 105.268], [23.238, 105.265], [23.242, 105.224],
    ],
  },
  {
    name: 'HẺM VỰC TU SẢN',
    type: 'canyon',
    fill: 'rgba(14, 165, 233, 0.075)',
    stroke: 'rgba(56, 189, 248, 0.2)',
    labelPos: [23.240, 105.442],
    pts: [
      [23.266, 105.412], [23.262, 105.456], [23.208, 105.468], [23.212, 105.420],
    ],
  },
  {
    name: 'KBT BẮC MÊ',
    type: 'forest',
    fill: 'rgba(16, 185, 129, 0.055)',
    stroke: 'rgba(16, 185, 129, 0.15)',
    labelPos: [22.70, 105.22],
    pts: [
      [22.74, 105.14], [22.75, 105.28], [22.66, 105.31], [22.64, 105.16],
    ],
  },
  {
    name: 'KBT THIÊN NHIÊN NA HANG',
    type: 'forest',
    fill: 'rgba(6, 182, 212, 0.05)',
    stroke: 'rgba(6, 182, 212, 0.15)',
    labelPos: [22.52, 105.36],
    pts: [
      [22.59, 105.26], [22.60, 105.44], [22.46, 105.46], [22.46, 105.28],
    ],
  },
  {
    name: 'VQG PHIA OẮC – PHIA ĐÉN (CB)',
    type: 'forest',
    fill: 'rgba(168, 85, 247, 0.05)',
    stroke: 'rgba(168, 85, 247, 0.14)',
    labelPos: [22.62, 105.82],
    pts: [
      [22.70, 105.72], [22.71, 105.92], [22.55, 105.94], [22.54, 105.74],
    ],
  },
];

// Reservoirs / Lakes
const LAKES = [
  {
    name: 'Hồ Thủy điện Na Hang',
    labelPos: [22.545, 105.378],
    pts: [
      [22.585, 105.345], [22.592, 105.378], [22.578, 105.408], [22.556, 105.424],
      [22.532, 105.412], [22.508, 105.402], [22.498, 105.376], [22.512, 105.348],
      [22.536, 105.334], [22.562, 105.336],
    ],
  },
  {
    name: 'Hồ Ba Bể',
    labelPos: [22.415, 105.612],
    pts: [
      [22.442, 105.602], [22.438, 105.624], [22.418, 105.632], [22.395, 105.624],
      [22.388, 105.604], [22.408, 105.592], [22.428, 105.594],
    ],
  },
];

// Urban Footprints
const URBAN_ZONES = [
  { lat: 22.8235, lng: 104.9835, rx: 19, ry: 14, rot: -15 }, // TP. Hà Giang
  { lat: 23.0680, lng: 104.9960, rx: 10, ry: 7, rot: 10 },   // Tam Sơn
  { lat: 23.1190, lng: 105.1455, rx: 11, ry: 7, rot: -8 },   // Yên Minh
  { lat: 23.2798, lng: 105.3622, rx: 12, ry: 8, rot: 12 },   // Đồng Văn
  { lat: 23.1635, lng: 105.4095, rx: 10, ry: 7, rot: -10 },  // Mèo Vạc
  { lat: 22.8780, lng: 105.4850, rx: 10, ry: 7, rot: 15 },   // Bảo Lâm
  { lat: 22.9520, lng: 105.6750, rx: 11, ry: 7, rot: -5 },   // Bảo Lạc
  { lat: 22.7480, lng: 105.2950, rx: 9, ry: 6, rot: -5 },    // Bắc Mê
  { lat: 22.7450, lng: 104.6750, rx: 10, ry: 7, rot: 8 },    // Vinh Quang (Hoàng Su Phì)
  { lat: 22.6850, lng: 104.4650, rx: 9, ry: 6, rot: -12 },   // Cốc Pài (Xín Mần)
  { lat: 22.5050, lng: 104.8650, rx: 12, ry: 8, rot: 10 },   // Bắc Quang
  { lat: 22.5250, lng: 105.4050, rx: 10, ry: 7, rot: -6 },   // Na Hang
];

// Terraced Rice Field Contour Arcs
const TERRACE_AREAS = [
  { lat: 23.222, lng: 105.214, r: 16, rot: -15, gold: false },
  { lat: 23.258, lng: 105.242, r: 14, rot: 12, gold: false },
  { lat: 22.928, lng: 105.222, r: 18, rot: -8, gold: false },
  { lat: 23.068, lng: 104.982, r: 15, rot: 20, gold: false },
  { lat: 22.742, lng: 104.620, r: 22, rot: -12, gold: true }, // Hoàng Su Phì
  { lat: 22.712, lng: 104.668, r: 18, rot: 16, gold: true },  // Bản Phùng / Thông Nguyên
  { lat: 22.690, lng: 104.510, r: 16, rot: -5, gold: true },  // Xín Mần
];

// 19 Bespoke 3D Isometric Miniature Landmarks across the Loop & Surrounding Regions
const LANDMARKS_3D = [
  { id: 'lm-ali', type: 'hostel', lat: 22.8235, lng: 104.9835, stopId: 't6-ali-start', label: 'Ali Hostel & Thuê 3 Xe', offset: [18, 10] },
  { id: 'lm-km0', type: 'km0', lat: 22.8235, lng: 104.9835, stopId: 't6-km0', label: 'Cột mốc Km0 Hà Giang', offset: [-18, -6] },
  { id: 'lm-quanba', type: 'quanba', lat: 23.0468, lng: 104.9904, stopId: 't6-quanba', label: 'Cổng Trời Quản Bạ & Núi Đôi', offset: [-20, 4] },
  { id: 'lm-tree', type: 'tree', lat: 23.1095, lng: 105.0598, stopId: 't6-canty', label: 'Cây cô đơn Cán Tỷ', offset: [12, -12] },
  { id: 'lm-pines', type: 'pines', lat: 23.116, lng: 105.114, stopId: 't6-yenminh', label: 'Rừng thông Yên Minh', offset: [0, 10] },
  { id: 'lm-thamma', type: 'hairpin', lat: 23.1972, lng: 105.2398, stopId: 't6-thamma', label: 'Dốc Thẩm Mã 9 khúc cua', offset: [18, 6] },
  { id: 'lm-phocao', type: 'phocao', lat: 23.2265, lng: 105.2255, stopId: 't6-phocao', label: 'Thung lũng Phố Cáo & Hoa đào', offset: [-20, -2] },
  { id: 'lm-nhapao', type: 'nhapao', lat: 23.2610, lng: 105.2495, stopId: 't6-nhapao', label: 'Nhà của Pao (Sủng Là)', offset: [-16, -12] },
  { id: 'lm-palace', type: 'palace', lat: 23.2636, lng: 105.2845, stopId: 't6-vuameo', label: 'Dinh thự Vua Mèo Sà Phìn', offset: [15, -14] },
  { id: 'lm-lolo', type: 'village', lat: 23.3635, lng: 105.334, stopId: 't6-lolo', label: 'Làng Lô Lô Chải & Săn mây', offset: [16, -4] },
  { id: 'lm-flag', type: 'flagtower', lat: 23.366, lng: 105.313, stopId: 't7-lungcu', label: 'Cột cờ Lũng Cú Cực Bắc', offset: [-14, -10] },
  { id: 'lm-oldtown', type: 'oldtown', lat: 23.281, lng: 105.367, stopId: 't7-phoco', label: 'Phố cổ & Chợ phiên Đồng Văn', offset: [18, -8] },
  { id: 'lm-mapileng', type: 'mapileng', lat: 23.2355, lng: 105.4150, stopId: 't7-mapileng', label: 'Đèo Mã Pì Lèng & Tu Sản Coffee', offset: [-14, 14] },
  { id: 'lm-canyon', type: 'canyon', lat: 23.2248, lng: 105.446, stopId: 't7-nhoque', label: 'Hẻm Tu Sản & Thuyền Nho Quế', offset: [20, 4] },
  { id: 'lm-meovac', type: 'mbend', lat: 23.1635, lng: 105.4095, stopId: 'opt-meovac', label: 'Mèo Vạc & Khúc cua Chữ M', offset: [16, 10] },
  { id: 'lm-waterfall', type: 'waterfall', lat: 22.9275, lng: 105.242, stopId: 'opt-dugia', label: 'Thác & Làng Du Già', offset: [16, -4] },
  { id: 'lm-baolam', type: 'bridge', lat: 22.8780, lng: 105.4850, stopId: 'opt-baolam', label: 'Bảo Lâm (Cao Bằng) · Sông Gâm', offset: [16, -6] },
  // Surrounding iconic 3D landmarks
  { id: 'lm-hsp', type: 'terraces3d', lat: 22.748, lng: 104.645, stopId: null, label: 'Ruộng bậc thang Hoàng Su Phì', offset: [0, -6] },
  { id: 'lm-thanhthuy', type: 'bordergate', lat: 22.948, lng: 104.855, stopId: null, label: 'Cửa khẩu Quốc tế Thanh Thủy', offset: [0, -6] },
];

const MICRO_POIS = [
  { icon: 'fuel', color: '#38bdf8', name: 'Xăng Petrolimex Tam Sơn', lat: 23.063, lng: 104.993 },
  { icon: 'fuel', color: '#38bdf8', name: 'Xăng Yên Minh', lat: 23.122, lng: 105.148 },
  { icon: 'fuel', color: '#38bdf8', name: 'Xăng Đồng Văn', lat: 23.284, lng: 105.356 },
  { icon: 'fuel', color: '#38bdf8', name: 'Xăng Mèo Vạc', lat: 23.159, lng: 105.414 },
  { icon: 'fuel', color: '#38bdf8', name: 'Xăng Bảo Lâm (CB)', lat: 22.882, lng: 105.480 },
  { icon: 'fuel', color: '#38bdf8', name: 'Xăng Bắc Mê', lat: 22.752, lng: 105.292 },
  { icon: 'viewpoint', color: '#34d399', name: 'Núi Đôi Cô Tiên', lat: 23.074, lng: 104.994 },
  { icon: 'viewpoint', color: '#34d399', name: 'Gương cầu lồi Mã Pì Lèng', lat: 23.249, lng: 105.398 },
  { icon: 'viewpoint', color: '#34d399', name: 'Đập Thủy điện Nho Quế 1', lat: 23.192, lng: 105.462 },
  { icon: 'viewpoint', color: '#34d399', name: 'Thác Du Già', lat: 22.922, lng: 105.244 },
  { icon: 'viewpoint', color: '#34d399', name: 'Bãi đá cổ Nấm Dẩn', lat: 22.645, lng: 104.515 },
  { icon: 'hospital', color: '#f87171', name: 'BVĐK Đồng Văn', lat: 23.275, lng: 105.371 },
  { icon: 'hospital', color: '#f87171', name: 'BVĐK Tỉnh Hà Giang', lat: 22.834, lng: 104.978 },
  { icon: 'gate', color: '#fb7185', name: 'CK Thanh Thủy', lat: 22.948, lng: 104.855 },
  { icon: 'gate', color: '#fb7185', name: 'CK Săm Pun', lat: 23.242, lng: 105.512 },
  { icon: 'gate', color: '#fb7185', name: 'CK Xín Mần', lat: 22.875, lng: 104.405 },
];

const MOUNTAIN_PEAKS = [
  { name: 'Tây Côn Lĩnh', elev: '2,428m', lat: 22.775, lng: 104.805, rx: 105, ry: 68 },
  { name: 'Chiêu Lầu Thi', elev: '2,402m', lat: 22.695, lng: 104.645, rx: 86, ry: 56 },
  { name: 'Núi Cổng Trời', elev: '1,500m', lat: 23.055, lng: 104.955, rx: 62, ry: 42 },
  { name: 'Cao nguyên đá Đồng Văn', elev: '1,620m', lat: 23.298, lng: 105.292, rx: 94, ry: 52 },
  { name: 'Đỉnh Mã Pì Lèng', elev: '1,580m', lat: 23.222, lng: 105.398, rx: 62, ry: 40 },
  { name: 'Núi Rồng (Lũng Cú)', elev: '1,475m', lat: 23.368, lng: 105.315, rx: 46, ry: 32 },
  { name: 'Khu vực Du Già', elev: '1,420m', lat: 22.948, lng: 105.215, rx: 66, ry: 42 },
  { name: 'Vùng núi Bảo Lâm', elev: '1,360m', lat: 22.865, lng: 105.545, rx: 72, ry: 46 },
  { name: 'Phia Oắc (Cao Bằng)', elev: '1,931m', lat: 22.615, lng: 105.845, rx: 74, ry: 48 },
  { name: 'Núi Xín Mần', elev: '1,820m', lat: 22.765, lng: 104.465, rx: 68, ry: 44 },
  { name: 'Đỉnh Na Hang', elev: '1,180m', lat: 22.525, lng: 105.285, rx: 62, ry: 40 },
];

const MOUNTAIN_PASSES = [
  { name: 'Dốc Bắc Sum', elev: '1,100m', lat: 22.978, lng: 104.985 },
  { name: 'Đèo Cán Tỷ', elev: '1,080m', lat: 23.102, lng: 105.044 },
  { name: 'Dốc Thẩm Mã', elev: '1,380m', lat: 23.1972, lng: 105.2398 },
  { name: 'Dốc Chín Khoanh', elev: '1,340m', lat: 23.214, lng: 105.231 },
  { name: 'Đèo Mã Pì Lèng', elev: '1,500m', lat: 23.243, lng: 105.408 },
  { name: 'Khúc cua Chữ M', elev: '1,150m', lat: 23.142, lng: 105.352 },
  { name: 'Đèo Mậu Duệ', elev: '1,280m', lat: 23.065, lng: 105.258 },
  { name: 'Đèo Gió (Xín Mần)', elev: '1,250m', lat: 22.652, lng: 104.515 },
  { name: 'Đèo Mẻ Pia (Bảo Lạc)', elev: '1,320m', lat: 22.975, lng: 105.765 },
];

const RIVERS = [
  {
    name: 'Sông Lô',
    width: 3.2,
    opacity: 0.85,
    pts: [
      [23.12, 104.76], [23.04, 104.82], [22.99, 104.87], [22.94, 104.92], [22.90, 104.94],
      [22.87, 104.96], [22.845, 104.976], [22.8235, 104.9835], [22.785, 104.982],
      [22.74, 104.978], [22.68, 104.965], [22.58, 104.94], [22.48, 104.92],
      [22.30, 105.05], [21.82, 105.21], [21.30, 105.42],
    ],
  },
  {
    name: 'Sông Miện',
    width: 2.0,
    opacity: 0.78,
    pts: [
      [23.26, 105.00], [23.23, 105.01], [23.18, 105.035], [23.13, 105.04], [23.095, 105.032],
      [23.07, 105.02], [23.025, 105.012], [22.97, 105.00], [22.92, 104.996], [22.87, 104.99], [22.8235, 104.9835],
    ],
  },
  {
    name: 'Sông Nho Quế',
    subtleInner: true,
    width: 2.4,
    opacity: 0.72,
    pts: [
      [23.44, 105.30], [23.395, 105.335], [23.372, 105.362], [23.345, 105.382], [23.318, 105.398],
      [23.292, 105.412], [23.268, 105.421], [23.246, 105.430], [23.2248, 105.4395],
      [23.204, 105.452], [23.180, 105.468], [23.148, 105.488], [23.115, 105.505],
      [23.072, 105.522], [23.030, 105.535], [22.985, 105.542], [22.948, 105.538],
    ],
  },
  {
    name: 'Sông Gâm',
    width: 2.7,
    opacity: 0.82,
    pts: [
      [23.08, 105.78], [23.02, 105.68], [22.98, 105.58], [22.948, 105.525], [22.915, 105.505],
      [22.885, 105.482], [22.860, 105.455], [22.828, 105.412], [22.790, 105.365],
      [22.764, 105.328], [22.740, 105.290], [22.680, 105.310], [22.610, 105.350],
      [22.540, 105.390], [22.440, 105.360], [22.300, 105.280],
    ],
  },
  {
    name: 'Sông Chảy',
    width: 2.1,
    opacity: 0.72,
    pts: [
      [22.85, 104.58], [22.78, 104.55], [22.71, 104.50], [22.64, 104.45],
      [22.56, 104.44], [22.48, 104.50], [22.40, 104.60],
    ],
  },
  {
    name: 'Sông Neo (CB)',
    width: 1.8,
    opacity: 0.68,
    pts: [
      [22.96, 105.84], [22.95, 105.74], [22.94, 105.66], [22.92, 105.58], [22.948, 105.538],
    ],
  },
  {
    name: 'Suối Du Già',
    width: 1.5,
    opacity: 0.65,
    pts: [
      [22.975, 105.265], [22.948, 105.248], [22.9275, 105.2355], [22.895, 105.218], [22.860, 105.210],
    ],
  },
];

const MAP_TOWNS = [
  // Core Hà Giang Loop
  { name: 'TP. HÀ GIANG', elev: '120m', lat: 22.8235, lng: 104.9835, tier: 1, dx: -12, dy: 4, anchor: 'end' },
  { name: 'TT. Tam Sơn · Quản Bạ', elev: '1,050m', lat: 23.0680, lng: 104.9960, tier: 2, dx: -10, dy: 3, anchor: 'end' },
  { name: 'TT. Yên Minh', elev: '520m', lat: 23.1190, lng: 105.1455, tier: 2, dx: 0, dy: -12, anchor: 'middle' },
  { name: 'TT. Đồng Văn', elev: '1,060m', lat: 23.2798, lng: 105.3622, tier: 2, dx: 12, dy: -4, anchor: 'start' },
  { name: 'TT. Mèo Vạc', elev: '1,120m', lat: 23.1635, lng: 105.4095, tier: 2, dx: 10, dy: 4, anchor: 'start' },
  { name: 'TT. Pác Miầu · Bảo Lâm (CB)', elev: '320m', lat: 22.8780, lng: 105.4850, tier: 2, dx: 10, dy: 4, anchor: 'start' },
  { name: 'TT. Yên Phú · Bắc Mê', elev: '250m', lat: 22.7480, lng: 105.2950, tier: 2, dx: 0, dy: 14, anchor: 'middle' },
  { name: 'TT. Vị Xuyên', elev: '110m', lat: 22.7350, lng: 104.9780, tier: 2, dx: 10, dy: 3, anchor: 'start' },

  // Surrounding Districts & Neighboring Province Towns
  { name: 'TT. Vinh Quang · Hoàng Su Phì', elev: '680m', lat: 22.7450, lng: 104.6750, tier: 2, dx: 0, dy: 14, anchor: 'middle' },
  { name: 'TT. Cốc Pài · Xín Mần', elev: '740m', lat: 22.6850, lng: 104.4650, tier: 2, dx: 0, dy: 14, anchor: 'middle' },
  { name: 'TT. Việt Quang · Bắc Quang', elev: '85m', lat: 22.5050, lng: 104.8650, tier: 2, dx: -10, dy: 4, anchor: 'end' },
  { name: 'TT. Yên Bình · Quang Bình', elev: '110m', lat: 22.5480, lng: 104.6150, tier: 3, dx: 0, dy: 12, anchor: 'middle' },
  { name: 'TT. Bảo Lạc (Cao Bằng)', elev: '290m', lat: 22.9520, lng: 105.6750, tier: 2, dx: 10, dy: 3, anchor: 'start' },
  { name: 'TT. Nguyên Bình (CB)', elev: '540m', lat: 22.6520, lng: 105.9250, tier: 3, dx: 8, dy: 3, anchor: 'start' },
  { name: 'TT. Na Hang (Tuyên Quang)', elev: '115m', lat: 22.5250, lng: 105.4050, tier: 2, dx: 10, dy: 4, anchor: 'start' },
  { name: 'Lâm Bình (TQ)', lat: 22.5050, lng: 105.2450, tier: 3, dx: -8, dy: 4, anchor: 'end' },
  { name: 'TT. Bắc Hà (Lào Cai)', elev: '960m', lat: 22.5400, lng: 104.2900, tier: 2, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Si Ma Cai (Lào Cai)', lat: 22.6950, lng: 104.2750, tier: 3, dx: 8, dy: 3, anchor: 'start' },
  // China border towns
  { name: 'Ma Lật Pha (Malipo · TQ)', lat: 23.125, lng: 104.705, tier: 3, dx: 0, dy: -8, anchor: 'middle' },
  { name: 'Phú Ninh (Funing · TQ)', lat: 23.455, lng: 105.625, tier: 3, dx: 0, dy: -8, anchor: 'middle' },
  { name: 'Na Pha (Napo · TQ)', lat: 23.395, lng: 105.845, tier: 3, dx: 0, dy: -8, anchor: 'middle' },

  // Core Loop Villages & Communes
  { name: 'Lũng Cú', lat: 23.3636, lng: 105.3168, tier: 3, dx: -12, dy: -6, anchor: 'end' },
  { name: 'Lô Lô Chải', lat: 23.3635, lng: 105.3248, tier: 3, dx: 12, dy: -2, anchor: 'start' },
  { name: 'Phố Cáo', lat: 23.2265, lng: 105.2255, tier: 3, dx: -10, dy: 3, anchor: 'end' },
  { name: 'Sủng Là', lat: 23.2610, lng: 105.2495, tier: 3, dx: -10, dy: -4, anchor: 'end' },
  { name: 'Phố Bảng', lat: 23.2680, lng: 105.1820, tier: 3, dx: -8, dy: 3, anchor: 'end' },
  { name: 'Sà Phìn', lat: 23.2636, lng: 105.2845, tier: 3, dx: 0, dy: 14, anchor: 'middle' },
  { name: 'Cán Tỷ', lat: 23.1095, lng: 105.0598, tier: 3, dx: 0, dy: -10, anchor: 'middle' },
  { name: 'Mậu Duệ', lat: 23.1050, lng: 105.2640, tier: 3, dx: -10, dy: 3, anchor: 'end' },
  { name: 'Lý Bôn (CB)', lat: 22.9780, lng: 105.5180, tier: 3, dx: 10, dy: 3, anchor: 'start' },
  { name: 'Du Già', lat: 22.9275, lng: 105.2355, tier: 3, dx: -10, dy: 4, anchor: 'end' },
  { name: 'Đường Thượng', lat: 22.9120, lng: 105.1580, tier: 3, dx: 0, dy: -9, anchor: 'middle' },
  { name: 'Minh Tân', lat: 22.925, lng: 104.978, tier: 4, dx: -8, dy: 3, anchor: 'end' },
  { name: 'Quyết Tiến', lat: 23.025, lng: 104.985, tier: 4, dx: -8, dy: 3, anchor: 'end' },
  { name: 'Lũng Tám', lat: 23.082, lng: 105.032, tier: 4, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Lao Và Chải', lat: 23.116, lng: 105.102, tier: 4, dx: 0, dy: 11, anchor: 'middle' },
  { name: 'Pải Lủng', lat: 23.246, lng: 105.402, tier: 4, dx: -8, dy: 3, anchor: 'end' },
  { name: 'Pả Vi', lat: 23.208, lng: 105.424, tier: 4, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Sơn Vĩ', lat: 23.235, lng: 105.512, tier: 4, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Niêm Sơn', lat: 23.062, lng: 105.488, tier: 4, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Ngọc Long', lat: 22.985, lng: 105.255, tier: 4, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Minh Ngọc', lat: 22.795, lng: 105.145, tier: 4, dx: 0, dy: -8, anchor: 'middle' },
  { name: 'Thái An', lat: 22.948, lng: 105.068, tier: 4, dx: 0, dy: -8, anchor: 'middle' },
  { name: 'Cốc Pàng (CB)', lat: 22.935, lng: 105.595, tier: 4, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Bản Phùng (HSP)', lat: 22.765, lng: 104.585, tier: 4, dx: -8, dy: 3, anchor: 'end' },
  { name: 'Thông Nguyên', lat: 22.652, lng: 104.765, tier: 4, dx: 8, dy: 3, anchor: 'start' },

  // Overview Cities
  { name: 'TP. TUYÊN QUANG', elev: '40m', lat: 21.8235, lng: 105.2140, tier: 1, dx: 12, dy: 4, anchor: 'start', scope: 'overview' },
  { name: 'TP. CAO BẰNG', elev: '210m', lat: 22.6650, lng: 106.2580, tier: 1, dx: -10, dy: 4, anchor: 'end', scope: 'overview' },
  { name: 'TP. LÀO CAI', elev: '100m', lat: 22.4850, lng: 103.9750, tier: 1, dx: 10, dy: 4, anchor: 'start', scope: 'overview' },
  { name: 'TP. YÊN BÁI', elev: '55m', lat: 21.7220, lng: 104.9110, tier: 2, dx: -10, dy: 4, anchor: 'end', scope: 'overview' },
  { name: 'TP. BẮC KẠN', elev: '140m', lat: 22.1470, lng: 105.8340, tier: 2, dx: 10, dy: 4, anchor: 'start', scope: 'overview' },
  { name: 'HÀ NỘI (Mỹ Đình)', elev: '12m', lat: 21.0285, lng: 105.7785, tier: 1, dx: -12, dy: 4, anchor: 'end', scope: 'overview' },
];

const BASE_ROADS = [
  // QL2 South (TP. Hà Giang -> Vị Xuyên -> Bắc Quang -> Tuyên Quang)
  { pts: [[22.8235, 104.9835], [22.785, 104.981], [22.735, 104.978], [22.64, 104.94], [22.56, 104.90], [22.505, 104.865], [22.40, 104.92], [22.15, 105.06]], major: true },
  // QL34 Ha Giang -> Bac Me -> Bao Lam -> Bao Lac -> Nguyen Binh -> Cao Bang
  { pts: [[22.8235, 104.9835], [22.805, 105.048], [22.788, 105.125], [22.768, 105.210], [22.748, 105.295], [22.805, 105.378], [22.878, 105.485], [22.915, 105.585], [22.952, 105.675], [22.86, 105.78], [22.75, 105.86], [22.652, 105.925], [22.665, 106.258]], major: true },
  // ĐT177 Bắc Quang -> Thông Nguyên -> Hoàng Su Phì -> Xín Mần
  { pts: [[22.58, 104.89], [22.62, 104.82], [22.652, 104.765], [22.705, 104.725], [22.745, 104.675], [22.735, 104.58], [22.685, 104.465]], major: true },
  // ĐT178 Xín Mần -> Đèo Gió -> Quang Bình -> Bắc Quang
  { pts: [[22.685, 104.465], [22.652, 104.515], [22.59, 104.56], [22.548, 104.615], [22.52, 104.74], [22.505, 104.865]], major: false },
  // Xín Mần -> Bắc Hà (Lào Cai)
  { pts: [[22.685, 104.465], [22.64, 104.38], [22.58, 104.33], [22.54, 104.29]], major: false },
  // Bắc Mê -> Na Hang -> Lâm Bình (QL279 / ĐT176)
  { pts: [[22.748, 105.295], [22.68, 105.34], [22.60, 105.38], [22.525, 105.405], [22.505, 105.245], [22.505, 104.865]], major: false },
  // ĐT182 Yên Minh -> Mậu Duệ
  { pts: [[23.1190, 105.1455], [23.112, 105.188], [23.106, 105.228], [23.1050, 105.2640]], major: false },
  // Sủng Là -> Phố Bảng
  { pts: [[23.261, 105.2495], [23.266, 105.214], [23.268, 105.182]], major: false },
  // ĐT176B Du Già -> Minh Ngọc (QL34)
  { pts: [[22.9275, 105.2355], [22.885, 105.215], [22.842, 105.192], [22.795, 105.145]], major: false },
  // Mèo Vạc -> Sơn Vĩ -> CK Săm Pun
  { pts: [[23.1635, 105.4095], [23.195, 105.455], [23.225, 105.492], [23.242, 105.512]], major: false },
  // Quản Bạ -> Thái An -> Đường Thượng
  { pts: [[23.0680, 104.9960], [23.025, 105.025], [22.978, 105.048], [22.948, 105.068], [22.928, 105.088]], major: false },
  // Hà Giang -> Cửa khẩu Thanh Thủy
  { pts: [[22.8235, 104.9835], [22.865, 104.925], [22.915, 104.885], [22.948, 104.855]], major: true },
  // Bảo Lâm -> Cốc Pàng -> Bảo Lạc
  { pts: [[22.8780, 105.4850], [22.910, 105.540], [22.935, 105.595], [22.952, 105.675]], major: false },
];

const HIGHWAY_SHIELDS = [
  { code: 'QL4C', lat: 22.955, lng: 104.988, scope: 'loop' },
  { code: 'QL4C', lat: 23.168, lng: 105.205, scope: 'loop' },
  { code: 'ĐT176', lat: 22.995, lng: 105.265, scope: 'loop' },
  { code: 'ĐT182', lat: 23.109, lng: 105.208, scope: 'loop' },
  { code: 'ĐT177', lat: 22.685, lng: 104.745, scope: 'loop' },
  { code: 'ĐT178', lat: 22.585, lng: 104.585, scope: 'loop' },
  { code: 'QL34', lat: 22.775, lng: 105.175, scope: 'loop' },
  { code: 'QL34', lat: 22.842, lng: 105.432, scope: 'loop' },
  { code: 'QL34', lat: 22.928, lng: 105.620, scope: 'loop' },
  { code: 'QL2', lat: 22.610, lng: 104.925, scope: 'loop' },
  { code: 'QL2', lat: 21.95, lng: 105.18, scope: 'overview' },
];

const ROUTES = {
  thu5: [
    [21.0285, 105.7785], [21.14, 105.69], [21.24, 105.60], [21.35, 105.51], [21.48, 105.43],
    [21.65, 105.32], [21.8235, 105.2140], [21.98, 105.14], [22.15, 105.06], [22.33, 105.01],
    [22.48, 104.92], [22.56, 104.90], [22.7350, 104.9780], [22.785, 104.982], [22.8235, 104.9835],
  ],
  thu6: [
    [22.8235, 104.9835], [22.842, 104.988], [22.861, 104.984], [22.881, 104.993],
    [22.902, 104.986], [22.924, 104.994], [22.944, 104.984],
    [22.958, 104.992], [22.966, 104.979], [22.974, 104.993], [22.982, 104.978],
    [22.990, 104.991], [22.998, 104.979], [23.012, 104.989], [23.028, 104.983],
    [23.0468, 104.9904], [23.058, 104.999], [23.0680, 104.9960],
    [23.079, 105.008], [23.084, 105.022], [23.092, 105.018], [23.098, 105.034],
    [23.103, 105.031], [23.106, 105.048], [23.1095, 105.0598],
    [23.105, 105.072], [23.114, 105.084], [23.110, 105.098], [23.119, 105.112],
    [23.114, 105.128], [23.1190, 105.1455],
    [23.131, 105.158], [23.139, 105.174], [23.151, 105.182], [23.162, 105.201],
    [23.175, 105.211], [23.184, 105.226],
    [23.190, 105.236], [23.193, 105.228], [23.196, 105.242], [23.199, 105.233],
    [23.203, 105.241],
    [23.208, 105.228], [23.213, 105.236], [23.218, 105.224], [23.2265, 105.2255],
    [23.237, 105.234], [23.248, 105.231], [23.256, 105.242], [23.2610, 105.2495],
    [23.257, 105.262], [23.265, 105.274], [23.2636, 105.2845],
    [23.277, 105.294], [23.288, 105.285], [23.301, 105.299], [23.314, 105.293],
    [23.326, 105.311], [23.339, 105.304], [23.351, 105.319], [23.3635, 105.3248],
  ],
  thu7_spur: [
    [23.3635, 105.3248], [23.3652, 105.3208], [23.3636, 105.3168],
  ],
  thu7_main: [
    [23.3635, 105.3248], [23.352, 105.335], [23.344, 105.331], [23.334, 105.346],
    [23.322, 105.343], [23.310, 105.356], [23.298, 105.351], [23.288, 105.361],
    [23.2798, 105.3622],
    [23.271, 105.373], [23.266, 105.383], [23.258, 105.381], [23.253, 105.394],
    [23.246, 105.397], [23.242, 105.409], [23.2355, 105.4150],
    [23.233, 105.424], [23.228, 105.421], [23.229, 105.433], [23.2248, 105.4395],
  ],
  opt1: [
    [23.2798, 105.3622], [23.274, 105.344], [23.278, 105.326], [23.268, 105.308],
    [23.2636, 105.2845], [23.265, 105.268], [23.2610, 105.2495], [23.248, 105.234],
    [23.2265, 105.2255], [23.214, 105.233], [23.203, 105.241], [23.196, 105.234],
    [23.184, 105.224], [23.165, 105.204], [23.145, 105.178], [23.1190, 105.1455],
    [23.116, 105.115], [23.110, 105.085], [23.1095, 105.0598], [23.096, 105.034],
    [23.082, 105.016], [23.0680, 104.9960], [23.0468, 104.9904], [23.020, 104.985],
    [22.992, 104.989], [22.972, 104.980], [22.950, 104.989], [22.912, 104.992],
    [22.868, 104.987], [22.8235, 104.9835],
  ],
  opt2: [
    [23.2798, 105.3622], [23.257, 105.390], [23.2355, 105.4150], [23.218, 105.424],
    [23.202, 105.415], [23.185, 105.421], [23.1635, 105.4095],
    [23.154, 105.388], [23.148, 105.368], [23.139, 105.358], [23.146, 105.351],
    [23.136, 105.344], [23.143, 105.335], [23.130, 105.320],
    [23.118, 105.294], [23.1050, 105.2640], [23.086, 105.268], [23.066, 105.252],
    [23.046, 105.263], [23.022, 105.250], [22.998, 105.261], [22.976, 105.248],
    [22.952, 105.252], [22.9275, 105.2355],
    [22.918, 105.210], [22.924, 105.184], [22.9120, 105.1580], [22.922, 105.134],
    [22.916, 105.108], [22.932, 105.084], [22.948, 105.068], [22.952, 105.042],
    [22.944, 105.016], [22.914, 104.996], [22.872, 104.990], [22.8235, 104.9835],
  ],
  opt3: [
    [23.2798, 105.3622], [23.257, 105.390], [23.2355, 105.4150], [23.208, 105.422],
    [23.1635, 105.4095], [23.148, 105.428], [23.132, 105.442], [23.116, 105.462],
    [23.098, 105.472], [23.082, 105.489], [23.062, 105.484], [23.044, 105.504],
    [23.022, 105.512], [23.002, 105.524], [22.9780, 105.5180],
    [22.956, 105.506], [22.934, 105.516], [22.910, 105.498], [22.892, 105.496],
    [22.8780, 105.4850],
    [22.862, 105.466], [22.848, 105.442], [22.830, 105.418], [22.812, 105.388],
    [22.790, 105.360], [22.772, 105.328], [22.7480, 105.2950], [22.756, 105.264],
    [22.768, 105.232], [22.762, 105.202], [22.778, 105.172], [22.792, 105.142],
    [22.788, 105.108], [22.802, 105.076], [22.810, 105.042], [22.818, 105.012],
    [22.8235, 104.9835],
  ],
};

const RETURN_OPTS = {
  opt1: {
    id: 'opt1',
    label: 'Opt 1 · 4h30 · 145km',
    title: 'Opt 1 — QL4C (Nhanh nhất)',
    km: 145,
    duration: '4h30',
    color: '#10b981',
    pillPos: [23.155, 105.115],
    desc: 'Đồng Văn → Yên Minh → Quản Bạ → TP. Hà Giang',
  },
  opt2: {
    id: 'opt2',
    label: 'Opt 2 · 6h00 · 175km',
    title: 'Opt 2 — Du Già ĐT176',
    km: 175,
    duration: '6h00',
    color: '#f59e0b',
    pillPos: [22.968, 105.242],
    desc: 'Đồng Văn → Mèo Vạc → Mậu Duệ → Du Già → Đường Thượng → TP. Hà Giang',
  },
  opt3: {
    id: 'opt3',
    label: 'Opt 3 · 6h00 · 195km',
    title: 'Opt 3 — Qua Cao Bằng (Bảo Lâm · QL34)',
    km: 195,
    duration: '6h00',
    color: '#a855f7',
    pillPos: [22.815, 105.435],
    desc: 'Đồng Văn → Mèo Vạc → Lý Bôn / Bảo Lâm (Cao Bằng) → QL34 → Bắc Mê → TP. Hà Giang',
  },
};

// Ảnh địa điểm do chủ nhóm tự thêm trong thư mục assets/images/<stop-id>/ và quét bằng scan_media.py
const DAY_LABELS = { thu5: 'Thứ 5', thu6: 'Thứ 6', thu7: 'Thứ 7', chunhat: 'Chủ nhật' };

const STOPS = [
  { id: 't5-mydinh', icon: 'bus', day: 'thu5', time: '20:45', title: 'Bến xe Mỹ Đình — Tập trung', subtitle: 'Có mặt tập trung cả nhóm 6 người', lat: 21.0285, lng: 105.7785, elev: 12, km: 0, mins: 0, rating: 4.1, reviewsCount: '18.4K', ticket: 'Miễn phí', mapsQuery: 'Bến xe Mỹ Đình, 20 Phạm Hùng, Nam Từ Liêm, Hà Nội', note: 'Đến đúng giờ xe k đợi đâu', photos: [], optional: false, lowPriority: false },
  { id: 't5-bangphan', icon: 'bus', day: 'thu5', time: '21:00', title: 'Lên xe Bằng Phấn đi Hà Giang', subtitle: 'Xe giường nằm đêm lên TP. Hà Giang', lat: 21.0310, lng: 105.7790, elev: 12, km: 0, mins: 15, rating: 4.5, reviewsCount: '2.3K', ticket: '250k–350k/vé', mapsQuery: 'Bến xe Mỹ Đình, 20 Phạm Hùng, Nam Từ Liêm, Hà Nội', note: 'Nhà xe Bằng Phấn', photos: [], optional: false, lowPriority: false },
  { id: 't6-ali-arrive', icon: 'bed', day: 'thu6', time: '04:30', title: 'TP. Hà Giang — Ali Hostel & Travel', subtitle: 'Nghỉ tạm tại điểm thuê xe máy', lat: 22.8235, lng: 104.9835, elev: 120, km: 285, mins: 450, rating: 4.8, reviewsCount: '1.1K', ticket: 'Miễn phí nghỉ chờ', mapsQuery: 'Ali Hostel & Travel, TP. Hà Giang, Hà Giang', note: 'Ali Hostel (sẽ gọi để check), có bàn Bi-a ở ngoài sân', photos: [], optional: false, lowPriority: false },
  { id: 't6-ali-start', icon: 'moto', day: 'thu6', time: '06:00', title: 'Ali Hostel — Nhận 3 xe & Ăn sáng', subtitle: 'Kiểm tra xe, chằng đồ, ăn sáng xuất phát', lat: 22.8242, lng: 104.9845, elev: 120, km: 1, mins: 15, rating: 4.8, reviewsCount: '1.1K', ticket: '180k–250k/xe/ngày', mapsQuery: 'Ali Hostel & Travel, TP. Hà Giang, Hà Giang', note: 'Ali Hostel (sẽ gọi để check), có bàn Bi-a ở ngoài sân', photos: [], optional: false, lowPriority: false },
  { id: 't6-km0', icon: 'camera', day: 'thu6', time: '07:00', title: 'Cột mốc Km0 Hà Giang', subtitle: 'Check-in cột mốc khởi đầu Quốc lộ 2', lat: 22.8233, lng: 104.9839, elev: 122, km: 2, mins: 10, rating: 4.7, reviewsCount: '7.2K', ticket: 'Miễn phí (Kem ~30k)', mapsQuery: 'Cột mốc số 0, Quảng trường 26/3, TP. Hà Giang, Hà Giang', note: 'Có kem, có thể mua hộ chiếu Hà Giang để đi xin con dấu tại mỗi điểm đến', photos: [], optional: false, lowPriority: false },
  { id: 't6-quanba', icon: 'coffee', day: 'thu6', time: '08:20', title: 'Cafe Cổng trời Quản Bạ', subtitle: 'Dừng chân ngắm thung lũng Tam Sơn', lat: 23.0468, lng: 104.9904, elev: 1500, km: 46, mins: 80, rating: 4.5, reviewsCount: '2.1K', ticket: 'Đồ uống 35k–50k', mapsQuery: 'Cổng Trời Quản Bạ, Quyết Tiến, Quản Bạ, Hà Giang', note: 'CF chill chill rồi đi tiếp', photos: [], optional: false, lowPriority: true },
  { id: 't6-canty', icon: 'camera', day: 'thu6', time: '09:05', title: 'Cây cô đơn Cán Tỷ', subtitle: 'Check-in cây nghiến ven vách đá QL4C', lat: 23.1095, lng: 105.0598, elev: 980, km: 22, mins: 40, rating: 4.6, reviewsCount: '1.5K', ticket: 'Miễn phí', mapsQuery: 'Cây Cô Đơn, Cán Tỷ, Quản Bạ, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/dFdeFq6PbaV6nE7K6', note: 'Có 1 quán ăn vặt ở gốc cây thôi, ngồi tí rồi di chuyển', photos: [], optional: false, lowPriority: true },
  { id: 't6-yenminh', icon: 'food', day: 'thu6', time: '11:00–11:45', title: 'TT. Yên Minh — Ăn trưa', subtitle: 'Nghỉ ăn trưa & đổ đầy xăng 3 xe', lat: 23.1190, lng: 105.1455, elev: 520, km: 32, mins: 65, rating: 4.4, reviewsCount: '2.6K', ticket: '100k–150k/người', mapsQuery: 'Thị trấn Yên Minh, Yên Minh, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/k7qTEcY4sWhsZJYh7', note: 'ae tìm hộ quả quán nhé', photos: [], optional: false, lowPriority: false },
  { id: 't6-thamma', icon: 'mountain', day: 'thu6', time: '12:15', title: 'Dốc Thẩm Mã', subtitle: 'Check-in 9 khúc cua huyền thoại', lat: 23.1972, lng: 105.2398, elev: 1380, km: 21, mins: 35, rating: 4.8, reviewsCount: '5.4K', ticket: 'Miễn phí', mapsQuery: 'Dốc Thẩm Mã, Vần Chải, Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/hX6zbF2DKr3ciS7e7', note: 'Có thể thuê vòng hoa r chụp hình với các em bé Hà Giang', photos: [], optional: false, lowPriority: false },
  { id: 't6-phocao', icon: 'camera', day: 'thu6', time: '12:30', title: 'Phố Cáo', subtitle: 'Thung lũng nhà trình tường & hoa đào', lat: 23.2265, lng: 105.2255, elev: 1290, km: 9, mins: 18, rating: 4.6, reviewsCount: '910', ticket: 'Miễn phí', mapsQuery: 'Phố Cáo, Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/1DTcAoM2WivND2WP7', note: 'Mùa Hoa đào nở đẹp', photos: [], optional: false, lowPriority: true },
  { id: 't6-nhapao', icon: 'palace', day: 'thu6', time: 'Tùy chọn', title: 'Nhà của Pao (Sủng Là)', subtitle: 'Phim trường Chuyện của Pao — Tùy chọn', lat: 23.2610, lng: 105.2495, elev: 1220, km: 11, mins: 22, rating: 4.3, reviewsCount: '3.9K', ticket: '10k/người', mapsQuery: 'Nhà của Pao, Lũng Cẩm, Sủng Là, Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/pRvkvLT1vak2LpUW8', note: 'Nếu dư tgian thì vao tham quan ăn vặt, trong đấy cũng k có gì lắm', photos: [], optional: true, lowPriority: true },
  { id: 't6-vuameo', icon: 'palace', day: 'thu6', time: '13:30', title: 'Dinh thự Vua Mèo (Sà Phìn)', subtitle: 'Di tích kiến trúc đá – gỗ họ Vương', lat: 23.2636, lng: 105.2845, elev: 1260, km: 8, mins: 18, rating: 4.6, reviewsCount: '7.6K', ticket: '30k/người', mapsQuery: 'Dinh thự họ Vương, Sà Phìn, Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/DAYccBdSDgQEkP5MA', note: 'Có vé vào cổng, vào trong cũng chỉ tham quan chụp ảnh', photos: [], optional: false, lowPriority: true },
  { id: 't6-lolo', icon: 'bed', day: 'thu6', time: '15:00–16:00', title: 'Làng Lô Lô Chải / Lô Lô Panorama', subtitle: 'Nhận phòng, ăn lẩu, cafe, nghỉ đêm T6', lat: 23.3635, lng: 105.3248, elev: 1470, km: 26, mins: 60, rating: 4.9, reviewsCount: '2.1K', ticket: 'Nghỉ đêm T6', mapsQuery: 'Làng Văn hóa Du lịch Lô Lô Chải, Lũng Cú, Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/BhmNmqT9LMQ3NRAs9', note: 'Chặng dài, đường nguy hiểm, di chuyển nhanh trước khi trời tối. Ăn lẩu ở Home, xong đi CF, nghỉ sớm để hôm sau dậy sớm ngắm mây + đi cột cờ', photos: [], optional: false, lowPriority: false },
  { id: 't7-lolo-cloud', icon: 'coffee', day: 'thu7', time: '06:00–07:00', title: 'Lô Lô Chải — Ăn sáng & Săn mây', subtitle: 'Đón bình minh cực Bắc tại bản Lô Lô', lat: 23.3640, lng: 105.3256, elev: 1470, km: 0, mins: 0, rating: 4.9, reviewsCount: '1.8K', ticket: 'Tại homestay', mapsQuery: 'Lô Lô Chải, Lũng Cú, Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/BhmNmqT9LMQ3NRAs9', note: 'Săn mây, đẹp điên', photos: [], optional: false, lowPriority: false },
  { id: 't7-lungcu', icon: 'flag', day: 'thu7', time: '07:00–08:30', title: 'Cột cờ Lũng Cú', subtitle: 'Điểm cực Bắc trên đỉnh Núi Rồng', lat: 23.3636, lng: 105.3168, elev: 1475, km: 2.5, mins: 15, rating: 4.8, reviewsCount: '9.5K', ticket: '40k + xe điện 30k', mapsQuery: 'Cột cờ Lũng Cú, Lũng Cú, Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/bcuC3yAu7TfoM6h19', note: 'Phải thuê người đèo lên vì đ cho đi xe máy lên nhé :). Lên cột cờ có 1 đoạn phải leo bậc thang', photos: [], optional: false, lowPriority: false },
  { id: 't7-checkout', icon: 'moto', day: 'thu7', time: '09:30', title: 'Trả phòng Lô Lô Panorama → Đồng Văn', subtitle: 'Thu dọn hành lý di chuyển về thị trấn', lat: 23.3626, lng: 105.3238, elev: 1465, km: 2.5, mins: 15, rating: 4.8, reviewsCount: '960', ticket: 'Trả phòng', mapsQuery: 'Lô Lô Chải, Lũng Cú, Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/BhmNmqT9LMQ3NRAs9', note: 'Trả phòng sớm di chuyển về Đồng Văn, để kịp check in phòng', photos: [], optional: false, lowPriority: false },
  { id: 't7-ks', icon: 'bed', day: 'thu7', time: '10:30', title: 'KS Trường Anh 1 — Check-in Đồng Văn', subtitle: '2 phòng (3 người/phòng), đối diện Phố cổ', lat: 23.2798, lng: 105.3622, elev: 1060, km: 25, mins: 55, rating: 4.5, reviewsCount: '540', ticket: '2 phòng / đêm', mapsQuery: 'Khách sạn Trường Anh 1, Thị trấn Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/tBxtKmKireC6ewfE8', note: 'Thuê 2 phòng cho 3 ng ở. KSạn đối diện phố cổ rất tiện đi lại', photos: [], optional: false, lowPriority: false },
  { id: 't7-lunch', icon: 'food', day: 'thu7', time: '11:45–12:30', title: 'Ăn trưa TT. Đồng Văn', subtitle: 'Nạp năng lượng trước chặng Mã Pì Lèng', lat: 23.2782, lng: 105.3605, elev: 1060, km: 0.5, mins: 5, rating: 4.5, reviewsCount: '3.2K', ticket: '100k–150k/người', mapsQuery: 'Phố cổ Đồng Văn, Thị trấn Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/hqtCDJRCVzP3L48d7', note: 'anh em tìm hộ quán nhé', photos: [], optional: false, lowPriority: false },
  { id: 't7-mapileng', icon: 'mountain', day: 'thu7', time: '13:00–14:05', title: 'Đèo Mã Pì Lèng & Tu Sản Coffee', subtitle: 'Xuất phát đi Nho Quế · Gương cầu lồi · Cafe ngắm hẻm', lat: 23.2355, lng: 105.4150, elev: 1500, km: 18, mins: 45, rating: 4.9, reviewsCount: '12.1K', ticket: 'Cafe 40k–55k', mapsQuery: 'Đèo Mã Pì Lèng, Pải Lủng, Mèo Vạc, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/rZTSBDarrVUPXetw6', note: 'Dừng ở mấy cái gương cầu lồi... Đèo dài, cảnh đẹp dừng lại làm cốc cf ngắm cảnh chill chill', photos: [], optional: false, lowPriority: true },
  { id: 't7-nhoque', icon: 'boat', day: 'thu7', time: '14:30', title: 'Sông Nho Quế — Bến thuyền Hẻm Tu Sản', subtitle: 'Đi thuyền xuyên Hẻm Tu Sản lúc nắng chiều', lat: 23.2248, lng: 105.4395, elev: 520, km: 7, mins: 25, rating: 4.9, reviewsCount: '9.1K', ticket: '150k/người (gồm xe trung chuyển)', mapsQuery: 'Bến thuyền Sông Nho Quế Hẻm Tu Sản, Mèo Vạc, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/VmzSk1Hbt1ZaNsAHA', note: 'Phải mua vé và đi bộ 1 đoạn mới đến bến. Check in cột mốc Nho Quế. Sông đẹp nhất lúc nắng chiều', photos: [], optional: false, lowPriority: false },
  { id: 't7-return-dv', icon: 'moto', day: 'thu7', time: '16:30', title: 'Rời Nho Quế → Về lại Đồng Văn', subtitle: 'Quay ngược đèo Mã Pì Lèng trước khi tối', lat: 23.2510, lng: 105.3980, elev: 1320, km: 24, mins: 60, rating: 4.8, reviewsCount: '1.9K', ticket: 'Miễn phí', mapsQuery: 'Thị trấn Đồng Văn, Đồng Văn, Hà Giang', note: 'Về nhanh vì trời cũng nhanh tối, đường đi nguy hiểm', photos: [], optional: false, lowPriority: false },
  { id: 't7-phoco', icon: 'food', day: 'thu7', time: '18:00–19:30+', title: 'Phố cổ Đồng Văn — Ăn tối & Lửa trại', subtitle: 'Về phòng nghỉ 18:00 · 19:30 ăn tối, nhảy múa, Thắng Dền', lat: 23.2788, lng: 105.3602, elev: 1060, km: 0.2, mins: 5, rating: 4.8, reviewsCount: '5.1K', ticket: 'Thắng Dền ~20k', mapsQuery: 'Phố cổ Đồng Văn, Thị trấn Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/hqtCDJRCVzP3L48d7', note: 'Đối diện luôn, phố cổ có sự kiện nhảy múa vào tối t6 t7 mỗi tuần với mấy bọn Tây. Đi ăn ở phố cổ có Thắng Dền + Tào phớ rất ấm bụng', photos: [], optional: false, lowPriority: false },
  { id: 'cn-chophien', icon: 'market', day: 'chunhat', time: '06:00–08:30', title: 'Chợ phiên Đồng Văn', subtitle: 'Ăn sáng & mua đặc sản quà cho gia đình', lat: 23.2788, lng: 105.3608, elev: 1060, km: 0.1, mins: 3, rating: 4.7, reviewsCount: '3.4K', ticket: 'Miễn phí', mapsQuery: 'Chợ Đồng Văn, Thị trấn Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/siy7D2ACcn9MCVTK6', note: 'Đồng Văn sáng CN có họp chợ, chợ ngay sau Ksan mình ở luôn. Anh em vừa đi ăn sáng vừa đi mua quà cho Gđình', photos: [], optional: false, lowPriority: false },
  { id: 'cn-checkout', icon: 'bed', day: 'chunhat', time: '09:30', title: 'Trả phòng KS Trường Anh 1', subtitle: 'Chằng đồ & chọn 1 trong 3 cung về TP. Hà Giang', lat: 23.2798, lng: 105.3622, elev: 1060, km: 0.1, mins: 5, rating: 4.5, reviewsCount: '540', ticket: 'Trả phòng', mapsQuery: 'Khách sạn Trường Anh 1, Thị trấn Đồng Văn, Hà Giang', mapsUrl: 'https://maps.app.goo.gl/tBxtKmKireC6ewfE8', note: 'Trả phòng về sớm kịp bắt xe về HN vì chặng về rất dài', photos: [], optional: false, lowPriority: false },
  { id: 'cn-ride', icon: 'moto', day: 'chunhat', time: '10:00', title: 'Đồng Văn → TP. Hà Giang (3 Option)', subtitle: 'Opt 1: QL4C (145km · 4h30)', lat: 23.2775, lng: 105.3645, elev: 1060, km: 145, mins: 270, rating: 4.8, reviewsCount: '4.1K', ticket: 'Xăng ~70k/xe', mapsQuery: 'Thị trấn Đồng Văn, Đồng Văn, Hà Giang', note: 'Chọn Opt 1 (QL4C 4h30), Opt 2 (Du Già ĐT176 6h00) hoặc Opt 3 (Qua Cao Bằng – Bảo Lâm – QL34 – Bắc Mê 6h00) ngay trên bản đồ', photos: [], optional: false, lowPriority: false },
  { id: 'cn-ali-return', icon: 'bus', day: 'chunhat', time: '16:00', title: 'Ali Hostel — Trả xe & Xe Bằng Phấn về HN', subtitle: 'Trả 3 xe máy, tắm rửa, lên xe về Mỹ Đình', lat: 22.8235, lng: 104.9835, elev: 120, km: 2, mins: 15, rating: 4.8, reviewsCount: '1.1K', ticket: '250k–350k/vé', mapsQuery: 'Ali Hostel & Travel, TP. Hà Giang, Hà Giang', note: 'Nhà xe Bằng Phấn', photos: [], optional: false, lowPriority: false },
  { id: 'cn-mydinh-end', icon: 'flag', day: 'chunhat', time: '23:00', title: 'Bến xe Mỹ Đình — Kết thúc hành trình', subtitle: 'Về đến Hà Nội an toàn', lat: 21.0285, lng: 105.7785, elev: 12, km: 285, mins: 390, rating: 4.1, reviewsCount: '18.4K', ticket: 'Hoàn thành', mapsQuery: 'Bến xe Mỹ Đình, 20 Phạm Hùng, Nam Từ Liêm, Hà Nội', note: 'End of Ha Giang loop', photos: [], optional: false, lowPriority: false },
];

const OPTIONAL_SPOTS = [
  { id: 'opt-dugia', icon: 'mountain', day: 'chunhat', time: 'Opt 2 · Không ghé', title: 'Thác & Làng Du Già', subtitle: 'Điểm nhấn trên Opt 2 (ĐT176 · 175km)', lat: 22.9275, lng: 105.2355, elev: 620, km: 35, mins: 75, rating: 4.8, reviewsCount: '2.4K', ticket: 'Miễn phí', mapsQuery: 'Thác Du Già, Du Già, Yên Minh, Hà Giang', note: 'Cảnh ruộng bậc thang và thác hoang sơ trên cung Opt 2 — chỉ nên đi nếu rời Đồng Văn sớm trước 9h30.', photos: [], optional: true },
  { id: 'opt-meovac', icon: 'camera', day: 'chunhat', time: 'Opt 2/3 · Không ghé', title: 'TT. Mèo Vạc & Khúc cua Chữ M', subtitle: 'Trung tâm Mèo Vạc trên tuyến Opt 2 & Opt 3', lat: 23.1635, lng: 105.4095, elev: 1120, km: 22, mins: 45, rating: 4.6, reviewsCount: '2.1K', ticket: 'Miễn phí', mapsQuery: 'Thị trấn Mèo Vạc, Mèo Vạc, Hà Giang', note: 'Thị trấn nằm giữa cao nguyên đá tai mèo, nối tiếp sang Khúc cua Chữ M (Opt 2) hoặc Lý Bôn – Bảo Lâm Cao Bằng (Opt 3).', photos: [], optional: true },
  { id: 'opt-baolam', icon: 'route', day: 'chunhat', time: 'Opt 3 · Cao Bằng', title: 'Bảo Lâm (TT. Pác Miầu) — Cao Bằng', subtitle: 'Cửa ngõ tỉnh Cao Bằng trên tuyến Opt 3 (QL34)', lat: 22.8780, lng: 105.4850, elev: 320, km: 60, mins: 110, rating: 4.4, reviewsCount: '740', ticket: 'Miễn phí', mapsQuery: 'Thị trấn Pác Miầu, Bảo Lâm, Cao Bằng', note: 'Cung về Opt 3 rẽ sang địa phận Cao Bằng qua Lý Bôn – Bảo Lâm rồi chạy dọc Sông Gâm theo QL34 qua Bắc Mê về TP. Hà Giang.', photos: [], optional: true },
  { id: 'opt-phobang', icon: 'palace', day: 'thu6', time: 'Không ghé', title: 'Thị trấn cổ Phố Bảng', subtitle: 'Thị trấn biên giới yên bình sát cửa khẩu', lat: 23.2680, lng: 105.1820, elev: 1320, km: 8, mins: 20, rating: 4.6, reviewsCount: '890', ticket: 'Miễn phí', mapsQuery: 'Thị trấn Phó Bảng, Đồng Văn, Hà Giang', note: 'Điểm không ghé trong lịch trình chính — nằm rẽ nhánh từ ngã ba Sủng Là.', photos: [], optional: true },
  { id: 'opt-momda', icon: 'mountain', day: 'thu7', time: 'Không ghé', title: 'Mỏm đá tử thần', subtitle: 'Mỏm đá vươn ra vực sâu trên Đèo Mã Pì Lèng', lat: 23.2410, lng: 105.4060, elev: 1480, km: 2, mins: 8, rating: 4.7, reviewsCount: '1.2K', ticket: 'Miễn phí', mapsQuery: 'Mỏm Đá Tử Thần, Pải Lủng, Mèo Vạc, Hà Giang', note: 'Không ghé chính thức do gió lớn & nguy hiểm — ưu tiên chụp ảnh an toàn tại gương cầu lồi.', photos: [], optional: true },
  { id: 'opt-moc428', icon: 'flag', day: 'thu7', time: 'Không ghé', title: 'Cột mốc 428 — Điểm cực Bắc thực địa', subtitle: 'Mốc biên giới sát dòng sông Nho Quế', lat: 23.3860, lng: 105.3350, elev: 1380, km: 4, mins: 25, rating: 4.8, reviewsCount: '620', ticket: 'Miễn phí', mapsQuery: 'Mốc 428, Lũng Cú, Đồng Văn, Hà Giang', note: 'Cách Lô Lô Chải khoảng 3–4km đi bộ/xe máy đường nhỏ, phù hợp nếu dư thời gian sáng Thứ 7.', photos: [], optional: true },
];

const ALL_SPOTS = [...STOPS, ...OPTIONAL_SPOTS];

const CHK_GROUPS = [
  { id: 'docs', title: 'Giấy tờ & Tiền mặt' },
  { id: 'moto', title: 'Đồ cho 3 xe máy' },
  { id: 'warm', title: 'Trang phục giữ ấm' },
  { id: 'med', title: 'Y tế & Cá nhân' },
  { id: 'tech', title: 'Công nghệ & Chụp ảnh' },
  { id: 'group', title: 'Đồ chung cả nhóm' },
];

const DEFAULT_CHECKLIST = [
  { id: 'g1', cat: 'docs', text: 'CCCD bản gốc (bắt buộc để thuê xe & nhận phòng)', done: false },
  { id: 'g2', cat: 'docs', text: 'Bằng lái xe máy A1 (ít nhất 3 người lái chính)', done: false },
  { id: 'g3', cat: 'docs', text: 'Tiền mặt lẻ (50k–100k) mua vé, ăn vặt & thuê xe đèo Lũng Cú', done: false },
  { id: 'g4', cat: 'moto', text: 'Dây ràng balo (6 dây cho 3 xe máy)', done: false },
  { id: 'g5', cat: 'moto', text: 'Bọc balo chống mưa / túi nilon lớn bọc đồ', done: false },
  { id: 'g6', cat: 'moto', text: 'Áo mưa bộ dày (6 bộ — KHÔNG dùng áo mưa cánh dơi)', done: false },
  { id: 'g7', cat: 'moto', text: 'Găng tay lái xe chống gió & chống nước (6 đôi)', done: false },
  { id: 'g8', cat: 'moto', text: 'Bọc giày đi mưa + kính chắn gió/mũ 3/4 có kính', done: false },
  { id: 'g9', cat: 'warm', text: 'Áo khoác gió chống thấm / áo phao nhẹ giữ nhiệt', done: false },
  { id: 'g10', cat: 'warm', text: 'Áo giữ nhiệt (Heattech) mặc lớp trong (2–3 chiếc)', done: false },
  { id: 'g11', cat: 'warm', text: 'Khăn ống đa năng, mũ len & tất dày đi ngủ ở Lô Lô Chải', done: false },
  { id: 'g12', cat: 'warm', text: 'Giày thể thao bám đường (leo bậc thang Lũng Cú & bến Nho Quế)', done: false },
  { id: 'g13', cat: 'med', text: 'Thuốc cảm, hạ sốt, đau bụng, miếng dán giữ nhiệt', done: false },
  { id: 'g14', cat: 'med', text: 'Bông băng, thuốc sát trùng, urgo phòng xây xát', done: false },
  { id: 'g15', cat: 'med', text: 'Son dưỡng môi, kem chống nắng & kem dưỡng ẩm', done: false },
  { id: 'g16', cat: 'tech', text: 'Sạc dự phòng 20,000mAh (lạnh trên núi tụt pin rất nhanh)', done: false },
  { id: 'g17', cat: 'tech', text: 'Giá đỡ điện thoại gắn gương xe máy (cho 1–2 xe dẫn đoàn)', done: false },
  { id: 'g18', cat: 'tech', text: 'Tải sẵn Google Maps Offline khu vực Hà Giang & Cao Bằng', done: false },
  { id: 'g19', cat: 'group', text: 'Nước suối + kẹo gừng / socola / bánh ngọt ăn dọc đèo', done: false },
  { id: 'g20', cat: 'group', text: 'Bánh kẹo nhỏ cho các em bé vùng cao (nếu muốn tặng)', done: false },
  { id: 'g21', cat: 'group', text: 'Ổ cắm điện chia nhiều lỗ (phòng KS 3 người hay thiếu ổ)', done: false },
];


// ==========================================================================
// ANGULAR SURROUNDING PROVINCE POLYGONS, 3D TOWNS & 3D FOREST TREES
// ==========================================================================
const PROVINCE_POLYS = [
  {
    key: 'landCaoBang',
    pts: [
      [23.15, 105.62], [23.09, 105.75], [23.02, 105.95], [22.98, 106.25], [22.55, 106.25],
      [22.55, 106.05], [22.56, 105.82], [22.58, 105.62], [22.60, 105.45],
      [22.68, 105.42], [22.75, 105.38], [22.81, 105.36], [22.86, 105.38],
      [22.91, 105.42], [22.96, 105.46], [23.01, 105.49], [23.05, 105.51], [23.10, 105.56],
    ],
  },
  {
    key: 'landTuyenQuang',
    pts: [
      [22.68, 105.42], [22.60, 105.45], [22.52, 105.52], [22.42, 105.58], [22.20, 105.62],
      [22.20, 104.70], [22.38, 104.82], [22.48, 104.88], [22.54, 104.96],
      [22.58, 105.08], [22.60, 105.22], [22.63, 105.34],
    ],
  },
  {
    key: 'landLaoCai',
    pts: [
      [22.88, 104.22], [22.80, 104.30], [22.70, 104.36], [22.60, 104.44],
      [22.48, 104.52], [22.38, 104.64], [22.30, 104.70], [22.30, 103.80], [22.78, 103.85], [22.84, 104.05],
    ],
  },
  {
    key: 'landBacKan',
    pts: [
      [22.60, 105.45], [22.58, 105.62], [22.56, 105.82], [22.55, 106.25],
      [22.20, 106.25], [22.20, 105.62], [22.42, 105.58], [22.52, 105.52],
    ],
  },
];

// 3D Isometric Town & City Clusters (multi-building blocks)
const TOWNS_3D = [
  { lat: 22.8235, lng: 104.9835, kind: 'city', roof: 'blue' },      // TP. Hà Giang
  { lat: 23.0680, lng: 104.9960, kind: 'town', roof: 'amber' },     // TT. Tam Sơn (Quản Bạ)
  { lat: 23.1190, lng: 105.1455, kind: 'town', roof: 'red' },       // TT. Yên Minh
  { lat: 23.2798, lng: 105.3622, kind: 'ancient', roof: 'amber' },  // TT. Đồng Văn
  { lat: 23.1635, lng: 105.4095, kind: 'town', roof: 'amber' },     // TT. Mèo Vạc
  { lat: 22.8780, lng: 105.4850, kind: 'town', roof: 'red' },       // Bảo Lâm (Cao Bằng)
  { lat: 22.9520, lng: 105.6750, kind: 'town', roof: 'blue' },      // Bảo Lạc (Cao Bằng)
  { lat: 22.7480, lng: 105.2950, kind: 'town', roof: 'red' },       // Bắc Mê
  { lat: 22.7350, lng: 104.9780, kind: 'village', roof: 'red' },    // Vị Xuyên
  { lat: 22.7450, lng: 104.6750, kind: 'town', roof: 'amber' },     // Vinh Quang (Hoàng Su Phì)
  { lat: 22.6850, lng: 104.4650, kind: 'town', roof: 'amber' },     // Cốc Pài (Xín Mần)
  { lat: 22.5050, lng: 104.8650, kind: 'town', roof: 'blue' },      // Bắc Quang
  { lat: 22.5250, lng: 105.4050, kind: 'town', roof: 'blue' },      // Na Hang (Tuyên Quang)
  { lat: 22.5400, lng: 104.2900, kind: 'town', roof: 'red' },       // Bắc Hà (Lào Cai)
  { lat: 23.2680, lng: 105.1820, kind: 'village', roof: 'amber' },  // Phố Bảng
  { lat: 23.1050, lng: 105.2640, kind: 'village', roof: 'slate' },  // Mậu Duệ
  { lat: 22.9275, lng: 105.2355, kind: 'village', roof: 'amber' },  // Du Già
];

// 3D Isometric Forest Trees (pine, broadleaf, pink peach blossoms) placed by real-world biome
const FOREST_TREES_3D = [
  // Rừng thông Yên Minh (Dense 3D Pine Forest)
  [23.128, 105.080, 'pine', 1.15], [23.122, 105.092, 'pine', 1.25], [23.116, 105.075, 'pine', 1.05],
  [23.105, 105.086, 'pine', 1.2],  [23.102, 105.102, 'pine', 1.1],  [23.126, 105.115, 'pine', 1.2],
  [23.112, 105.125, 'pine', 1.05], [23.098, 105.118, 'pine', 1.15], [23.132, 105.102, 'pine', 1.0],
  // Quản Bạ & Cán Tỷ Pine Slopes
  [23.082, 104.968, 'pine', 1.1],  [23.052, 104.958, 'pine', 1.2],  [23.032, 105.015, 'pine', 1.05],
  [23.092, 105.052, 'pine', 1.05], [23.145, 105.025, 'pine', 1.0],  [23.172, 105.055, 'pine', 0.95],
  // KBT Tây Côn Lĩnh (Dense Tropical & Pine Highlands)
  [22.855, 104.765, 'pine', 1.25], [22.835, 104.815, 'leaf', 1.2],  [22.815, 104.865, 'pine', 1.15],
  [22.795, 104.745, 'leaf', 1.15], [22.755, 104.845, 'pine', 1.2],  [22.735, 104.785, 'leaf', 1.15],
  [22.715, 104.865, 'leaf', 1.1],  [22.865, 104.845, 'pine', 1.1],  [22.775, 104.885, 'leaf', 1.05],
  // KBT Du Già (Lush Emerald Forest)
  [22.985, 105.155, 'leaf', 1.15], [22.975, 105.205, 'leaf', 1.2],  [22.955, 105.165, 'pine', 1.1],
  [22.942, 105.275, 'leaf', 1.15], [22.905, 105.265, 'leaf', 1.2],  [22.885, 105.195, 'leaf', 1.1],
  [22.915, 105.125, 'leaf', 1.05], [22.968, 105.285, 'leaf', 1.05],
  // KBT Bắc Mê & Sông Gâm Valley
  [22.725, 105.175, 'leaf', 1.15], [22.695, 105.215, 'leaf', 1.2],  [22.675, 105.265, 'leaf', 1.1],
  [22.715, 105.335, 'leaf', 1.1],  [22.785, 105.245, 'leaf', 1.05], [22.825, 105.345, 'leaf', 1.1],
  // KBT Na Hang (Tuyên Quang) & Bắc Kạn
  [22.565, 105.295, 'leaf', 1.2],  [22.535, 105.335, 'leaf', 1.15], [22.495, 105.365, 'leaf', 1.2],
  [22.555, 105.455, 'leaf', 1.15], [22.485, 105.485, 'leaf', 1.1],  [22.525, 105.585, 'leaf', 1.15],
  // VQG Phia Oắc – Phia Đén & Cao Bằng
  [22.665, 105.755, 'pine', 1.2],  [22.635, 105.815, 'pine', 1.25], [22.595, 105.785, 'pine', 1.15],
  [22.585, 105.875, 'leaf', 1.15], [22.765, 105.625, 'leaf', 1.1],  [22.835, 105.665, 'leaf', 1.1],
  [22.915, 105.745, 'pine', 1.1],  [22.815, 105.555, 'leaf', 1.05],
  // Hoàng Su Phì, Xín Mần & Bắc Quang
  [22.795, 104.585, 'pine', 1.05], [22.765, 104.525, 'leaf', 1.1],  [22.655, 104.605, 'leaf', 1.15],
  [22.615, 104.725, 'leaf', 1.15], [22.585, 104.815, 'leaf', 1.1],  [22.535, 104.765, 'leaf', 1.1],
  [22.625, 104.405, 'pine', 1.05], [22.725, 104.365, 'pine', 1.1],
  // Hoa Đào (Pink Peach Blossoms) on Cao Nguyên Đá: Phố Cáo, Sủng Là, Lô Lô Chải, Đồng Văn
  [23.235, 105.212, 'blossom', 1.15], [23.218, 105.242, 'blossom', 1.05],
  [23.254, 105.236, 'blossom', 1.15], [23.272, 105.258, 'blossom', 1.1],
  [23.352, 105.308, 'blossom', 1.1],  [23.348, 105.344, 'blossom', 1.05],
  [23.292, 105.345, 'blossom', 1.1],  [23.268, 105.312, 'blossom', 1.05],
  [23.185, 105.375, 'blossom', 1.0],
];

// Enriched Biome Mountain Massifs (multi-peak 3D isometric ranges)
const MOUNTAIN_MASSIFS_3D = [
  // China (North / NW / NE — Vân Nam & Quảng Tây)
  { name: 'Dãy núi Ma Lật Pha', elev: '1,850m', lat: 23.34, lng: 104.58, biome: 'forest', scale: 1.12 },
  { name: 'Cao nguyên Vân Nam', elev: '1,920m', lat: 23.42, lng: 104.92, biome: 'karst', scale: 1.12 },
  { name: 'Núi Phú Ninh (TQ)', elev: '1,740m', lat: 23.44, lng: 105.50, biome: 'karst', scale: 1.10 },
  { name: 'Dãy núi Na Pha (TQ)', elev: '1,680m', lat: 23.33, lng: 105.82, biome: 'forest', scale: 1.12 },
  // West (Lào Cai, Xín Mần, Hoàng Su Phì, Tây Côn Lĩnh)
  { name: 'Dãy núi Si Ma Cai', elev: '1,650m', lat: 22.84, lng: 104.38, biome: 'forest', scale: 1.08 },
  { name: 'Núi Xín Mần', elev: '1,820m', lat: 22.77, lng: 104.50, biome: 'golden', scale: 1.08 },
  { name: 'Chiêu Lầu Thi', elev: '2,402m', lat: 22.65, lng: 104.64, biome: 'golden', scale: 1.22 },
  { name: 'Tây Côn Lĩnh', elev: '2,428m', lat: 22.79, lng: 104.80, biome: 'forest', scale: 1.28 },
  { name: 'Núi Bắc Hà (LC)', elev: '1,560m', lat: 22.52, lng: 104.39, biome: 'golden', scale: 1.06 },
  // Center (Hà Giang Loop — evenly spaced, zero overlap)
  { name: 'Núi Cổng Trời', elev: '1,500m', lat: 23.06, lng: 104.91, biome: 'forest', scale: 1.02 },
  { name: 'Cao nguyên đá Đồng Văn', elev: '1,620m', lat: 23.31, lng: 105.19, biome: 'karst', scale: 1.18 },
  { name: 'Núi Rồng (Lũng Cú)', elev: '1,475m', lat: 23.42, lng: 105.28, biome: 'karst', scale: 0.96 },
  { name: 'Đỉnh Mã Pì Lèng', elev: '1,580m', lat: 23.22, lng: 105.35, biome: 'karst', scale: 1.00 },
  { name: 'Khối đá Mèo Vạc', elev: '1,540m', lat: 23.16, lng: 105.51, biome: 'karst', scale: 1.05 },
  { name: 'Dãy núi Du Già', elev: '1,420m', lat: 22.96, lng: 105.15, biome: 'forest', scale: 1.05 },
  // South (Quang Bình, Bắc Quang, Bắc Mê, Tuyên Quang, Na Hang, Bắc Kạn)
  { name: 'Núi Quang Bình', elev: '1,340m', lat: 22.56, lng: 104.72, biome: 'forest', scale: 1.05 },
  { name: 'Dãy núi Bắc Mê', elev: '1,240m', lat: 22.68, lng: 105.16, biome: 'forest', scale: 1.05 },
  { name: 'Núi Lâm Bình (TQ)', elev: '1,180m', lat: 22.51, lng: 105.10, biome: 'forest', scale: 1.02 },
  { name: 'Đỉnh Na Hang', elev: '1,290m', lat: 22.52, lng: 105.49, biome: 'forest', scale: 1.06 },
  { name: 'Dãy núi Ba Bể (BK)', elev: '1,380m', lat: 22.53, lng: 105.72, biome: 'forest', scale: 1.10 },
  // East (Cao Bằng)
  { name: 'Núi Bảo Lâm (CB)', elev: '1,360m', lat: 22.84, lng: 105.58, biome: 'forest', scale: 1.08 },
  { name: 'Dãy Bảo Lạc (CB)', elev: '1,490m', lat: 23.06, lng: 105.74, biome: 'karst', scale: 1.12 },
  { name: 'Phia Oắc (Cao Bằng)', elev: '1,931m', lat: 22.66, lng: 105.84, biome: 'forest', scale: 1.22 },
];


// ==========================================================================
// DETAILED SATELLITE-STYLE JAGGED TERRAIN PATCHES (Forest, Ridges, Valleys, Urban Clearings)
// ==========================================================================
const TERRAIN_PATCHES = [
  // Deep forested mountain slopes
  { lat: 22.92, lng: 104.84, rx: 105, ry: 68, kind: 'patchDeepForest', v: 22, rough: 0.34, seed: 11 },
  { lat: 22.77, lng: 104.80, rx: 130, ry: 82, kind: 'patchDeepForest', v: 24, rough: 0.36, seed: 12 },
  { lat: 23.02, lng: 105.08, rx: 95,  ry: 64, kind: 'patchDeepForest', v: 20, rough: 0.35, seed: 13 },
  { lat: 22.93, lng: 105.22, rx: 110, ry: 70, kind: 'patchDeepForest', v: 22, rough: 0.36, seed: 14 },
  { lat: 22.72, lng: 105.22, rx: 115, ry: 68, kind: 'patchDeepForest', v: 22, rough: 0.34, seed: 15 },
  { lat: 22.62, lng: 105.82, rx: 125, ry: 78, kind: 'patchDeepForest', v: 24, rough: 0.35, seed: 16 },
  { lat: 22.53, lng: 105.35, rx: 110, ry: 72, kind: 'patchDeepForest', v: 22, rough: 0.34, seed: 17 },
  { lat: 22.88, lng: 105.62, rx: 105, ry: 68, kind: 'patchDeepForest', v: 20, rough: 0.36, seed: 18 },
  // Sunlit olive highland ridges
  { lat: 22.96, lng: 104.96, rx: 72,  ry: 48, kind: 'patchSunRidge', v: 20, rough: 0.38, seed: 21 },
  { lat: 23.08, lng: 105.05, rx: 84,  ry: 52, kind: 'patchSunRidge', v: 22, rough: 0.36, seed: 22 },
  { lat: 23.12, lng: 105.12, rx: 78,  ry: 46, kind: 'patchOliveSlope', v: 20, rough: 0.38, seed: 23 },
  { lat: 22.85, lng: 105.08, rx: 88,  ry: 54, kind: 'patchOliveSlope', v: 20, rough: 0.35, seed: 24 },
  { lat: 22.81, lng: 105.38, rx: 92,  ry: 56, kind: 'patchSunRidge', v: 22, rough: 0.36, seed: 25 },
  { lat: 23.04, lng: 105.36, rx: 88,  ry: 54, kind: 'patchOliveSlope', v: 20, rough: 0.38, seed: 26 },
  { lat: 22.64, lng: 104.88, rx: 96,  ry: 62, kind: 'patchSunRidge', v: 22, rough: 0.35, seed: 27 },
  // Rocky limestone karst plateau facets (Đồng Văn - Lũng Cú - Mèo Vạc)
  { lat: 23.31, lng: 105.28, rx: 122, ry: 68, kind: 'patchKarstGrey', v: 24, rough: 0.40, seed: 31 },
  { lat: 23.22, lng: 105.38, rx: 108, ry: 64, kind: 'patchKarstGrey', v: 24, rough: 0.42, seed: 32 },
  { lat: 23.28, lng: 105.33, rx: 82,  ry: 46, kind: 'patchKarstLight', v: 22, rough: 0.40, seed: 33 },
  { lat: 23.16, lng: 105.44, rx: 86,  ry: 52, kind: 'patchKarstLight', v: 20, rough: 0.38, seed: 34 },
  { lat: 23.35, lng: 105.32, rx: 64,  ry: 40, kind: 'patchKarstLight', v: 18, rough: 0.38, seed: 35 },
  // Golden/warm terraced slopes (Hoàng Su Phì - Xín Mần - Phố Cáo)
  { lat: 22.74, lng: 104.64, rx: 98,  ry: 60, kind: 'patchTerraceWarm', v: 22, rough: 0.36, seed: 41 },
  { lat: 22.69, lng: 104.48, rx: 84,  ry: 52, kind: 'patchTerraceWarm', v: 20, rough: 0.35, seed: 42 },
  { lat: 23.23, lng: 105.23, rx: 48,  ry: 32, kind: 'patchValleyClear', v: 18, rough: 0.36, seed: 43 },
  // Warm tan valley clearings & town basins (like TP. Hà Giang valley floor in satellite view)
  { lat: 22.8235, lng: 104.9835, rx: 44, ry: 32, kind: 'patchUrbanTan', v: 18, rough: 0.32, seed: 51 },
  { lat: 23.0680, lng: 104.9960, rx: 28, ry: 20, kind: 'patchValleyClear', v: 16, rough: 0.32, seed: 52 },
  { lat: 23.1190, lng: 105.1455, rx: 32, ry: 22, kind: 'patchUrbanTan', v: 16, rough: 0.32, seed: 53 },
  { lat: 23.2798, lng: 105.3622, rx: 34, ry: 22, kind: 'patchUrbanTan', v: 16, rough: 0.34, seed: 54 },
  { lat: 23.1635, lng: 105.4095, rx: 28, ry: 20, kind: 'patchValleyClear', v: 16, rough: 0.32, seed: 55 },
  { lat: 22.8780, lng: 105.4850, rx: 30, ry: 20, kind: 'patchUrbanTan', v: 16, rough: 0.32, seed: 56 },
  { lat: 22.7480, lng: 105.2950, rx: 26, ry: 18, kind: 'patchValleyClear', v: 16, rough: 0.30, seed: 57 },
  { lat: 22.5050, lng: 104.8650, rx: 36, ry: 24, kind: 'patchUrbanTan', v: 16, rough: 0.30, seed: 58 },
];


// ==========================================================================
// EXTRA LIVELY 3D ISOMETRIC SCENE PROPS (Motorbikes, Bridges, Boats, Markets, Tents, Dam, Clouds)
// ==========================================================================
const SCENE_PROPS_3D = [
  // Đoàn 3 xe máy phượt 3D trên cung QL4C & Mã Pì Lèng
  { type: 'motoconvoy', lat: 23.015, lng: 104.988, scale: 0.92 },
  { type: 'motoconvoy', lat: 23.168, lng: 105.205, scale: 0.92 },
  { type: 'motoconvoy', lat: 23.255, lng: 105.388, scale: 0.92 },
  // Cầu 3D bắc qua Sông Lô, Sông Miện, Sông Gâm
  { type: 'isobridge', lat: 22.842, lng: 104.978, scale: 0.95 },
  { type: 'isobridge', lat: 23.084, lng: 105.026, scale: 0.88 },
  { type: 'isobridge', lat: 22.748, lng: 105.295, scale: 0.92 },
  // Đập Thủy điện Nho Quế 1 (3D Dam)
  { type: 'dam', lat: 23.192, lng: 105.462, scale: 0.95 },
  // Thuyền du lịch 3D trên Sông Nho Quế & Hồ Na Hang
  { type: 'boat3d', lat: 23.252, lng: 105.428, scale: 0.95 },
  { type: 'boat3d', lat: 23.145, lng: 105.490, scale: 0.9 },
  { type: 'boat3d', lat: 22.548, lng: 105.375, scale: 1.0 },
  // Chợ phiên vùng cao 3D (gian lều nhiều màu ở Đồng Văn, Mèo Vạc, Phố Cáo)
  { type: 'market3d', lat: 23.285, lng: 105.352, scale: 0.92 },
  { type: 'market3d', lat: 23.158, lng: 105.402, scale: 0.88 },
  { type: 'market3d', lat: 23.220, lng: 105.218, scale: 0.82 },
  // Lều săn mây / Glamping 3D (Lô Lô Chải, Cổng trời Quản Bạ, Du Già, Chiêu Lầu Thi)
  { type: 'camp3d', lat: 23.356, lng: 105.335, scale: 0.9 },
  { type: 'camp3d', lat: 23.042, lng: 104.978, scale: 0.88 },
  { type: 'camp3d', lat: 22.918, lng: 105.228, scale: 0.88 },
  { type: 'camp3d', lat: 22.705, lng: 104.655, scale: 0.88 },
  // Trạm xăng 3D mini tại các điểm tiếp nhiên liệu chính
  { type: 'fuel3d', lat: 23.061, lng: 104.991, scale: 0.82 },
  { type: 'fuel3d', lat: 23.124, lng: 105.152, scale: 0.82 },
  { type: 'fuel3d', lat: 23.288, lng: 105.354, scale: 0.82 },
  // Cụm mây 3D nhẹ lơ lửng trên các đỉnh cao > 1,500m
  { type: 'cloud3d', lat: 22.795, lng: 104.815, scale: 1.1 },
  { type: 'cloud3d', lat: 23.382, lng: 105.318, scale: 0.95 },
  { type: 'cloud3d', lat: 23.230, lng: 105.405, scale: 0.95 },
  { type: 'cloud3d', lat: 22.635, lng: 105.845, scale: 1.0 },
];

// Secondary scenic feeder roads & village tracks for richer cartographic detail
const SECONDARY_ROADS = [
  // Lũng Cú -> Mốc 428 -> Sông Nho Quế
  [[23.3635, 105.3248], [23.375, 105.330], [23.386, 105.335]],
  // Đồng Văn -> Sảng Tủng -> Mậu Duệ
  [[23.2798, 105.3622], [23.22, 105.31], [23.16, 105.285], [23.105, 105.264]],
  // Yên Minh -> Lũng Hồ -> Du Già
  [[23.1190, 105.1455], [23.06, 105.175], [23.00, 105.205], [22.9275, 105.2355]],
  // Quản Bạ -> Lũng Tám -> Cán Tỷ
  [[23.0680, 104.9960], [23.082, 105.032], [23.1095, 105.0598]],
  // TP. Hà Giang -> Phương Độ -> Tây Côn Lĩnh
  [[22.8235, 104.9835], [22.825, 104.92], [22.81, 104.855]],
  // Vị Xuyên -> Thông Nguyên (Hoàng Su Phì)
  [[22.7350, 104.9780], [22.71, 104.89], [22.68, 104.82], [22.652, 104.765]],
  // Bảo Lâm -> Na Hang
  [[22.8780, 105.4850], [22.78, 105.45], [22.66, 105.42], [22.525, 105.405]],
];


// ==========================================================================
// V5 ENRICHED 3D PROPS, STILT HOUSES, BUCKWHEAT GARDENS, BUS, VIEWDECKS & MORE TREES
// ==========================================================================
const EXTRA_TREES_V5 = [
  // Extra Pines & Forest depth around Quản Bạ, Yên Minh, Đồng Văn, Tây Côn Lĩnh, Du Già, Cao Bằng
  [23.062, 104.962, 'pine', 1.15], [23.076, 105.012, 'pine', 1.05], [23.095, 105.068, 'pine', 1.1],
  [23.136, 105.095, 'pine', 1.2],  [23.142, 105.125, 'pine', 1.05], [23.118, 105.168, 'pine', 1.0],
  [23.155, 105.145, 'leaf', 1.05], [23.175, 105.175, 'leaf', 1.1],  [23.188, 105.265, 'pine', 1.0],
  [23.295, 105.215, 'pine', 1.0],  [23.318, 105.255, 'pine', 1.05], [23.335, 105.365, 'pine', 1.0],
  [23.255, 105.465, 'leaf', 1.05], [23.195, 105.495, 'leaf', 1.1],  [23.125, 105.435, 'leaf', 1.1],
  [23.075, 105.445, 'leaf', 1.15], [23.035, 105.465, 'leaf', 1.1],  [22.995, 105.435, 'leaf', 1.15],
  [22.945, 105.385, 'leaf', 1.1],  [22.895, 105.345, 'leaf', 1.15], [22.845, 105.285, 'leaf', 1.1],
  [22.805, 105.215, 'leaf', 1.15], [22.865, 105.055, 'leaf', 1.1],  [22.905, 105.035, 'pine', 1.05],
  [22.965, 105.095, 'leaf', 1.1],  [22.765, 105.055, 'leaf', 1.15], [22.685, 105.045, 'leaf', 1.1],
  [22.635, 105.125, 'leaf', 1.15], [22.615, 105.245, 'leaf', 1.1],  [22.585, 105.325, 'leaf', 1.15],
  [22.725, 105.455, 'leaf', 1.1],  [22.685, 105.535, 'pine', 1.15], [22.755, 105.565, 'leaf', 1.1],
  [22.885, 105.615, 'leaf', 1.15], [22.925, 105.695, 'pine', 1.1],  [22.715, 105.725, 'pine', 1.15],
  [22.645, 105.685, 'leaf', 1.1],  [22.565, 105.645, 'leaf', 1.15], [22.515, 105.745, 'pine', 1.1],
  [22.825, 104.695, 'pine', 1.15], [22.775, 104.615, 'pine', 1.1],  [22.685, 104.735, 'leaf', 1.15],
  [22.615, 104.665, 'leaf', 1.1],  [22.555, 104.535, 'leaf', 1.15], [22.595, 104.465, 'pine', 1.05],
  // More Pink Peach Blossoms (Hoa đào) across Đồng Văn - Sủng Là - Lũng Cú - Phố Bảng
  [23.265, 105.195, 'blossom', 1.05], [23.245, 105.268, 'blossom', 1.1], [23.275, 105.335, 'blossom', 1.05],
  [23.332, 105.322, 'blossom', 1.1],  [23.370, 105.342, 'blossom', 1.05], [23.210, 105.262, 'blossom', 1.0],
];
FOREST_TREES_3D.push(...EXTRA_TREES_V5);

const EXTRA_PROPS_V5 = [
  // Xe khách giường nằm Bằng Phấn (3D Sleeper Bus on QL2 near TP. Hà Giang & Vị Xuyên)
  { type: 'bus3d', lat: 22.768, lng: 104.980, scale: 1.05 },
  { type: 'bus3d', lat: 22.615, lng: 104.930, scale: 1.0 },
  // Nhà sàn truyền thống Tày / Dao (3D Stilt Houses)
  { type: 'nhasan', lat: 22.936, lng: 105.248, scale: 0.95 }, // Du Già
  { type: 'nhasan', lat: 22.918, lng: 105.172, scale: 0.9 },  // Đường Thượng
  { type: 'nhasan', lat: 23.076, lng: 105.012, scale: 0.9 },  // Nậm Đăm - Quản Bạ
  { type: 'nhasan', lat: 22.755, lng: 105.278, scale: 0.92 }, // Bắc Mê
  { type: 'nhasan', lat: 22.538, lng: 105.415, scale: 0.95 }, // Na Hang
  { type: 'nhasan', lat: 22.658, lng: 104.772, scale: 0.92 }, // Thông Nguyên - HSP
  { type: 'nhasan', lat: 22.885, lng: 105.498, scale: 0.9 },  // Bảo Lâm (CB)
  // Cọn nước tre vùng cao (3D Waterwheels)
  { type: 'waterwheel', lat: 22.942, lng: 105.252, scale: 0.95 }, // Suối Du Già
  { type: 'waterwheel', lat: 23.025, lng: 105.012, scale: 0.9 },  // Sông Miện
  { type: 'waterwheel', lat: 22.788, lng: 105.355, scale: 0.92 }, // Sông Gâm
  // Đài ngắm cảnh / Skywalk 3D (Viewpoint Decks)
  { type: 'viewdeck', lat: 23.248, lng: 105.402, scale: 0.95 }, // Mã Pì Lèng Skywalk
  { type: 'viewdeck', lat: 23.049, lng: 104.996, scale: 0.9 },  // Cổng trời Quản Bạ
  { type: 'viewdeck', lat: 23.194, lng: 105.236, scale: 0.88 }, // Dốc Thẩm Mã
  // Cột phát sóng / Trạm radar 3D trên đỉnh cao
  { type: 'tower', lat: 22.785, lng: 104.795, scale: 1.0 },  // Đỉnh Tây Côn Lĩnh
  { type: 'tower', lat: 23.222, lng: 105.392, scale: 0.9 },  // Đỉnh Mã Pì Lèng
  { type: 'tower', lat: 22.625, lng: 105.835, scale: 0.95 }, // Đỉnh Phia Oắc (CB)
  // Vườn hoa Tam Giác Mạch 3D (Buckwheat Flower Beds)
  { type: 'buckwheat', lat: 23.266, lng: 105.242, scale: 1.0 },  // Thung lũng Sủng Là
  { type: 'buckwheat', lat: 23.348, lng: 105.318, scale: 0.95 }, // Chân cột cờ Lũng Cú
  { type: 'buckwheat', lat: 23.232, lng: 105.235, scale: 0.92 }, // Phố Cáo
  { type: 'buckwheat', lat: 23.285, lng: 105.342, scale: 0.92 }, // Đồng Văn
  // Nhà trình tường hàng rào đá H'Mông (Stone-walled Homesteads)
  { type: 'stonefence', lat: 23.272, lng: 105.298, scale: 0.9 }, // Sà Phìn
  { type: 'stonefence', lat: 23.325, lng: 105.348, scale: 0.88 }, // Ma Lé
  { type: 'stonefence', lat: 23.175, lng: 105.392, scale: 0.88 }, // Mèo Vạc
  // Thêm thuyền trên Sông Lô & Sông Gâm + Cầu + Mây
  { type: 'boat3d', lat: 22.805, lng: 104.982, scale: 0.9 },
  { type: 'boat3d', lat: 22.795, lng: 105.368, scale: 0.9 },
  { type: 'isobridge', lat: 22.978, lng: 105.518, scale: 0.9 }, // Cầu Lý Bôn (CB)
  { type: 'cloud3d', lat: 22.705, lng: 104.635, scale: 1.05 }, // Mây Chiêu Lầu Thi
  { type: 'cloud3d', lat: 23.058, lng: 104.948, scale: 0.95 }, // Mây Cổng trời Quản Bạ
];
SCENE_PROPS_3D.push(...EXTRA_PROPS_V5);


// ==========================================================================
// V6 EVEN SURROUNDING COVERAGE (China, Lào Cai, Tuyên Quang, Bắc Kạn, Cao Bằng)
// ==========================================================================
TOWNS_3D.push(
  { lat: 23.125, lng: 104.705, kind: 'town', roof: 'slate' },    // Ma Lật Pha (TQ)
  { lat: 23.455, lng: 105.625, kind: 'town', roof: 'slate' },    // Phú Ninh (TQ)
  { lat: 23.395, lng: 105.845, kind: 'town', roof: 'slate' },    // Na Pha (TQ)
  { lat: 22.695, lng: 104.355, kind: 'village', roof: 'amber' }, // Si Ma Cai (LC)
  { lat: 22.548, lng: 104.615, kind: 'village', roof: 'red' },   // Quang Bình
  { lat: 22.505, lng: 105.245, kind: 'village', roof: 'blue' },  // Lâm Bình (TQ)
  { lat: 22.652, lng: 105.925, kind: 'town', roof: 'blue' },     // Nguyên Bình (CB)
  { lat: 22.765, lng: 104.585, kind: 'village', roof: 'amber' }, // Bản Phùng (HSP)
  { lat: 22.652, lng: 104.765, kind: 'village', roof: 'amber' }  // Thông Nguyên (HSP)
);

FOREST_TREES_3D.push(
  // North / NW / NE (Vân Nam & Quảng Tây — China borderlands)
  [23.46, 104.45, 'pine', 1.1], [23.39, 104.48, 'pine', 1.05], [23.28, 104.44, 'leaf', 1.05],
  [23.22, 104.56, 'pine', 1.0], [23.28, 104.72, 'pine', 1.05], [23.36, 104.76, 'pine', 1.1],
  [23.46, 104.74, 'pine', 1.0], [23.33, 104.98, 'pine', 1.05], [23.45, 105.12, 'pine', 1.05],
  [23.48, 105.34, 'pine', 1.0], [23.38, 105.54, 'pine', 1.05], [23.26, 105.62, 'leaf', 1.1],
  [23.22, 105.74, 'pine', 1.1], [23.24, 105.88, 'leaf', 1.05], [23.46, 105.78, 'pine', 1.05],
  [23.16, 105.86, 'leaf', 1.1], [23.12, 105.66, 'pine', 1.05],
  // West / SW (Lào Cai, Xín Mần, Quang Bình)
  [22.98, 104.40, 'pine', 1.1], [22.92, 104.48, 'leaf', 1.05], [22.76, 104.38, 'pine', 1.05],
  [22.62, 104.36, 'leaf', 1.1], [22.49, 104.48, 'leaf', 1.1],  [22.50, 104.64, 'pine', 1.05],
  [22.48, 104.78, 'leaf', 1.1],
  // South (Tuyên Quang, Lâm Bình, Na Hang, Bắc Kạn)
  [22.56, 104.96, 'leaf', 1.1], [22.48, 104.98, 'leaf', 1.1],  [22.58, 105.06, 'leaf', 1.1],
  [22.48, 105.18, 'leaf', 1.1], [22.62, 105.36, 'leaf', 1.1],  [22.48, 105.58, 'leaf', 1.1],
  [22.58, 105.54, 'leaf', 1.1], [22.49, 105.84, 'pine', 1.1],  [22.54, 105.92, 'leaf', 1.1],
  // East (Cao Bằng: Bảo Lạc, Nguyên Bình, Phia Oắc)
  [23.02, 105.86, 'pine', 1.1], [22.94, 105.84, 'leaf', 1.1],  [22.86, 105.78, 'pine', 1.1],
  [22.78, 105.88, 'leaf', 1.1], [22.74, 105.76, 'pine', 1.1],  [22.84, 105.92, 'pine', 1.05]
);

SCENE_PROPS_3D.push(
  // Surrounding landmarks & lively 3D props in outer quadrants
  { type: 'nhasan', lat: 22.962, lng: 105.705, scale: 0.92 },    // Bảo Lạc (CB)
  { type: 'nhasan', lat: 22.562, lng: 104.425, scale: 0.9 },     // Bắc Hà (Lào Cai)
  { type: 'nhasan', lat: 22.515, lng: 105.225, scale: 0.92 },    // Lâm Bình (Tuyên Quang)
  { type: 'nhasan', lat: 22.495, lng: 105.625, scale: 0.92 },    // Ba Bể (Bắc Kạn)
  { type: 'waterwheel', lat: 22.732, lng: 104.552, scale: 0.9 }, // Sông Chảy (Hoàng Su Phì)
  { type: 'isobridge', lat: 22.952, lng: 105.655, scale: 0.9 },  // Cầu Bảo Lạc (CB)
  { type: 'isobridge', lat: 22.518, lng: 104.888, scale: 0.9 },  // Cầu Bắc Quang (Sông Lô)
  { type: 'camp3d', lat: 22.642, lng: 105.815, scale: 0.9 },     // Glamping Phia Oắc (CB)
  { type: 'cloud3d', lat: 23.435, lng: 104.935, scale: 1.05 },   // Mây Vân Nam
  { type: 'cloud3d', lat: 23.345, lng: 105.815, scale: 1.0 },    // Mây Quảng Tây
  { type: 'cloud3d', lat: 22.535, lng: 105.725, scale: 0.98 }    // Mây Ba Bể
);


// ==========================================================================
// V7 AUTHENTIC COMMUNES & REGIONAL HIGHWAY SHIELDS (Matching Dark Relief Reference)
// ==========================================================================
MAP_TOWNS.push(
  { name: 'Nghĩa Thuận', lat: 23.165, lng: 104.935, tier: 4, dx: -6, dy: 3, anchor: 'end' },
  { name: 'Tùng Vài', lat: 23.115, lng: 104.885, tier: 4, dx: -6, dy: 3, anchor: 'end' },
  { name: 'Thắng Mố', lat: 23.225, lng: 105.125, tier: 4, dx: 0, dy: -7, anchor: 'middle' },
  { name: 'Sủng Máng', lat: 23.205, lng: 105.335, tier: 4, dx: 0, dy: -7, anchor: 'middle' },
  { name: 'Lũng Phìn', lat: 23.175, lng: 105.275, tier: 4, dx: 0, dy: -7, anchor: 'middle' },
  { name: 'Tát Ngà', lat: 23.128, lng: 105.388, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Khâu Vai', lat: 23.115, lng: 105.475, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Nam Quang', lat: 22.925, lng: 105.435, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Quảng Lâm', lat: 22.865, lng: 105.375, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Giáp Trung', lat: 22.815, lng: 105.285, tier: 4, dx: 0, dy: -7, anchor: 'middle' },
  { name: 'Thuận Hòa', lat: 22.912, lng: 105.012, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Tùng Bá', lat: 22.885, lng: 105.085, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Cao Bồ', lat: 22.775, lng: 104.905, tier: 4, dx: -6, dy: 3, anchor: 'end' },
  { name: 'Việt Lâm', lat: 22.685, lng: 104.935, tier: 4, dx: -6, dy: 3, anchor: 'end' },
  { name: 'Linh Hồ', lat: 22.665, lng: 105.035, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Bạch Ngọc', lat: 22.615, lng: 105.015, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Yên Cường', lat: 22.685, lng: 105.335, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Đường Hồng', lat: 22.655, lng: 105.425, tier: 4, dx: 6, dy: 3, anchor: 'start' },
  { name: 'Yên Thổ', lat: 22.745, lng: 105.515, tier: 4, dx: 6, dy: 3, anchor: 'start' }
);

HIGHWAY_SHIELDS.push(
  { code: 'S209', lat: 23.255, lng: 104.915, scope: 'loop', kind: 'yellow' },
  { code: 'S307', lat: 23.265, lng: 105.625, scope: 'loop', kind: 'yellow' },
  { code: 'G246', lat: 23.025, lng: 104.765, scope: 'loop', kind: 'red' }
);


// ==========================================================================
// V9 ENHANCED CARTOGRAPHIC DETAILS (Streams, Hamlets, Passes, POIs, Trails)
// ==========================================================================
const STREAMS = [
  // Suối chảy vào Sông Lô, Sông Miện, Sông Nho Quế, Sông Gâm, Sông Chảy
  [[22.84, 104.83], [22.83, 104.89], [22.8235, 104.9835]], // Suối Phương Độ -> Sông Lô
  [[22.74, 104.86], [22.74, 104.92], [22.735, 104.978]],   // Suối Cao Bồ -> Sông Lô
  [[23.16, 105.12], [23.13, 105.14], [23.119, 105.1455]],  // Suối Yên Minh
  [[23.119, 105.1455], [23.105, 105.095], [23.095, 105.032]], // Suối Cán Tỷ -> Sông Miện
  [[23.29, 105.29], [23.285, 105.34], [23.2798, 105.3622], [23.27, 105.418]], // Suối Đồng Văn -> Sông Nho Quế
  [[23.18, 105.36], [23.1635, 105.4095], [23.155, 105.475]], // Suối Mèo Vạc -> Sông Nho Quế
  [[23.08, 105.28], [23.05, 105.34], [23.01, 105.42], [22.98, 105.52]], // Suối Ngọc Long -> Sông Gâm
  [[22.85, 105.24], [22.80, 105.28], [22.748, 105.295]],   // Suối Giáp Trung -> Sông Gâm
  [[22.77, 104.64], [22.745, 104.675], [22.71, 104.61], [22.68, 104.52]], // Suối Hoàng Su Phì -> Sông Chảy
  [[22.66, 104.76], [22.62, 104.81], [22.58, 104.90]],     // Suối Thông Nguyên -> Sông Lô
  [[22.92, 105.72], [22.952, 105.675], [22.94, 105.58]],   // Nhánh Sông Neo (Bảo Lạc)
  [[22.64, 105.82], [22.69, 105.76], [22.76, 105.68], [22.84, 105.58]], // Suối Phia Oắc -> Sông Gâm
];

MAP_TOWNS.push(
  { name: 'Làng H\'Mông Pả Vi', lat: 23.204, lng: 105.432, tier: 4, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Nậm Đăm', lat: 23.079, lng: 105.008, tier: 4, dx: 8, dy: 3, anchor: 'start' },
  { name: 'Lao Sa', lat: 23.272, lng: 105.238, tier: 4, dx: -7, dy: 3, anchor: 'end' },
  { name: 'Thài Phìn Tủng', lat: 23.278, lng: 105.318, tier: 4, dx: 0, dy: -7, anchor: 'middle' },
  { name: 'Thiên Hương', lat: 23.304, lng: 105.388, tier: 4, dx: 7, dy: 3, anchor: 'start' },
  { name: 'Lũng Táo', lat: 23.318, lng: 105.308, tier: 4, dx: -7, dy: 3, anchor: 'end' },
  { name: 'Bạch Đích', lat: 23.188, lng: 105.068, tier: 4, dx: -7, dy: 3, anchor: 'end' },
  { name: 'Sủng Thái', lat: 23.242, lng: 105.138, tier: 4, dx: -7, dy: 3, anchor: 'end' },
  { name: 'Bản Tổng', lat: 23.048, lng: 105.438, tier: 4, dx: 7, dy: 3, anchor: 'start' },
  { name: 'Pác Rà', lat: 22.968, lng: 105.582, tier: 4, dx: 7, dy: 3, anchor: 'start' },
  { name: 'Bản Cao', lat: 22.922, lng: 105.352, tier: 4, dx: 7, dy: 3, anchor: 'start' },
  { name: 'Phương Độ', lat: 22.838, lng: 104.938, tier: 4, dx: -7, dy: 3, anchor: 'end' },
  { name: 'Nấm Dẩn', lat: 22.648, lng: 104.518, tier: 4, dx: 7, dy: 3, anchor: 'start' },
  { name: 'Quảng Nguyên', lat: 22.602, lng: 104.602, tier: 4, dx: 7, dy: 3, anchor: 'start' },
  { name: 'Côn Lôn', lat: 22.565, lng: 105.425, tier: 4, dx: 7, dy: 3, anchor: 'start' },
  { name: 'Thượng Nông', lat: 22.592, lng: 105.488, tier: 4, dx: 7, dy: 3, anchor: 'start' }
);

MICRO_POIS.push(
  { icon: 'viewpoint', color: '#34d399', name: 'Hang Lùng Khúy', lat: 23.062, lng: 105.026 },
  { icon: 'viewpoint', color: '#34d399', name: 'Làng dệt lanh Lũng Tám', lat: 23.088, lng: 105.038 },
  { icon: 'viewpoint', color: '#34d399', name: 'Thác Tiên – Đèo Gió', lat: 22.642, lng: 104.502 },
  { icon: 'viewpoint', color: '#34d399', name: 'Vách đá trắng Mã Pì Lèng', lat: 23.238, lng: 105.424 },
  { icon: 'gate', color: '#fb7185', name: 'CK Phó Bảng', lat: 23.285, lng: 105.168 },
  { icon: 'gate', color: '#fb7185', name: 'Mốc 428 Cực Bắc', lat: 23.386, lng: 105.335 },
  { icon: 'fuel', color: '#38bdf8', name: 'Xăng Bảo Lạc (CB)', lat: 22.956, lng: 105.672 },
  { icon: 'fuel', color: '#38bdf8', name: 'Xăng Hoàng Su Phì', lat: 22.748, lng: 104.678 },
  { icon: 'hospital', color: '#f87171', name: 'BVĐK Mèo Vạc', lat: 23.168, lng: 105.412 }
);

MOUNTAIN_PASSES.push(
  { name: 'Dốc Kho Chỡ', elev: '1,180m', lat: 23.175, lng: 105.185 },
  { name: 'Đèo Tà Làng', elev: '1,210m', lat: 23.228, lng: 105.432 },
  { name: 'Đèo Cổng Trời 2 (HSP)', elev: '1,580m', lat: 22.715, lng: 104.705 }
);

SECONDARY_ROADS.push(
  // Sủng Là -> Lao Sa -> Phố Bảng -> CK Phó Bảng
  [[23.261, 105.2495], [23.272, 105.238], [23.268, 105.182], [23.285, 105.168]],
  // Yên Minh -> Bạch Đích -> Thắng Mố -> Sủng Thái -> Phố Cáo
  [[23.119, 105.1455], [23.155, 105.105], [23.188, 105.068], [23.225, 105.125], [23.242, 105.138], [23.2265, 105.2255]],
  // Mèo Vạc -> Khâu Vai -> Lý Bôn
  [[23.1635, 105.4095], [23.115, 105.475], [23.048, 105.492], [22.978, 105.518]],
  // Đồng Văn -> Thiên Hương -> Sông Nho Quế
  [[23.2798, 105.3622], [23.304, 105.388], [23.318, 105.402]],
  // Bắc Mê -> Yên Cường -> Đường Hồng -> Na Hang
  [[22.748, 105.295], [22.685, 105.335], [22.655, 105.425], [22.592, 105.488], [22.525, 105.405]],
  // Quản Bạ -> Nghĩa Thuận -> Tùng Vài
  [[23.068, 104.996], [23.115, 104.955], [23.165, 104.935], [23.115, 104.885]],
  // Hoàng Su Phì -> Bản Phùng -> Xín Mần
  [[22.745, 104.675], [22.765, 104.585], [22.735, 104.52], [22.685, 104.465]],
  // Bảo Lạc -> Đèo Mẻ Pia -> Xuân Trường -> Cao Bằng
  [[22.952, 105.675], [22.975, 105.765], [22.935, 105.845], [22.86, 105.89]]
);


// ==========================================================================
// V10 VERIFIED LOCATION GUIDE DATA (Address, Hours, Phone, Overview, Highlights, Tips)
// ==========================================================================
const STOP_DETAILS = {
  't5-mydinh': {
    address: '20 Phạm Hùng, Mỹ Đình 2, Nam Từ Liêm, Hà Nội (VP Bằng Phấn: Tầng 1 Tòa nhà An Phú 2, sau BX Mỹ Đình)',
    hours: '24/24 (Khuyến nghị có mặt trước 15–20 phút)',
    phone: '024 7100 2020',
    overview: 'Điểm tập trung xuất phát cho nhóm 6 người lên Hà Giang bằng xe giường nằm đêm. Gửi hành lý lớn dưới gầm xe, mang theo balo nhỏ gồm áo khoác, nước và sạc dự phòng lên giường.',
    highlights: ['Tập trung check đủ 6 CCCD & bằng lái A1 trước khi lên xe', 'Mua sẵn nước suối, kẹo gừng và đồ ăn nhẹ ở cổng bến'],
    tips: 'Xe giường nằm xuất phát đúng giờ. Nên gửi xe máy cá nhân (nếu có) tại bãi giữ xe qua đêm uy tín quanh Mỹ Đình từ sớm.',
  },
  't5-bangphan': {
    address: 'VP Mỹ Đình: Tầng 1 Tòa nhà An Phú 2 (sau BX Mỹ Đình) → VP Hà Giang: 100 Trần Phú, Minh Khai, TP. Hà Giang',
    hours: 'Chuyến đêm Mỹ Đình: 20:00, 21:00, 21:30 (~6.5–7 tiếng)',
    phone: '024 7100 2020 · 089 855 8000',
    overview: 'Nhà xe uy tín hàng đầu tuyến Hà Nội – Hà Giang với các hạng xe Giường nằm thường (250k), Cabin đơn 34 phòng (300k), Limousine VIP (300k) và Cabin Cung điện đơn/đôi (350k–550k). Có trung chuyển trả tận điểm thuê xe tại TP. Hà Giang.',
    highlights: ['Giường nằm thường 250k · Cabin đơn 300k–350k · Cabin đôi 550k', 'Hỗ trợ trả khách tận cửa các điểm thuê xe/hostel trong TP. Hà Giang'],
    tips: 'Báo trước tài xế điểm xuống là Ali Hostel & Travel để xe trung chuyển đưa thẳng tới nơi lúc 4h30 sáng.',
  },
  't6-ali-arrive': {
    address: 'TP. Hà Giang (gần trung tâm, thuận tiện ra QL4C đi Quản Bạ)',
    hours: 'Mở cửa đón khách xe đêm 24/7',
    phone: '0964 430 801 (Zalo) · 0787 652 333',
    overview: 'Điểm nghỉ chờ sáng sớm miễn phí cho khách thuê xe máy sau khi xuống xe giường nằm từ Hà Nội. Có phòng nghỉ tạm, nhà vệ sinh, tắm rửa và sân rộng có bàn bi-a.',
    highlights: ['Nghỉ ngơi lại sức 1.5 tiếng sau chuyến xe đêm', 'Vệ sinh cá nhân, thay đồ ấm và sắp xếp gọn hành lý chằng xe'],
    tips: 'Nên gửi lại vali/túi đồ không cần thiết tại hostel để 3 xe máy đi đèo nhẹ và an toàn hơn.',
  },
  't6-ali-start': {
    address: 'Hà Giang Ali Hostel & Travel, TP. Hà Giang',
    hours: 'Nhận xe từ 06:00 sáng · Giá thuê 180k–250k/xe/ngày',
    phone: '0964 430 801',
    overview: 'Nhận 3 xe máy số (Wave/Sirius/Blade/Winner hoặc XR) đã bảo dưỡng leo đèo. Ăn sáng ngay gần TP. Hà Giang với phở chua, bánh cuốn nóng hoặc bún chả trước khi khởi hành.',
    highlights: ['Kiểm tra kỹ phanh trước/sau, lốp, đèn pha, còi, gương & nhông xích cho cả 3 xe', 'Xin dây ràng balo, áo mưa bộ dự phòng và lưu số cứu hộ của chủ xe'],
    tips: 'Đổ ĐẦY BÌNH XĂNG tại cây xăng TP. Hà Giang ngay trước khi rời thành phố. Chụp ảnh tình trạng xe và giấy tờ xe lưu vào máy.',
  },
  't6-km0': {
    address: 'Đường Nguyễn Trãi (Quảng trường 26/3), P. Nguyễn Trãi, TP. Hà Giang',
    hours: 'Mở cửa tự do 24/7',
    overview: 'Cột mốc đá đánh dấu điểm khởi đầu Quốc lộ 2 nối Hà Giang với Hà Nội, nằm ngay công viên ven Sông Lô. Biểu tượng check-in kinh điển bắt đầu hành trình Hà Giang Loop.',
    highlights: ['Mua kem Km0 (~30k) và Hộ chiếu Hà Giang để đóng dấu lưu niệm dọc cung đường', 'Chụp ảnh tập thể cả nhóm 6 người bên cột mốc số 0'],
    tips: 'Ghé sớm tầm 07:00 nắng đẹp, vắng khách, không phải xếp hàng lâu để chụp ảnh.',
  },
  't6-quanba': {
    address: 'QL4C, xã Quyết Tiến, huyện Quản Bạ (cách TP. Hà Giang ~46km)',
    hours: '06:30 – 18:00 hàng ngày',
    overview: 'Nằm ở độ cao ~1.500m ngay cửa ngõ Công viên Địa chất Toàn cầu Cao nguyên đá Đồng Văn. Từ ban công quán cafe có thể phóng tầm mắt ngắm trọn thung lũng Tam Sơn và Núi Đôi Cô Tiên.',
    highlights: ['Thưởng thức cafe nóng/trà gừng giữa biển mây buổi sáng (35k–50k)', 'Ngắm toàn cảnh Núi Đôi Cô Tiên từ đài quan sát ngay cạnh'],
    tips: 'Trước khi lên Cổng Trời sẽ qua Dốc Bắc Sum quanh co — đi chậm, giữ làn và chú ý sương mù sáng sớm. Nếu đói có thể ghé ăn Phở Tráng Kìm (Quyết Tiến, 06:00–13:00, 30k–50k) ngay dưới chân đèo.',
  },
  't6-canty': {
    address: 'QL4C, xã Cán Tỷ, huyện Quản Bạ (đoạn Quản Bạ đi Yên Minh)',
    hours: 'Mở cửa tự do 24/7',
    overview: 'Cây nghiến cổ thụ mọc đơn độc bên vách đá dựng đứng hướng xuống vực sâu và dòng Sông Miện xanh thẳm, tạo nên khung hình biểu tượng trên cung đường Hạnh Phúc.',
    highlights: ['Góc chụp ảnh nhìn xuống thung lũng Cán Tỷ và cung đường đèo uốn lượn', 'Nghỉ chân ngắn, uống nước mía/ăn vặt tại lán nhỏ gốc cây'],
    tips: 'Đoạn đường ven vách đá hẹp và có khúc cua khuất tầm nhìn — đỗ 3 xe gọn sát lề trong, không đứng tràn ra lòng đường chụp ảnh.',
  },
  't6-yenminh': {
    address: 'Trung tâm Thị trấn Yên Minh, huyện Yên Minh (cách TP. Hà Giang ~100km)',
    hours: 'Các nhà hàng mở 08:00 – 21:00',
    overview: 'Thị trấn thung lũng lớn nằm giữa chặng Hà Giang – Đồng Văn, điểm dừng ăn trưa và tiếp nhiên liệu lý tưởng nhất ngày thứ nhất sau khi vượt qua Rừng thông Yên Minh.',
    highlights: [
      'Gợi ý quán ngon #1: Nhà hàng Phúc Cái (lối vào trung tâm TT — thịt gác bếp, khâu nhục, xôi lá gừng, bánh chưng đen)',
      'Gợi ý quán ngon #2: Nhà hàng Phong Vân Quán (lẩu, nướng đặc sản, suất đầy đặn cho nhóm 6 người)',
      'Gợi ý quán ngon #3: Nhà hàng Ngọc Anh (không gian rộng >120 khách, gà đồi, lợn mán, cá nướng)',
    ],
    tips: 'BẮT BUỘC đổ đầy xăng cho cả 3 xe tại cây xăng TT. Yên Minh trước khi leo Dốc Thẩm Mã vì đoạn sau nhiều dốc cao, tốn xăng.',
  },
  't6-thamma': {
    address: 'QL4C, ranh giới Yên Minh – Đồng Văn (cách TT. Yên Minh ~21km)',
    hours: 'Mở cửa tự do 24/7',
    overview: 'Con dốc nổi tiếng với 9 khúc cua tay áo liên tiếp uốn lượn bên sườn núi đá tai mèo. Xưa kia người dân dùng con dốc này để thử sức ngựa thồ hàng ("Thẩm Mã").',
    highlights: ['Chụp ảnh toàn cảnh 9 khúc cua từ đỉnh dốc', 'Check-in cùng các em nhỏ vùng cao gùi hoa cải/tam giác mạch (nên chuẩn bị tiền lẻ hoặc bánh kẹo)'],
    tips: 'Khi lên dốc về số 2–3 ổn định ga; tuyệt đối không vượt ẩu ở các khúc cua tay áo khuất tầm nhìn.',
  },
  't6-phocao': {
    address: 'Xã Phố Cáo, huyện Đồng Văn (nằm ngay trục QL4C sau Dốc Chín Khoanh)',
    hours: 'Mở cửa tự do (Chợ phiên họp lùi theo ngày Tỵ – Hợi)',
    overview: 'Thung lũng cổ kính nổi tiếng với những ngôi nhà trình tường đất vàng, mái ngói âm dương và hàng rào đá xếp thủ công của người H\'Mông. Mùa xuân hoa đào, hoa mận nở rực rỡ.',
    highlights: ['Ngắm kiến trúc nhà trình tường cổ đặc trưng của cao nguyên đá', 'Chụp ảnh hoa đào/hoa mận và thung lũng ruộng bậc thang'],
    tips: 'Giữ trật tự, xin phép gia chủ trước khi bước vào sân nhà dân chụp ảnh.',
  },
  't6-nhapao': {
    address: 'Thôn Lũng Cẩm Trên, xã Sủng Là, huyện Đồng Văn',
    hours: '07:00 – 18:00 hàng ngày',
    overview: 'Ngôi nhà trình tường gần 100 năm tuổi của gia đình ông Mua Súa Páo, bối cảnh chính của bộ phim "Chuyện của Pao". Nằm giữa thung lũng Sủng Là thơ mộng trồng nhiều hoa tam giác mạch và hoa hồng.',
    highlights: ['Kiến trúc nhà chữ U cổ điển với sân đá, cổng gỗ và mái ngói rêu phong', 'Cánh đồng hoa tam giác mạch & vườn hoa ngay lối vào bản Lũng Cẩm'],
    tips: 'Vé vào cổng 10.000đ/người (mang tiền lẻ). Vì là điểm tùy chọn, nếu quá 13:30 nên cân nhắc bỏ qua để kịp lên Lô Lô Chải trước khi trời tối.',
  },
  't6-vuameo': {
    address: 'Thung lũng Sà Phìn, xã Lũng Phìn, huyện Đồng Văn',
    hours: '07:00 – 17:30 hàng ngày',
    overview: 'Dinh thự họ Vương (Vương Chính Đức – "Vua Mèo") xây dựng đầu thế kỷ XX, là di tích kiến trúc nghệ thuật cấp Quốc gia kết hợp tinh hoa H\'Mông, Trung Hoa và Pháp với 64 phòng, 3 cung và 2 hàng cây sa mộc cổ thụ.',
    highlights: ['Tham quan 3 cung (Tiền – Trung – Hậu dinh), bồn tắm đá và kho thuốc phiện xưa', 'Chụp ảnh hàng cây sa mộc cổ thụ và cổng đá chạm khắc tinh xảo'],
    tips: 'Giá vé tham khảo 30.000đ/người lớn. Thời gian tham quan gọn nhẹ khoảng 35–45 phút.',
  },
  't6-lolo': {
    address: 'Thôn Lô Lô Chải, xã Lũng Cú, huyện Đồng Văn (dưới chân Núi Rồng)',
    hours: 'Nhận phòng từ 14:00 · Cà phê Cực Bắc mở 07:00 – 19:00',
    overview: 'Ngôi làng cổ của đồng bào dân tộc Lô Lô ngay sát điểm Cực Bắc, được vinh danh là Làng Văn hóa Du lịch & Làng du lịch tốt nhất thế giới (UN Tourism 2025). Buổi tối cực kỳ yên bình, se lạnh và đậm chất bản địa.',
    highlights: ['Ăn lẩu gà đen nóng hổi tại homestay (nhớ đặt bữa tối trước với chủ nhà)', 'Check-in Cà phê Cực Bắc (40k–60k/ly) và dạo quanh những bức tường đá phủ rêu'],
    tips: 'Đoạn Sà Phìn → Lô Lô Chải dài ~26km nhiều cua gắt, cần có mặt trước 17:00. Ban đêm rất lạnh (có thể xuống dưới 10°C mùa đông), mang đủ áo ấm và tiền mặt vì nhiều hộ nhỏ chưa nhận chuyển khoản.',
  },
  't7-lolo-cloud': {
    address: 'Thôn Lô Lô Chải / Lô Lô Panorama, xã Lũng Cú',
    hours: '05:45 – 07:00 (Bình minh & săn mây đẹp nhất)',
    overview: 'Khoảnh khắc đẹp nhất trong ngày tại Lô Lô Chải khi khách tham quan trong ngày chưa tới, sương sớm giăng nhẹ qua mái nhà trình tường và biển mây trôi ngang sườn Núi Rồng.',
    highlights: ['Săn mây sớm từ sân Lô Lô Panorama hướng về Cột cờ Lũng Cú', 'Ăn sáng nhẹ tại homestay trước khi leo cột cờ'],
    tips: 'Dậy sớm từ 05:45–06:00, mặc áo khoác giữ ấm và chuẩn bị pin điện thoại đầy vì trời lạnh tụt pin nhanh.',
  },
  't7-lungcu': {
    address: 'Đỉnh Núi Rồng, xã Lũng Cú, huyện Đồng Văn (độ cao ~1.475m)',
    hours: '07:00 – 17:30 hàng ngày',
    overview: 'Biểu tượng thiêng liêng nơi địa đầu Tổ quốc với tháp bát giác mô phỏng trống đồng Đông Sơn và lá cờ đỏ sao vàng rộng 54m² tượng trưng cho 54 dân tộc anh em Việt Nam.',
    highlights: ['Chạm tay vào đỉnh Cột cờ Lũng Cú, ngắm 2 hồ mắt rồng và toàn cảnh bản Lô Lô Chải từ trên cao', 'Chụp ảnh lưu niệm nhóm 6 người dưới lá cờ 54m²'],
    tips: 'Vé tham quan 40.000đ/người lớn; xe điện khứ hồi 30.000đ/người (hoặc thuê xe ôm địa phương) đưa lên gần chân cột rồi leo tiếp bậc thang đá. Mang giày bám tốt.',
  },
  't7-checkout': {
    address: 'Lô Lô Panorama, thôn Lô Lô Chải → TT. Đồng Văn (~25km)',
    hours: 'Trả phòng trước 09:30',
    overview: 'Thu dọn hành lý, chằng kỹ balo lên 3 xe máy và di chuyển từ Lũng Cú về trung tâm thị trấn Đồng Văn để nhận phòng khách sạn.',
    highlights: ['Cung đường từ Lũng Cú về Đồng Văn có nhiều khúc cua ngắm thung lũng đá rất đẹp', 'Kiểm tra kỹ đồ đạc, sạc pin, giấy tờ trước khi trả phòng'],
    tips: 'Đổ bổ sung xăng tại cây xăng TT. Đồng Văn khi về tới thị trấn để chuẩn bị cho chặng Mã Pì Lèng – Nho Quế buổi chiều.',
  },
  't7-ks': {
    address: 'Tổ 3, Thị trấn Đồng Văn, huyện Đồng Văn (đối diện Phố cổ Đồng Văn)',
    hours: 'Nhận phòng từ 10:30–14:00 (nên gọi báo trước nếu check-in sớm 10:30)',
    phone: '02193 859 859 · 0915 395 286',
    overview: 'Khách sạn 2 sao nằm ngay trung tâm Tổ 3 TT. Đồng Văn, đối diện Phố cổ và sát khu Chợ phiên Chủ nhật — cực kỳ thuận tiện cho nhóm 6 người (2 phòng × 3 người) gửi đồ và đi chơi buổi tối.',
    highlights: ['Vị trí trung tâm: bước ra là Phố cổ Đồng Văn, phía sau là Chợ phiên', 'Gửi gọn hành lý tại phòng để đi nhẹ người sang Mã Pì Lèng & Sông Nho Quế'],
    tips: 'Gọi điện xác nhận trước với lễ tân về giờ nhận phòng sớm 10:30 và chỗ đỗ 3 xe máy an toàn.',
  },
  't7-lunch': {
    address: 'Khu vực Phố cổ & Tổ 3, Thị trấn Đồng Văn',
    hours: '10:30 – 22:00 (riêng Bánh cuốn Bà Hà bán sáng 06:00–10:00)',
    overview: 'Trung tâm ẩm thực của Cao nguyên đá với nhiều nhà hàng đặc sản bản địa ngon, giá hợp lý ngay gần KS Trường Anh 1.',
    highlights: [
      'Gợi ý #1: Nhà hàng Tiến Nhị (chuyên lẩu gà đen địa phương, cơm phở, đồ rừng)',
      'Gợi ý #2: Quán cơm Bà Tú Lan (125 Tổ 3 — cơm gạo khẩu Đồng Văn, xôi ngũ sắc, lạp xưởng, thắng cố)',
      'Gợi ý #3: Nhà hàng Âu Việt (105 QL4C, Tổ 3 — rộng rãi, lẩu bò/gà) hoặc Bò Thảo Dược T Rang (nướng thịt trên đá)',
    ],
    tips: 'Nên ăn gọn trong 45 phút để kịp 13:00 xuất phát đi Đèo Mã Pì Lèng đón nắng chiều đẹp nhất trên Sông Nho Quế.',
  },
  't7-mapileng': {
    address: 'QL4C, đoạn Đồng Văn – Mèo Vạc (xã Pải Lủng & Pả Vi, độ cao ~1.500m)',
    hours: 'Đèo mở 24/7 · Tu Sản Coffee / Panorama mở ~07:00 – 18:00',
    overview: 'Một trong "Tứ đại đỉnh đèo" hùng vĩ nhất Việt Nam dài ~20km trên con đường Hạnh Phúc, uốn lượn bên vách đá dựng đứng nhìn thẳng xuống hẻm vực Tu Sản và dòng Sông Nho Quế xanh ngọc.',
    highlights: ['Check-in gương cầu lồi huyền thoại, tượng đài Thanh niên xung phong & vách đá trắng', 'Dừng nghỉ thưởng thức cafe ngắm trọn hẻm vực Tu Sản từ trên cao (40k–55k)'],
    tips: 'Đèo dốc, gió thổi mạnh và thường có xe du lịch/xe tải lớn — đi sát lề phải, không dừng xe ngay góc cua khuất.',
  },
  't7-nhoque': {
    address: 'Bến thuyền Hẻm Tu Sản, Sông Nho Quế (xã Pả Vi / Tà Làng, huyện Mèo Vạc)',
    hours: '07:00 – 17:00 (chuyến cuối thường khoảng 16:00–16:30)',
    overview: 'Trải nghiệm đi thuyền máy xuôi dòng Nho Quế xanh màu ngọc bích xuyên qua Hẻm vực Tu Sản — hẻm vực sâu nhất Đông Nam Á với vách đá dựng đứng cao 700–800m.',
    highlights: ['Đi thuyền ghép xuyên Hẻm Tu Sản (~60–80 phút), check-in cột mốc Nho Quế', 'Có thể thuê Kayak đôi (100k–150k/người/giờ) hoặc SUP (150k–200k) nếu dư thời gian'],
    tips: 'Giá vé cập nhật từ 4/2026: 150.000đ/người lớn (>1.2m), đã bao gồm xe trung chuyển 2 chiều từ bãi đỗ xuống bến, bảo hiểm & VAT. Không cần đặt trước nhưng cuối tuần nên tới trước 14:30 để tránh xếp hàng lâu.',
  },
  't7-return-dv': {
    address: 'QL4C, chiều ngược Đèo Mã Pì Lèng về TT. Đồng Văn (~24km)',
    hours: 'Nên xuất phát muộn nhất 16:30',
    overview: 'Chặng quay ngược đèo Mã Pì Lèng về lại khách sạn Trường Anh 1. Chiều muộn vùng núi cao trời tối rất nhanh và sương xuống sớm.',
    highlights: ['Ngắm ánh hoàng hôn nhuộm vàng vách đá Mã Pì Lèng lúc 16:30–17:00'],
    tips: 'Bật đèn chiếu gần sớm, giữ khoảng cách an toàn giữa 3 xe và tuyệt đối không nán lại sau 17:15.',
  },
  't7-phoco': {
    address: 'Phố cổ Đồng Văn, Tổ 3, Thị trấn Đồng Văn (ngay đối diện KS Trường Anh 1)',
    hours: 'Hoạt động sôi nổi nhất 19:00 – 22:30 (tối T6 & T7 có đốt lửa trại, nhảy sạp)',
    overview: 'Khu phố cổ gần 100 năm tuổi với 40 nóc nhà trình tường mái ngói âm dương xếp quanh quảng trường đá. Tối Thứ 6 và Thứ 7 rực rỡ đèn lồng đỏ, có giao lưu văn nghệ và đốt lửa trại cùng du khách quốc tế.',
    highlights: ['Thưởng thức đặc sản tối: Thắng Dền nóng nước gừng (~20k), Tào phớ, Cháo ấu tẩu (Quán Mộc Miên), Lẩu gà đen, Thịt xiên nướng', 'Hòa vào vòng nhảy sạp, đốt lửa trại & cafe Phố Cổ'],
    tips: 'Ban đêm Đồng Văn xuống nhiệt độ sâu — mặc áo phao/áo gió dày khi đi dạo phố cổ.',
  },
  'cn-chophien': {
    address: 'Chợ Trung tâm Đồng Văn (ngay sát sau KS Trường Anh 1)',
    hours: 'Họp duy nhất SÁNG CHỦ NHẬT hàng tuần (05:30 – 11:00, đông nhất 06:30–09:00)',
    overview: 'Phiên chợ vùng cao đậm bản sắc nhất Cao nguyên đá, nơi đồng bào H\'Mông, Lô Lô, Tày, Giáy mặc trang phục rực rỡ xuống chợ giao lưu, ăn uống và trao đổi nông sản.',
    highlights: ['Ăn sáng Bánh cuốn trứng Bà Hà (31 Phố cổ, 06:00–10:00, 25k–40k) hoặc phở/mèn mén ngay trong chợ', 'Mua đặc sản làm quà: mật ong bạc hà, thịt trâu/lợn gác bếp, lạp xưởng, bánh tam giác mạch, rượu ngô'],
    tips: 'Mang tiền mặt lẻ và hỏi giá trước khi mua đặc sản. Nên đóng gói hút chân không thịt gác bếp/lạp xưởng để dễ chằng sau xe máy.',
  },
  'cn-checkout': {
    address: 'KS Trường Anh 1, Tổ 3, TT. Đồng Văn',
    hours: 'Trả phòng lúc 09:30',
    phone: '02193 859 859 · 0915 395 286',
    overview: 'Thu dọn toàn bộ hành lý, quà mua tại chợ phiên, chằng đồ chắc chắn lên 3 xe máy và chốt 1 trong 3 cung đường về TP. Hà Giang để kịp chuyến xe Bằng Phấn về Hà Nội.',
    highlights: ['Kiểm tra lại CCCD, sạc dự phòng, lốp xe & đổ đầy xăng tại TT. Đồng Văn trước khi xuất phát'],
    tips: 'Nếu chọn Opt 2 (Du Già) hoặc Opt 3 (Cao Bằng QL34) cần đi sớm hơn (09:00) vì quãng đường 175–195km mất khoảng 6 tiếng cả nghỉ.',
  },
  'cn-ride': {
    address: '3 Cung đường về TP. Hà Giang: Opt 1 (QL4C) · Opt 2 (Du Già ĐT176) · Opt 3 (Bảo Lâm Cao Bằng QL34)',
    hours: 'Xuất phát 10:00 → Dự kiến tới TP. Hà Giang 14:30–16:00',
    overview: 'Chặng chạy dài nhất ngày Chủ nhật quay về điểm trả xe tại TP. Hà Giang. Bấm trực tiếp vào các nút Opt 1 / Opt 2 / Opt 3 trên bản đồ để so sánh cự ly và thời gian chạy.',
    highlights: ['Opt 1 (QL4C · 145km · 4h30): Đường đẹp, quen thuộc, an toàn nhất để kịp xe khách', 'Opt 2 (Du Già ĐT176 · 175km · 6h00): Cảnh thác & bản làng hoang sơ, có đoạn đường xấu', 'Opt 3 (Cao Bằng QL34 · 195km · 6h00): Chạy qua Lý Bôn – Bảo Lâm dọc Sông Gâm, ít dốc gắt'],
    tips: 'Canh giờ tới TP. Hà Giang trước 16:00 để dư dả thời gian trả xe, tắm rửa và ăn nhẹ trước khi lên xe về Mỹ Đình.',
  },
  'cn-ali-return': {
    address: 'Ali Hostel & Travel → Bến xe Hà Giang / VP Bằng Phấn (100 Trần Phú, TP. Hà Giang)',
    hours: 'Trả xe 16:00 · Xe Bằng Phấn về HN các chuyến: 16:00, 17:30, 19:30, 21:00',
    phone: 'Ali: 0964 430 801 · Bằng Phấn: 024 7100 2020',
    overview: 'Trả lại 3 xe máy, lấy lại giấy tờ cọc và hành lý gửi tại hostel, tắm rửa sạch sẽ và ăn nhẹ (Cơm Nhà Sàn, Nhà hàng Cá Sông Lô hoặc Ngói Đỏ) trước khi lên xe giường nằm Bằng Phấn về Hà Nội.',
    highlights: ['Nhận lại CCCD/giấy tờ cọc và kiểm tra đủ đồ gửi tại hostel', 'Xe trung chuyển Bằng Phấn đón tận nơi trong TP. Hà Giang'],
    tips: 'Đặt trước vé chiều về ngay từ đầu chuyến (nhất là tối Chủ nhật rất nhanh hết giường đẹp).',
  },
  'cn-mydinh-end': {
    address: '20 Phạm Hùng, Mỹ Đình 2, Nam Từ Liêm, Hà Nội',
    hours: 'Dự kiến về đến Hà Nội ~22:30 – 23:00',
    overview: 'Kết thúc trọn vẹn hành trình Hà Giang Loop 3N2Đ an toàn cùng nhóm 6 người. Hẹn tổng kết ảnh kỷ niệm và chốt sổ chia tiền trong tab Chia tiền!',
    highlights: ['Kiểm tra đủ balo, quà đặc sản dưới cốp xe trước khi rời bến'],
    tips: 'Đặt xe công nghệ hoặc chia nhóm về nhà an toàn lúc khuya.',
  },
  // OPTIONAL / UNVISITED LANDMARKS
  'opt-dugia': {
    address: 'Xã Du Già, huyện Yên Minh (trên tuyến ĐT176 – Opt 2)',
    hours: 'Mở cửa tự do 24/7',
    overview: 'Thung lũng xanh mướt yên bình với thác nước tự nhiên trong vắt và bản làng người Tày, Dao nằm giữa Khu bảo tồn thiên nhiên Du Già.',
    highlights: ['Tắm thác Du Già và ngắm ruộng bậc thang hoang sơ', 'Không khí mộc mạc, ít thương mại hóa hơn Đồng Văn'],
    tips: 'Chỉ phù hợp nếu chọn cung về Opt 2 và xuất phát sớm từ Đồng Văn.',
  },
  'opt-meovac': {
    address: 'Thị trấn Mèo Vạc, huyện Mèo Vạc (cách Đồng Văn ~22km qua đèo Mã Pì Lèng)',
    hours: 'Chợ phiên Mèo Vạc họp sáng Chủ nhật',
    overview: 'Thị trấn vùng cao nằm giữa thung lũng đá tai mèo hùng vĩ, điểm nối tiếp sang Khúc cua Chữ M (đi Mậu Duệ – Du Già) hoặc rẽ sang Bảo Lâm (Cao Bằng).',
    highlights: ['Check-in Khúc cua Chữ M nổi tiếng ngay đầu tuyến Mèo Vạc – Mậu Duệ', 'Trạm xăng lớn và nhiều quán ăn địa phương'],
    tips: 'Nếu đi Opt 2 hoặc Opt 3, nên đổ đầy xăng ngay tại cây xăng TT. Mèo Vạc.',
  },
  'opt-baolam': {
    address: 'Thị trấn Pác Miầu, huyện Bảo Lâm, tỉnh Cao Bằng (QL34 – Opt 3)',
    hours: 'Mở cửa tự do',
    overview: 'Cửa ngõ phía Tây tỉnh Cao Bằng nằm bên dòng Sông Gâm, điểm trung chuyển trên cung về Opt 3 (Đồng Văn → Mèo Vạc → Lý Bôn → Bảo Lâm → QL34 → Bắc Mê → TP. Hà Giang).',
    highlights: ['Cung đường ven Sông Gâm thoáng, ít dốc tay áo gắt như QL4C', 'Trải nghiệm đi qua cả địa phận tỉnh Cao Bằng trong cùng 1 chuyến đi'],
    tips: 'Quãng đường dài ~195km, chú ý đổ xăng ở Mèo Vạc hoặc Bảo Lâm.',
  },
  'opt-phobang': {
    address: 'Thị trấn Phố Bảng, huyện Đồng Văn (cách ngã ba Sủng Là ~5km)',
    hours: 'Mở cửa tự do',
    overview: 'Thị trấn biên giới nhỏ bé, trầm mặc với những ngôi nhà trình tường cổ hàng trăm năm tuổi mang dáng dấp cổ trấn Hoa – Mông sát cửa khẩu Phó Bảng.',
    highlights: ['Không gian cực kỳ yên tĩnh, gần như chưa bị du lịch hóa', 'Kiến trúc nhà tường đất 2 tầng và câu đối đỏ trước cửa'],
    tips: 'Nằm rẽ nhánh khỏi trục chính QL4C, phù hợp nếu đoàn dư ít nhất 1 tiếng chiều Thứ 6.',
  },
  'opt-momda': {
    address: 'Sườn đèo Mã Pì Lèng, xã Pải Lủng, huyện Mèo Vạc',
    hours: 'Mở cửa tự do (khuyến cáo thận trọng)',
    overview: 'Mỏm đá vôi nhô ra giữa không trung trên vách núi đèo Mã Pì Lèng với tầm nhìn thẳng xuống thung lũng sâu hàng trăm mét.',
    highlights: ['Tầm nhìn toàn cảnh hẻm núi Mã Pì Lèng cực kỳ hùng vĩ'],
    tips: 'Địa hình dốc đá trơn trượt và gió lớn — nên ưu tiên chụp ảnh an toàn tại gương cầu lồi và đài quan sát đèo.',
  },
  'opt-moc428': {
    address: 'Xã Lũng Cú, huyện Đồng Văn (cách Lô Lô Chải ~3–4km)',
    hours: 'Ban ngày (07:00 – 16:30)',
    overview: 'Mốc biên giới thực địa gần điểm Cực Bắc nhất của Việt Nam nhìn thẳng xuống khúc uốn chữ U của dòng Sông Nho Quế nơi bắt đầu chảy vào lãnh thổ Việt Nam.',
    highlights: ['Chạm tay vào cột mốc biên giới thiêng liêng 428', 'Tầm nhìn tuyệt đẹp xuống thượng nguồn Sông Nho Quế'],
    tips: 'Đường nhỏ dốc cần đi bộ/xe máy địa phương mất thêm ~1–1.5 tiếng, cân nhắc nếu dư thời gian sáng Thứ 7.',
  },
};


// ==========================================================================
// V14 PASS HAZARDS & MANDATORY FUEL CHECKPOINTS LAYER
// ==========================================================================
const PASS_HAZARDS = [
  // Cua tay áo / Đèo dốc nguy hiểm
  { id: 'hz-bacsum', kind: 'hairpin', title: 'Dốc Bắc Sum — Cua tay áo dốc đứng', lat: 22.978, lng: 104.985, detail: 'Nhiều khúc cua gấp liên tiếp, hay có xe tải lớn lấn làn. Về số 2–3, bấm còi trước cua.' },
  { id: 'hz-canty', kind: 'hairpin', title: 'Đèo Cán Tỷ — Vách đá hẹp', lat: 23.102, lng: 105.044, detail: 'Đường bám vách đá một bên vực sâu Sông Miện, có đoạn đá rơi sau mưa.' },
  { id: 'hz-thamma', kind: 'hairpin', title: 'Dốc Thẩm Mã — 9 khúc cua tay áo', lat: 23.1972, lng: 105.2398, detail: 'Độ dốc lớn, khách du lịch hay dừng chụp ảnh ven cua. Giảm tốc và đi sát lề phải.' },
  { id: 'hz-chinkhoanh', kind: 'hairpin', title: 'Dốc Chín Khoanh — Cua khuất tầm nhìn', lat: 23.214, lng: 105.231, detail: '9 vòng cua uốn lượn liên tục, giữ khoảng cách 15–20m giữa 3 xe.' },
  { id: 'hz-talang', kind: 'hairpin', title: 'Đường xuống bến Nho Quế (Tà Làng)', lat: 23.228, lng: 105.432, detail: 'Dốc rất gắt, phanh động cơ bằng số 1–2, không rà phanh liên tục.' },
  { id: 'hz-chum', kind: 'hairpin', title: 'Khúc cua Chữ M (Opt 2)', lat: 23.142, lng: 105.352, detail: 'Khúc cua chữ M gắt trên tuyến Mèo Vạc – Mậu Duệ, dễ trơn khi có sương.' },
  // Vùng sương mù dày
  { id: 'hz-fog-qb', kind: 'fog', title: 'Sương mù Cổng Trời Quản Bạ', lat: 23.052, lng: 104.982, detail: 'Độ cao ~1.500m, sương mù dày trước 08:00 và sau 16:30. Bật đèn gần.' },
  { id: 'hz-fog-lolo', kind: 'fog', title: 'Sương mù & gió lạnh Lũng Cú', lat: 23.350, lng: 105.318, detail: 'Đoạn Sà Phìn → Lô Lô Chải tối rất nhanh, cần tới bản trước 17:00.' },
  { id: 'hz-fog-mpl', kind: 'fog', title: 'Gió mạnh & sương mù Đèo Mã Pì Lèng', lat: 23.243, lng: 105.408, detail: 'Gió thổi ngang rất mạnh ở đỉnh đèo, cẩn thận khi dừng chụp ảnh và quay về trước 17:15.' },
  // 4 Chốt đổ xăng bắt buộc
  { id: 'hz-fuel-hg', kind: 'fuel', title: 'Chốt xăng #1 — TP. Hà Giang', lat: 22.830, lng: 104.985, detail: 'Bắt buộc đổ đầy bình 3 xe trước khi rời TP. Hà Giang.' },
  { id: 'hz-fuel-ym', kind: 'fuel', title: 'Chốt xăng #2 — TT. Yên Minh', lat: 23.122, lng: 105.148, detail: 'Đổ đầy bình lúc ăn trưa Thứ 6 trước khi leo Dốc Thẩm Mã & Lũng Cú.' },
  { id: 'hz-fuel-dv', kind: 'fuel', title: 'Chốt xăng #3 — TT. Đồng Văn', lat: 23.284, lng: 105.356, detail: 'Đổ đầy bình trước khi đi Mã Pì Lèng và sáng Chủ nhật trước chặng về.' },
  { id: 'hz-fuel-mv', kind: 'fuel', title: 'Chốt xăng #4 — TT. Mèo Vạc', lat: 23.159, lng: 105.414, detail: 'Bắt buộc đổ đầy nếu chọn cung về Opt 2 (Du Già) hoặc Opt 3 (Cao Bằng).' },
];
