// Úkoly v leči (donést zásoby k lednici, ubránit garáž) a lékárničky na zdech.
// Úkol řídí hostitel a každé čtvrt vteřiny pošle jeho stav, ostatní ho jen kreslí. Lékárničky má každý hráč svoje.
(g => { 'use strict';
  const T = THREE, U = g.UKOLY = {}, nah = (a = 1, b = 0) => b + Math.random() * (a - b), dal = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), $ = q => document.getElementById(q);
  const CAS = { zas: 80, gar: 60 }, GAR = [4.6, .1, -2]; let H, X, h, u = null, bedna = null, klid = -9, tik = 0, uzelG = -2, body_ = null, kl = 0;
  // místa: bod na zdi a směr od zdi do místnosti
  const LEK = [[-9.04, 1.43, -4.3, 1, 0], [-3.2, 1.41, -4.83, 0, 1], [4, 1.41, 1.18, 0, -1], [7.15, 1.41, 8, 0, -1]], lek = [], CEKA = 60;
  U.pripoj = (H_, X_) => { H = H_; X = X_; h = H.h;
    const D = [['b', 0, .16, 0, .52, .3, .36, 'd#a9793f'], ['b', 0, .16, 0, .54, .05, .38, 'd#7d5528'], ['b', 0, .3, 0, .54, .03, .38, 'd#7d5528'], ['c', -.14, .36, .04, .045, .045, .22, '#2f6b35', Math.PI / 2], ['c', -.14, .5, .04, .018, .018, .08, '#2f6b35', Math.PI / 2], ['c', -.03, .36, -.08, .045, .045, .22, '#6b3a1a', Math.PI / 2], ['c', -.03, .5, -.08, .018, .018, .08, '#6b3a1a', Math.PI / 2], ['k', .12, .36, 0, .13, .075, .08, '#c98b45'], ['k', .13, .35, .12, .05, .05, .05, '#b3261e'], ['k', .05, .35, .12, .05, .05, .05, '#d9a43a'], ['c', .16, .34, -.11, .03, .03, .2, '#8f3b22']];
    bedna = new T.Mesh(SLEP(D), X.mat); bedna.visible = false; H.S.sc.add(bedna);
    const deska = SLEP([['b', 0, 0, .012, .36, .3, .024, '#e9ebe6']]), brasna = SLEP([['b', 0, 0, .07, .3, .23, .09, '#1f7a43'], ['b', 0, 0, .117, .15, .046, .006, '#f4f6f1'], ['b', 0, 0, .117, .046, .15, .006, '#f4f6f1'], ['b', 0, .13, .07, .1, .03, .03, '#145a30']]);
    for (const [x, y, z, nx, nz] of LEK) { const G = new T.Group(), b = new T.Mesh(brasna, X.mat); G.add(new T.Mesh(deska, X.mat), b); G.position.set(x, y, z); G.rotation.y = Math.atan2(nx, nz); H.S.sc.add(G); lek.push({ x, y, z, nx, nz, G, b, od: -9, t: 0, zed: true }); } };
  const jde = () => !H.ar?.jede, vSiti = () => H.SIT.on, vGarazi = b => H.S.kde(b.x, b.y + .5, b.z)[0] === 'Garáž';
  U.vymaz = () => { u = null; klid = -9; if (bedna) bedna.visible = false; for (const l of lek) { l.od = -9; l.zed = true; l.G.visible = true; } };
  U.bezi = () => !!u || X.cas() < klid; U.stav = () => u; U.lek = lek;
  U.text = () => !u ? '' : (u.typ === 'zas' ? ' · Zásoby ' : ` · Garáž ${Math.max(0, Math.ceil(u.v))} % `) + `${Math.max(0, Math.ceil(u.t)) / 60 | 0}:${String(Math.max(0, Math.ceil(u.t)) % 60).padStart(2, '0')}`;
  U.tiha = () => u && u.typ === 'zas' && u.kdo === 'ja' ? .82 : 1;

  // ---- hostitel: od druhé leče střídavě zásoby a garáž; vrací, co se má připsat k ohlášení leče
  const mistoL = () => { const v = X.lednice(), q = v && v.b; return q ? { x: (q[0] + q[3]) / 2, y: q[1], z: (q[2] + q[5]) / 2 } : null; };
  function misto() { const L = mistoL(); if (!L) return null; const k = H.najdiUzel(L.x, L.y + .15, L.z); if (k < 0) return null; const P = H.F.pole(H.S.sousede, k), lide = [h, ...H.SIT.hraci.values()], o = g.OKOLI, voda = (x, y, z) => { if (!o?.osa?.length || x < o.osa[0].x || x > o.osa[o.osa.length - 1].x) return false; const v = o.na(x); return Math.abs(z - v.z) < v.w + .4 && y < v.y + .5; };
    for (let i = 0; i < 700; i++) { const n = nah(X.uzlu()) | 0, d = P[n]; if (d < 600 || d > 1050) continue; const x = X.UX(n, 0), y = X.UX(n, 1), z = X.UX(n, 2); if (y < -3.2 || y > 3 || H.S.kde(x, y + .5, z)[0] !== 'Venku' || H.F.strop(x, z, y + 1, y + 30) < 90 || voda(x, y, z) || lide.some(p => Math.hypot(p.x - x, p.z - z) < 9)) continue; const f = H.F.podlaha(x, z, y + .5); if (f && H.S.jeTeren(f.t) && Math.abs(f.y - y) < .5 && H.F.volno(x, f.y, z, .4, 1.7)) return { x, y: f.y, z }; } return null; }
  U.nova = lec => { u = null; if (X.hra() !== 'lec' || lec < 2 || !jde() || vSiti() && H.N.rez === 'proti' || !H.N.mys) return ''; const m = lec % 2 ? null : misto(); u = { typ: m ? 'zas' : 'gar', x: 0, y: 0, z: 0, ...m, kdo: null, v: 100, pos: 12, posil: 0 }; u.t = CAS[u.typ]; tik = 0; return u.typ === 'zas' ? '. Dones zásoby ze dvora k lednici' : '. Ubraň garáž, dokud neuteče čas'; };
  // kam má jít myslivec při obraně garáže: [uzel cesty, vzdálenost]
  U.cil = b => { if (!u || u.typ !== 'gar' || b.pes) return null; if (uzelG === -2) uzelG = H.najdiUzel(...GAR); return uzelG < 0 ? null : [uzelG, vGarazi(b) && Math.hypot(b.x - GAR[0], b.z - GAR[2]) < 3.2 ? 0 : 99]; };
  function ridi(dt) { const c = X.cas(); u.t -= dt;
    if ((u.pos -= dt) < 0) { u.pos = 10; if (u.t > 12 && u.posil < 5 && H.boti.filter(b => !b.pes && b.zdr > 0).length + X.vlna().length < Math.ceil(H.N.mys / 2)) { u.posil++; X.vlna().push('mys'); } }
    if (u.typ === 'zas') { const L = mistoL(), lide = [['ja', h, h.zdr > 0], ...[...H.SIT.hraci].map(([id, p]) => [id, p, !p.lezi])];
      if (u.kdo !== null) { const q = lide.find(l => l[0] === u.kdo); if (!q || !q[2]) { u.kdo = null; const f = H.F.podlaha(u.x, u.z, u.y + 1.2); if (f) u.y = f.y; } else { Object.assign(u, { x: q[1].x, y: q[1].y, z: q[1].z }); if (L && dal(u, L) < 2.1 && Math.abs(u.y - L.y) < 1.6) return hotovo(true); } }
      else for (const [id, p, ziv] of lide) if (ziv && dal(p, u) < 1.2 && Math.abs(p.y - u.y) < 1.5) { u.kdo = id; tik = 0; if (id === 'ja') vzato(); break; }
      if (u.t <= 0) return hotovo(false); }
    else { let n = 0; for (const b of H.boti) if (!b.pes && b.zdr > 0 && vGarazi(b)) n++; const v0 = Math.ceil(u.v / 25); u.v -= Math.min(n, 3) * dt * [.9, 1.3, 1.8][H.N.obt]; if (n && !u.hlas) { u.hlas = 1; H.hlas('Jsou v garáži', 'Vyžeň je, než ji vyberou'); } else if (n && Math.ceil(u.v / 25) < v0 && u.v > 0) H.text(`Garáž drží na ${Math.ceil(u.v)} %`); if (u.v <= 0) return hotovo(false); if (u.t <= 0) return hotovo(true); }
    if (vSiti() && (tik -= dt) < 0) { tik = .25; const z2 = v => Math.round(v * 100) / 100; H.SIT.posli('uk', [u.typ, z2(u.t), z2(u.x), z2(u.y), z2(u.z), u.kdo === 'ja' ? H.SIT.muj() : u.kdo || '', z2(u.v)]); } }
  const vzato = () => { X.zvuk('zasD'); H.text('Máš zásoby, odnes je k lednici v obýváku', 'ul'); };
  function hotovo(ok) { const t = u.typ; if (vSiti()) H.SIT.posli('ukH', [t, ok ? 1 : 0]); U.konec(t, ok); }
  U.konec = (t, ok) => { u = null; klid = X.cas() + 2.6; bedna.visible = false; if (ok) { X.odmen(t); for (const l of lek) l.od = -9; X.zvuk('jidlo'); H.hlas(t === 'zas' ? 'Zásoby jsou doma' : 'Garáž je ubráněná', '+250 bodů, +2 dělobuchy, lékárničky doplněné'); } else H.hlas(t === 'zas' ? 'Zásoby se nestihly' : 'Vybrali ti garáž', 'Příště to vyjde'); H.hud(); };
  // zpráva od hostitele
  U.prijmi = d => { if (d[0] !== 'zas' && d[0] !== 'gar') return; const c = v => Number.isFinite(+v) ? +v : 0, k = !d[5] ? null : d[5] === H.SIT.muj() ? 'ja' : String(d[5]); if (k === 'ja' && (!u || u.kdo !== 'ja')) vzato(); u = { typ: d[0], t: c(d[1]), x: c(d[2]), y: c(d[3]), z: c(d[4]), kdo: k, v: c(d[6]) }; };

  // ---- lékárničky: stačí dojít ke zdi, kde visí, za minutu je tam nová
  function lekarnicky(c) { const l = lek[kl = (kl + 1) % lek.length]; if (c > l.t) { l.t = c + .5; const q = H.F.paprsek(l.x + l.nx * .3, l.y, l.z + l.nz * .3, -l.nx, 0, -l.nz, .45); if (l.zed !== !!q) { l.zed = !!q; l.G.visible = l.zed; } }   // zeď je pryč, lékárnička taky
    for (const l of lek) { const je = c > l.od; if (l.b.visible !== je) l.b.visible = je; if (!je || !l.zed || h.zdr <= 0 || h.zdr > 99.4 || Math.abs(h.y + 1.4 - l.y) > 1.1) continue; const x = l.x + l.nx * .12 - h.x, z = l.z + l.nz * .12 - h.z, v = Math.hypot(x, z); if (v > 1.15 || H.F.paprsek(h.x, h.y + 1.4, h.z, x / (v || 1), 0, z / (v || 1), Math.max(.05, v - .15), true)) continue; l.od = c + CEKA; h.zdr = Math.min(100, h.zdr + 50); X.zvuk('latka'); H.text('Lékárnička: život +50', 'ul'); H.hud(); } }

  U.krok = dt => { if (!jde()) return; if (u) { if (H.SIT.klient) u.t = Math.max(0, u.t - dt); else ridi(dt); const s = u ? Math.ceil(u.t) + '|' + Math.ceil(u.v) : ''; if (s !== body_) { body_ = s; H.hud(); } } lekarnicky(X.cas()); };

  // ---- ukazatele v obraze: kam jít, na kraji obrazu, když je to mimo pohled
  const V = new T.Vector3(); function znacka(id, x, y, z, t, kam) { const e = $(id), l = Math.hypot(x - h.x, z - h.z), W = innerWidth, Q = innerHeight; V.set(x, y, z).applyMatrix4(kam.matrixWorldInverse); let X_, Y_; const vz = V.z < -.2, px = V.x; if (vz) { V.applyMatrix4(kam.projectionMatrix); X_ = (V.x * .5 + .5) * W; Y_ = (.5 - V.y * .5) * Q; } else { X_ = px > 0 ? W : 0; Y_ = Q * .5; } const kr = H.dotyk ? Math.min(140, W * .3) : 46; X_ = Math.max(kr, Math.min(W - kr, X_)); Y_ = Math.max(Q * .2, Math.min(Q * (H.dotyk ? .5 : .7), Y_)); const s = `${t} ${Math.round(l)} m`; if (e._s !== s) e.textContent = e._s = s; e.style.transform = `translate(-50%,-100%) translate(${X_.toFixed(0)}px,${Y_.toFixed(0)}px)`; e.style.opacity = Math.hypot(X_ - W / 2, Y_ - Q / 2) < 70 ? .35 : .95; if (e.hidden) e.hidden = false; }
  const schovej = id => { const e = $(id); if (e && !e.hidden) e.hidden = true; };
  U.kresli = kam => { if (!jde()) { schovej('cil'); schovej('cilL'); return; } let c = null;
    if (u && u.typ === 'zas') { if (u.kdo === 'ja') { bedna.visible = false; const L = mistoL(); if (L) c = [L.x, L.y + 1.5, L.z, 'Lednice']; } else { const p = u.kdo && H.SIT.hraci.get(u.kdo); bedna.visible = true; if (p) { bedna.position.set(p.x - Math.sin(p.a) * .42, p.y + .85, p.z - Math.cos(p.a) * .42); bedna.rotation.y = p.a; } else bedna.position.set(u.x, u.y, u.z); c = [bedna.position.x, bedna.position.y + 1, bedna.position.z, p ? 'Nese zásoby' : 'Zásoby']; } } else { bedna.visible = false; if (u && !vGarazi(h)) c = [GAR[0], 1.6, GAR[2], 'Garáž']; }
    if (c && h.zdr > 0) znacka('cil', ...c, kam); else schovej('cil');
    let n = null, m = 45; if (h.zdr > 0 && h.zdr < 45) for (const l of lek) if (l.zed && X.cas() > l.od) { const d = Math.hypot(l.x - h.x, l.z - h.z) + Math.abs(l.y - 1.4 - h.y) * 3; if (d < m) { m = d; n = l; } } if (n) znacka('cilL', n.x, n.y + .3, n.z, 'Lékárnička', kam); else schovej('cilL'); };
})(typeof window === 'undefined' ? globalThis : window);
