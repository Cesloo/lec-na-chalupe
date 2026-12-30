// Srážky, paprsky a síť cest. Nezávisí na three.js, běží i v Node (skript cesty.mjs). Osy: x, y nahoru, z.
(function (g) {
  'use strict';
  const B = .5, F = g.FYZ = {}, KROK = .45;
  // ---- čtení čísel ze souborů: rozdíly proti předchozímu vrcholu
  F.rozbal = (a, w, k) => { const o = new Float32Array(a.length), s = [0, 0, 0]; for (let i = 0; i < a.length; i++) { const j = i % w; s[j] += a[i]; o[i] = s[j] * k; } return o; };
  F.indexy = (a, n) => { const I = n > 65535 ? new Uint32Array(a.length) : new Uint16Array(a.length); let h = 0; for (let k = 0; k < I.length; k++) { const j = h - a[k]; I[k] = j; if (j >= h) h = j + 1; } return I; };
  // ---- trojúhelníky
  let sber = [], T, V, TF, N = 0, x0, z0, nx, nz, zac, sez, zn, cas = 0, yL, yH, navic = [], DT, N0 = 0; const REZ = (typeof matchMedia === 'function' && matchMedia('(pointer:coarse)').matches) ? 260000 : 600000; // místo pro trojúhelníky, které vzniknou při ničení; jedna řada výbuchů v garáži jich spotřebuje přes 300 000
 
  F.sklo = null; F.mrtva = null;
  F.zacni = pocetVeci => { sber = []; N = 0; F.mrtva = new Uint8Array(pocetVeci); F.sklo = new Uint8Array(pocetVeci); };
  // tel: true = zastaví postavu, false = zastaví jen střelu
  F.pridej = (P, I, od, pocet, vec, tel, dx = 0, dy = 0, dz = 0) => { sber.push([P, I, od, pocet, vec, tel, dx, dy, dz]); N += pocet; return N - pocet; };
  F.hotovo = () => {
    const C = N + REZ; T = new Float32Array(C * 9); V = new Int32Array(C); TF = new Uint8Array(C); DT = new Uint8Array(C); yL = new Float32Array(C); yH = new Float32Array(C); N0 = N; let n = 0; x0 = z0 = 1e9; let x1 = -1e9, z1 = -1e9;
    for (const [P, I, od, pocet, vec, tel, dx, dy, dz] of sber) for (let t = od; t < od + pocet; t++, n++) {
      V[n] = vec; TF[n] = tel ? 1 : 0; let l = 1e9, h = -1e9;
      for (let k = 0; k < 3; k++) { const i = I[t * 3 + k] * 3, x = P[i] + dx, y = P[i + 1] + dy, z = P[i + 2] + dz; T[n * 9 + k * 3] = x; T[n * 9 + k * 3 + 1] = y; T[n * 9 + k * 3 + 2] = z; x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); l = Math.min(l, y); h = Math.max(h, y); } yL[n] = l; yH[n] = h; }
    nx = Math.ceil((x1 - x0) / B) + 1; nz = Math.ceil((z1 - z0) / B) + 1; zn = new Uint32Array(C); navic = new Array(nx * nz); zac = new Uint32Array(nx * nz + 1);
    const bunky = fn => { for (let t = 0; t < N; t++) { const o = t * 9, ax = T[o] - x0, az = T[o + 2] - z0, bx = T[o + 3] - x0, bz = T[o + 5] - z0, cx = T[o + 6] - x0, cz = T[o + 8] - z0, i0 = Math.min(ax, bx, cx) / B | 0, i1 = Math.max(ax, bx, cx) / B | 0, j0 = Math.min(az, bz, cz) / B | 0, j1 = Math.max(az, bz, cz) / B | 0, male = i1 - i0 < 2 && j1 - j0 < 2;
      const e = [[ax, az, bx, bz, cx, cz], [bx, bz, cx, cz, ax, az], [cx, cz, ax, az, bx, bz]].map(([a, b, c, d, u, v]) => { let p = b - d, q = c - a, r = -(p * a + q * b); if (p * u + q * v + r < 0) { p = -p; q = -q; r = -r; } return [p, q, r + B * (Math.max(p, 0) + Math.max(q, 0)) + 1e-6]; });
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (male || e.every(([p, q, r]) => p * i * B + q * j * B + r >= 0)) fn(j * nx + i, t); } };
    bunky(c => zac[c + 1]++); for (let i = 0; i < nx * nz; i++) zac[i + 1] += zac[i]; const kam = zac.slice(); sez = new Uint32Array(zac[nx * nz]); bunky((c, t) => { sez[kam[c]++] = t; }); F.pocet = N;
  };
  const zije = t => !DT[t] && (V[t] < 0 || !F.mrtva[V[t]]);
  // ---- změny za hry: zabij = trojúhelník zmizí, navic = přidá nové (P po devíti číslech), vrat = vše jako na začátku
  F.zabij = t => { DT[t] = 1; }; F.ozij = t => { DT[t] = 0; }; F.volne = () => V.length - N; F.vec = t => V[t]; F.vzdal = (t, x, y, z) => { const [a, b, c] = nejbl(t, x, y, z); return Math.hypot(a - x, b - y, c - z); };
  F.navic = (P, pocet, vec, tel) => { if (N + pocet > V.length) return -1; const od = N; for (let q = 0; q < pocet; q++) { const t = N++, o = t * 9; for (let i = 0; i < 9; i++) T[o + i] = P[q * 9 + i]; V[t] = vec(q); TF[t] = tel(q) ? 1 : 0; DT[t] = 0; zn[t] = 0; yL[t] = Math.min(T[o + 1], T[o + 4], T[o + 7]); yH[t] = Math.max(T[o + 1], T[o + 4], T[o + 7]); const m = k => Math.min(T[o + k], T[o + k + 3], T[o + k + 6]), M = k => Math.max(T[o + k], T[o + k + 3], T[o + k + 6]), i0 = Math.max(0, Math.floor((m(0) - x0) / B)), i1 = Math.min(nx - 1, Math.floor((M(0) - x0) / B)), j0 = Math.max(0, Math.floor((m(2) - z0) / B)), j1 = Math.min(nz - 1, Math.floor((M(2) - z0) / B)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) (navic[j * nx + i] ||= []).push(t); } return od; };
  F.vrat = () => { DT.fill(0); N = N0; navic = new Array(nx * nz); };
  // ---- stromy: svislé válce
  F.stromy = []; const SB = 2, sit = new Map(), sk = (i, j) => i * 4096 + j;
  F.strom = (x, y, z, r, h) => { const s = { x, y, z, r, h, stoji: true, i: F.stromy.length }; F.stromy.push(s); const k = sk(Math.floor(x / SB), Math.floor(z / SB)); if (!sit.has(k)) sit.set(k, []); sit.get(k).push(s); };
  const okolo = (x, z, fn) => { const i = Math.floor(x / SB), j = Math.floor(z / SB); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const s of sit.get(sk(i + a, j + b)) || []) if (s.stoji) fn(s); };
  // ---- paprsek: vrací nejbližší zásah { t, vec, strom, nx, ny, nz } nebo null; skrzSklo přeskočí skla
  F.paprsek = (ox, oy, oz, dx, dy, dz, max, skrzSklo) => {
    let nej = max, kt = -1, ks = null; ++cas; let i = Math.floor((ox - x0) / B), j = Math.floor((oz - z0) / B); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, ddx = Math.abs(B / dx), ddz = Math.abs(B / dz); let tx = dx ? ((i + (dx > 0)) * B + x0 - ox) / dx : 1e9, tz = dz ? ((j + (dz > 0)) * B + z0 - oz) / dz : 1e9, t0 = 0;
    for (let q = 0; q < 600; q++) {
      const tk = Math.min(tx, tz);
      if (i >= 0 && j >= 0 && i < nx && j < nz) { const c = j * nx + i, ya = oy + dy * t0, yb = oy + dy * Math.min(tk, max), lo = Math.min(ya, yb) - .01, hi = Math.max(ya, yb) + .01; for (let k = zac[c], K = zac[c + 1], X = navic[c], A = sez; ; k++) { if (k >= K) { if (!X) break; A = X; K = X.length; k = 0; X = null; } const t = A[k]; if (zn[t] === cas) continue; if (yL[t] > hi || yH[t] < lo) continue; zn[t] = cas; if (!zije(t) || (skrzSklo && V[t] >= 0 && F.sklo[V[t]])) continue;
        const o = t * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], e1x = T[o + 3] - ax, e1y = T[o + 4] - ay, e1z = T[o + 5] - az, e2x = T[o + 6] - ax, e2y = T[o + 7] - ay, e2z = T[o + 8] - az, px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, d = e1x * px + e1y * py + e1z * pz; if (Math.abs(d) < 1e-10) continue;
        const f = 1 / d, sx = ox - ax, sy = oy - ay, sz = oz - az, u = (sx * px + sy * py + sz * pz) * f; if (u < 0 || u > 1) continue; const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) * f; if (v < 0 || u + v > 1) continue; const tt = (e2x * qx + e2y * qy + e2z * qz) * f; if (tt > .002 && tt < nej) { nej = tt; kt = t; } } }
      if (nej <= tk || tk > max) break; t0 = tk; if (tx < tz) { i += si; tx += ddx; } else { j += sj; tz += ddz; }
      if ((i < 0 && si < 0) || (j < 0 && sj < 0) || (i >= nx && si > 0) || (j >= nz && sj > 0)) break;
    }
    const a = dx * dx + dz * dz; if (a > 1e-8) for (let k = 0, m = Math.ceil(nej / SB) + 1, vid = new Set(); k <= m; k++) { const w = Math.min(nej, k * SB); okolo(ox + dx * w, oz + dz * w, s => { if (vid.has(s)) return; vid.add(s); const X = ox - s.x, Z = oz - s.z, b = X * dx + Z * dz, D = b * b - a * (X * X + Z * Z - s.r * s.r); if (D < 0) return; const t = (-b - Math.sqrt(D)) / a; if (t > 0 && t < nej) { const y = oy + dy * t; if (y > s.y - 1 && y < s.y + s.h) { nej = t; ks = s; } } }); }
    if (ks) { const x = ox + dx * nej - ks.x, z = oz + dz * nej - ks.z, l = Math.hypot(x, z) || 1; return { t: nej, vec: -1, strom: ks, nx: x / l, ny: 0, nz: z / l }; }
    if (kt < 0) return null; const n = F.normala(kt); if (n[0] * dx + n[1] * dy + n[2] * dz > 0) { n[0] = -n[0]; n[1] = -n[1]; n[2] = -n[2]; } return { t: nej, tr: kt, vec: V[kt], strom: null, nx: n[0], ny: n[1], nz: n[2] };
  };
  F.normala = t => { const o = t * 9, a = T[o + 3] - T[o], b = T[o + 4] - T[o + 1], c = T[o + 5] - T[o + 2], d = T[o + 6] - T[o], e = T[o + 7] - T[o + 1], f = T[o + 8] - T[o + 2], x = b * f - c * e, y = c * d - a * f, z = a * e - b * d, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
  // ---- svislé hledání ploch: fn(výška, sklon) pro každou plochu nad a pod bodem
  function svisle(x, z, lo, hi, fn) { const i = Math.floor((x - x0) / B), j = Math.floor((z - z0) / B); if (i < 0 || j < 0 || i >= nx || j >= nz) return; const c = j * nx + i; for (let k = zac[c], K = zac[c + 1], X = navic[c], A = sez; ; k++) { if (k >= K) { if (!X) break; A = X; K = X.length; k = 0; X = null; } const t = A[k]; if (!TF[t] || yL[t] > hi || yH[t] < lo || !zije(t)) continue; const o = t * 9, ax = T[o], az = T[o + 2], bx = T[o + 3] - ax, bz = T[o + 5] - az, cx = T[o + 6] - ax, cz = T[o + 8] - az, d = bx * cz - cx * bz; if (Math.abs(d) < 1e-9) continue; const u = ((x - ax) * cz - cx * (z - az)) / d, v = (bx * (z - az) - (x - ax) * bz) / d; if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue; const y = T[o + 1] + u * (T[o + 4] - T[o + 1]) + v * (T[o + 7] - T[o + 1]); if (y >= lo && y <= hi) fn(y, t); } }
  F.svisle = svisle;
  F.podlaha = (x, z, hi, lo = -30) => { let y = -99, t = -1; svisle(x, z, lo, hi, (h, k) => { if (h > y) { y = h; t = k; } }); return t < 0 ? null : { y, t }; };
  const OK = [[0, 0], [.13, 0], [-.13, 0], [0, .13], [0, -.13]];
  F.opora = (x, z, hi) => { let y = -99, t = -1; for (const [a, b] of OK) { const p = F.podlaha(x + a, z + b, hi, hi - 40); if (p && p.y > y) { y = p.y; t = p.t; } } return t < 0 ? null : { y, t }; };
  F.strop = (x, z, lo, hi) => { let y = 99; svisle(x, z, lo, hi, h => { if (h < y) y = h; }); return y; };
  // ---- koule proti trojúhelníkům, vytlačuje jen vodorovně
  function vytlac(p, y, r) {
    let hit = false; const i0 = Math.floor((p.x - r - x0) / B), i1 = Math.floor((p.x + r - x0) / B), j0 = Math.floor((p.z - r - z0) / B), j1 = Math.floor((p.z + r - z0) / B); ++cas;
    for (let j = Math.max(0, j0); j <= Math.min(nz - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(nx - 1, i1); i++) { const c = j * nx + i; for (let k = zac[c], K = zac[c + 1], X = navic[c], A = sez; ; k++) { if (k >= K) { if (!X) break; A = X; K = X.length; k = 0; X = null; } const t = A[k]; if (zn[t] === cas) continue; zn[t] = cas; if (!TF[t] || yL[t] > y + r || yH[t] < y - r || !zije(t)) continue;
      const [cx, cy, cz] = nejbl(t, p.x, y, p.z), dx = p.x - cx, dy = y - cy, dz = p.z - cz, d2 = dx * dx + dy * dy + dz * dz; if (d2 >= r * r) continue; let h = Math.hypot(dx, dz), H = Math.sqrt(r * r - dy * dy); if (h < 1e-4) { const n = F.normala(t), l = Math.hypot(n[0], n[2]); if (l < .2) continue; p.x += n[0] / l * H; p.z += n[2] / l * H; } else { p.x += dx / h * (H - h); p.z += dz / h * (H - h); } hit = true; } }
    okolo(p.x, p.z, s => { if (y < s.y - .5 || y > s.y + s.h) return; const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz) || 1e-4, R = s.r + r; if (d < R) { p.x += dx / d * (R - d); p.z += dz / d * (R - d); hit = true; } }); return hit;
  }
  const vy = [0, 0, 0];
  function nejbl(t, px, py, pz) { const o = t * 9, ax = T[o], ay = T[o + 1], az = T[o + 2], bx = T[o + 3], by = T[o + 4], bz = T[o + 5], cx = T[o + 6], cy = T[o + 7], cz = T[o + 8], S = (x, y, z) => { vy[0] = x; vy[1] = y; vy[2] = z; return vy; }, abx = bx - ax, aby = by - ay, abz = bz - az, acx = cx - ax, acy = cy - ay, acz = cz - az, apx = px - ax, apy = py - ay, apz = pz - az, d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz; if (d1 <= 0 && d2 <= 0) return S(ax, ay, az);
    const bpx = px - bx, bpy = py - by, bpz = pz - bz, d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz; if (d3 >= 0 && d4 <= d3) return S(bx, by, bz); const vc = d1 * d4 - d3 * d2; if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3 || 1); return S(ax + v * abx, ay + v * aby, az + v * abz); }
    const qx = px - cx, qy = py - cy, qz = pz - cz, d5 = abx * qx + aby * qy + abz * qz, d6 = acx * qx + acy * qy + acz * qz; if (d6 >= 0 && d5 <= d6) return S(cx, cy, cz); const vb = d5 * d2 - d1 * d6; if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6 || 1); return S(ax + w * acx, ay + w * acy, az + w * acz); }
    const va = d3 * d6 - d5 * d4; if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) { const w = (d4 - d3) / (d4 - d3 + d5 - d6 || 1); return S(bx + w * (cx - bx), by + w * (cy - by), bz + w * (cz - bz)); } const q = 1 / (va + vb + vc || 1), v = vb * q, w = vc * q; return S(ax + abx * v + acx * w, ay + aby * v + acy * w, az + abz * v + acz * w); }
  const vysky = (v, r) => { const a = KROK + r, b = Math.max(a, v - r - .03), n = Math.max(1, Math.ceil((b - a) / (1.5 * r))); return Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n); };
  F.volno = (x, y, z, r, v) => { for (const h of vysky(v, r)) { const p = { x, z }; if (vytlac(p, y + h, r)) return false; } return true; };
  F.MEZE = { x0: -41, x1: 31, z0: -26, z1: 32 };
  // ---- postava: e = { x, y, z, vy, zem, vyska }, kr je polom, vrací true po dopadu
  F.pohyb = (e, dx, dz, dt, r, G = 14) => {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .1)), H = vysky(e.vyska, r); let naraz = false;
    for (let i = 0; i < n; i++) { const ox = e.x, oz = e.z, p = { x: ox + dx / n, z: oz + dz / n }; for (let k = 0; k < 2; k++) for (const h of H) naraz = vytlac(p, e.y + h, r) || naraz; p.x = Math.max(F.MEZE.x0, Math.min(F.MEZE.x1, p.x)); p.z = Math.max(F.MEZE.z0, Math.min(F.MEZE.z1, p.z));
      const f = F.opora(p.x, p.z, e.y + (e.zem ? KROK : .3)); if (!f) continue; if (f.y > e.y + .03) { if (f.y - e.y > .12 && Math.abs(F.normala(f.t)[1]) < .38) continue; if (F.strop(p.x, p.z, f.y + .5, f.y + e.vyska - .05) < 90) continue; e.y = f.y; if (e.vy < 0) e.vy = 0; } e.x = p.x; e.z = p.z; }
    const f = F.opora(e.x, e.z, e.y + .05); let dopad = 0; if (!f) { e.y += .5; return 0; }
    if (e.zem && e.vy <= 0 && e.y - f.y < .3) { e.y = f.y; e.vy = 0; } else { e.zem = false; e.vy -= G * dt; let y = e.y + e.vy * dt; if (e.vy > 0) { const s = F.strop(e.x, e.z, e.y + e.vyska * .7, y + e.vyska + .08); if (s < 90) { y = e.y; e.vy = 0; } } if (y <= f.y) { dopad = -e.vy; y = f.y; e.vy = 0; e.zem = true; } e.y = y; } e.naraz = naraz; return dopad;
  };
  // ---- síť cest pro myslivce
  const NB = .3; F.NB = NB;
  F.upec = (vyska, start) => { const M = F.MEZE, nI = Math.ceil((M.x1 - M.x0) / NB), nJ = Math.ceil((M.z1 - M.z0) / NB), C = new Array(nI * nJ), uz = [];
    for (let j = 0; j < nJ; j++) for (let i = 0; i < nI; i++) { const x = M.x0 + i * NB, z = M.z0 + j * NB, ys = []; svisle(x, z, -20, 20, (y, t) => { if (Math.abs(F.normala(t)[1]) > .45) ys.push(y); }); ys.sort((a, b) => b - a); const L = C[j * nI + i] = []; let po = 1e9; for (const y of ys) { if (po - y < .3) continue; po = y; if (F.volno(x, y, z, .21, vyska) && F.strop(x, z, y + .5, y + vyska) > 90) { L.push(uz.length); uz.push([i, j, Math.round(y * 100)]); } } }
    // jen to, kam se dá dojít od začátku
    const S = F.sousede(uz, nI, nJ), D = F.pole(S, F.uzel(uz, start.x, start.y, start.z)), mapa = new Int32Array(uz.length).fill(-1), V2 = []; uz.forEach((u, i) => { if (D[i] < 65535) { mapa[i] = V2.length; V2.push(u); } }); return { nI, nJ, u: V2 }; };
  F.sousede = (uz, nI, nJ) => { const C = new Map(), S = new Int32Array(uz.length * 8).fill(-1); uz.forEach((u, i) => { const k = u[1] * nI + u[0]; if (!C.has(k)) C.set(k, []); C.get(k).push(i); }); const na = (i, j, y) => { let n = -1, m = 42; for (const k of C.get(j * nI + i) || []) { const d = Math.abs(uz[k][2] - y); if (d < m) { m = d; n = k; } } return n; };
    uz.forEach((u, n) => { const [i, j, y] = u, a = na(i + 1, j, y), b = na(i - 1, j, y), c = na(i, j + 1, y), d = na(i, j - 1, y); S.set([a, b, c, d], n * 8); if (a >= 0 && c >= 0) S[n * 8 + 4] = na(i + 1, j + 1, y); if (a >= 0 && d >= 0) S[n * 8 + 5] = na(i + 1, j - 1, y); if (b >= 0 && c >= 0) S[n * 8 + 6] = na(i - 1, j + 1, y); if (b >= 0 && d >= 0) S[n * 8 + 7] = na(i - 1, j - 1, y); }); return S; };
  F.uzel = (uz, x, y, z) => { const M = F.MEZE; let n = -1, m = 1e9; for (let i = 0; i < uz.length; i++) { const u = uz[i], d = (M.x0 + u[0] * NB - x) ** 2 + (M.z0 + u[1] * NB - z) ** 2 + 6 * (u[2] / 100 - y) ** 2; if (d < m) { m = d; n = i; } } return n; };
  // vzdálenost od cíle v desetinách kroku (úhlopříčka 14)
  F.pole = (S, od, D, cena) => { const n = S.length / 8; D = D || new Uint16Array(n); D.fill(65535); if (od < 0) return D; const Q = Array.from({ length: 64 }, () => []); D[od] = 0; Q[0].push(od); let zb = 1; for (let d = 0; zb > 0; d++) { const q = Q[d & 63]; while (q.length) { const a = q.pop(); zb--; if (D[a] !== d) continue; for (let k = 0; k < 8; k++) { const b = S[a * 8 + k]; if (b < 0) continue; const e = d + (k < 4 ? 10 : 14) + (cena ? cena[b] : 0); if (e < D[b]) { D[b] = e; Q[e & 63].push(b); zb++; } } } } return D; };
})(typeof window === 'undefined' ? globalThis : window);
