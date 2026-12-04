// Outils de géométrie pour les motifs du carreau.
// Toutes les coordonnées sont dans le carré unité [0,1]², y vers le bas (repère SVG).
// Un motif rend 5 pièces dans cet ordre : coin haut-gauche (Fajr à Dhuhr), haut-droit
// (Dhuhr à Asr), bas-droit (Asr à Maghrib), bas-gauche (Maghrib à Isha), centre (Isha à Fajr).
// Les pièces sont des polygones simples, sans trou, qui pavent le carré sans recouvrement :
// le joint est ajouté au rendu, par `inset`, pas dans la géométrie du motif.

const TAU = Math.PI * 2;

function polar(cx, cy, r, a) {
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
}

// Points d'un arc, de l'angle a0 à l'angle a1 (radians, sens de a0 vers a1), extrémités comprises.
function arc(cx, cy, r, a0, a1, n) {
  n = n || 16;
  const out = [];
  for (let i = 0; i <= n; i++) out.push(polar(cx, cy, r, a0 + ((a1 - a0) * i) / n));
  return out;
}

// Rotation d'un quart de tour dans le sens des aiguilles d'une montre autour du centre du carré :
// le coin haut-gauche devient le coin haut-droit.
function rotQ(pts, k) {
  k = ((k || 1) % 4 + 4) % 4;
  let out = pts.map((p) => [p[0], p[1]]);
  for (let i = 0; i < k; i++) out = out.map(([x, y]) => [1 - y, x]);
  return out;
}

// Les quatre coins à partir du coin haut-gauche, dans l'ordre du jour.
function corners(tl) {
  return [tl, rotQ(tl, 1), rotQ(tl, 2), rotQ(tl, 3)];
}

// Symétrie par rapport à la diagonale principale (x <-> y), utile pour fermer un coin symétrique.
function mirrorDiag(pts) {
  return pts.map(([x, y]) => [y, x]);
}

function lineIntersect(p1, p2, p3, p4) {
  const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
  if (Math.abs(d) < 1e-12) return null;
  const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / d;
  return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
}

// Étoile {n/k} : n pointes sur le cercle de rayon R, contour fermé (pointes et creux alternés).
function starPolygon(cx, cy, R, n, k, rot) {
  rot = rot || -Math.PI / 2;
  const tips = [];
  for (let i = 0; i < n; i++) tips.push(polar(cx, cy, R, rot + (i * TAU) / n));
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(tips[i]);
    // creux entre la pointe i et la pointe i+1 : intersection des cordes i -> i+k et i+1 -> i+1-k
    const a = tips[i], b = tips[(i + k) % n];
    const c = tips[(i + 1) % n], d = tips[(i + 1 - k + n) % n];
    out.push(lineIntersect(a, b, c, d));
  }
  return out;
}

function signedArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    a += p[0] * q[1] - q[0] * p[1];
  }
  return a / 2;
}
const area = (pts) => Math.abs(signedArea(pts));

function centroid(pts) {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], q = pts[(i + 1) % pts.length];
    const f = p[0] * q[1] - q[0] * p[1];
    a += f; x += (p[0] + q[0]) * f; y += (p[1] + q[1]) * f;
  }
  if (Math.abs(a) < 1e-12) return pts.reduce((s, p) => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0]);
  return [x / (3 * a), y / (3 * a)];
}

// Retire les points en double et les points alignés (tolérance fine).
function clean(pts) {
  const out = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 1e-9) out.push(p);
  }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-9) out.pop();
  return out;
}

// Décalage vers l'intérieur de d (joint), pour tout polygone simple, convexe ou non.
// Aux pointes très aiguës, la pointe est biseautée pour ne pas dépasser `lim` fois d.
function inset(pts, d, lim) {
  pts = clean(pts);
  if (!d || pts.length < 3) return pts;
  lim = lim || 5;
  const sgn = signedArea(pts) > 0 ? 1 : -1;
  const n = pts.length;
  const normals = [];
  for (let i = 0; i < n; i++) {
    const p = pts[i], q = pts[(i + 1) % n];
    const dx = q[0] - p[0], dy = q[1] - p[1];
    const L = Math.hypot(dx, dy) || 1;
    normals.push([(sgn * -dy) / L, (sgn * dx) / L]);
  }
  const out = [];
  for (let i = 0; i < n; i++) {
    const n1 = normals[(i - 1 + n) % n], n2 = normals[i];
    const c = n1[0] * n2[0] + n1[1] * n2[1];
    const p = pts[i];
    const k = Math.sqrt(2 / Math.max(1e-9, 1 + c));
    const bx = n1[0] + n2[0], by = n1[1] + n2[1];
    const bl = Math.hypot(bx, by);
    if (bl < 1e-9) { out.push([p[0] + d * n1[0], p[1] + d * n1[1]]); continue; }
    // point d'onglet sur la bissectrice ; aux pointes très aiguës, il est rapproché (lim · d au plus)
    const m = Math.min(k, lim) * d;
    out.push([p[0] + (bx / bl) * m, p[1] + (by / bl) * m]);
  }
  return out;
}

function pointIn(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
    if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Contrôle d'un motif : 5 pièces, pavage du carré sans trou ni recouvrement, aires.
function check(pieces, N) {
  N = N || 240;
  const res = { ok: true, problems: [], areas: [], coverage: 0, overlap: 0, holes: 0 };
  if (!Array.isArray(pieces) || pieces.length !== 5) {
    res.ok = false; res.problems.push('il faut exactement 5 pièces'); return res;
  }
  pieces.forEach((p, i) => {
    if (!Array.isArray(p) || p.length < 3) { res.ok = false; res.problems.push(`pièce ${i} : moins de 3 points`); return; }
    p.forEach((pt) => {
      if (!(pt[0] >= -1e-6 && pt[0] <= 1 + 1e-6 && pt[1] >= -1e-6 && pt[1] <= 1 + 1e-6)) { res.ok = false; res.problems.push(`pièce ${i} : point hors du carré ${pt}`); }
    });
    res.areas.push(+area(p).toFixed(4));
  });
  if (!res.ok) return res;
  let one = 0, many = 0, none = 0;
  for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
    const pt = [(a + 0.5) / N, (b + 0.5) / N];
    let k = 0;
    for (const p of pieces) if (pointIn(pt, p)) k++;
    if (k === 1) one++; else if (k > 1) many++; else none++;
  }
  const T = N * N;
  res.coverage = +(one / T).toFixed(4); res.overlap = +(many / T).toFixed(4); res.holes = +(none / T).toFixed(4);
  if (res.overlap > 0.004) { res.ok = false; res.problems.push(`recouvrement ${(res.overlap * 100).toFixed(1)} %`); }
  if (res.holes > 0.004) { res.ok = false; res.problems.push(`trous ${(res.holes * 100).toFixed(1)} %`); }
  const sum = res.areas.reduce((x, y) => x + y, 0);
  if (Math.abs(sum - 1) > 0.01) { res.ok = false; res.problems.push(`somme des aires ${sum.toFixed(3)} au lieu de 1`); }
  return res;
}

module.exports = { TAU, polar, arc, rotQ, corners, mirrorDiag, lineIntersect, starPolygon, signedArea, area, centroid, clean, inset, pointIn, check };
