// Režim na místě: místo nakresleného světa obraz z foťáku, hra usazená na skutečný dům podle rohů betonu.
// Usazení (míření na rohy, kotvy, výpočet) je převzaté z promítání modelu přes foťák.
(function (g) {
  'use strict';
  const T = g.THREE, $ = i => document.getElementById(i), H = g.HRA, { usadPaprsky, PLAN } = g.USAD, BODY = PLAN.body, KBOD = Object.fromEntries(BODY.map((b, i) => [b.k, i])), naScenu = b => [b[0], b[2], -b[1]];
  const M = H.ar = { jede: false }, koren = new T.Matrix4(), inv = new T.Matrix4(), M1 = new T.Matrix4(), M2 = new T.Matrix4(), v1 = new T.Vector3(), v2 = new T.Vector3(), oko = new T.Vector3(), smer = new T.Vector3(), okoH = new T.Vector3(), smerH = new T.Vector3(), Pm = new T.Matrix4();
  let ses = null, prostor, usazeno = false, krok = '', venku = false, rychle = null, ktery = 0, paprsky = [], vysl = null, kotvy = [], kotvyNove = false, sber = null, ztrata = 0, minule = 0, doladit = false, hlaskaC = 0, scena, kamX, uzel, zakryt, obrys, hity = [], hitS = null, zadano = false;
  // co ve skutečnosti stojí: jen tohle zakrývá myslivce a zastaví střelu
  const STOJI = /^(beton|krov|zaklop|sindel|membrana|cihla_svetla|dum|strecha_cervena|kamen)$/;
  // ---- umí to telefon?
  async function zjisti() {
    const b = $('naMisto'); if (!navigator.xr || g.top !== g || !H.dotyk && !g.HRA_TEST) return; let umi = false; try { umi = await navigator.xr.isSessionSupported('immersive-ar'); } catch { } b.hidden = !umi;
  }
  const potiz = t => { $('naMistoT').textContent = t; $('naMistoT').hidden = !t; };
  const ulozene = () => { try { const q = JSON.parse(localStorage.getItem('reka-ar-usazeni')); return Array.isArray(q?.body) && q.body.length >= 2 && q.body.every(z => KBOD[z.k] !== undefined && z.m?.length === 3 && z.m.every((x, i) => Number.isFinite(x) && Math.abs(x - naScenu(BODY[KBOD[z.k]].b)[i]) < .4)) ? q.body : null; } catch { return null; } };
  async function spust() {
    const S = H.S, rend = H.rend; $('naMisto').disabled = true; potiz(''); H.zvukStart();
    try {
      if (H.SIT.on) throw Object.assign(new Error('síť'), { name: 'Sit' });
      ses = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['dom-overlay'], optionalFeatures: ['anchors', 'hit-test'], domOverlay: { root: document.body } });
      ses.addEventListener('end', skoncilo); pripravScenu(); document.documentElement.classList.add('namiste'); rend.xr.enabled = true; rend.xr.setReferenceSpaceType('local'); await rend.xr.setSession(ses); if (!ses) return; prostor = rend.xr.getReferenceSpace(); prostor.addEventListener('reset', () => { if (ses) { znovu(); vzkaz('Telefon začal počítat polohu znovu', 'Usaď hru od začátku.'); } });
      M.jede = true; ztrata = 0; minule = 0; hitS = null; zadano = false; rychle = ulozene(); venku = false; znovu(); rend.setAnimationLoop(snimek);
    } catch (e) { const t = { Sit: 'Režim na místě je jen pro jednoho. Nejdřív odejdi ze hry s ostatními.', NotAllowedError: 'Chrome nedostal povolení k foťáku. Zkus to znovu a povol foťák i rozšířenou realitu.' }[e.name] || 'Rozšířená realita se nespustila. Nainstaluj nebo aktualizuj Služby Google Play pro AR a Chrome a zkus to znovu.'; try { await ses?.end(); } catch { } if (ses) skoncilo(); potiz(t); if (e.name !== 'Sit') console.warn('misto', e.name, e.message); }
    $('naMisto').disabled = false;
  }
  function skoncilo() {
    if (!ses) return; ses = null; H.rend.setAnimationLoop(null); H.rend.xr.enabled = false; M.jede = false; zrusKotvy(); vratSvet(); document.documentElement.classList.remove('namiste', 'ztraceno'); H.S.obnov(); H.ukaz('uvod'); setTimeout(() => H.nastavObraz(), 60);
  }
  M.konec = () => { M.jede = false; const s = ses; if (s) s.end().catch(() => skoncilo()); };
  // ---- svět: kreslené věci se schovají, skutečné jen zakrývají, neexistující nic nezastaví
  let schovane = [], puvodni = null;
  // hrany betonu jako tyčky, tenká čára by na displeji mobilu venku nebyla vidět; tmavý okraj je drží čitelné i na světlém betonu
  const hran = c => new T.MeshBasicMaterial({ color: c, toneMapped: false, fog: false });
  function cary(p) { const n = p.count / 2, a = new T.Vector3(), b = new T.Vector3(), m = new T.Matrix4(), q = new T.Quaternion(), X = new T.Vector3(1, 0, 0), k = new T.Vector3(); for (const [barva, w] of [[0xff7a00, .022], [0x1a0d00, .036]]) { const t = hran(barva); if (w > .03) t.side = T.BackSide; const I = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), t, n); for (let i = 0; i < n; i++) { a.fromBufferAttribute(p, i * 2); b.fromBufferAttribute(p, i * 2 + 1); const d = b.clone().sub(a), l = d.length(); q.setFromUnitVectors(X, d.normalize()); m.compose(a.add(b).multiplyScalar(.5), q, k.set(l + w, w, w)); I.setMatrixAt(i, m); } I.frustumCulled = false; obrys.add(I); } }
  function pripravScenu() {
    const S = H.S, F = H.F; scena = H.sc;
    if (!uzel) { uzel = new T.Group(); uzel.matrixAutoUpdate = false; kamX = new T.PerspectiveCamera(60, 1, .05, 120); kamX.matrixAutoUpdate = false; uzel.add(kamX);
      zakryt = new T.Group(); const zM = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 4 }); obrys = new T.Group(); 
      for (let i = 0; i < S.stale0; i++) { const q = S.stale[i]; if (!q.teren && !STOJI.test(q.lat)) continue; const G = new T.BufferGeometry(); G.setAttribute('position', q.m.geometry.attributes.position); G.setIndex(new T.BufferAttribute(q.m.userData.I0.slice(q.od * 3, (q.od + q.n) * 3), 1)); const m = new T.Mesh(G, zM); m.renderOrder = -10; m.frustumCulled = false; m.matrixAutoUpdate = false; zakryt.add(m); m.userData.beton = q.lat === 'beton'; if (q.lat === 'beton') { const hr = new T.EdgesGeometry(G, 25), B = new T.Box3().setFromBufferAttribute(hr.attributes.position); if (B.max.x < .1 && B.max.y > 2) cary(hr.attributes.position); } }
      BODY.forEach(b => { const k = new T.Mesh(new T.SphereGeometry(.045, 10, 8), hran(0x5dff4a)); k.position.set(...naScenu(b.b)); obrys.add(k); });
      zakryt.bile = obrys.bile = 1; }
    H.zaZdi.odkryj(); scena.add(zakryt, obrys); for (const o of scena.children) if (!o.bile) o.traverse(q => { schovane.push([q, q.layers.mask]); q.layers.mask = 0; });
    puvodni = { vyrez: S.vyrez, kac: S.kac, kde: S.kde, dv: S.nejblizsiDvere, vyb: g.VYB.krok, stoji: F.stromy.map(s => s.stoji) }; S.vyrez = () => 0; S.kac = () => { }; S.kde = () => ['Venku', .72, 0]; S.nejblizsiDvere = () => null; g.VYB.krok = () => { }; g.VYB.ticho();
  }
  function vratSvet() { if (!puvodni) return; const S = H.S, F = H.F; for (const [q, m] of schovane) q.layers.mask = m; schovane = []; scena.remove(zakryt, obrys); S.vyrez = puvodni.vyrez; S.kac = puvodni.kac; S.kde = puvodni.kde; S.nejblizsiDvere = puvodni.dv; g.VYB.krok = puvodni.vyb; F.stromy.forEach((s, i) => { s.stoji = puvodni.stoji[i]; }); puvodni = null; }
  // po S.obnov: pryč s vybavením, stromy a stěnami, které na místě nejsou; podlahy zůstanou, aby po čem chodit
  M.svet = () => { const S = H.S, F = H.F; for (const v of S.veci) { F.mrtva[v.i] = 1; v.z = 0; } for (const s of F.stromy) s.stoji = false; for (let i = 0; i < S.stale0; i++) { const q = S.stale[i]; if (q.teren || STOJI.test(q.lat)) continue; const f = q.m.userData.f0 + q.od; for (let t = f; t < f + q.n; t++) if (Math.abs(F.normala(t)[1]) < .5) F.zabij(t); } };
  // ---- usazení
  const matice = z => new T.Matrix4().makeRotationY(z.a).setPosition(...z.t);
  function usadKotvy(L) { const n = L.length, s = L.reduce((a, q) => [a[0] + q.m.x / n, a[1] + q.m.z / n, a[2] + q.w.x / n, a[3] + q.w.z / n, a[4] + (q.w.y - q.m.y) / n], [0, 0, 0, 0, 0]); let S = 0, C = 0; for (const q of L) { const x = q.m.x - s[0], z = q.m.z - s[1], X = q.w.x - s[2], Z = q.w.z - s[3]; S += z * X - x * Z; C += x * X + z * Z; } const a = Math.atan2(S, C), c = Math.cos(a), d = Math.sin(a); return new T.Matrix4().makeRotationY(a).setPosition(s[2] - c * s[0] - d * s[1], s[4], s[3] + d * s[0] - c * s[1]); }
  function nastav(m, spaprsky) { if (spaprsky && usazeno) { const Z = m.clone().multiply(M1.copy(koren).invert()); for (const q of paprsky) { v1.set(...q.o).applyMatrix4(Z); q.o = v1.toArray(); v1.set(...q.d).transformDirection(Z); q.d = v1.toArray(); } } koren.copy(m); inv.copy(m).invert(); usazeno = true; }
  function zrusKotvy() { for (const q of kotvy) try { q.k?.delete?.(); } catch { } kotvy = []; }
  function noveKotvy(frame) { kotvyNove = false; zrusKotvy(); for (const k of ['1d', '2d', '3d', '4d']) { const m = new T.Vector3(...naScenu(BODY[KBOD[k]].b)), w = m.clone().applyMatrix4(koren), q = { m, w }; kotvy.push(q); try { frame.createAnchor?.(new XRRigidTransform({ x: w.x, y: w.y, z: w.z }), prostor)?.then(a => { if (kotvy.includes(q)) q.k = a; else a.delete?.(); }, () => { }); } catch { } } }
  function krokKotev(frame) { let hnul = false; for (const q of kotvy) { if (!q.k || frame.trackedAnchors && !frame.trackedAnchors.has(q.k)) continue; let p = null; try { p = frame.getPose(q.k.anchorSpace, prostor)?.transform.position; } catch { } if (!p) continue; v1.set(p.x, p.y, p.z); if (v1.distanceTo(q.w) > .002) { q.w.lerp(v1, .2); hnul = true; } } if (hnul && !sber) nastav(usadKotvy(kotvy), true); }
  const minBodu = () => rychle ? 2 : 3, hotove = () => new Set(paprsky.map(q => KBOD[q.k])), zaklad = b => rychle?.find(q => q.k === b.k)?.m || naScenu(b.b);
  const poradi = () => { if (venku) return PLAN.prvniV.map(k => KBOD[k]); if (!rychle) return PLAN.prvni.map(k => KBOD[k]); const L = ['2h', '3d', '4h', '1d', '2d', '3h', '1h', '4d', 'Rlh'].filter(k => rychle.some(q => q.k === k)), i = L.findIndex(k => k.at(-1) !== L[0]?.at(-1)); if (i > 1) L.splice(1, 0, ...L.splice(i, 1)); return [...new Set([...L, ...rychle.map(q => q.k)])].map(k => KBOD[k]); };
  function dalsi() { const hot = hotove(); ktery = poradi().find(i => !hot.has(i)) ?? BODY.findIndex((b, i) => !!b.venku === venku && !hot.has(i)); if (ktery < 0) ktery = poradi()[0]; }
  function znovu() { zrusKotvy(); paprsky = []; vysl = null; usazeno = doladit = false; sber = null; hity = []; krok = 'body'; dalsi(); H.ukaz('misto'); panel(); }
  function spocti() {
    vysl = null; usazeno = false; zrusKotvy(); if (paprsky.length < minBodu()) return; const u = hity.slice().sort((a, b) => a - b), P = { oko: paprsky.reduce((a, q) => a + q.o[1], 0) / paprsky.length }; if (!venku && u.length > 40) { const p = u[Math.floor(u.length * .15)]; if (u[Math.floor(u.length * .5)] - p < .05) P.podlaha = p; }
    const z = usadPaprsky(paprsky.map(q => ({ ...q, m: zaklad(BODY[KBOD[q.k]]) })), P); if (z.nejiste || z.presnost > .25 && z.spatny < 0) return; nastav(matice(z), false); vysl = z; kotvyNove = true;
  }
  function konecSberu() {
    const L = sber; sber = null; $('mK').className = ''; const n = L.P.length, o = new T.Vector3(), d = new T.Vector3(); for (const q of L.P) { o.addScaledVector(q.o, 1 / n); d.add(q.d); } d.normalize(); if (n < 5 || Math.max(...L.P.map(q => q.d.angleTo(d))) > .012 || Math.max(...L.P.map(q => q.o.distanceTo(o))) > .03) return vzkaz('Ruka se pohnula', 'Zkus to ještě jednou a po stisknutí chvilku nehýbej.');
    navigator.vibrate?.(40); const b = BODY[ktery], st = paprsky.findIndex(q => q.k === b.k); if (st >= 0) paprsky.splice(st, 1); const bylo = !!vysl; paprsky.push({ k: b.k, o: o.toArray(), d: d.toArray() }); spocti(); if (vysl) krok = 'over'; else dalsi(); if (!vysl && bylo) vzkaz('Body k sobě nesedí', 'Smaž poslední a zkus to znovu.'); else panel();
  }
  // ---- panel usazení
  const rekni = (b, t) => { const e = document.createElement('b'); e.textContent = b; $('mR').replaceChildren(e, t || ''); }, vzkaz = (b, t) => { clearTimeout(hlaskaC); panel(); rekni(b, t); hlaskaC = setTimeout(panel, 4500); };
  const tl = (t, f, c) => { const b = document.createElement('button'); b.textContent = t; if (c) b.className = c; b.addEventListener('click', f); return b; };
  function planek() {
    const NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), add = (t, a, x) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (x) e.textContent = x; s.append(e); return e; }, hot = hotove(), bylo = new Set(); s.setAttribute('viewBox', '-16.6 -5.4 10.6 9.2'); s.setAttribute('role', 'img'); s.setAttribute('aria-label', 'Půdorys s čísly rohů'); for (const p of PLAN.stav) add('polygon', { points: p.map(([x, y]) => x + ',' + -y).join(' '), fill: '#b9b2a6' });
    const PO = { 1: [.55, .85], 2: [1, -.2], 3: [-.1, 1], 4: [.7, .75], 5: [-.35, 1], 6: [.75, .55], 7: [-.5, -.75], 8: [0, -.95], 9: [.6, -.7], 10: [.6, -.7], R: [.45, -.95] };
    BODY.forEach(b => { if (!!b.venku !== venku || bylo.has(b.n)) return; bylo.add(b.n); const ss = BODY.map((q, j) => q.n === b.n && !!q.venku === venku ? j : -1).filter(j => j >= 0), [x0, y0] = b.b, x = x0 + PO[b.n][0], y = y0 + PO[b.n][1], h = ss.filter(j => hot.has(j)).length; add('line', { x1: x0, y1: -y0, x2: x, y2: -y, stroke: '#ff9a3c', 'stroke-width': .09 }); const c = add('circle', { cx: x, cy: -y, r: .6, fill: ss.includes(ktery) ? '#ffe14a' : h ? '#6fd08c' : '#ff9a3c' }), t = add('text', { x, y: -y + .23, 'font-size': .66, 'font-weight': 700, 'text-anchor': 'middle', fill: '#23201c' }, b.n); for (const e of [c, t]) e.addEventListener('click', () => { ktery = ss[(ss.indexOf(ktery) + 1) % ss.length]; krok = 'body'; panel(); }); }); return s;
  }
  // ruční doladění: držením tlačítka se hra posouvá po centimetru vůči směru pohledu
  function hni(m) { nastav(m.clone().multiply(koren), true); for (const k of kotvy) k.m.copy(k.w).applyMatrix4(inv); }
  function pos(x, y, z) { const p = new T.Vector3(smer.x, 0, smer.z).normalize(), q = new T.Vector3(-p.z, 0, p.x), d = p.multiplyScalar(-z * .01).addScaledVector(q, x * .01); hni(new T.Matrix4().makeTranslation(d.x, y * .01, d.z)); }
  function otoc(o) { const c = new T.Matrix4().makeTranslation(oko.x, 0, oko.z), i = c.clone().invert(); hni(c.multiply(new T.Matrix4().makeRotationY(o * .2 * Math.PI / 180)).multiply(i)); }
  function pad() { const e = document.createElement('div'); e.id = 'mD'; for (const [t, f] of [['Doleva', () => pos(-1, 0, 0)], ['Doprava', () => pos(1, 0, 0)], ['Nahoru', () => pos(0, 1, 0)], ['Dolů', () => pos(0, -1, 0)], ['Ode mě', () => pos(0, 0, -1)], ['Ke mně', () => pos(0, 0, 1)], ['Otočit vlevo', () => otoc(1)], ['Otočit vpravo', () => otoc(-1)]]) { const b = document.createElement('button'); b.textContent = t; let h; const stop = () => { clearTimeout(h); clearInterval(h); }; b.addEventListener('pointerdown', () => { f(); stop(); h = setTimeout(() => { h = setInterval(() => { if (!b.isConnected || !usazeno) return stop(); f(); }, 90); }, 400); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, stop); e.append(b); } return e; }
  function panel() {
    clearTimeout(hlaskaC); if (H.stavTed() !== 'misto') return; const b = BODY[ktery], n = paprsky.length, P = []; $('mK').hidden = krok !== 'body'; $('mP').hidden = krok !== 'body'; obrys.visible = usazeno; for (const m of zakryt.children) m.visible = m.userData.beton; // při usazování nesmí čáry schovat terén ani zeď domu
   
    if (krok === 'over') { P.push(tl('Sedí, hrát', hraj, 'hlavni'), tl('Přidat roh', () => { krok = 'body'; dalsi(); panel(); }), tl('Doladit rukou', () => { doladit = !doladit; panel(); }), tl('Znovu usadit', znovu), tl('Konec', M.konec)); if (doladit) P.splice(0, 9, pad(), tl('Hotovo', () => { doladit = false; panel(); }, 'hlavni')); rekni('Leží oranžové čáry na betonu?', vysl?.spatny >= 0 ? `Roh ${BODY[KBOD[paprsky[vysl.spatny].k]].n} nejspíš nesedí, usaď radši znovu.` : 'Když jsou kousek vedle, dolaď je rukou nebo přidej roh. Koukej i pod nohy.'); }
    else {
      P.push(tl('Označit roh', () => { if (!sber) { sber = { P: [], od: performance.now() }; $('mK').className = 'drz'; } }, 'hlavni')); if (n) P.push(tl('Smazat poslední', () => { paprsky.pop(); spocti(); dalsi(); panel(); })); else { if (rychle) P.push(tl('Bez uloženého usazení', () => { rychle = null; znovu(); })); P.push(tl(venku ? 'Jsem uvnitř' : 'Jsem venku', () => { venku = !venku; dalsi(); panel(); })); }
      if (vysl) P.push(tl('Zpět k čarám', () => { krok = 'over'; panel(); })); P.push(tl('Konec', M.konec)); $('mP').replaceChildren(planek()); rekni(`${b.n}: ${b.j}`, `Namiř křížek na skutečný roh: ${b.p}. ` + (n >= minBodu() ? 'Přidej ještě jeden.' : n ? `Hotovo ${n} z ${minBodu()}. Zůstaň stát a jen se otáčej.` : rychle ? 'Usazení z promítání modelu znám, stačí dva rohy.' : 'Postav se doprostřed a jen se otáčej.'));
    }
    $('mT').replaceChildren(...P);
  }
  function hraj() { obrys.visible = false; for (const m of zakryt.children) m.visible = true; M.hrac(1); H.zacni(); }
  // ---- hráč = telefon
  M.hrac = dt => {
    const h = H.h, F = H.F, x = okoH.x, z = okoH.z; if (dt > 0 && dt < .5) { const k = Math.min(1, dt * 6); h.vx += ((x - h.x) / dt - h.vx) * k; h.vz += ((z - h.z) / dt - h.vz) * k; } h.x = x; h.z = z; const f = F.opora(x, z, okoH.y - .35); let y = f ? f.y : okoH.y - 1.6; if (okoH.y - y > 2.3) y = okoH.y - 1.6; h.y = y; h.oko = Math.max(.35, okoH.y - y); h.vyska = h.oko + .14; h.dup = h.oko < 1.15; h.zem = true; h.vy = 0; h.sta = 100; h.udych = false; h.beh = false; h.kx = h.kz = 0; h.yaw = Math.atan2(-smerH.x, -smerH.z); h.pit = Math.asin(Math.max(-1, Math.min(1, smerH.y)));
    // telefon v ruce se třese: kdo je skoro ve středu, toho rána trefí
    if (H.N.pomoc) { let n = null, m = .045; for (const b of H.boti) { if (b.zdr <= 0) continue; const X = b.x - x, Z = b.z - z, Y = b.y + (b.pes ? .45 : 1.25 * (1 - .3 * (b.dup || 0))) - okoH.y, l = Math.hypot(X, Y, Z); if (l < 1 || !H.primyPohled(b.x, b.y + (b.pes ? .5 : 1.4), b.z)) continue; const u = Math.atan2(-X, -Z) - h.yaw, a = Math.atan2(Math.sin(u), Math.cos(u)), v = Math.asin(Y / l) - h.pit, d = Math.hypot(a, v); if (d < m && d > .25 / l) { m = d; n = [a, v]; } } if (n) { h.yaw += n[0]; h.pit += n[1]; } }
  };
  M.kamera = kam => { kam.position.copy(okoH); kam.quaternion.setFromRotationMatrix(M2); kam.projectionMatrix.copy(Pm); kam.projectionMatrixInverse.copy(Pm).invert(); kam.fov = 2 * Math.atan(1 / Pm.elements[5]) * 180 / Math.PI; };
  // ---- kreslení
  M.kresli = () => { const rend = H.rend; rend.setClearColor(0, 0); rend.clear(); rend.render(scena, kamX); };
  function snimek(t, frame) {
    if (!ses || !frame) return; const vp = frame.getViewerPose(prostor), dt = Math.min(.05, Math.max(.001, (t - (minule || t - 16)) / 1000)); minule = t; const zle = !vp || vp.emulatedPosition;
    if (zle) { ztrata ||= t; if (t - ztrata > 600) document.documentElement.classList.add('ztraceno'); } else if (ztrata) { ztrata = 0; document.documentElement.classList.remove('ztraceno'); }
    if (!vp) return; const w = vp.views[0], P = w.projectionMatrix; Pm.fromArray(P); M1.fromArray(w.transform.matrix); oko.setFromMatrixPosition(M1); smer.set(P[8] / P[0], P[9] / P[5], -1).normalize(); const s0 = smer.clone(); smer.transformDirection(M1);
    if (!hitS && !zadano && ses.requestHitTestSource) { zadano = true; ses.requestReferenceSpace('viewer').then(q => ses?.requestHitTestSource({ space: q, offsetRay: new XRRay({ x: 0, y: 0, z: 0, w: 1 }, { x: s0.x, y: s0.y, z: s0.z, w: 0 }) })).then(q => { hitS = q; }, () => { }); }
    if (hitS && krok === 'body') for (const k of frame.getHitTestResults(hitS)) { const m = k.getPose(prostor)?.transform.matrix; if (m && m[5] > .92 && oko.y - m[13] > .8) { if (hity.length < 3000) hity.push(m[13]); break; } }
    if (sber) { sber.P.push({ o: oko.clone(), d: smer.clone() }); if (performance.now() - sber.od > 550) konecSberu(); }
    if (kotvyNove && usazeno) noveKotvy(frame); if (usazeno) krokKotev(frame);
    M2.copy(usazeno ? inv : M1.identity()).multiply(new T.Matrix4().fromArray(w.transform.matrix)); okoH.setFromMatrixPosition(M2); smerH.copy(smer); if (usazeno) smerH.transformDirection(inv);
    if (usazeno) { uzel.matrix.copy(inv); uzel.matrixWorld.copy(inv); } const st = H.stavTed();
    if (st === 'misto' || !usazeno) { const rend = H.rend; rend.setClearColor(0, 0); rend.clear(); if (usazeno) rend.render(scena, kamX); }
    else if (ztrata && t - ztrata > 600) H.kresli(dt); else H.snimek(dt);
  }
  M.t = { kamX: () => kamX, oko, zakryt: () => zakryt, obrys: () => obrys, schovane: () => schovane, get krok() { return krok; }, get ktery() { return ktery; }, get vysl() { return vysl; }, get paprsky() { return paprsky; }, koren, okoH, smerH, get ses() { return ses; }, zjisti, BODY, naScenu };
  $('naMisto').addEventListener('click', spust); zjisti(); navigator.xr?.addEventListener?.('devicechange', zjisti);
})(window);
