// ==========================================================================
// 4. CONVEX POLYGON TERRAIN + TRUE 3D ISOMETRIC ENGINE (v4)
// ==========================================================================
const ISO_COS = 0.8660254; // cos(30 deg)
const ISO_SIN = 0.5;       // sin(30 deg)

function project(lat, lng) {
  const b = BOUNDS[state.scope];
  const padX = 50;
  const padY = 40;
  const w = SVG_W - padX * 2;
  const h = SVG_H - padY * 2;
  const geoW = (b.maxLng - b.minLng) * COS_LAT;
  const geoH = b.maxLat - b.minLat;
  const k = Math.min(w / geoW, h / geoH);
  const offsetX = padX + (w - geoW * k) / 2;
  const offsetY = padY + (h - geoH * k) / 2;
  return {
    x: offsetX + (lng - b.minLng) * COS_LAT * k,
    y: offsetY + (b.maxLat - lat) * k,
  };
}

function pathD(pts) {
  return pts
    .map((pt, i) => {
      const p = project(pt[0], pt[1]);
      return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');
}

// ==========================================================================
// STRICTLY CONVEX POLYGON GENERATORS (ĐA GIÁC LỒI — KHÔNG BAO GIỜ BỊ NHÍM BIỂN)
// ==========================================================================
function convexHull2D(points) {
  if (points.length <= 3) return points;
  const pts = points.slice().sort((a, b) => (a.x === b.x ? a.y - b.y : a.x - b.x));
  const cross = (o, a, b) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

function pointsToPolyD(pts) {
  if (!pts || pts.length < 3) return '';
  return pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ') + ' Z';
}

// Inverse projection: SVG (x, y) -> geographic (lat, lng)
function unproject(x, y) {
  const b = BOUNDS[state.scope];
  const padX = 50;
  const padY = 40;
  const w = SVG_W - padX * 2;
  const h = SVG_H - padY * 2;
  const geoW = (b.maxLng - b.minLng) * COS_LAT;
  const geoH = b.maxLat - b.minLat;
  const k = Math.min(w / geoW, h / geoH);
  const offsetX = padX + (w - geoW * k) / 2;
  const offsetY = padY + (h - geoH * k) / 2;
  return {
    lat: b.maxLat - (y - offsetY) / k,
    lng: b.minLng + (x - offsetX) / (COS_LAT * k),
  };
}

// ==========================================================================
// PROCEDURAL SHADED RELIEF HILLSHADE ENGINE (Offline Dark/Light Satellite Relief)
// ==========================================================================
const reliefCache = {};

// Fast deterministic 2D hash & smooth value noise
function hash2D(ix, iy) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise2D(x, y) {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2D(ix, iy);
  const b = hash2D(ix + 1, iy);
  const c = hash2D(ix, iy + 1);
  const d = hash2D(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

// Ridged multifractal FBM: creates sharp branching mountain ridges & realistic valleys
function ridgedFbm(x, y) {
  let sum = 0;
  let amp = 0.54;
  let freq = 1.0;
  let weight = 1.0;
  for (let o = 0; o < 6; o++) {
    let n = smoothNoise2D(x * freq, y * freq);
    n = 1.0 - Math.abs(n * 2.0 - 1.0); // sharp ridge crease
    n = n * n * weight;
    weight = Math.max(0.2, Math.min(1.0, n * 1.8));
    sum += n * amp;
    // Rotate domain slightly each octave to avoid grid artifacts
    const nx = x * 0.8 - y * 0.6;
    const ny = x * 0.6 + y * 0.8;
    x = nx + 17.3;
    y = ny + 31.7;
    freq *= 2.06;
    amp *= 0.48;
  }
  return sum;
}

function isMobileDevice() {
  return window.innerWidth < 768 || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
}

function getReliefImage(scope, theme, style = 'relief') {
  const mobile = isMobileDevice();
  const key = `${scope}_${theme}_${style}_${mobile ? 'm' : 'd'}`;
  if (reliefCache[key]) return reliefCache[key];

  // Offscreen shaded relief canvas (lighter on mobile for fast startup & lower GPU memory)
  const W = mobile ? 600 : 960;
  const H = mobile ? 382 : 610;
  const xMin = -140, xMax = 1580;
  const yMin = -100, yMax = 1000;

  // Pre-project major mountain anchors & river valley segments for geographic fidelity
  const peakAnchors = MOUNTAIN_MASSIFS_3D.map((m) => {
    const p = project(m.lat, m.lng);
    return { x: p.x, y: p.y, r2: (145 * m.scale) ** 2, h: 0.42 * m.scale };
  });

  const valleySegs = [];
  RIVERS.forEach((rv) => {
    const pts = rv.pts.map((pt) => project(pt[0], pt[1]));
    for (let i = 0; i < pts.length - 1; i++) {
      valleySegs.push([pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y]);
    }
  });

  // Compute heightfield grid
  const elev = new Float32Array(W * H);
  const scaleX = (xMax - xMin) / (W - 1);
  const scaleY = (yMax - yMin) / (H - 1);

  for (let py = 0; py < H; py++) {
    const sy = yMin + py * scaleY;
    for (let px = 0; px < W; px++) {
      const sx = xMin + px * scaleX;

      // Base ridged mountain texture (organic highland terrain)
      let h = ridgedFbm(sx * 0.0095 + 4.1, sy * 0.0095 + 7.3) * 0.88;
      // Add medium branching spurs
      h += smoothNoise2D(sx * 0.022 + 12.5, sy * 0.022 + 3.2) * 0.18;

      // Geographic elevation boost near real mountain massifs
      for (let i = 0; i < peakAnchors.length; i++) {
        const pk = peakAnchors[i];
        const dx = sx - pk.x;
        const dy = sy - pk.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < pk.r2) {
          const t = 1 - d2 / pk.r2;
          h += t * t * pk.h;
        }
      }

      // Carve realistic valleys along major rivers (distance to segment)
      let minRivD2 = 1e9;
      for (let i = 0; i < valleySegs.length; i++) {
        const seg = valleySegs[i];
        const vx = seg[2] - seg[0];
        const vy = seg[3] - seg[1];
        const len2 = vx * vx + vy * vy;
        let t = len2 > 0 ? ((sx - seg[0]) * vx + (sy - seg[1]) * vy) / len2 : 0;
        if (t < 0) t = 0;
        else if (t > 1) t = 1;
        const cx = seg[0] + t * vx;
        const cy = seg[1] + t * vy;
        const d2 = (sx - cx) * (sx - cx) + (sy - cy) * (sy - cy);
        if (d2 < minRivD2) minRivD2 = d2;
      }
      if (minRivD2 < 900) { // within 30px of river channel
        const f = 1 - Math.sqrt(minRivD2) / 30;
        h -= f * f * 0.36;
      }

      elev[py * W + px] = h;
    }
  }

  // Render directional NW Hillshade onto canvas
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  const imgData = ctx.createImageData(W, H);
  const data = imgData.data;

  // NW directional sun vector (normalized)
  const lx = -0.64;
  const ly = -0.60;
  const lz = 0.48;
  const isDark = theme !== 'light';
  const isSat = style === 'satellite';

  for (let py = 0; py < H; py++) {
    const py0 = py > 0 ? py - 1 : 0;
    const py1 = py < H - 1 ? py + 1 : H - 1;
    const sy = yMin + py * scaleY;
    for (let px = 0; px < W; px++) {
      const px0 = px > 0 ? px - 1 : 0;
      const px1 = px < W - 1 ? px + 1 : W - 1;
      const sx = xMin + px * scaleX;

      const hL = elev[py * W + px0];
      const hR = elev[py * W + px1];
      const hU = elev[py0 * W + px];
      const hD = elev[py1 * W + px];
      const hC = elev[py * W + px];

      const dzdx = (hR - hL) * (isSat ? 5.2 : 4.2);
      const dzdy = (hD - hU) * (isSat ? 5.2 : 4.2);
      const invLen = 1 / Math.hypot(dzdx, dzdy, 1.0);
      const nx = -dzdx * invLen;
      const ny = -dzdy * invLen;
      const nz = invLen;

      let shade = nx * lx + ny * ly + nz * lz;
      shade = Math.max(0.0, Math.min(1.0, (shade + 0.18) * 1.1));
      const eNorm = Math.max(0.0, Math.min(1.0, (hC - 0.15) * 0.92));

      let r, g, b;
      if (isSat) {
        // Offline Satellite Terrain (inspired by Google Satellite Hà Giang: lush forest green + karst limestone rock)
        const vegNoise = smoothNoise2D(sx * 0.032 + 2.1, sy * 0.032 + 9.4);
        const rockMix = Math.max(0, Math.min(1, (eNorm - 0.48) * 1.9 + (vegNoise - 0.55) * 0.7));
        // Forest green base -> rocky olive/grey-brown karst peaks
        const fR = 26 + vegNoise * 22;
        const fG = 48 + vegNoise * 28;
        const fB = 30 + vegNoise * 16;
        const kR = 74 + vegNoise * 30;
        const kG = 78 + vegNoise * 26;
        const kB = 64 + vegNoise * 22;
        const baseR = fR * (1 - rockMix) + kR * rockMix;
        const baseG = fG * (1 - rockMix) + kG * rockMix;
        const baseB = fB * (1 - rockMix) + kB * rockMix;
        const lit = 0.46 + shade * 0.96;
        r = baseR * lit + shade * shade * 14;
        g = baseG * lit + shade * shade * 16;
        b = baseB * lit + shade * shade * 10;
      } else if (isDark) {
        const baseR = 8 + eNorm * 14;
        const baseG = 24 + eNorm * 34;
        const baseB = 34 + eNorm * 40;
        const lit = 0.56 + shade * 0.88;
        r = baseR * lit + shade * shade * 12;
        g = baseG * lit + shade * shade * 24;
        b = baseB * lit + shade * shade * 28;
      } else {
        const baseR = 198 + eNorm * 28;
        const baseG = 216 + eNorm * 22;
        const baseB = 198 + eNorm * 16;
        const lit = 0.78 + shade * 0.30;
        r = baseR * lit;
        g = baseG * lit;
        b = baseB * lit;
      }

      // Subtle elevation contour lines for crisp topographic map detail
      const cBand = Math.abs(((hC * 11.5) % 1) - 0.5);
      if (cBand < 0.032) {
        const cDelta = isSat ? 5 : isDark ? 8 : -9;
        r += cDelta;
        g += cDelta;
        b += cDelta;
      }

      const idx = (py * W + px) * 4;
      data[idx] = Math.max(0, Math.min(255, r));
      data[idx + 1] = Math.max(0, Math.min(255, g));
      data[idx + 2] = Math.max(0, Math.min(255, b));
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const result = { url: canvas.toDataURL('image/png'), x: xMin, y: yMin, w: xMax - xMin, h: yMax - yMin };
  reliefCache[key] = result;
  return result;
}

// Generates a clean, mathematically guaranteed CONVEX polygon (7–10 clean facets)
function convexPatchD(cx, cy, rx, ry, sides = 9, seed = 1, rotDeg = 0) {
  let s = (seed * 16807) % 2147483647;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  const n = Math.max(6, Math.min(11, sides));
  const rot = (rotDeg * Math.PI) / 180;
  const raw = [];
  for (let i = 0; i < n; i++) {
    const ang = rot + (i / n) * Math.PI * 2 + (rand() - 0.5) * 0.24;
    const scale = 0.84 + rand() * 0.24;
    raw.push({
      x: cx + Math.cos(ang) * rx * scale,
      y: cy + Math.sin(ang) * ry * scale,
    });
  }
  return pointsToPolyD(convexHull2D(raw));
}

// Smooth Catmull-Rom cubic Bezier path (SÔNG, HỒ, ĐƯỜNG ĐI & LỘ TRÌNH CONG MỀM)
function smoothPathD(pts, tension = 0.28) {
  if (!pts || pts.length < 2) return '';
  const p = pts.map((pt) => project(pt[0], pt[1]));
  if (p.length === 2) return `M${p[0].x.toFixed(1)},${p[0].y.toFixed(1)} L${p[1].x.toFixed(1)},${p[1].y.toFixed(1)}`;
  let d = `M${p[0].x.toFixed(1)},${p[0].y.toFixed(1)}`;
  for (let i = 0; i < p.length - 1; i++) {
    const p0 = p[i === 0 ? 0 : i - 1];
    const p1 = p[i];
    const p2 = p[i + 1];
    const p3 = p[i + 2 < p.length ? i + 2 : p.length - 1];
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}


// Cyclic closed Catmull-Rom curve (eliminates sharp cusp on lakes!)
function smoothClosedPathD(pts, tension = 0.24) {
  if (!pts || pts.length < 3) return '';
  const p = pts.map((pt) => project(pt[0], pt[1]));
  const n = p.length;
  let d = `M${p[0].x.toFixed(1)},${p[0].y.toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n];
    const p1 = p[i];
    const p2 = p[(i + 1) % n];
    const p3 = p[(i + 2) % n];
    const cp1x = p1.x + (p2.x - p0.x) * tension;
    const cp1y = p1.y + (p2.y - p0.y) * tension;
    const cp2x = p2.x - (p3.x - p1.x) * tension;
    const cp2y = p2.y - (p3.y - p1.y) * tension;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d + ' Z';
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = ((yi > y) !== (yj > y)) && (x < ((xj - xi) * (y - yi)) / ((yj - yi) || 1e-9) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function svgEl(tag, attrs = {}, text = null) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
  if (text !== null) el.textContent = text;
  return el;
}

function showMapTip(e, title, meta) {
  if (e && e.pointerType === 'touch') return;
  const tip = document.getElementById('mapHoverTip');
  if (!tip) return;
  document.getElementById('tipTitle').textContent = title;
  document.getElementById('tipMeta').textContent = meta;
  tip.classList.remove('hidden');
  moveMapTip(e);
}

function moveMapTip(e) {
  const tip = document.getElementById('mapHoverTip');
  if (!tip || tip.classList.contains('hidden')) return;
  const x = Math.min(window.innerWidth - 255, e.clientX + 14);
  const y = Math.max(72, e.clientY - 48);
  tip.style.left = `${x}px`;
  tip.style.top = `${y}px`;
}

function hideMapTip() {
  const tip = document.getElementById('mapHoverTip');
  if (tip) tip.classList.add('hidden');
}

// ==========================================================================
// MATHEMATICALLY EXACT 2:1 ISOMETRIC 3D ENGINE (PAINTER'S ORDER, ZERO GLITCHES)
// ==========================================================================
// +u = down-right (30°), +v = down-left (150°), +z = straight up
function isoPt(u, v, z = 0) {
  return [(u - v) * ISO_COS, (u + v) * ISO_SIN - z];
}

function isoPtsStr(arr) {
  return arr.map(([u, v, z]) => {
    const [x, y] = isoPt(u, v, z);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ');
}

function isoPoly(pts3d, fill, stroke = 'none', sw = 0.4, opacity = 1) {
  const opAttr = opacity < 1 ? ` opacity="${opacity}"` : '';
  const stAttr = stroke !== 'none' ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : '';
  return `<polygon points="${isoPtsStr(pts3d)}" fill="${fill}"${stAttr}${opAttr}/>`;
}

// Exact 3-face isometric box with directional cast shadow
function isoBox(u, v, z, du, dv, dz, cTop, cLeft, cRight, withShadow = true) {
  let s = '';
  if (withShadow && z === 0) {
    const sh = dz * 0.5;
    s += isoPoly([
      [u, v + dv, 0],
      [u + du, v + dv, 0],
      [u + du + sh, v + dv - sh * 0.35, 0],
      [u + du + sh, v - sh * 0.35, 0],
      [u + du, v, 0],
    ], 'rgba(0,0,0,0.26)');
  }
  // Bottom-Right face (+u = u + du) — shadowed
  s += isoPoly([
    [u + du, v, z], [u + du, v + dv, z], [u + du, v + dv, z + dz], [u + du, v, z + dz],
  ], cRight, 'rgba(0,0,0,0.18)', 0.35);
  // Bottom-Left face (+v = v + dv) — mid-lit
  s += isoPoly([
    [u, v + dv, z], [u + du, v + dv, z], [u + du, v + dv, z + dz], [u, v + dv, z + dz],
  ], cLeft, 'rgba(0,0,0,0.14)', 0.35);
  // Top face (z + dz) — sunlit
  s += isoPoly([
    [u, v, z + dz], [u + du, v, z + dz], [u + du, v + dv, z + dz], [u, v + dv, z + dz],
  ], cTop, 'rgba(255,255,255,0.14)', 0.35);
  return s;
}

// Exact isometric pitched gable roof (correct Z-order: back-left slope -> front-right slope -> front gable)
function isoGableRoof(u, v, z, du, dv, hz, cSlopeBack, cSlopeFront, cGable) {
  const ov = 0.7;
  const u0 = u - ov, u1 = u + du + ov;
  const v0 = v - ov, v1 = v + dv + ov;
  const um = (u0 + u1) / 2;
  let s = '';
  // 1. Back-left slope (u0 -> um) — drawn FIRST (behind ridge)
  s += isoPoly([[u0, v0, z], [um, v0, z + hz], [um, v1, z + hz], [u0, v1, z]], cSlopeBack, 'rgba(255,255,255,0.12)', 0.35);
  // 2. Front-right slope (um -> u1) — drawn SECOND (facing viewer)
  s += isoPoly([[um, v0, z + hz], [u1, v0, z], [u1, v1, z], [um, v1, z + hz]], cSlopeFront, 'rgba(0,0,0,0.2)', 0.35);
  // 3. Front-left gable triangle (v = v1) — drawn LAST (front-most)
  s += isoPoly([[u0, v1, z], [u1, v1, z], [um, v1, z + hz]], cGable, 'rgba(0,0,0,0.16)', 0.35);
  return s;
}

// Exact axis-aligned isometric square pyramid (back faces first, then front-left & front-right faces)
function isoPyramid(cu, cv, z, ru, rv, h, cSun, cMid, cShade, withShadow = false) {
  const u0 = cu - ru, u1 = cu + ru;
  const v0 = cv - rv, v1 = cv + rv;
  const apex = [cu, cv, z + h];
  let s = '';
  if (withShadow && z === 0) {
    s += isoPoly([
      [u0, v1, 0], [u1, v1, 0], [u1 + h * 0.45, v0 + rv * 0.2, 0], [u1, v0, 0],
    ], 'rgba(0,0,0,0.24)');
  }
  // Back-left (-u) & back-right (-v) drawn first in case h is low
  s += isoPoly([[u0, v0, z], [u0, v1, z], apex], cSun, 'none', 0);
  s += isoPoly([[u0, v0, z], [u1, v0, z], apex], cMid, 'none', 0);
  // Visible front-left (+v) — sunlit slope
  s += isoPoly([[u0, v1, z], [u1, v1, z], apex], cSun, 'rgba(255,255,255,0.1)', 0.35);
  // Visible front-right (+u) — shaded slope
  s += isoPoly([[u1, v1, z], [u1, v0, z], apex], cShade, 'rgba(0,0,0,0.18)', 0.35);
  return s;
}

// Exact painter-sorted isometric prism/frustum (for octagonal towers, silos, chimneys)
function isoFrustum(cu, cv, z, rBot, rTop, h, sides, cTop, cSun, cMid, cShade) {
  const ring = (r, zz) => {
    const arr = [];
    for (let i = 0; i < sides; i++) {
      const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
      arr.push([cu + Math.cos(a) * r, cv + Math.sin(a) * r, zz]);
    }
    return arr;
  };
  const bot = ring(rBot, z);
  const top = ring(rTop, z + h);
  const faces = [];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const midU = (bot[i][0] + bot[j][0]) / 2;
    const midV = (bot[i][1] + bot[j][1]) / 2;
    const depth = midU + midV;
    const du = midU - cu;
    const dv = midV - cv;
    const col = dv > du * 0.4 ? cSun : du > dv * 0.4 ? cShade : cMid;
    faces.push({ depth, pts: [bot[i], bot[j], top[j], top[i]], col });
  }
  faces.sort((a, b) => a.depth - b.depth);
  let s = '';
  faces.forEach((f) => { s += isoPoly(f.pts, f.col, 'rgba(0,0,0,0.15)', 0.3); });
  if (rTop > 0.2) s += isoPoly(top, cTop, 'rgba(255,255,255,0.15)', 0.3);
  return s;
}

// ==========================================================================
// TRUE 3D ISOMETRIC TREES, MOUNTAINS, TOWNS & LIVELY SCENE PROPS
// ==========================================================================
function build3DTreeSvg(type, scale, pal) {
  const g = svgEl('g', { transform: `scale(${scale.toFixed(2)})`, opacity: '0.92' });
  let s = '';
  // Ground shadow
  s += isoPoly([[-1.2, 2.2, 0], [5.8, 0.8, 0], [3.8, -1.8, 0], [-2.0, 0.4, 0]], 'rgba(0,0,0,0.24)');
  // Detailed woody trunk
  s += isoBox(-0.85, -0.85, 0, 1.7, 1.7, 3.4, '#8a5d3b', '#6b4528', '#472c18', false);
  if (type === 'pine') {
    // 4-tier sculpted highland pine with sunlit crest highlight
    s += isoPyramid(0, 0, 2.2, 4.5, 4.5, 4.6, pal.pineTop, pal.pineLeft, pal.pineRight, false);
    s += isoPyramid(0, 0, 5.0, 3.6, 3.6, 4.5, pal.pineTop, pal.pineLeft, pal.pineRight, false);
    s += isoPyramid(0, 0, 7.8, 2.7, 2.7, 4.2, pal.pineTop, pal.pineLeft, pal.pineRight, false);
    s += isoPyramid(0, 0, 10.4, 1.7, 1.7, 3.4, '#6ee7b7', pal.pineTop, pal.pineLeft, false);
  } else if (type === 'blossom') {
    // Multi-cluster pink peach blossom crown
    s += isoBox(-3.4, -2.6, 3.2, 4.2, 4.2, 3.4, pal.blossomTop, pal.blossomLeft, pal.blossomRight, false);
    s += isoBox(-0.6, -3.4, 3.6, 4.2, 4.2, 3.6, '#f9a8d4', pal.blossomTop, pal.blossomLeft, false);
    s += isoBox(-2.4, -1.4, 6.2, 4.6, 4.4, 2.6, '#fbcfe8', pal.blossomTop, pal.blossomLeft, false);
  } else {
    // Layered broadleaf forest canopy with sunlit top cluster
    s += isoBox(-3.6, -3.2, 2.8, 7.0, 6.4, 3.8, pal.leafTop, pal.leafLeft, pal.leafRight, false);
    s += isoBox(-2.6, -2.4, 6.2, 5.0, 4.6, 2.8, pal.leafTop, pal.leafLeft, pal.leafRight, false);
    s += isoBox(-1.4, -1.4, 8.6, 2.8, 2.6, 1.5, '#6ee7b7', pal.leafTop, pal.leafLeft, false);
  }
  g.innerHTML = s;
  return g;
}

function build3DMountainMassifSvg(biome, scale, pal) {
  const sun = biome === 'karst' ? pal.karstSun : biome === 'golden' ? pal.goldMtnSun : pal.forestMtnSun;
  const mid = biome === 'karst' ? pal.karstMid : biome === 'golden' ? pal.goldMtnMid : pal.forestMtnMid;
  const shade = biome === 'karst' ? pal.karstShade : biome === 'golden' ? pal.goldMtnShade : pal.forestMtnShade;
  const cap = biome === 'karst' ? pal.karstCap : biome === 'golden' ? pal.goldMtnCap : pal.forestMtnCap;

  const g = svgEl('g', { class: 'mtn-3d', transform: `scale(${scale.toFixed(2)})`, opacity: '0.95' });
  // Highly detailed sculpted alpine massif: base apron, 2 sculpted flanking ridges, 4-facet central peak, sunlit crest
  g.innerHTML = `
    <polygon points="-24,7 -2,13 27,6 15,-3 -13,-3" fill="rgba(0,0,0,0.26)"/>
    <!-- Far-Left Spur -->
    <polygon points="-24,6 -14,-10 -8,7" fill="${sun}" stroke="rgba(255,255,255,0.10)" stroke-width="0.35"/>
    <polygon points="-14,-10 -5,-2 -8,7" fill="${mid}"/>
    <polygon points="-16.5,-6 -14,-10 -12,-5.5" fill="${cap}" opacity="0.65"/>
    <!-- Far-Right Spur -->
    <polygon points="5,-2 14,-9 24,5 8,8" fill="${shade}" stroke="rgba(0,0,0,0.20)" stroke-width="0.35"/>
    <polygon points="5,-2 14,-9 10,2 8,8" fill="${mid}"/>
    <polygon points="11.5,-5.8 14,-9 15.8,-5.5" fill="${sun}" opacity="0.55"/>
    <!-- Main Central Sculpted Peak (4 angular facets + ridge highlight) -->
    <polygon points="-16,8 -7,-7 -2,11" fill="${sun}" opacity="0.88"/>
    <polygon points="-15,7 -1,-22 -2,11" fill="${sun}" stroke="rgba(255,255,255,0.14)" stroke-width="0.4"/>
    <polygon points="-1,-22 4.5,-5 -2,11" fill="${mid}"/>
    <polygon points="-1,-22 16,7 -2,11" fill="${shade}" stroke="rgba(0,0,0,0.22)" stroke-width="0.4"/>
    <polygon points="4.5,-5 16,7 7,9" fill="${shade}" opacity="0.85"/>
    <!-- Detailed Summit Ridge & Lit Rock Cap -->
    <polygon points="-5.4,-13 -1,-22 -1.2,-11" fill="${cap}" opacity="0.9"/>
    <polygon points="-1,-22 4.0,-12.5 -1.2,-11" fill="${sun}" opacity="0.78"/>
    <polyline points="-15,7 -1,-22 16,7" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="0.5"/>
  `;
  return g;
}

// Helper: paint tiny lit windows on an isometric building's front-left (+v) or front-right (+u) wall
function isoWallWindows(u0, v0, z0, count, stepU, stepV, stepZ, rows, face, color) {
  let s = '';
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < count; c++) {
      const u = u0 + c * stepU;
      const v = v0 + c * stepV;
      const z = z0 + r * stepZ;
      if (face === 'left') {
        s += isoPoly([[u, v, z], [u + 1.1, v, z], [u + 1.1, v, z + 1.3], [u, v, z + 1.3]], color);
      } else {
        s += isoPoly([[u, v, z], [u, v + 1.1, z], [u, v + 1.1, z + 1.3], [u, v, z + 1.3]], color, 'none', 0, 0.78);
      }
    }
  }
  return s;
}

function build3DTownSvg(kind, roofType, pal) {
  const roof =
    roofType === 'red' ? pal.roofRed :
    roofType === 'blue' ? pal.roofBlue :
    roofType === 'slate' ? pal.roofSlate : pal.roofAmber;
  const g = svgEl('g', { class: 'town-3d', opacity: '0.94' });
  let s = '';

  if (kind === 'city') {
    // Detailed TP. Hà Giang multi-building isometric district with lit windows & rooftop tanks
    s += isoBox(-12, -12, 0, 22, 20, 0.6, 'rgba(148,163,184,0.22)', 'rgba(100,116,139,0.2)', 'rgba(71,85,105,0.2)', false);
    // Tall Office/Hotel Tower
    s += isoBox(-10, -10, 0.6, 6.8, 6.2, 13.5, pal.wallTop, pal.wallLeft, pal.wallRight, true);
    s += isoWallWindows(-8.8, -3.75, 2.8, 2, 2.4, 0, 2.8, 4, 'left', pal.windowGlow);
    s += isoWallWindows(-3.15, -8.8, 2.8, 2, 0, 2.2, 2.8, 4, 'right', pal.windowGlow);
    s += isoBox(-9.2, -9.2, 14.1, 5.2, 4.6, 1.2, roof, pal.wallLeft, pal.wallRight, false);
    s += isoBox(-7.8, -7.8, 15.3, 1.8, 1.8, 1.4, '#cbd5e1', '#94a3b8', '#64748b', false); // rooftop unit
    // Back-Right Pitched Building
    s += isoBox(-1, -10, 0.6, 6.5, 5.8, 8.8, pal.wallTop, pal.wallLeft, pal.wallRight, true);
    s += isoWallWindows(0.2, -4.15, 2.5, 2, 2.4, 0, 2.6, 2, 'left', pal.windowGlow);
    s += isoGableRoof(-1, -10, 9.4, 6.5, 5.8, 3.2, pal.roofRed, '#693232', pal.wallLeft);
    // Front-Left Townhouse
    s += isoBox(-8, -1, 0.6, 6.4, 5.5, 6.2, pal.wallTop, pal.wallLeft, pal.wallRight, true);
    s += isoWallWindows(-6.8, 4.55, 2.2, 2, 2.3, 0, 2.2, 2, 'left', pal.windowGlow);
    s += isoGableRoof(-8, -1, 6.8, 6.4, 5.5, 2.9, pal.roofAmber, '#6b502e', pal.wallLeft);
    // Front-Right Modern Building
    s += isoBox(1, -1, 0.6, 6.2, 5.6, 7.6, pal.wallTop, pal.wallLeft, pal.wallRight, true);
    s += isoWallWindows(2.2, 4.65, 2.4, 2, 2.2, 0, 2.4, 2, 'left', pal.windowGlow);
    s += isoGableRoof(1, -1, 8.2, 6.2, 5.6, 2.8, pal.roofBlue, '#2e4963', pal.wallLeft);
  } else if (kind === 'ancient') {
    // Detailed Ancient Town Block (Phố cổ) with dark yin-yang tiled roofs & warm glowing windows
    s += isoBox(-9, -8, 0, 17, 13, 0.6, 'rgba(180,150,100,0.22)', 'rgba(120,90,50,0.2)', 'rgba(80,60,30,0.2)', false);
    s += isoBox(-8, -7, 0.6, 7.6, 5.6, 6.4, pal.roofAmber, '#a6854e', '#6e562e', true);
    s += isoWallWindows(-6.6, -1.35, 2.4, 2, 2.6, 0, 2.4, 2, 'left', pal.windowGlow);
    s += isoGableRoof(-8, -7, 7.0, 7.6, 5.6, 3.5, '#525c68', '#2c343d', '#8c6f3e');
    s += isoBox(0.5, -3.5, 0.6, 6.8, 5.4, 5.4, pal.roofAmber, '#9c7c48', '#664e2a', true);
    s += isoWallWindows(1.8, 1.95, 2.2, 2, 2.3, 0, 2.2, 1, 'left', pal.windowGlow);
    s += isoGableRoof(0.5, -3.5, 6.0, 6.8, 5.4, 3.1, '#525c68', '#2c343d', '#876a3b');
  } else if (kind === 'town') {
    s += isoBox(-7, -6, 0, 6.2, 5.4, 6.4, pal.wallTop, pal.wallLeft, pal.wallRight, true);
    s += isoWallWindows(-5.8, -0.55, 2.2, 2, 2.2, 0, 2.2, 2, 'left', pal.windowGlow);
    s += isoGableRoof(-7, -6, 6.4, 6.2, 5.4, 2.9, roof, '#3b4754', pal.wallLeft);
    s += isoBox(1, -2, 0, 5.6, 5.0, 5.0, pal.wallTop, pal.wallLeft, pal.wallRight, true);
    s += isoWallWindows(2.1, 3.05, 2.0, 2, 2.0, 0, 2.0, 1, 'left', pal.windowGlow);
    s += isoGableRoof(1, -2, 5.0, 5.6, 5.0, 2.5, pal.roofAmber, '#6b502e', pal.wallLeft);
  } else {
    s += isoBox(-4.2, -3.2, 0, 5.8, 5.0, 4.8, pal.wallTop, pal.wallLeft, pal.wallRight, true);
    s += isoWallWindows(-3.0, 1.85, 1.8, 2, 2.0, 0, 1.8, 1, 'left', pal.windowGlow);
    s += isoGableRoof(-4.2, -3.2, 4.8, 5.8, 5.0, 2.6, roof, '#3b4754', pal.wallLeft);
  }
  g.innerHTML = s;
  return g;
}

// ==========================================================================
// DETAILED 3D SCENE PROPS (Bus, Stilt Houses, Waterwheels, Markets, Tents, Dam, Bridges)
// ==========================================================================
function build3DScenePropSvg(type, scale, pal) {
  const g = svgEl('g', { class: 'prop-3d', transform: `scale(${scale.toFixed(2)})`, opacity: '0.94' });
  let s = '';
  if (type === 'motoconvoy') {
    // 3 detailed touring motorbikes with riders, headlights & rear luggage packs
    [[-6.5, -5.5, '#38bdf8'], [0, 0, '#f59e0b'], [6.5, 5.5, '#34d399']].forEach(([u, v, col]) => {
      s += isoBox(u - 1.8, v - 0.9, 0.3, 3.8, 1.8, 1.4, col, '#1e293b', '#0f172a', true);
      s += isoBox(u - 1.6, v - 0.7, 1.7, 1.2, 1.4, 1.1, '#92400e', '#78350f', '#451a03', false); // rear pack
      s += isoBox(u - 0.1, v - 0.65, 1.7, 1.3, 1.3, 1.7, '#f8fafc', '#cbd5e1', '#94a3b8', false); // helmet
    });
  } else if (type === 'isobridge') {
    // Detailed concrete arch/pier bridge with side railings & road markings
    s += isoBox(-7.2, -2.2, 0, 2.4, 4.4, 3.8, '#94a3b8', '#64748b', '#475569', true);
    s += isoBox(-1.2, -2.2, 0, 2.4, 4.4, 3.8, '#94a3b8', '#64748b', '#475569', true);
    s += isoBox(4.8, -2.2, 0, 2.4, 4.4, 3.8, '#94a3b8', '#64748b', '#475569', true);
    s += isoBox(-10, -2.4, 3.8, 20, 4.8, 1.4, '#cbd5e1', '#94a3b8', '#64748b', false);
    s += isoBox(-10, -2.4, 5.2, 20, 0.55, 1.1, '#f1f5f9', '#cbd5e1', '#94a3b8', false);
    s += isoBox(-10, 1.85, 5.2, 20, 0.55, 1.1, '#f1f5f9', '#cbd5e1', '#94a3b8', false);
  } else if (type === 'dam') {
    // Hydroelectric dam with stepped buttresses & foaming spillway
    s += isoBox(-8.5, -3.2, 0, 17, 4.4, 8.0, '#cbd5e1', '#94a3b8', '#64748b', true);
    s += isoBox(-7, 1.2, 0, 1.8, 1.4, 7.2, '#94a3b8', '#64748b', '#475569', false);
    s += isoBox(5.2, 1.2, 0, 1.8, 1.4, 7.2, '#94a3b8', '#64748b', '#475569', false);
    s += isoBox(-4.6, 1.2, 0, 9.2, 1.3, 6.8, '#e0f2fe', '#7dd3fc', '#38bdf8', false);
    s += isoBox(-6.0, 2.4, 0, 12, 3.6, 0.9, '#38bdf8', '#0284c7', '#0369a1', false);
  } else if (type === 'boat3d') {
    // Detailed Nho Quế river tour boat with canopy roof & seats
    s += isoPoly([[-5.5, -2.2, 0], [5.5, -2.2, 0], [7.8, 0, 0], [5.5, 2.2, 0], [-5.5, 2.2, 0]], 'rgba(224,242,254,0.34)');
    s += isoBox(-4.0, -1.6, 0.3, 8.0, 3.2, 1.3, '#f8fafc', '#cbd5e1', '#94a3b8', false);
    s += isoBox(-2.6, -1.2, 1.6, 5.2, 2.4, 1.6, '#0ea5e9', '#0284c7', '#0369a1', false);
    s += isoBox(-2.8, -1.4, 3.2, 5.6, 2.8, 0.45, '#f8fafc', '#bae6fd', '#38bdf8', false);
  } else if (type === 'market3d') {
    // Vibrant highland Sunday market: 4 colorful stalls with goods tables
    const stalls = [
      [-7.5, -5.5, '#c94f4f', '#8f3232'],
      [-1.0, -5.5, '#3b82f6', '#1d4ed8'],
      [-6.5, 1.0, '#d99b43', '#966823'],
      [0.2, 1.0, '#10b981', '#047857'],
    ];
    stalls.forEach(([u, v, cL, cR]) => {
      s += isoBox(u, v, 0, 4.6, 4.0, 1.5, '#d6b485', '#a38256', '#735938', true); // goods table
      s += isoBox(u, v, 1.5, 0.5, 0.5, 1.8, '#e2e8f0', '#94a3b8', '#64748b', false);
      s += isoBox(u + 4.1, v + 3.5, 1.5, 0.5, 0.5, 1.8, '#e2e8f0', '#94a3b8', '#64748b', false);
      s += isoGableRoof(u, v, 3.2, 4.6, 4.0, 1.7, cL, cR, '#f1f5f9');
    });
  } else if (type === 'camp3d') {
    // Detailed Glamping Deck + 2 A-frame tents + glowing campfire ring
    s += isoBox(-7, -5, 0, 14, 11, 0.5, 'rgba(120,90,60,0.35)', '#5c4630', '#3d2e20', false);
    s += isoGableRoof(-5.8, -4.2, 0.5, 4.8, 5.4, 4.4, '#f1f5f9', '#94a3b8', '#f59e0b');
    s += isoGableRoof(1.2, -1.2, 0.5, 4.4, 5.0, 4.0, '#fef08a', '#b45309', '#92400e');
    const [fx, fy] = isoPt(-1.5, 3.8, 0.8);
    s += `<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="2.2" fill="#f97316" opacity="0.45"/>`;
    s += `<circle cx="${fx.toFixed(1)}" cy="${fy.toFixed(1)}" r="1.3" fill="#fef08a"/>`;
  } else if (type === 'fuel3d') {
    // Detailed gas station with fuel pumps & illuminated canopy stripe
    s += isoBox(-5, -4, 0, 10, 8, 0.8, '#64748b', '#475569', '#334155', true);
    s += isoBox(-1.2, -0.8, 0.8, 2.4, 1.6, 2.2, '#ef4444', '#dc2626', '#991b1b', false); // pump island
    s += isoBox(-4, -3, 0.8, 1.0, 1.0, 4.6, '#e2e8f0', '#94a3b8', '#64748b', false);
    s += isoBox(3, 2, 0.8, 1.0, 1.0, 4.6, '#e2e8f0', '#94a3b8', '#64748b', false);
    s += isoBox(-5, -4, 5.4, 10, 8, 1.5, '#38bdf8', '#0284c7', '#0369a1', false);
    s += isoBox(-5.1, -4.1, 6.2, 10.2, 8.2, 0.4, '#f8fafc', '#e2e8f0', '#cbd5e1', false);
  } else if (type === 'bus3d') {
    // Detailed Sleeper Bus (Xe khách Bằng Phấn) with AC unit, windows & headlights
    s += isoBox(-6.0, -2.4, 0.8, 12.0, 4.8, 4.4, '#f1f5f9', '#38bdf8', '#1d4ed8', true);
    s += isoBox(-4.6, -1.8, 5.2, 8.8, 3.6, 0.9, '#ffffff', '#cbd5e1', '#94a3b8', false); // rooftop AC
    s += isoPoly([[6.05, -1.8, 2.5], [6.05, 1.8, 2.5], [6.05, 1.8, 4.5], [6.05, -1.8, 4.5]], '#0f172a'); // windshield
    s += isoPoly([[-5.0, 2.45, 2.6], [4.8, 2.45, 2.6], [4.8, 2.45, 4.3], [-5.0, 2.45, 4.3]], '#1e293b'); // side glass
    s += isoPoly([[6.05, -1.6, 1.3], [6.05, -0.7, 1.3], [6.05, -0.7, 1.9], [6.05, -1.6, 1.9]], '#fef08a'); // headlight L
    s += isoPoly([[6.05, 0.7, 1.3], [6.05, 1.6, 1.3], [6.05, 1.6, 1.9], [6.05, 0.7, 1.9]], '#fef08a');   // headlight R
  } else if (type === 'nhasan') {
    // Detailed Traditional Tày/Dao Stilt House with balcony, wooden stairs & warm window
    s += isoBox(-5.8, -4.2, 0, 1.1, 1.1, 3.4, '#785032', '#613e24', '#422916', true);
    s += isoBox(4.7, -4.2, 0, 1.1, 1.1, 3.4, '#785032', '#613e24', '#422916', true);
    s += isoBox(-5.8, 3.1, 0, 1.1, 1.1, 3.4, '#785032', '#613e24', '#422916', true);
    s += isoBox(4.7, 3.1, 0, 1.1, 1.1, 3.4, '#785032', '#613e24', '#422916', true);
    // Wooden deck & entrance stairs
    s += isoBox(-6.5, -4.8, 3.4, 13.0, 10.6, 0.7, '#c29b6b', '#9c784c', '#6e5231', false);
    s += isoBox(-1.5, 5.8, 0, 3.0, 2.4, 1.2, '#9c784c', '#785a36', '#543e23', false);
    s += isoBox(-1.5, 4.8, 1.2, 3.0, 1.6, 1.2, '#b0895a', '#8c6a43', '#61472c', false);
    // Main timber house + windows + thatched/tiled gable roof
    s += isoBox(-5.8, -4.2, 4.1, 11.6, 8.2, 4.0, '#b89162', '#8c6a43', '#61472c', false);
    s += isoWallWindows(-4.2, 4.05, 5.4, 3, 2.8, 0, 2.0, 1, 'left', pal.windowGlow);
    s += isoGableRoof(-6.2, -4.6, 8.1, 12.4, 9.0, 4.5, '#7a5c3c', '#4a3622', '#8c6a43');
  } else if (type === 'waterwheel') {
    // Detailed Bamboo Waterwheel with timber frame & water chute
    s += isoBox(-4.5, -2.2, 0, 9.0, 4.4, 0.8, '#0e5a7a', '#0a435c', '#073042', false);
    s += isoBox(-0.8, -2.8, 0.8, 1.6, 5.6, 5.0, '#92400e', '#78350f', '#451a03', true);
    s += isoFrustum(0, 0, 1.4, 3.8, 3.8, 1.2, 8, '#d97706', '#b45309', '#92400e', '#78350f');
    s += isoBox(0.5, -0.5, 4.8, 4.5, 1.0, 0.6, '#b45309', '#92400e', '#78350f', false); // bamboo water trough
  } else if (type === 'viewdeck') {
    // Detailed Cantilevered Glass/Wood Skywalk Viewdeck
    s += isoBox(-6.5, -4.2, 0, 13, 8.4, 2.8, pal.karstSun, pal.karstMid, pal.karstShade, true);
    s += isoBox(-6.0, -3.6, 2.8, 12, 7.6, 1.0, '#c29666', '#946f46', '#664a2d', false);
    s += isoBox(-6.0, 3.4, 3.8, 12, 0.55, 1.4, '#e0f2fe', '#7dd3fc', '#38bdf8', false);
    s += isoBox(5.45, -3.6, 3.8, 0.55, 7.6, 1.4, '#e0f2fe', '#7dd3fc', '#38bdf8', false);
  } else if (type === 'tower') {
    // Detailed Red-White Telecom/Radar Tower with microwave dish
    s += isoBox(-3.2, -3.2, 0, 6.4, 6.4, 1.6, '#94a3b8', '#64748b', '#475569', true);
    s += isoPyramid(0, 0, 1.6, 2.4, 2.4, 15.5, '#e2e8f0', '#cbd5e1', '#64748b', false);
    s += isoBox(-1.4, -1.4, 7.5, 2.8, 2.8, 1.2, '#ef4444', '#dc2626', '#991b1b', false);
    s += isoBox(-1.0, -1.0, 12.2, 2.0, 2.0, 1.0, '#ef4444', '#dc2626', '#991b1b', false);
    const [tx, ty] = isoPt(0, 0, 17.6);
    s += `<circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="1.7" fill="#ef4444"/>`;
  } else if (type === 'buckwheat') {
    // Detailed 3D Terraced Buckwheat Flower Garden with footpath
    s += isoBox(-7.5, -5.5, 0, 15, 11, 0.5, '#4a3d33', '#382e26', '#261f1a', true);
    s += isoBox(-7.0, -5.0, 0.5, 6.2, 4.4, 1.4, '#e89ec0', '#c47498', '#8f4d6b', false);
    s += isoBox(0.8, -5.0, 0.5, 6.2, 4.4, 1.4, '#f5b8d4', '#d182a6', '#9c5878', false);
    s += isoBox(-7.0, 0.6, 0.5, 6.2, 4.4, 1.4, '#f5b8d4', '#d182a6', '#9c5878', false);
    s += isoBox(0.8, 0.6, 0.5, 6.2, 4.4, 1.4, '#e89ec0', '#c47498', '#8f4d6b', false);
  } else if (type === 'stonefence') {
    // Detailed H'Mông Rammed-Earth Homestead with Stone Courtyard Wall & Gate
    s += isoBox(-7.5, -6.5, 0, 15, 13, 2.0, '#94a3b8', '#6e7b87', '#48525c', true);
    s += isoBox(-6.3, -5.3, 1.2, 12.6, 10.6, 0.9, '#b8a07a', '#96805d', '#6e5c42', false); // courtyard floor
    s += isoBox(-4.8, -4.0, 2.1, 9.6, 7.2, 4.4, '#b8945c', '#9c7c48', '#6b532c', false);
    s += isoWallWindows(-3.2, 3.25, 3.4, 2, 3.2, 0, 1.8, 1, 'left', pal.windowGlow);
    s += isoGableRoof(-4.8, -4.0, 6.5, 9.6, 7.2, 3.2, '#4b5563', '#2d3748', '#876a3b');
  } else if (type === 'cloud3d') {
    const wrap = svgEl('g', { class: 'cloud-drift', opacity: '0.38' });
    wrap.innerHTML =
      isoBox(-6, -3, 14, 7, 5, 2.4, '#ffffff', '#e2e8f0', '#cbd5e1', false) +
      isoBox(-2, -4, 15, 7, 5.5, 2.8, '#ffffff', '#e2e8f0', '#cbd5e1', false) +
      isoBox(2, -1, 14, 5.5, 4.5, 2.2, '#ffffff', '#e2e8f0', '#cbd5e1', false);
    g.appendChild(wrap);
    return g;
  }
  g.innerHTML = s;
  return g;
}

// ==========================================================================
// 19 HIGH-DETAIL TRUE ISOMETRIC 3D LANDMARKS
// ==========================================================================
function build3DLandmarkSvg(type, pal) {
  const g = svgEl('g', { class: 'landmark-3d-inner', opacity: '0.96' });
  let s = '';
  switch (type) {
    case 'flagtower': {
      // Cột cờ Lũng Cú — 3-tier octagonal monument + staircase + drum relief band + waving 5-star flag
      s += isoFrustum(0, 0, 0, 9.2, 8.4, 2.4, 8, '#cbd5e1', '#94a3b8', '#64748b', '#475569');
      s += isoBox(-2.2, 6.8, 0, 4.4, 3.6, 1.6, '#cbd5e1', '#94a3b8', '#64748b', false); // entrance steps
      s += isoFrustum(0, 0, 2.4, 7.0, 6.0, 4.4, 8, '#e2e8f0', '#cbd5e1', '#94a3b8', '#64748b');
      s += isoFrustum(0, 0, 6.8, 4.6, 3.4, 12.6, 8, '#f1f5f9', '#e2e8f0', '#94a3b8', '#64748b');
      s += isoFrustum(0, 0, 17.6, 4.0, 4.0, 1.4, 8, '#f8fafc', '#cbd5e1', '#94a3b8', '#64748b'); // top parapet
      const [px, py] = isoPt(0, 0, 19.0);
      const [tx, ty] = isoPt(0, 0, 32.0);
      s += `<line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="#f8fafc" stroke-width="1.6" stroke-linecap="round"/>`;
      s += `<g transform="translate(${tx.toFixed(1)},${ty.toFixed(1)})">
        <g class="flag-wave">
          <path d="M0,0 Q6,-1.8 13,0.4 L13,7.8 Q6,5.4 0,7.2 Z" fill="#dc2626" stroke="#991b1b" stroke-width="0.35"/>
          <polygon points="6.5,1.7 7.1,3.4 8.9,3.5 7.5,4.5 8.0,6.2 6.5,5.2 5.0,6.2 5.5,4.5 4.1,3.5 5.9,3.4" fill="#facc15"/>
        </g>
      </g>`;
      break;
    }
    case 'km0': {
      // Cột mốc Km0 — Stepped granite plaza + obelisk + blue Km0 plaque + green planters
      s += isoBox(-7.5, -7.5, 0, 15, 15, 1.4, '#cbd5e1', '#94a3b8', '#64748b', true);
      s += isoBox(-5.2, -5.2, 1.4, 10.4, 10.4, 1.8, '#e2e8f0', '#94a3b8', '#64748b', false);
      s += isoBox(-2.8, -2.8, 3.2, 5.6, 5.6, 12.2, '#f8fafc', '#cbd5e1', '#94a3b8', false);
      s += isoPyramid(0, 0, 15.4, 2.8, 2.8, 3.4, '#ffffff', '#e2e8f0', '#94a3b8', false);
      s += isoBox(-6.8, 4.2, 1.4, 2.4, 2.4, 1.2, '#22c55e', '#16a34a', '#15803d', false); // planter
      s += isoBox(4.4, -6.8, 1.4, 2.4, 2.4, 1.2, '#22c55e', '#16a34a', '#15803d', false);  // planter
      const [cx, cy] = isoPt(0, 2.8, 10.0);
      s += `<rect x="${(cx - 3.4).toFixed(1)}" y="${(cy - 2.7).toFixed(1)}" width="6.8" height="5.2" rx="1" fill="#2563eb"/>`;
      s += `<text x="${cx.toFixed(1)}" y="${(cy + 1.4).toFixed(1)}" text-anchor="middle" fill="#ffffff" font-size="4.4" font-weight="800" font-family="JetBrains Mono,monospace">0</text>`;
      break;
    }
    case 'hostel': {
      // Ali Hostel — 3-story guesthouse with awning, lit windows, rooftop terrace & motorbikes
      s += isoBox(-7, -6, 0, 14, 10, 10.2, pal.wallTop, '#4e79a7', '#335375', true);
      s += isoWallWindows(-5.4, 4.05, 2.2, 3, 3.4, 0, 2.8, 3, 'left', pal.windowGlow);
      s += isoWallWindows(7.05, -4.4, 2.2, 2, 0, 3.2, 2.8, 3, 'right', pal.windowGlow);
      s += isoGableRoof(-7, -6, 10.2, 14, 10, 4.0, '#475569', '#1e293b', '#4e79a7');
      s += isoBox(-5, 4.2, 0, 2.8, 1.4, 1.2, '#f59e0b', '#b45309', '#78350f', false); // parked bike 1
      s += isoBox(-1, 4.2, 0, 2.8, 1.4, 1.2, '#38bdf8', '#0284c7', '#0369a1', false); // parked bike 2
      break;
    }
    case 'quanba': {
      // Cổng Trời Quản Bạ & Núi Đôi Cô Tiên + Viewing Pavilion
      s += isoPyramid(-6.5, -2.5, 0, 7.2, 7.2, 12.6, pal.forestMtnSun, pal.forestMtnMid, pal.forestMtnShade, true);
      s += isoPyramid(5.2, 2.2, 0, 7.2, 7.2, 12.6, pal.forestMtnSun, pal.forestMtnMid, pal.forestMtnShade, true);
      s += isoBox(-10.5, 3.8, 0, 2.0, 2.0, 7.2, '#e2e8f0', '#94a3b8', '#64748b', false);
      s += isoBox(-4.2, 3.8, 0, 2.0, 2.0, 7.2, '#e2e8f0', '#94a3b8', '#64748b', false);
      s += isoGableRoof(-11.2, 3.2, 7.2, 9.6, 3.4, 2.8, pal.roofAmber, '#6b532c', '#cbd5e1');
      break;
    }
    case 'tree': {
      // Cây cô đơn Cán Tỷ on layered limestone cliff
      s += isoBox(-6.5, -5.5, 0, 13, 11, 2.6, pal.karstSun, pal.karstMid, pal.karstShade, true);
      s += isoBox(-4.5, -3.5, 2.6, 9, 7, 1.6, pal.karstCap, pal.karstSun, pal.karstMid, false);
      s += isoBox(-0.9, -0.9, 4.2, 1.8, 1.8, 5.4, '#8a5d3b', '#6b4528', '#472c18', false);
      s += isoBox(-4.5, -4.5, 9.4, 9.0, 9.0, 5.2, pal.leafTop, pal.leafLeft, pal.leafRight, false);
      s += isoBox(-3.0, -3.0, 14.2, 6.0, 6.0, 3.2, '#6ee7b7', pal.leafTop, pal.leafLeft, false);
      break;
    }
    case 'pines': {
      s += isoPyramid(-5.5, -3.2, 0, 4.2, 4.2, 11.2, pal.pineTop, pal.pineLeft, pal.pineRight, true);
      s += isoPyramid(4.2, -2.2, 0, 4.8, 4.8, 13.2, pal.pineTop, pal.pineLeft, pal.pineRight, true);
      s += isoPyramid(0, 4.2, 0, 3.8, 3.8, 9.8, pal.pineTop, pal.pineLeft, pal.pineRight, false);
      break;
    }
    case 'hairpin': {
      // Dốc Thẩm Mã — Multi-tiered karst mountain with crisp switchback road & guardrails
      s += isoPyramid(0, 0, 0, 11.5, 11.5, 14.5, pal.karstSun, pal.karstMid, pal.karstShade, true);
      const pts = [[-8, 9, 1], [6.5, 7.5, 3.8], [-4.5, 4.5, 6.8], [4.5, 3.2, 9.6], [-2.5, 1.2, 12.0], [1.2, 0, 13.6]];
      s += `<path d="M${pts.map(([u,v,z]) => isoPt(u,v,z).map(n => n.toFixed(1)).join(',')).join(' L')}" fill="none" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<path d="M${pts.map(([u,v,z]) => isoPt(u,v,z).map(n => n.toFixed(1)).join(',')).join(' L')}" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
      break;
    }
    case 'phocao': {
      // Phố Cáo — Rammed-earth house with stone fence & pink peach blossom tree
      s += isoBox(-8, -5, 0, 10.5, 7.6, 5.8, pal.roofAmber, '#9c7c48', '#6b532c', true);
      s += isoWallWindows(-6.4, 2.65, 2.0, 2, 3.2, 0, 2.0, 1, 'left', pal.windowGlow);
      s += isoGableRoof(-8, -5, 5.8, 10.5, 7.6, 3.6, '#525c68', '#2c343d', '#876a3b');
      s += isoBox(5.2, 0, 0, 1.5, 1.5, 4.4, '#785032', '#613e24', '#422916', false);
      s += isoBox(3.0, -2.2, 4.4, 5.8, 5.8, 4.0, '#f9a8d4', pal.blossomTop, pal.blossomLeft, false);
      break;
    }
    case 'nhapao': {
      // Nhà của Pao — Authentic enclosed stone wall + timber gate + U-shaped yin-yang tiled house
      s += isoBox(-8.5, -7.5, 0, 17, 15, 2.2, '#94a3b8', '#64748b', '#475569', true);
      s += isoBox(-7.3, -6.3, 1.4, 14.6, 12.6, 0.9, '#c2a87e', '#9c8460', '#736045', false);
      s += isoBox(-5.6, -4.6, 2.3, 11.2, 8.6, 5.4, pal.roofAmber, '#9c7c48', '#6b532c', false);
      s += isoWallWindows(-4.0, 4.05, 3.8, 3, 2.8, 0, 1.8, 1, 'left', pal.windowGlow);
      s += isoGableRoof(-5.6, -4.6, 7.7, 11.2, 8.6, 3.8, '#525c68', '#2c343d', '#876a3b');
      break;
    }
    case 'palace': {
      // Dinh thự Vua Mèo — Fortress stone courtyard + corner watchtowers + double-tier mansion + Sa Mộc pines
      s += isoBox(-10.5, -8.5, 0, 21, 17, 2.4, '#94a3b8', '#64748b', '#475569', true);
      s += isoBox(-9.5, -7.5, 2.4, 19, 15, 4.8, '#a6864e', '#8c6f3e', '#5e4926', false);
      s += isoWallWindows(-7.6, 7.55, 3.8, 4, 3.6, 0, 1.8, 1, 'left', pal.windowGlow);
      s += isoGableRoof(-9.5, -7.5, 7.2, 19, 15, 3.8, '#525c68', '#2b3440', '#876a3b');
      // Upper central hall
      s += isoBox(-5.4, -4.4, 9.8, 10.8, 8.8, 4.6, '#b8945c', '#9c7c48', '#6b532c', false);
      s += isoGableRoof(-5.4, -4.4, 14.4, 10.8, 8.8, 3.6, '#64748b', '#333b45', '#9c7c48');
      // Flanking Sa Mộc pines
      s += isoPyramid(-12.5, 4, 0, 2.6, 2.6, 9.5, pal.pineTop, pal.pineLeft, pal.pineRight, false);
      s += isoPyramid(12.5, -4, 0, 2.6, 2.6, 9.5, pal.pineTop, pal.pineLeft, pal.pineRight, false);
      break;
    }
    case 'village': {
      // Làng Lô Lô Chải — Rammed-earth houses with stone walls, glowing windows & peach tree
      s += isoBox(-9.0, -5.5, 0, 8.4, 6.2, 5.4, '#b8945c', '#9c7c48', '#6b532c', true);
      s += isoWallWindows(-7.4, 0.75, 2.0, 2, 2.8, 0, 1.8, 1, 'left', pal.windowGlow);
      s += isoGableRoof(-9.0, -5.5, 5.4, 8.4, 6.2, 3.2, '#525c68', '#2b3440', '#876a3b');
      s += isoBox(1.4, -1.2, 0, 7.6, 5.6, 4.8, '#c29d63', '#9c7c48', '#6b532c', true);
      s += isoWallWindows(2.8, 4.45, 1.8, 2, 2.5, 0, 1.8, 1, 'left', pal.windowGlow);
      s += isoGableRoof(1.4, -1.2, 4.8, 7.6, 5.6, 2.9, '#525c68', '#2b3440', '#876a3b');
      break;
    }
    case 'oldtown': {
      // Phố cổ Đồng Văn — 2-story ancient townhouses with balconies, warm windows & red lanterns
      s += isoBox(-9.5, -5.5, 0, 10.2, 6.6, 7.8, '#b8945c', '#9c7c48', '#6b532c', true);
      s += isoWallWindows(-7.8, 1.15, 2.2, 3, 2.6, 0, 2.6, 2, 'left', pal.windowGlow);
      s += isoGableRoof(-9.5, -5.5, 7.8, 10.2, 6.6, 4.0, '#525c68', '#2b3440', '#876a3b');
      s += isoBox(2.0, -2.5, 0, 8.2, 6.0, 6.8, '#b8945c', '#8f703f', '#5e4926', true);
      s += isoWallWindows(3.4, 3.55, 2.0, 2, 2.8, 0, 2.4, 2, 'left', pal.windowGlow);
      s += isoGableRoof(2.0, -2.5, 6.8, 8.2, 6.0, 3.6, '#525c68', '#2b3440', '#876a3b');
      // Tiny glowing red lanterns along eaves
      [[-7.2, 1.4, 7.4], [-3.8, 1.4, 7.4], [4.2, 3.8, 6.4], [7.2, 3.8, 6.4]].forEach(([u, v, z]) => {
        const [lx, ly] = isoPt(u, v, z);
        s += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="1.25" fill="#ef4444"/>`;
      });
      break;
    }
    case 'mapileng': {
      // Đèo Mã Pì Lèng & Tu Sản Coffee — Karst cliff + cantilevered cafe deck + roof + umbrella
      s += isoPyramid(0, 0, 0, 12.0, 11.4, 15.5, pal.karstSun, pal.karstMid, pal.karstShade, true);
      s += isoBox(-3.6, -3.0, 11.8, 7.2, 6.0, 3.8, pal.roofAmber, '#9c7c48', '#6b532c', false);
      s += isoWallWindows(-2.4, 3.05, 13.0, 2, 2.4, 0, 1.4, 1, 'left', pal.windowGlow);
      s += isoGableRoof(-3.6, -3.0, 15.6, 7.2, 6.0, 2.4, '#e2e8f0', '#94a3b8', '#9c7c48');
      break;
    }
    case 'canyon': {
      // Hẻm Tu Sản & Sông Nho Quế — Twin sheer karst cliffs + emerald river + wooden pier + tour boat
      s += isoPyramid(-7.0, -3.2, 0, 6.6, 7.2, 15.6, pal.karstSun, pal.karstMid, pal.karstShade, true);
      s += isoBox(-2.6, -4.5, 0, 5.2, 11.0, 1.1, '#1b6660', '#124a46', '#0d3633', false);
      s += isoBox(-2.5, 2.0, 1.1, 1.8, 2.6, 0.5, '#b0895a', '#8c6a43', '#61472c', false); // wooden boat pier
      s += isoBox(-1.0, -1.6, 1.1, 2.4, 4.0, 1.2, '#f8fafc', '#cbd5e1', '#94a3b8', false); // boat hull
      s += isoBox(-0.8, -1.0, 2.3, 2.0, 2.6, 1.0, '#0ea5e9', '#0284c7', '#0369a1', false); // boat canopy
      s += isoPyramid(7.0, 3.2, 0, 6.6, 7.2, 16.2, pal.karstSun, pal.karstMid, pal.karstShade, true);
      break;
    }
    case 'mbend': {
      s += isoPyramid(0, 0, 0, 10.6, 10.6, 12.2, pal.karstSun, pal.karstMid, pal.karstShade, true);
      const pts = [[-6.5, 7.2, 1.5], [-2.2, 1.2, 5.8], [0, 5.2, 4.0], [3.2, 0, 6.4], [6.5, 5.2, 1.5]];
      s += `<path d="M${pts.map(([u,v,z]) => isoPt(u,v,z).map(n => n.toFixed(1)).join(',')).join(' L')}" fill="none" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<path d="M${pts.map(([u,v,z]) => isoPt(u,v,z).map(n => n.toFixed(1)).join(',')).join(' L')}" fill="none" stroke="#f59e0b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
      break;
    }
    case 'waterfall': {
      s += isoBox(-7.4, -5.2, 0, 14.8, 7.8, 10.0, pal.karstSun, pal.karstMid, pal.karstShade, true);
      s += isoBox(-3.4, 2.6, 0, 6.8, 1.3, 9.6, '#e0f2fe', '#7dd3fc', '#38bdf8', false);
      s += isoBox(-6.6, 3.4, 0, 13.2, 5.6, 1.1, '#38bdf8', '#0284c7', '#0369a1', false);
      break;
    }
    case 'bridge': {
      s += isoBox(-10.5, -3.2, 0, 21, 6.4, 1.0, '#1f5c70', '#173e4c', '#0e2933', false);
      s += isoBox(-7.2, -1.6, 1.0, 2.2, 3.2, 3.6, '#94a3b8', '#64748b', '#475569', false);
      s += isoBox(5.0, -1.6, 1.0, 2.2, 3.2, 3.6, '#94a3b8', '#64748b', '#475569', false);
      s += isoBox(-9.5, -1.8, 4.6, 19, 3.6, 1.5, '#e2e8f0', '#cbd5e1', '#94a3b8', false);
      break;
    }
    case 'terraces3d': {
      // Ruộng bậc thang Hoàng Su Phì — 5 crisp stepped golden terraces + tiny hill hut
      s += isoBox(-10.2, -8.2, 0, 20.4, 16.4, 2.2, '#967c4c', '#6e5832', '#4a3a1e', true);
      s += isoBox(-8.0, -6.4, 2.2, 16.0, 12.8, 2.2, '#a88c56', '#7d653a', '#544326', false);
      s += isoBox(-5.8, -4.6, 4.4, 11.6, 9.2, 2.2, '#ba9d63', '#8c7242', '#614d2b', false);
      s += isoBox(-3.6, -2.8, 6.6, 7.2, 5.6, 2.0, '#ccb072', '#9c814c', '#6e5832', false);
      s += isoBox(-1.6, -1.2, 8.6, 3.2, 2.6, 1.8, '#b0895a', '#8c6a43', '#61472c', false);
      s += isoGableRoof(-1.8, -1.4, 10.4, 3.6, 3.0, 1.5, '#6b532c', '#4a3622', '#8c6a43');
      break;
    }
    case 'bordergate': {
      s += isoBox(-8.5, -2.6, 0, 3.2, 5.2, 8.4, '#e2e8f0', '#94a3b8', '#64748b', true);
      s += isoBox(5.3, -2.6, 0, 3.2, 5.2, 8.4, '#e2e8f0', '#94a3b8', '#64748b', true);
      s += isoBox(-9.5, -3.2, 8.4, 19, 6.4, 2.4, '#944a4a', '#7a3b3b', '#572828', false);
      s += isoGableRoof(-9.5, -3.2, 10.8, 19, 6.4, 3.2, '#b85454', '#6b3232', '#944a4a');
      break;
    }
    default:
      s += isoBox(-4, -4, 0, 8, 8, 8, '#94a3b8', '#64748b', '#475569', true);
  }
  g.innerHTML = s;
  return g;
}

// ==========================================================================
// STRICT CAMERA BOUNDS CLAMPING
// ==========================================================================
let cachedVisRect = null;
let cachedSvgMetrics = null;
let zoomKeepCache = [];
let lastAppliedScale = -1;
let camRafPending = false;
let lastZoomBadgeText = '';

function invalidateSvgMetrics() {
  cachedVisRect = null;
  cachedSvgMetrics = null;
}

function refreshZoomKeepCache() {
  const w = document.getElementById('worldLayer');
  if (!w) {
    zoomKeepCache = [];
    return;
  }
  const nodes = w.querySelectorAll('.zoom-keep');
  zoomKeepCache = new Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i];
    zoomKeepCache[i] = { el, x: el.dataset.x, y: el.dataset.y };
  }
  lastAppliedScale = -1; // force sync on next applyCamera
}

function getSvgMetrics() {
  if (cachedSvgMetrics) return cachedSvgMetrics;
  const svg = document.getElementById('mapSvg');
  if (!svg) return null;
  const rect = svg.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  const fitScale = Math.max(rect.width / SVG_W, rect.height / SVG_H);
  const visW = rect.width / fitScale;
  const visH = rect.height / fitScale;
  const left = (SVG_W - visW) / 2;
  const top = (SVG_H - visH) / 2;
  cachedSvgMetrics = { rect, fitScale, visW, visH, left, top };
  cachedVisRect = { left, right: left + visW, top, bottom: top + visH };
  return cachedSvgMetrics;
}

function getVisibleSvgRect() {
  if (cachedVisRect) return cachedVisRect;
  const m = getSvgMetrics();
  return m ? cachedVisRect : { left: 0, right: SVG_W, top: 0, bottom: SVG_H };
}

function clampCamera() {
  state.cam.scale = Math.max(1.0, Math.min(22.0, state.cam.scale));
  const vis = getVisibleSvgRect();
  const worldW = SVG_W * state.cam.scale;
  const worldH = SVG_H * state.cam.scale;

  const minTx = vis.right - worldW;
  const maxTx = vis.left;
  const minTy = vis.bottom - worldH;
  const maxTy = vis.top;

  state.cam.tx = minTx > maxTx ? (minTx + maxTx) / 2 : Math.max(minTx, Math.min(maxTx, state.cam.tx));
  state.cam.ty = minTy > maxTy ? (minTy + maxTy) / 2 : Math.max(minTy, Math.min(maxTy, state.cam.ty));
}

function applyCamera(forceZoomKeep = false) {
  clampCamera();
  const w = document.getElementById('worldLayer');
  const scaleChanged = forceZoomKeep || Math.abs(state.cam.scale - lastAppliedScale) > 0.0005;

  if (w) {
    w.setAttribute('transform', `translate(${state.cam.tx.toFixed(2)}, ${state.cam.ty.toFixed(2)}) scale(${state.cam.scale.toFixed(4)})`);
    if (scaleChanged) {
      const inv = 1 / Math.pow(state.cam.scale, 0.98);
      const invStr = inv.toFixed(4);
      for (let i = 0; i < zoomKeepCache.length; i++) {
        const item = zoomKeepCache[i];
        item.el.setAttribute('transform', `translate(${item.x}, ${item.y}) scale(${invStr})`);
      }
      lastAppliedScale = state.cam.scale;
    }
  }

  if (scaleChanged) {
    const zbText = `${state.cam.scale.toFixed(1)}×`;
    if (zbText !== lastZoomBadgeText) {
      const zb = document.getElementById('zoomLevelBadge');
      if (zb) zb.textContent = zbText;
      lastZoomBadgeText = zbText;
    }
    updateScaleBar();
  }
}

function scheduleApplyCamera() {
  if (camRafPending) return;
  camRafPending = true;
  requestAnimationFrame(() => {
    camRafPending = false;
    applyCamera();
  });
}

function updateScaleBar() {
  const p1 = project(23.0, 105.0);
  const p2 = project(23.0, 105.1);
  const pxPerKm = (Math.abs(p2.x - p1.x) * state.cam.scale) / 10.2;
  const targetKm = pxPerKm > 18 ? 2 : pxPerKm > 8 ? 5 : pxPerKm > 4 ? 10 : pxPerKm > 1.8 ? 20 : 50;
  const barPx = Math.max(36, Math.min(110, Math.round(targetKm * pxPerKm)));
  const line = document.getElementById('scaleBarLine');
  const txt = document.getElementById('scaleBarText');
  if (line && txt) {
    line.style.width = `${barPx}px`;
    txt.textContent = `${targetKm} km`;
  }
}

// ==========================================================================
// MAIN CARTOGRAPHY RENDERER
// ==========================================================================
function renderMap() {
  const pal = THEME_PALETTES[state.theme] || THEME_PALETTES.dark;
  const baseRect = document.getElementById('mapBaseRect');
  if (baseRect) baseRect.setAttribute('fill', pal.land);

  const layerIds = [
    'layerChina', 'layerZones', 'layerKarst', 'layerGrid', 'layerTerrain',
    'layerRivers', 'layerAdmin', 'layerBorder', 'layerBaseRoads', 'layerRoutes',
    'layerTrees3D', 'layerMountains3D', 'layerTowns3D', 'layerPasses',
    'layerMicroPois', 'layer3D', 'layerTowns', 'layerShields', 'layerPills',
    'layerOptional', 'layerVisited', 'layerHazards'
  ];
  const L = {};
  layerIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
    L[id] = el;
  });

  // 1 & 2. REAL DIRECTIONAL SHADED RELIEF HILLSHADE TERRAIN (Offline Dark/Light Satellite Relief)
  if (state.layers.terrain) {
    const isSat = state.mapStyle === 'satellite';
    const rel = getReliefImage(state.scope, state.theme, state.mapStyle);
    L.layerZones.appendChild(svgEl('image', {
      href: rel.url,
      x: rel.x,
      y: rel.y,
      width: rel.w,
      height: rel.h,
      preserveAspectRatio: 'none',
    }));

    // Subtle China northern tint overlay to distinguish international border cleanly
    const chinaPts = [[24.8, 103.2], ...BORDER_VN_CN, [24.8, 107.2]];
    L.layerChina.appendChild(svgEl('path', {
      d: `${pathD(chinaPts)} Z`,
      fill: state.theme === 'light' ? 'rgba(100,116,139,0.10)' : 'rgba(5,12,18,0.22)',
      stroke: 'none',
    }));

    if (state.scope === 'loop' && !isSat) {
      // Clean subtle Geopark / Reserve outlines (NO polka dots!)
      const zoneStrokes = {
        karst: 'rgba(148, 197, 225, 0.22)',
        forest: 'rgba(74, 222, 128, 0.18)',
        terrace: 'rgba(251, 191, 36, 0.22)',
        valley: 'rgba(244, 114, 182, 0.20)',
        canyon: 'rgba(56, 189, 248, 0.24)',
      };
      MAP_ZONES.forEach((z) => {
        const projPts = z.pts.map((pt) => project(pt[0], pt[1]));
        const dZone = pointsToPolyD(convexHull2D(projPts));
        L.layerKarst.appendChild(svgEl('path', {
          d: dZone,
          fill: 'none',
          stroke: zoneStrokes[z.type] || 'rgba(148,197,225,0.16)',
          'stroke-width': 0.9,
          'stroke-dasharray': '5 5',
          'vector-effect': 'non-scaling-stroke',
        }));
        const lp = project(z.labelPos[0], z.labelPos[1]);
        const zg = svgEl('g', { class: 'zoom-keep', 'data-x': lp.x.toFixed(1), 'data-y': lp.y.toFixed(1) });
        zg.appendChild(svgEl('text', {
          x: 0, y: 0, 'text-anchor': 'middle', fill: pal.regionText,
          'font-size': 7.0, 'font-weight': 700, 'letter-spacing': '1.2',
          stroke: pal.halo, 'stroke-width': 2.0, 'paint-order': 'stroke',
        }, z.name));
        L.layerKarst.appendChild(zg);
      });

      // Subtle terraced rice field contours
      TERRACE_AREAS.forEach((ta) => {
        const tp = project(ta.lat, ta.lng);
        const tg = svgEl('g', { transform: `translate(${tp.x.toFixed(1)},${tp.y.toFixed(1)}) rotate(${ta.rot})` });
        [0.42, 0.68, 0.94, 1.18].forEach((m) => {
          const r = ta.r * m;
          tg.appendChild(svgEl('polyline', {
            points: `${(-r).toFixed(1)},2 ${(-r * 0.45).toFixed(1)},${(-r * 0.34).toFixed(1)} ${(r * 0.45).toFixed(1)},${(-r * 0.34).toFixed(1)} ${r.toFixed(1)},2`,
            fill: 'none', stroke: ta.gold ? pal.terraceGold : pal.terrace, 'stroke-width': 1.05, 'vector-effect': 'non-scaling-stroke',
          }));
        });
        L.layerKarst.appendChild(tg);
      });

      // Fine urban street grids inside town valleys
      URBAN_ZONES.forEach((u) => {
        const up = project(u.lat, u.lng);
        const ug = svgEl('g', { transform: `translate(${up.x.toFixed(1)},${up.y.toFixed(1)}) rotate(${u.rot})` });
        for (let gx = -u.rx * 0.68; gx <= u.rx * 0.68; gx += 4.0) {
          ug.appendChild(svgEl('line', {
            x1: gx.toFixed(1), y1: (-u.ry * 0.56).toFixed(1),
            x2: gx.toFixed(1), y2: (u.ry * 0.56).toFixed(1),
            stroke: pal.urbanStreet, 'stroke-width': 0.65, 'vector-effect': 'non-scaling-stroke',
          }));
        }
        for (let gy = -u.ry * 0.56; gy <= u.ry * 0.56; gy += 3.6) {
          ug.appendChild(svgEl('line', {
            x1: (-u.rx * 0.68).toFixed(1), y1: gy.toFixed(1),
            x2: (u.rx * 0.68).toFixed(1), y2: gy.toFixed(1),
            stroke: pal.urbanStreet, 'stroke-width': 0.65, 'vector-effect': 'non-scaling-stroke',
          }));
        }
        L.layerKarst.appendChild(ug);
      });
    }
  } else {
    PROVINCE_POLYS.forEach((pp) => {
      L.layerChina.appendChild(svgEl('path', { d: `${pathD(pp.pts)} Z`, fill: pal[pp.key], stroke: 'none' }));
    });
    const chinaPts = [[24.8, 103.2], ...BORDER_VN_CN, [24.8, 107.2]];
    L.layerChina.appendChild(svgEl('path', { d: `${pathD(chinaPts)} Z`, fill: pal.landChina }));
  }

  // Region Labels
  const addRegionLabel = (pt, text, size, color = pal.regionText) => {
    const g = svgEl('g', { class: 'zoom-keep', 'data-x': pt.x.toFixed(1), 'data-y': pt.y.toFixed(1) });
    g.appendChild(svgEl('text', {
      x: 0, y: 0, fill: color, 'font-size': size, 'font-weight': 800,
      'letter-spacing': '2.4', 'text-anchor': 'middle',
      stroke: pal.halo, 'stroke-width': 2.5, 'paint-order': 'stroke',
    }, text));
    L.layerChina.appendChild(g);
  };
  addRegionLabel(project(23.47, 104.76), 'TỈNH VÂN NAM (TRUNG QUỐC)', 10.5);
  addRegionLabel(project(23.40, 105.70), 'QUẢNG TÂY (TRUNG QUỐC)', 10);
  addRegionLabel(project(22.84, 105.78), 'TỈNH CAO BẰNG', 11, pal.cbText);
  addRegionLabel(project(22.52, 105.12), 'TỈNH TUYÊN QUANG', 10.5, pal.tqText);
  addRegionLabel(project(22.64, 104.35), 'TỈNH LÀO CAI', 10, pal.lcText);
  addRegionLabel(project(22.50, 105.68), 'TỈNH BẮC KẠN', 10, pal.bkText);

  // 3. Coordinate Graticule (hidden in clean Satellite mode)
  const isSatMode = state.mapStyle === 'satellite';
  const b = BOUNDS[state.scope];
  if (!isSatMode) {
  const stepDeg = state.scope === 'loop' ? 0.2 : 0.5;
  for (let lat = Math.ceil(b.minLat / stepDeg) * stepDeg; lat <= b.maxLat; lat += stepDeg) {
    const p1 = project(lat, b.minLng - 0.5);
    const p2 = project(lat, b.maxLng + 0.5);
    L.layerGrid.appendChild(svgEl('line', {
      x1: p1.x.toFixed(1), y1: p1.y.toFixed(1), x2: p2.x.toFixed(1), y2: p2.y.toFixed(1),
      stroke: pal.grid, 'stroke-width': 0.8, 'vector-effect': 'non-scaling-stroke',
    }));
  }
  for (let lng = Math.ceil(b.minLng / stepDeg) * stepDeg; lng <= b.maxLng; lng += stepDeg) {
    const p1 = project(b.minLat - 0.5, lng);
    const p2 = project(b.maxLat + 0.5, lng);
    L.layerGrid.appendChild(svgEl('line', {
      x1: p1.x.toFixed(1), y1: p1.y.toFixed(1), x2: p2.x.toFixed(1), y2: p2.y.toFixed(1),
      stroke: pal.grid, 'stroke-width': 0.8, 'vector-effect': 'non-scaling-stroke',
    }));
  }

  }

  // 4. SUNKEN / RECESSED RIVERS & LAKES WITH MULTI-STOP BLUE DEPTH GRADIENTS
  const isLightTheme = state.theme === 'light' && !isSatMode;
  const lakeGradUrl = isSatMode ? 'url(#lakeDepthSat)' : isLightTheme ? 'url(#lakeDepthLight)' : 'url(#lakeDepthDark)';
  const rivGradUrl = isLightTheme ? 'url(#riverGradLight)' : 'url(#riverGradDark)';
  const rivNQGradUrl = isLightTheme ? 'url(#riverGradNQLight)' : 'url(#riverGradNQDark)';

  // 4a. Draw subtle, shadow-free streams & rivers (nhạt màu, không đổ bóng, hài hòa với nền bản đồ)
  const softRivCol = isSatMode ? '#3b738c' : isLightTheme ? '#6db7dc' : '#2a6b8c';
  const softRivNQ = isSatMode ? '#32827c' : isLightTheme ? '#54bcae' : '#267873';

  if (typeof STREAMS !== 'undefined' && state.scope === 'loop') {
    STREAMS.forEach((pts) => {
      L.layerRivers.appendChild(svgEl('path', {
        d: smoothPathD(pts, 0.28),
        fill: 'none',
        stroke: softRivCol,
        'stroke-width': 1.0,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        opacity: isLightTheme ? 0.32 : 0.28,
        'vector-effect': 'non-scaling-stroke',
      }));
    });
  }

  RIVERS.forEach((rv) => {
    const d = smoothPathD(rv.pts, 0.26);
    const isNQ = Boolean(rv.subtleInner);
    const col = isNQ ? softRivNQ : softRivCol;
    const w = rv.width * 1.55;

    // Soft outer water edge (no dark shadow)
    L.layerRivers.appendChild(svgEl('path', {
      d,
      fill: 'none',
      stroke: col,
      'stroke-width': w + 1.0,
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
      opacity: isLightTheme ? 0.34 : 0.28,
      'vector-effect': 'non-scaling-stroke',
    }));
    // Soft inner water channel
    L.layerRivers.appendChild(svgEl('path', {
      d,
      fill: 'none',
      stroke: col,
      'stroke-width': Math.max(1.2, w * 0.58),
      'stroke-linejoin': 'round',
      'stroke-linecap': 'round',
      opacity: isLightTheme ? 0.54 : 0.46,
      'vector-effect': 'non-scaling-stroke',
    }));

    const mid = rv.pts[Math.floor(rv.pts.length * 0.48)];
    const mp = project(mid[0], mid[1]);
    const rg = svgEl('g', { class: 'zoom-keep', 'data-x': mp.x.toFixed(1), 'data-y': mp.y.toFixed(1) });
    rg.appendChild(svgEl('text', {
      x: 8, y: -4, fill: isNQ ? pal.riverTextNQ : pal.riverText,
      'font-size': 7.8, 'font-style': 'italic', 'font-weight': 600, opacity: 0.78,
      stroke: isSatMode ? '#0b1610' : pal.halo, 'stroke-width': 2.2, 'paint-order': 'stroke',
    }, rv.name));
    L.layerRivers.appendChild(rg);
  });

  // 4b. Draw smooth closed sunken lakes ON TOP of river joins with inner-shadow recessed basin + blue depth gradient
  const projectedLakes = [];
  LAKES.forEach((lk) => {
    const polyPts = lk.pts.map((pt) => project(pt[0], pt[1]));
    projectedLakes.push(polyPts);
    const dLk = smoothClosedPathD(lk.pts, 0.24);

    // Outer recessed shoreline embankment lip (subtle sunlit SE rim)
    L.layerRivers.appendChild(svgEl('path', {
      d: dLk, transform: 'translate(1.8, 2.0)', fill: 'none',
      stroke: isLightTheme ? 'rgba(255,255,255,0.58)' : 'rgba(125,211,252,0.20)',
      'stroke-width': 2.4, 'vector-effect': 'non-scaling-stroke',
    }));
    // Main sunken basin filled with multi-stop blue depth gradient (skip heavy SVG filter on mobile)
    const lakeAttrs = {
      d: dLk,
      fill: lakeGradUrl,
      stroke: isLightTheme ? '#0284c7' : '#1b5e82',
      'stroke-width': 1.2,
      'vector-effect': 'non-scaling-stroke',
    };
    if (!isMobileDevice()) lakeAttrs.filter = 'url(#sunkenWater)';
    L.layerRivers.appendChild(svgEl('path', lakeAttrs));
    const lp = project(lk.labelPos[0], lk.labelPos[1]);
    const lg = svgEl('g', { class: 'zoom-keep', 'data-x': lp.x.toFixed(1), 'data-y': lp.y.toFixed(1) });
    lg.appendChild(svgEl('text', {
      x: 0, y: 2, 'text-anchor': 'middle',
      fill: isLightTheme ? '#e0f2fe' : '#93c5fd',
      'font-size': 7.8, 'font-style': 'italic', 'font-weight': 700,
      stroke: 'rgba(5,18,28,0.85)', 'stroke-width': 2.6, 'paint-order': 'stroke',
    }, lk.name));
    L.layerRivers.appendChild(lg);
  });

  // 5. Provincial & National Borders
  PROVINCE_BORDERS.forEach((line) => {
    L.layerAdmin.appendChild(svgEl('path', {
      d: pathD(line), fill: 'none', stroke: pal.adminBorder,
      'stroke-width': 1.2, 'stroke-dasharray': '5 4', opacity: 0.7, 'vector-effect': 'non-scaling-stroke',
    }));
  });

  L.layerBorder.appendChild(svgEl('path', {
    d: pathD(BORDER_VN_CN), fill: 'none', stroke: pal.natBorder,
    'stroke-width': 1.8, 'stroke-dasharray': '8 4 2 4', 'vector-effect': 'non-scaling-stroke',
  }));
  const bMid = project(23.35, 105.21);
  const bg = svgEl('g', { class: 'zoom-keep', 'data-x': bMid.x.toFixed(1), 'data-y': bMid.y.toFixed(1) });
  bg.appendChild(svgEl('text', {
    x: -16, y: -8, fill: pal.natBorderText, 'font-size': 8.2, 'font-weight': 700, 'letter-spacing': '1.2',
    stroke: pal.halo, 'stroke-width': 2.4, 'paint-order': 'stroke',
  }, 'BIÊN GIỚI VIỆT – TRUNG'));
  L.layerBorder.appendChild(bg);

  // 6. SMOOTH CURVED BASE & SECONDARY SCENIC ROADS
  if (typeof SECONDARY_ROADS !== 'undefined' && state.scope === 'loop') {
    SECONDARY_ROADS.forEach((pts) => {
      const d = smoothPathD(pts, 0.25);
      L.layerBaseRoads.appendChild(svgEl('path', {
        d, fill: 'none', stroke: pal.roadMinor, 'stroke-width': 1.0,
        'stroke-dasharray': '4 3', opacity: 0.65, 'vector-effect': 'non-scaling-stroke',
      }));
    });
  }

  BASE_ROADS.forEach((r) => {
    const d = smoothPathD(r.pts, 0.24);
    const outerW = r.major ? 3.8 : 2.4;
    const innerW = r.major ? 1.7 : 1.0;
    const roadCol = isSatMode ? (r.major ? '#d4b06a' : '#8f9686') : (r.major ? pal.roadMajor : pal.roadMinor);
    const caseCol = isSatMode ? 'rgba(8,14,10,0.75)' : pal.roadCasing;
    L.layerBaseRoads.appendChild(svgEl('path', { d, fill: 'none', stroke: caseCol, 'stroke-width': outerW, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }));
    L.layerBaseRoads.appendChild(svgEl('path', { d, fill: 'none', stroke: roadCol, 'stroke-width': innerW, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'vector-effect': 'non-scaling-stroke' }));
  });

  // 7. COLLISION-GUARDED & DEPTH-SORTED (Y-SORTED) 3D ISOMETRIC WORLD (ZERO OVERLAPS & NO TREES IN LAKES!)
  const isInAnyLake = (x, y) => projectedLakes.some((poly) => pointInPoly(x, y, poly));
  if (state.scope === 'loop' && state.layers.landmarks3d && !isSatMode) {
    const occupied = []; // { x, y, r } reserved screen footprints at scale 1.0
    const canPlace = (x, y, r, allowWater = false) => {
      if (!allowWater && isInAnyLake(x, y)) return false;
      for (const o of occupied) {
        if (Math.hypot(x - o.x, y - o.y) < r + o.r) return false;
      }
      return true;
    };

    // Reserve footprints of interactive 3D landmarks first (highest priority)
    LANDMARKS_3D.forEach((lm) => {
      const p = project(lm.lat, lm.lng);
      occupied.push({ x: p.x + lm.offset[0], y: p.y + lm.offset[1], r: 22 });
    });

    const items3D = [];

    // 7a. 3D Towns (priority 2)
    TOWNS_3D.forEach((tw) => {
      const p = project(tw.lat, tw.lng);
      occupied.push({ x: p.x, y: p.y, r: tw.kind === 'city' ? 24 : 18 });
      items3D.push({ y: p.y, x: p.x, build: () => build3DTownSvg(tw.kind, tw.roof, pal) });
    });

    // 7b. 3D Mountain Massifs (strict clearance so NO two mountains or landmarks overlap)
    MOUNTAIN_MASSIFS_3D.forEach((pk) => {
      const p = project(pk.lat, pk.lng);
      const rad = 28 * pk.scale;
      if (!canPlace(p.x, p.y, rad)) return;
      occupied.push({ x: p.x, y: p.y, r: rad });
      items3D.push({
        y: p.y,
        x: p.x,
        build: () => {
          const wrap = svgEl('g');
          wrap.appendChild(build3DMountainMassifSvg(pk.biome, pk.scale * 0.94, pal));
          wrap.appendChild(svgEl('text', {
            x: 0, y: 15 * pk.scale, 'text-anchor': 'middle', fill: pal.peakText, 'font-size': 7.4, 'font-weight': 600,
            stroke: pal.halo, 'stroke-width': 2.6, 'paint-order': 'stroke',
          }, `${pk.name} · ${pk.elev}`));
          return wrap;
        },
      });
    });

    // 7c. 3D Lively Scene Props (stilt houses, bridges, boats, markets, camps, buses, clouds)
    if (typeof SCENE_PROPS_3D !== 'undefined') {
      SCENE_PROPS_3D.forEach((pr) => {
        const p = project(pr.lat, pr.lng);
        const isCloud = pr.type === 'cloud3d';
        const rad = isCloud ? 8 : 14;
        const allowWater = pr.type === 'boat3d' || pr.type === 'isobridge' || pr.type === 'dam';
        if (!isCloud && !canPlace(p.x, p.y, rad, allowWater)) return;
        if (!isCloud) occupied.push({ x: p.x, y: p.y, r: rad });
        items3D.push({
          y: isCloud ? p.y + 40 : p.y, // clouds float visually above peaks
          x: p.x,
          build: () => build3DScenePropSvg(pr.type, pr.scale || 1, pal),
        });
      });
    }

    // 7d. 3D Trees (thin out background trees on mobile to keep pinch-zoom 60fps)
    const mobilePerf = isMobileDevice();
    FOREST_TREES_3D.forEach(([lat, lng, type, sc], treeIdx) => {
      if (mobilePerf && type !== 'blossom' && treeIdx % 2 === 1) return;
      const p = project(lat, lng);
      if (!canPlace(p.x, p.y, 11)) return;
      occupied.push({ x: p.x, y: p.y, r: 9.5 });
      items3D.push({
        y: p.y,
        x: p.x,
        build: () => build3DTreeSvg(type, sc * 0.9, pal),
      });
    });

    // Sort all 3D objects North-to-South (ascending y) for exact Isometric Painter's Order
    items3D.sort((a, b) => a.y - b.y);
    items3D.forEach((it) => {
      const g = svgEl('g', { class: 'zoom-keep', 'data-x': it.x.toFixed(1), 'data-y': it.y.toFixed(1) });
      g.appendChild(it.build());
      L.layerMountains3D.appendChild(g);
    });
  }

  // 8. LUMINOUS SMOOTH CURVED ITINERARY ROUTES (HERO LAYER)
  const drawRoad = (pts, color, width, opacity, dashed = null, flow = false, glow = false) => {
    const d = smoothPathD(pts, 0.26);
    if (glow && opacity > 0.7) {
      L.layerRoutes.appendChild(svgEl('path', {
        d, fill: 'none', stroke: color, 'stroke-width': width + 5.8,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.24, 'vector-effect': 'non-scaling-stroke',
      }));
    }
    L.layerRoutes.appendChild(svgEl('path', {
      d, fill: 'none', stroke: pal.routeCasing, 'stroke-width': width + 2.8,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: opacity * 0.95, 'vector-effect': 'non-scaling-stroke',
    }));
    const mainAttrs = {
      d, fill: 'none', stroke: color, 'stroke-width': width,
      'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity, 'vector-effect': 'non-scaling-stroke',
    };
    if (dashed) mainAttrs['stroke-dasharray'] = dashed;
    L.layerRoutes.appendChild(svgEl('path', mainAttrs));
    if (flow) {
      L.layerRoutes.appendChild(svgEl('path', {
        d, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.45, 'stroke-linecap': 'round',
        'stroke-dasharray': '3 22', opacity: 0.86, class: 'flow-active', 'vector-effect': 'non-scaling-stroke',
      }));
    }
  };

  if (state.scope === 'overview' || state.day === 'thu5') {
    const active = state.day === 'all' || state.day === 'thu5';
    drawRoad(ROUTES.thu5, '#38bdf8', active ? 3.4 : 1.8, active ? 0.95 : 0.25, '8 5', active && state.day === 'thu5', active);
  }

  const t6Active = state.day === 'all' || state.day === 'thu6';
  drawRoad(ROUTES.thu6, '#38bdf8', t6Active ? 4.0 : 1.9, t6Active ? 1.0 : 0.24, null, state.day === 'thu6' || state.day === 'all', t6Active);

  const t7Active = state.day === 'all' || state.day === 'thu7';
  drawRoad(ROUTES.thu7_spur, '#60a5fa', t7Active ? 2.8 : 1.5, t7Active ? 0.95 : 0.22, '4 4', false, false);
  drawRoad(ROUTES.thu7_main, '#0ea5e9', t7Active ? 4.0 : 1.9, t7Active ? 1.0 : 0.24, null, state.day === 'thu7' || state.day === 'all', t7Active);

  const isCnRideSel = state.selectedId === 'cn-ride';
  const showReturnRoutes = state.day === 'all' || state.day === 'chunhat' || isCnRideSel;
  if (showReturnRoutes) {
    ['opt1', 'opt2', 'opt3'].forEach((key) => {
      const isChosen = key === state.returnOpt;
      if (!isChosen && !state.compareReturn && !isCnRideSel) return;
      const meta = RETURN_OPTS[key];
      drawRoad(
        ROUTES[key],
        meta.color,
        isChosen ? 4.2 : (isCnRideSel ? 3.2 : 2.2),
        isChosen ? 1.0 : (isCnRideSel ? 0.88 : 0.52),
        isChosen ? null : (isCnRideSel ? '8 5' : '6 5'),
        isChosen && (state.day === 'chunhat' || isCnRideSel),
        isChosen || isCnRideSel
      );
    });
  }

  // 9. Mountain Passes
  if (state.scope === 'loop' && state.layers.passes) {
    MOUNTAIN_PASSES.forEach((ps) => {
      const p = project(ps.lat, ps.lng);
      const g = svgEl('g', { class: 'zoom-keep', 'data-x': p.x.toFixed(1), 'data-y': p.y.toFixed(1) });
      g.appendChild(svgEl('path', {
        d: 'M-4,2 L0,-2.5 L4,2', fill: 'none', stroke: pal.passStroke, 'stroke-width': 1.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
      }));
      g.appendChild(svgEl('text', {
        x: 6.5, y: 2.2, fill: pal.passText, 'font-size': 7.4, 'font-weight': 600,
        stroke: pal.halo, 'stroke-width': 2.8, 'paint-order': 'stroke',
      }, `${ps.name} (${ps.elev})`));
      L.layerPasses.appendChild(g);
    });
  }

  // 10. Curved Circular Micro-POIs
  if (state.scope === 'loop' && state.layers.pois) {
    MICRO_POIS.forEach((poi) => {
      const p = project(poi.lat, poi.lng);
      const g = svgEl('g', { class: 'zoom-keep', 'data-x': p.x.toFixed(1), 'data-y': p.y.toFixed(1), style: 'cursor:default' });
      g.appendChild(svgEl('circle', { r: 6.4, fill: pal.poiBg, stroke: '#ffffff', 'stroke-width': 1.1, opacity: 0.94 }));
      g.appendChild(svgEl('circle', { r: 5.2, fill: poi.color, opacity: 0.22 }));
      const ico = svgEl('svg', { x: -4.0, y: -4.0, width: 8.0, height: 8.0, viewBox: '0 0 24 24', fill: 'none', stroke: poi.color, 'stroke-width': 2.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      ico.innerHTML = ICONS[poi.icon] || ICONS.pin;
      g.appendChild(ico);
      g.appendChild(svgEl('text', {
        x: 8.8, y: 2.5, fill: pal.poiText, 'font-size': 7.1, 'font-weight': 500,
        stroke: pal.halo, 'stroke-width': 2.5, 'paint-order': 'stroke',
      }, poi.name));
      L.layerMicroPois.appendChild(g);
    });
  }

  // 11. 19 Interactive True Isometric 3D Landmarks
  if (state.scope === 'loop' && state.layers.landmarks3d) {
    LANDMARKS_3D.forEach((lm) => {
      const p = project(lm.lat, lm.lng);
      const g = svgEl('g', {
        class: 'landmark-3d zoom-keep',
        'data-x': p.x.toFixed(1),
        'data-y': p.y.toFixed(1),
      });
      const inner = svgEl('g', { transform: `translate(${lm.offset[0]}, ${lm.offset[1]})` });
      inner.appendChild(build3DLandmarkSvg(lm.type, pal));
      g.appendChild(inner);
      g.addEventListener('click', (e) => {
        e.stopPropagation();
        hideMapTip();
        if (lm.stopId) selectStop(lm.stopId, true);
        else showToast(`Địa danh xung quanh: ${lm.label}`);
      });
      g.addEventListener('pointerenter', (e) => showMapTip(e, `3D · ${lm.label}`, lm.stopId ? 'Nhấn để xem thông tin & ảnh địa điểm' : 'Địa danh nổi bật khu vực lân cận'));
      g.addEventListener('pointermove', moveMapTip);
      g.addEventListener('pointerleave', hideMapTip);
      L.layer3D.appendChild(g);
    });
  }

  // 12. Towns, Communes & Cities Labels
  const isMob = isMobileDevice();
  MAP_TOWNS.forEach((t) => {
    if (t.scope === 'overview' && state.scope !== 'overview') return;
    if (t.tier === 4 && (state.scope !== 'loop' || isMob)) return;
    const p = project(t.lat, t.lng);
    const r = t.tier === 1 ? 3.8 : t.tier === 2 ? 2.5 : t.tier === 3 ? 1.8 : 1.2;
    const g = svgEl('g', { class: 'zoom-keep', 'data-x': p.x.toFixed(1), 'data-y': p.y.toFixed(1) });
    g.appendChild(svgEl('circle', {
      cx: 0, cy: 0, r,
      fill: t.tier === 1 ? pal.townDot1 : t.tier === 2 ? pal.townDot2 : t.tier === 3 ? pal.townDot3 : pal.townDot4,
      stroke: pal.halo, 'stroke-width': t.tier === 4 ? 0.8 : 1.2,
    }));
    const label = t.elev ? `${t.name} (${t.elev})` : t.name;
    g.appendChild(svgEl('text', {
      x: t.dx, y: t.dy, 'text-anchor': t.anchor,
      fill: isSatMode ? (t.tier <= 2 ? '#ffffff' : '#e2e8f0') : (t.tier === 1 ? pal.townText1 : t.tier === 2 ? pal.townText2 : t.tier === 3 ? pal.townText3 : pal.townText4),
      'font-size': t.tier === 1 ? 10.6 : t.tier === 2 ? 8.8 : t.tier === 3 ? 7.9 : 7.0,
      'font-weight': t.tier === 1 ? 800 : t.tier === 2 ? 700 : 500,
      stroke: isSatMode ? 'rgba(8,14,10,0.88)' : pal.halo, 'stroke-width': t.tier === 4 ? 2.5 : 3.4, 'paint-order': 'stroke',
    }, label));
    L.layerTowns.appendChild(g);
  });

  // 13. Rounded Highway Shields
  HIGHWAY_SHIELDS.forEach((sh) => {
    if (sh.scope && sh.scope !== state.scope) return;
    const p = project(sh.lat, sh.lng);
    const w = sh.code.length * 6.0 + 11;
    const g = svgEl('g', { class: 'zoom-keep', 'data-x': p.x.toFixed(1), 'data-y': p.y.toFixed(1) });
    const bgCol = sh.kind === 'yellow' ? pal.shieldYellowBg : sh.kind === 'red' ? pal.shieldRedBg : pal.shieldBg;
    const stCol = sh.kind === 'yellow' ? pal.shieldYellowStroke : sh.kind === 'red' ? pal.shieldRedStroke : pal.shieldStroke;
    const txCol = sh.kind === 'yellow' ? pal.shieldYellowText : sh.kind === 'red' ? pal.shieldRedText : pal.shieldText;
    g.appendChild(svgEl('rect', {
      x: (-w / 2).toFixed(1), y: -8, width: w.toFixed(1), height: 15, rx: 4.0,
      fill: bgCol, stroke: stCol, 'stroke-width': 1.1,
    }));
    g.appendChild(svgEl('text', {
      x: 0, y: 2.5, 'text-anchor': 'middle', fill: txCol,
      'font-size': 7.4, 'font-weight': 700, 'font-family': 'JetBrains Mono, monospace',
    }, sh.code));
    L.layerShields.appendChild(g);
  });

  // 14. Floating Route Pills for Sunday 3 Return Options
  if (showReturnRoutes && state.scope === 'loop') {
    ['opt1', 'opt2', 'opt3'].forEach((key) => {
      const isChosen = key === state.returnOpt;
      if (!isChosen && !state.compareReturn && !isCnRideSel) return;
      const meta = RETURN_OPTS[key];
      const p = project(meta.pillPos[0], meta.pillPos[1]);
      const w = meta.label.length * 5.2 + 18;
      const g = svgEl('g', {
        class: 'route-pill-btn zoom-keep',
        'data-x': p.x.toFixed(1),
        'data-y': p.y.toFixed(1),
      });
      g.addEventListener('click', (e) => {
        e.stopPropagation();
        selectReturnOpt(key);
      });
      g.appendChild(svgEl('rect', {
        x: (-w / 2).toFixed(1), y: -10, width: w.toFixed(1), height: 20, rx: 10,
        fill: isChosen ? pal.pillBg : pal.pillBgIdle,
        stroke: meta.color, 'stroke-width': isChosen ? 1.8 : 1.1, 'stroke-opacity': isChosen ? 0.98 : 0.65,
      }));
      g.appendChild(svgEl('circle', { cx: (-w / 2 + 8).toFixed(1), cy: 0, r: 3.0, fill: meta.color }));
      g.appendChild(svgEl('text', {
        x: 4, y: 3, 'text-anchor': 'middle', fill: isChosen ? pal.pillText : pal.pillTextIdle,
        'font-size': 7.6, 'font-weight': isChosen ? 700 : 600, 'font-family': 'JetBrains Mono, monospace',
      }, meta.label));
      L.layerPills.appendChild(g);
    });
  }

  // 15. Optional / Unvisited Points
  if (state.showOptional) {
    const optList = [...OPTIONAL_SPOTS, ...STOPS.filter((s) => s.optional)];
    optList.forEach((s) => {
      if (state.scope === 'loop' && s.lat < 22.45) return;
      const p = project(s.lat, s.lng);
      const isSel = state.selectedId === s.id;
      const g = svgEl('g', { class: 'map-node zoom-keep', 'data-x': p.x.toFixed(1), 'data-y': p.y.toFixed(1) });
      g.addEventListener('click', (e) => { e.stopPropagation(); hideMapTip(); selectStop(s.id, true); });
      g.addEventListener('pointerenter', (e) => showMapTip(e, s.title, `Không ghé / Tùy chọn · ★ ${s.rating.toFixed(1)} · ${s.elev}m`));
      g.addEventListener('pointermove', moveMapTip);
      g.addEventListener('pointerleave', hideMapTip);

      if (isSel) {
        g.appendChild(svgEl('circle', { r: 13.5, fill: 'none', stroke: '#f59e0b', 'stroke-width': 1.8, class: 'marker-pulse' }));
      }
      const wrap = svgEl('g', { class: 'map-pin-wrap' });
      wrap.appendChild(svgEl('circle', {
        class: 'node-ring', r: isSel ? 9.5 : 7.8, fill: pal.optFill, stroke: '#f59e0b', 'stroke-width': 1.6, 'stroke-dasharray': '2.5 2',
      }));
      const ico = svgEl('svg', { x: -4.8, y: -4.8, width: 9.6, height: 9.6, viewBox: '0 0 24 24', fill: 'none', stroke: '#f59e0b', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
      ico.innerHTML = ICONS[s.icon || 'pin'] || ICONS.pin;
      wrap.appendChild(ico);
      g.appendChild(wrap);
      g.appendChild(svgEl('text', {
        x: 11.5, y: 3, fill: isSel ? pal.optTextSel : pal.optText, 'font-size': 8.2, 'font-weight': isSel ? 700 : 600,
        stroke: pal.halo, 'stroke-width': 3, 'paint-order': 'stroke',
      }, s.title.split('(')[0].split('—')[0].trim()));
      L.layerOptional.appendChild(g);
    });
  }

  // 16. Visited Itinerary Markers (Smooth Teardrop Pins)
  const buckets = new Map();
  STOPS.filter((s) => !s.optional).forEach((s) => {
    if (state.scope === 'loop' && s.lat < 22.45) return;
    if (state.day !== 'all' && s.day !== state.day) return;
    const k = `${s.lat.toFixed(3)},${s.lng.toFixed(3)}`;
    if (!buckets.has(k) || s.id === state.selectedId) buckets.set(k, s);
  });

  Array.from(buckets.values()).forEach((s, i) => {
    const idx = i + 1;
    const p = project(s.lat, s.lng);
    const isSel = state.selectedId === s.id;
    const isSkipped = state.skippedIds.has(s.id);
    const isChecked = state.checkedIds && state.checkedIds.has(s.id);
    const pStyle = PIN_STYLES[s.icon] || PIN_STYLES.pin;
    const pinColor = isSkipped ? '#3f3f46' : isChecked ? '#10b981' : pStyle.bg;

    const pinGAttrs = { class: 'map-node zoom-keep', 'data-x': p.x.toFixed(1), 'data-y': p.y.toFixed(1) };
    if (!isMob) pinGAttrs.filter = 'url(#softPinShadow)';
    const g = svgEl('g', pinGAttrs);
    g.addEventListener('click', (e) => { e.stopPropagation(); hideMapTip(); selectStop(s.id, true); });
    g.addEventListener('pointerenter', (e) => showMapTip(e, `${idx}. ${s.title}`, `${DAY_LABELS[s.day]} · ${shiftTime(s.time, effDelay(s))} · ★ ${s.rating.toFixed(1)} · ${s.elev}m`));
    g.addEventListener('pointermove', moveMapTip);
    g.addEventListener('pointerleave', hideMapTip);

    if (isSel) {
      g.appendChild(svgEl('circle', { cy: 0, r: 14.5, fill: 'none', stroke: pinColor, 'stroke-width': 2.2, class: 'marker-pulse' }));
    }
    g.appendChild(svgEl('ellipse', { cx: 0, cy: 0.6, rx: 4.8, ry: 1.9, fill: 'rgba(0,0,0,0.55)' }));

    const wrap = svgEl('g', { class: 'map-pin-wrap' });
    const sc = isSel ? 1.2 : 1.02;
    const pinGroup = svgEl('g', { transform: `scale(${sc})` });

    pinGroup.appendChild(svgEl('path', {
      class: 'node-ring',
      d: 'M0,0 C-5.5,-7.5 -10.8,-11.2 -10.8,-16.8 A10.8,10.8 0 1,1 10.8,-16.8 C10.8,-11.2 5.5,-7.5 0,0 Z',
      fill: pinColor,
      stroke: '#ffffff',
      'stroke-width': isSel ? 2.0 : 1.4,
    }));

    const ico = svgEl('svg', {
      x: -5.4, y: -22.2, width: 10.8, height: 10.8, viewBox: '0 0 24 24',
      fill: 'none', stroke: isSkipped ? '#a1a1aa' : '#ffffff', 'stroke-width': 2.1, 'stroke-linecap': 'round', 'stroke-linejoin': 'round',
    });
    ico.innerHTML = ICONS[s.icon || 'pin'] || ICONS.pin;
    pinGroup.appendChild(ico);

    pinGroup.appendChild(svgEl('circle', {
      cx: 8.6, cy: -24.6, r: 5.6, fill: isChecked ? '#059669' : '#09090b', stroke: '#ffffff', 'stroke-width': 1.1,
    }));
    pinGroup.appendChild(svgEl('text', {
      x: 8.6, y: -22.1, 'text-anchor': 'middle', fill: '#fafafa',
      'font-size': 6.9, 'font-weight': 800, 'font-family': 'JetBrains Mono, monospace',
    }, isSkipped ? '×' : isChecked ? '✓' : String(idx)));

    wrap.appendChild(pinGroup);
    g.appendChild(wrap);
    L.layerVisited.appendChild(g);
  });

  if (typeof renderHazardsLayer === 'function') renderHazardsLayer();
  if (typeof renderMeasureLayer === 'function') renderMeasureLayer();
  if (typeof renderGpsLayer === 'function') renderGpsLayer();
  if (typeof renderScrubMarker === 'function' && typeof journeyState !== 'undefined' && journeyState.scrubOpen) renderScrubMarker();
  refreshZoomKeepCache();
  applyCamera(true);
  renderElevation();
}

// ==========================================================================
// ELEVATION PROFILE & ROUTE SIMULATOR
// ==========================================================================
function renderElevation() {
  const svg = document.getElementById('elevSvg');
  if (!svg) return;
  svg.innerHTML = '';
  const list = STOPS.filter((s) => !s.optional && (state.day === 'all' || s.day === state.day));
  if (list.length < 2) return;

  const maxElev = Math.max(...list.map((s) => s.elev), 1500);
  const peakEl = document.getElementById('elevPeakLabel');
  if (peakEl) peakEl.textContent = `Đỉnh ${Math.max(...list.map((s) => s.elev)).toLocaleString()}m`;

  const W = 420;
  const H = 52;
  const pts = list.map((s, i) => {
    const x = 8 + (i / (list.length - 1)) * (W - 16);
    const y = H - 6 - (s.elev / maxElev) * (H - 14);
    return { x, y, stop: s };
  });

  const lineD = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaD = `${lineD} L${pts[pts.length - 1].x.toFixed(1)},${H} L${pts[0].x.toFixed(1)},${H} Z`;
  svg.appendChild(svgEl('path', { d: areaD, fill: 'rgba(56,189,248,0.18)' }));
  svg.appendChild(svgEl('path', { d: lineD, fill: 'none', stroke: '#38bdf8', 'stroke-width': 1.8 }));

  pts.forEach((p) => {
    const isSel = state.selectedId === p.stop.id;
    const c = svgEl('circle', {
      cx: p.x.toFixed(1), cy: p.y.toFixed(1), r: isSel ? 4.2 : 2.4,
      fill: isSel ? '#fafafa' : '#38bdf8', stroke: '#09090b', 'stroke-width': 1, style: 'cursor:pointer',
    });
    c.addEventListener('click', () => selectStop(p.stop.id, true));
    svg.appendChild(c);
  });
}

function getActiveSimRoute() {
  if (state.day === 'thu5') return { pts: ROUTES.thu5, color: '#38bdf8' };
  if (state.day === 'thu6') return { pts: ROUTES.thu6, color: '#38bdf8' };
  if (state.day === 'thu7') return { pts: ROUTES.thu7_main, color: '#0ea5e9' };
  if (state.day === 'chunhat') return { pts: ROUTES[state.returnOpt], color: RETURN_OPTS[state.returnOpt].color };
  return { pts: [...ROUTES.thu6, ...ROUTES.thu7_main, ...ROUTES[state.returnOpt]], color: '#38bdf8' };
}

function toggleSimulation() {
  if (state.simRunning) {
    stopSimulation();
    return;
  }
  if (typeof journeyState !== 'undefined' && journeyState.scrubOpen) toggleTimeScrubber(false);
  state.simRunning = true;
  state.simProgress = 0;
  const pauseSvg = '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>';
  ['simLabel', 'mobSimLabel'].forEach((id) => { const el = document.getElementById(id); if (el) el.textContent = 'Dừng'; });
  ['simIcon', 'mobSimIcon'].forEach((id) => { const el = document.getElementById(id); if (el) el.innerHTML = pauseSvg; });

  const { pts, color } = getActiveSimRoute();
  const projected = pts.map((pt) => project(pt[0], pt[1]));
  const segs = [];
  let totalLen = 0;
  for (let i = 0; i < projected.length - 1; i++) {
    const dx = projected[i + 1].x - projected[i].x;
    const dy = projected[i + 1].y - projected[i].y;
    const len = Math.hypot(dx, dy);
    segs.push({ a: projected[i], b: projected[i + 1], len });
    totalLen += len;
  }

  const layer = document.getElementById('layerSim');
  const step = () => {
    if (!state.simRunning) return;
    state.simProgress += 0.0032;
    if (state.simProgress >= 1) state.simProgress = 0;
    let dist = state.simProgress * totalLen;
    let cur = projected[0];
    for (const s of segs) {
      if (dist <= s.len) {
        const t = s.len ? dist / s.len : 0;
        cur = { x: s.a.x + (s.b.x - s.a.x) * t, y: s.a.y + (s.b.y - s.a.y) * t };
        break;
      }
      dist -= s.len;
    }
    layer.innerHTML = '';
    const inv = (1 / Math.pow(state.cam.scale, 0.9)).toFixed(4);
    const g = svgEl('g', {
      class: 'zoom-keep',
      'data-x': cur.x.toFixed(1),
      'data-y': cur.y.toFixed(1),
      transform: `translate(${cur.x.toFixed(1)}, ${cur.y.toFixed(1)}) scale(${inv})`,
    });
    g.appendChild(svgEl('circle', { r: 9.5, fill: color, opacity: 0.28 }));
    g.appendChild(svgEl('circle', { r: 4.8, fill: '#ffffff', stroke: color, 'stroke-width': 2.2 }));
    layer.appendChild(g);
    state.simRaf = requestAnimationFrame(step);
  };
  state.simRaf = requestAnimationFrame(step);
}

function stopSimulation() {
  state.simRunning = false;
  if (state.simRaf) cancelAnimationFrame(state.simRaf);
  const simL = document.getElementById('layerSim');
  if (simL) simL.innerHTML = '';
  const playSvg = '<polygon points="6 4 20 12 6 20 6 4"/>';
  const sLbl = document.getElementById('simLabel'); if (sLbl) sLbl.textContent = 'Chạy thử';
  const mLbl = document.getElementById('mobSimLabel'); if (mLbl) mLbl.textContent = 'Chạy';
  ['simIcon', 'mobSimIcon'].forEach((id) => { const el = document.getElementById(id); if (el) el.innerHTML = playSvg; });
}

// ==========================================================================
// MAP PAN, ZOOM, PINCH & CLAMPED CAMERA CONTROLS
// ==========================================================================
function initMapInteractions() {
  const svg = document.getElementById('mapSvg');
  const pointers = new Map();
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let origTx = 0;
  let origTy = 0;
  let lastPinchDist = null;

  let wheelIdleTimer = null;

  const toSvgCoords = (clientX, clientY) => {
    const m = getSvgMetrics();
    if (!m) return { x: SVG_W / 2, y: SVG_H / 2 };
    return {
      x: m.left + (clientX - m.rect.left) / m.fitScale,
      y: m.top + (clientY - m.rect.top) / m.fitScale,
    };
  };

  svg.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.map-node') || e.target.closest('.route-pill-btn') || e.target.closest('.landmark-3d')) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { svg.setPointerCapture(e.pointerId); } catch {}
    cancelCameraAnim();
    svg.classList.add('is-interacting');
    if (pointers.size === 1) {
      dragging = true;
      svg.classList.add('grabbing');
      const pt = toSvgCoords(e.clientX, e.clientY);
      startX = pt.x;
      startY = pt.y;
      origTx = state.cam.tx;
      origTy = state.cam.ty;
      lastPinchDist = null;
    } else if (pointers.size === 2) {
      dragging = false;
      const pts = Array.from(pointers.values());
      lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
    }
  });

  svg.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) {
      const pts = Array.from(pointers.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      if (lastPinchDist && dist > 10) {
        const mid = toSvgCoords((pts[0].x + pts[1].x) / 2, (pts[0].y + pts[1].y) / 2);
        zoomAround(mid.x, mid.y, dist / lastPinchDist, false, true);
      }
      lastPinchDist = dist;
      return;
    }
    if (!dragging) return;
    const pt = toSvgCoords(e.clientX, e.clientY);
    state.cam.tx = origTx + (pt.x - startX);
    state.cam.ty = origTy + (pt.y - startY);
    scheduleApplyCamera();
  });

  const endPointer = (e) => {
    pointers.delete(e.pointerId);
    if (pointers.size < 2) lastPinchDist = null;
    if (pointers.size === 1) {
      // Smoothly resume 1-finger pan after lifting 1 finger from pinch
      const rem = Array.from(pointers.values())[0];
      const pt = toSvgCoords(rem.x, rem.y);
      dragging = true;
      startX = pt.x;
      startY = pt.y;
      origTx = state.cam.tx;
      origTy = state.cam.ty;
    }
    if (pointers.size === 0) {
      dragging = false;
      svg.classList.remove('grabbing');
      svg.classList.remove('is-interacting');
      applyCamera();
    }
  };
  svg.addEventListener('pointerup', endPointer);
  svg.addEventListener('pointercancel', endPointer);

  svg.addEventListener('wheel', (e) => {
    e.preventDefault();
    svg.classList.add('is-interacting');
    clearTimeout(wheelIdleTimer);
    wheelIdleTimer = setTimeout(() => svg.classList.remove('is-interacting'), 140);
    const pt = toSvgCoords(e.clientX, e.clientY);
    const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
    zoomAround(pt.x, pt.y, factor, false, true);
  }, { passive: false });

  svg.addEventListener('click', (e) => {
    if (!e.target.closest('.map-node') && !e.target.closest('.route-pill-btn') && !e.target.closest('.landmark-3d')) {
      closeDrawer();
    }
  });

  window.addEventListener('resize', () => {
    invalidateSvgMetrics();
    applyCamera();
  });
}

let camAnimRaf = null;

function cancelCameraAnim() {
  if (camAnimRaf) {
    cancelAnimationFrame(camAnimRaf);
    camAnimRaf = null;
  }
}

function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function animateCameraTo(targetTx, targetTy, targetScale, durationMs = 420) {
  cancelCameraAnim();
  const startTx = state.cam.tx;
  const startTy = state.cam.ty;
  const startScale = state.cam.scale;
  const endScale = Math.max(1.0, Math.min(22.0, targetScale));
  const t0 = performance.now();

  const tick = (now) => {
    const raw = Math.min(1, (now - t0) / durationMs);
    const e = easeInOutCubic(raw);
    state.cam.scale = startScale + (endScale - startScale) * e;
    state.cam.tx = startTx + (targetTx - startTx) * e;
    state.cam.ty = startTy + (targetTy - startTy) * e;
    applyCamera();
    if (raw < 1) {
      camAnimRaf = requestAnimationFrame(tick);
    } else {
      camAnimRaf = null;
    }
  };
  camAnimRaf = requestAnimationFrame(tick);
}

function zoomAround(cx, cy, factor, smooth = false, useRaf = false) {
  cancelCameraAnim();
  const nextScale = Math.max(1.0, Math.min(22.0, state.cam.scale * factor));
  const ratio = nextScale / state.cam.scale;
  const nextTx = cx - (cx - state.cam.tx) * ratio;
  const nextTy = cy - (cy - state.cam.ty) * ratio;
  if (smooth) {
    animateCameraTo(nextTx, nextTy, nextScale, 280);
  } else {
    state.cam.tx = nextTx;
    state.cam.ty = nextTy;
    state.cam.scale = nextScale;
    if (useRaf) scheduleApplyCamera();
    else applyCamera();
  }
}

function zoomMap(factor) {
  zoomAround(SVG_W / 2, SVG_H / 2, factor, true);
}

function resetCamera() {
  animateCameraTo(0, 0, 1.0, 440);
}

function focusOnLatLng(lat, lng, targetScale = 2.0) {
  const p = project(lat, lng);
  const s = Math.max(state.cam.scale, targetScale);
  const tx = SVG_W / 2 - p.x * s;
  const ty = SVG_H / 2 - p.y * s;
  animateCameraTo(tx, ty, s, 460);
}
