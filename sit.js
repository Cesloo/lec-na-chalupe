// Hra ve více lidech: prohlížeče se spojí přímo (WebRTC přes Trystero), server hry není.
// Hostitel počítá myslivce, psy, parťáky, Grana a počasí. Každý hráč posílá svou polohu a výstřely a sám si počítá, co dostal.
(function () {
  'use strict';
  const $ = id => document.getElementById(id), T = THREE, MAX = 5, DO_KOLIKA = 10, NAST = ['mys', 'psi', 'par', 'gran', 'obt', 'cas', 'poc', 'rez'];
  const SIT = window.SIT, H = window.HRA, N = H.N, h = H.h; if (!window.TRYSTERO || !window.RTCPeerConnection || /claude/.test(location.host) || !location.protocol.startsWith('http')) return; $('sitBox').hidden = false;
  let room = null, akce = null, ja = '', hostitel = '', kod = '', hraje = false, sez = new Map(), tikP = 0, tikS = 0, tikV = 0, zeme = 0, body = [0, 0], jmeno = 'Hráč', nast0 = null; const znicene = new Set(), kRozbiti = [], cile = new Map();
  try { jmeno = localStorage.getItem('reka-hra-jm') || jmeno; } catch {} $('sJm').value = jmeno;
  const z2 = v => Math.round(v * 100) / 100, cislo = v => Number.isFinite(+v) ? +v : 0, uprav = t => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'Hráč';
  const posli = (typ, d, komu) => { if (akce) akce.send([typ, d], komu ? { target: komu } : undefined).catch(() => {}); };
  const tym = id => sez.get(id)?.tym || 1, jm = id => sez.get(id)?.jm || 'Hráč', hrac = id => SIT.hraci.get(id);
  SIT.nep = id => !!id && id !== ja && N.rez === 'proti' && tym(id) !== tym(ja);
  SIT.posli = (typ, d) => { if (hraje && !(SIT.klient && ['konec', 'lec', 'hlas', 'skol', 'klob', 'odm', 'bs', 'kous'].includes(typ))) posli(typ, d); };

  // ---- místnost: seznam hráčů drží hostitel
  const rekni = t => { $('sStav').textContent = t; };
  function vstup(k, jsemHost) {
    if (room) return; kod = k; jmeno = uprav($('sJm').value); try { localStorage.setItem('reka-hra-jm', jmeno); if (jsemHost) sessionStorage.setItem('reka-host', k); } catch {} H.zvukStart(); history.replaceState(null, '', '#hra=' + k);
    nast0 = Object.fromEntries(NAST.map(q => [q, N[q]])); room = TRYSTERO.joinRoom({ appId: 'lec-na-chalupe-1', identity: 'none', relayConfig: window.SIT_RELAY ? { urls: [window.SIT_RELAY] } : { redundancy: 8 } }, k); akce = room.makeAction('h');
    SIT.muj = () => ja; SIT.on = true; SIT.klient = !jsemHost; akce.onMessage(([typ, d], c) => { try { prijmi(typ, d, c.peerId); } catch (e) { console.warn('zpráva', typ, e); } });
    room.onPeerJoin(({ peerId }) => posli('ja', { jm: jmeno, host: !SIT.klient }, peerId)); room.onPeerLeave(({ peerId }) => odesel(peerId)); room.onError?.(e => { if (sez.size < 2) rekni('Spojení s hráčem se nepovedlo. Zkuste jinou síť, třeba Wi-Fi místo dat.'); console.warn(e); });
    room.getSelf().then(s => { ja = s.peerId; if (!SIT.klient) { hostitel = ja; sez.set(ja, { jm: jmeno, tym: 1 }); } kresli(); }); rekni(jsemHost ? 'Pošli odkaz kamarádům a počkej, až se tu objeví.' : 'Hledám hru, chvilku to trvá.'); kresli();
    if (!jsemHost) setTimeout(() => { if (room && !hostitel) rekni('Hra se nenašla. Má ten, kdo ji založil, otevřenou stránku?'); }, 25000); }
  function odejdi(zprava) { room?.leave().catch(() => {}); room = akce = null; hraje = false; for (const id of [...SIT.hraci.keys()]) zrus(id); sez.clear(); ja = hostitel = ''; SIT.on = SIT.klient = false; Object.assign(N, nast0 || {}); try { sessionStorage.removeItem('reka-host'); } catch {} history.replaceState(null, '', location.pathname + location.search); $('spolu').textContent = ''; document.exitPointerLock?.(); H.ukaz('uvod'); rekni(zprava || ''); kresli(); H.volby(); }
  function odesel(id) { zrus(id); if (id === hostitel) return odejdi('Hru ukončil ten, kdo ji založil.'); if (sez.has(id)) { H.text(jm(id) + ' odešel ze hry'); sez.delete(id); if (!SIT.klient) rozesli(); kresli(); } }
  const rozesli = () => { posli('sez', { s: [...sez].map(([id, q]) => [id, q.jm, q.tym]), n: Object.fromEntries(NAST.map(k => [k, N[k]])) }); };
  SIT.nast = () => { if (SIT.on && !SIT.klient) { rozesli(); kresli(); } };
  const zmenTym = id => { const q = sez.get(id); if (!q) return; if (SIT.klient) { if (id === ja) posli('tym', 3 - q.tym, hostitel); return; } q.tym = 3 - q.tym; rozesli(); kresli(); };

  // ---- začátek hry
  SIT.spust = () => { if (SIT.klient) return; hraje = true; const d = zacatek(); posli('start', d); zacni(d); };
  const zacatek = pozde => ({ n: Object.fromEntries(NAST.map(k => [k, N[k]])), s: [...sez].map(([id, q]) => [id, q.jm, q.tym]), pozde: pozde ? { v: [...znicene], l: H.stav().lec, b: body, d: H.S.dvere.map(g => g.userData.cil), t: H.S.stromy.flatMap((s, i) => s.pada ? [i] : []), z: SVETLO.hod, p: SVETLO.jm } : 0 });
  function zacni(d) { hraje = true; body = [0, 0]; zeme = 0; znicene.clear(); kRozbiti.length = 0; cile.clear(); for (const id of [...SIT.hraci.keys()]) zrus(id); H.start(); H.ukaz('hra'); if (d.pozde) { const q = d.pozde; body = q.b; H.S.dvere.forEach((g, i) => H.S.dverePrepni(g, q.d[i])); for (const i of q.t) H.S.kac(H.S.stromy[i], 1, 0); kRozbiti.push(...q.v); H.prevezmi({ lec: q.l }); SVETLO.nastav(q.z, q.p, true); } panel(); if (!H.dotyk && SIT.klient && !document.pointerLockElement) H.hlas('Hra začala', 'Klikni do obrazu, ať můžeš mířit'); }
  // místa startu: tým 1 na dvoře, tým 2 u starého domu
  SIT.misto = () => { const t = N.rez === 'proti' ? tym(ja) : 1, k = [...sez.keys()].filter(i => N.rez !== 'proti' || tym(i) === t).sort().indexOf(ja), M = SIT.MISTA[t - 1], [x, z, a, dx, dz] = M; for (let q = Math.max(0, k); q >= 0; q--) if (H.F.podlaha(x + dx * q, z + dz * q, 6) && H.F.volno(x + dx * q, H.F.podlaha(x + dx * q, z + dz * q, 6).y + .05, z + dz * q, .25, 1.7)) return [x + dx * q, z + dz * q, a]; return [x, z, a]; };
  SIT.MISTA = [[-7, 11, 0, -1.3, 0], [9, 15, .6, 1.3, 0]];

  // ---- příjem
  function prijmi(typ, d, od) {
    if (typ === 'pryc') return odesel(od);
    if (typ === 'ja') { if (d.host && SIT.klient && !hostitel) { hostitel = od; rekni('Připojeno. Hru spustí ' + uprav(d.jm) + '.'); posli('ja', { jm: jmeno }, od); } else if (!SIT.klient && !sez.has(od)) { if (sez.size >= MAX) { posli('plno', 0, od); return; } const n = [0, 0, 0]; for (const q of sez.values()) n[q.tym]++; sez.set(od, { jm: uprav(d.jm), tym: n[1] > n[2] ? 2 : 1 }); rekni('Můžeš začít, nebo počkej na další.'); Z('zasD'); rozesli(); if (hraje) posli('start', zacatek(1), od); } kresli(); return; }
    if (!SIT.klient && typ === 'tym') { const q = sez.get(od); if (q) { q.tym = d === 2 ? 2 : 1; rozesli(); kresli(); } return; }
    if (od === hostitel) switch (typ) {
      case 'plno': return odejdi('Ve hře už je pět lidí.');
      case 'sez': case 'start': { const s = d.s || []; sez = new Map(s.map(q => [String(q[0]), { jm: uprav(q[1]), tym: q[2] === 2 ? 2 : 1 }])); for (const k of NAST) if (d.n && typeof d.n[k] === typeof N[k]) N[k] = d.n[k]; h.pvp = N.rez === 'proti'; H.volby(); for (const id of [...SIT.hraci.keys()]) if (!sez.has(id)) zrus(id); kresli(); if (typ === 'start') zacni(d); return; }
      case 'body': body = d; panel(); return; }
    if (!hraje || !sez.has(od)) return; const p = hrac(od);
    switch (typ) {
      case 'p': poloha(od, d); return;
      case 'st': { const z = H.ZB[d[0]]; if (!z || !p) return; const s = d[4], u = new T.Vector3(p.x - Math.sin(p.a) * .7, p.y + 1.35 - .4 * p.dup, p.z - Math.cos(p.a) * .7), l = Math.hypot(p.x - h.x, p.z - h.z), rana = z.druh === 'rana' || z.druh === 'pila'; H.prevezmi({ kdo: 'sit', cim: z.jm }); SIT.strelec = od; for (let i = 0; i + 2 < s.length; i += 3) H.strela(d[1], d[2], d[3], s[i], s[i + 1], s[i + 2], z.z, true, rana || i % 2 ? null : u, rana ? z.dosah + .2 : 160, rana ? z.bonus || {} : undefined, rana ? undefined : z.pr, z.utl); H.prevezmi({ kdo: null, cim: null }); SIT.strelec = null; if (!rana) { H.zvukZbrane(z.zv + (d[5] && z.tl ? 'T' : ''), l + 2); p.zpet = 1; } else if (z.druh === 'pila') Z('pila_s', l + 4); return; }
      case 'voda': H.NARADI.cizi(d); return;
      case 'krb': H.EF.prepni(+d[0], !!+d[1]); return;
      case 'cin': { const v = H.S.veci[d[0]]; if (!v || v.z <= 0) return; const t = v.telo || H.S.uvolni(v); if (!t) return; if (v.kg) { t.kg = v.kg; t.m = v.kg; } t.spi = false; t.p.set(d[1], d[2], d[3]); t.v.set(d[4], d[5], d[6]); H.hozene.push({ t, do: H.stav().cas + 3, tref: new Set(), sit: od }); return; }
      case 'pl': { const s = [d[3], d[4], d[5]]; H.prevezmi({ kdo: 'sit', cim: 'Plamenomet' }); H.plamDym(d[0] + s[0] * .8, d[1], d[2] + s[2] * .8, s, 7, true); H.proud(d[0], d[1], d[2], s, od); H.prevezmi({ kdo: null, cim: null }); H.zvukZbrane('plamen', Math.hypot(d[0] - h.x, d[2] - h.z)); return; }
      case 'let': H.letici(['rak', 'sip', 'sipka'].includes(d[0]) ? d[0] : 'sek', new T.Vector3(d[1], d[2], d[3]), new T.Vector3(d[4], d[5], d[6]), d[7], d[8] !== undefined ? null : od, d[8] !== undefined ? H.boti.find(w => w.id === d[8]) || { partak: false } : undefined); if (d[0] === 'sip' || d[0] === 'sipka') H.zvukZbrane(d[0] === 'sip' ? 'tetiva' : 'kuse', Math.hypot(d[1] - h.x, d[3] - h.z)); if (d[0] === 'rak') H.zvukZbrane('raketa', Math.hypot(d[1] - h.x, d[3] - h.z)); return;
      case 'hod': { const m = H.gDel(); m.position.set(d[0], d[1], d[2]); H.S.sc.add(m); H.hodDel(m, new T.Vector3(d[3], d[4], d[5]), d[6], d[7], od); return; }
      case 'dv': { const g = H.S.dvere[d[0]]; if (g) { H.S.dverePrepni(g, d[1] ? 1 : 0); Z('dvere', Math.hypot(g.position.x - h.x, g.position.z - h.z)); } return; }
      case 'zed': { const q = H.zbrane_.find(w => w.zed && w.k === d[0]); if (q) { const P = q.o.position.clone(), a = q.a; H.smazZbr(q); if (d[1] >= 0 && H.ZB[d[1]]) H.povesit(d[1], P.x, P.y, P.z, a, d[0]).n = d[2]; } return; }
      case 'zem': { let n = null, m = 6; for (const w of H.zbrane_) if (!w.zed && w.i === d[0]) { const l = Math.hypot(w.p.x - d[1], w.p.z - d[3]); if (l < m) { m = l; n = w; } } if (n) H.smazZbr(n); if (d[4] >= 0 && H.ZB[d[4]]) H.poloz(d[4], d[6], d[7], d[8], d[5]); return; }
      case 'vec': for (const i of d) if (H.S.veci[i] && H.S.veci[i].z > 0) kRozbiti.push(i); return;
      case 'tref': if (!SIT.klient) { const b = H.boti.find(w => w.id === d[0]); if (b) { SIT.kym = od; H.prevezmi({ kdo: 'sit', cim: String(d[5]).slice(0, 20) }); H.trefBota(b, Math.min(400, cislo(d[1])), d[2], d[3], !!d[4]); H.prevezmi({ kdo: null, cim: null }); } } return;
      case 'padl': { const v = d && sez.has(d) ? jm(d) + ' dostal hráče ' + jm(od) : jm(od) + ' je na zemi'; H.text(v, 'ul'); if (!SIT.klient && N.rez === 'proti' && d && sez.has(d) && tym(d) !== tym(od)) bod(tym(d)); return; }
    }
    if (od !== hostitel) return; switch (typ) {
      case 's': stavHry(d); return;
      case 'bs': { const b = d[13] >= 0 ? H.parta.find(w => w.pi === d[13]) : H.boti.find(w => w.id === d[12]); H.prevezmi({ kdo: b || { partak: d[7] } }); H.strela(d[0], d[1], d[2], d[3], d[4], d[5], d[6], !!d[7], new T.Vector3(d[8], d[9], d[10]), 70, undefined, undefined, H.ZB[H.ID[b?.zbr]]?.utl); H.prevezmi({ kdo: null }); if (d[11]) H.zvukZbrane(d[11], Math.hypot(d[0] - h.x, d[2] - h.z) + 4); if (b) b.zpet = 1; return; }
      case 'kous': Z('kous', Math.hypot(d[2] - h.x, d[3] - h.z)); if (d[0] === ja) H.zranHrace(d[1], d[2], d[3]); return;
      case 'skol': { const b = H.boti.find(w => w.id === d[0]); if (b && b.zdr > 0) { b.silV = Math.min(9, Math.abs(+d[7]) || 1.5); b.zona = String(d[8] || ''); } if (b && b.zdr > 0) H.skolen(b, d[1], d[2], d[3], !!d[4], String(d[5]), d[6] === SIT.muj()); return; }
      case 'klob': { const b = H.boti.find(w => w.id === d[0]); if (b?.klob?.visible) H.shodKlob(b, d[1], d[2]); return; }
      case 'odm': H.odmena(d[0], d[1], d[2], !!d[3]); return;
      case 'lec': H.prevezmi({ lec: d[0] }); H.hlas('Leč ' + d[0], d[1]); H.hud(); return;
      case 'hlas': H.hlas(d[0], d[1]); if (h.zdr > 0) h.zdr = Math.min(100, h.zdr + 35); return;
      case 'konec': hraje = false; H.konec(); vysledek(); return; } }
  const Z = (k, l = 0) => window.ZVUK.hraj(k, l);

  // ---- ostatní hráči: postava, jméno nad hlavou
  function cedule(t, barva) { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d'); x.font = '700 38px "Barlow Condensed",sans-serif'; x.textAlign = 'center'; x.lineWidth = 7; x.strokeStyle = '#10202c'; x.fillStyle = barva; x.strokeText(t, 128, 44); x.fillText(t, 128, 44); const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false, transparent: true, toneMapped: false, fog: false })); s.scale.set(.9, .225, 1); s.position.y = 2.2; return s; }
  function zrus(id) { const p = hrac(id); if (p) { H.pryc(p); p.zn.material.map.dispose(); p.zn.material.dispose(); SIT.hraci.delete(id); } }
  function poloha(id, d) { let p = hrac(id); d = d.map(cislo); if (!p) { const k = [...sez.keys()].indexOf(id); p = H.telo(-1 - k % 3, false, d[0], d[1], d[2], 'ak'); Object.assign(p, { sit: id, jmeno: jm(id), partak: false, stred: 1.1, mir: 1, bubT: -9, lezi: 0, zdr: 100, zi: -1 }); p.cil_ = d; SIT.hraci.set(id, p); }
    const nep = SIT.nep(id), klic = jm(id) + nep; if (p.klic !== klic) { p.klic = klic; if (p.zn) { p.G.remove(p.zn); p.zn.material.map.dispose(); p.zn.material.dispose(); } p.zn = cedule(jm(id), nep ? '#ff8a66' : '#a8e08a'); p.zn.material.depthTest = nep; p.G.add(p.zn); }
    p.cil_ = d; p.kdy = performance.now(); p.zdr = d[7]; p.lezi = d[7] > 0 ? 0 : 1; const g = H.ZB[d[6]]?.svet; if (g && p.zi !== d[6]) { p.zi = d[6]; p.pus.m.geometry = g; p.zbr = H.ZB[d[6]].id; } }
  const uhel = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
  // plynulý přechod k poslední známé poloze
  function posun(b, x, y, z, a, dt) { const k = Math.min(1, dt * 13); if (Math.hypot(x - b.x, y - b.y, z - b.z) > 5) { b.x = x; b.y = y; b.z = z; b.yz = undefined; } b.x += (x - b.x) * k; b.y += (y - b.y) * k; b.z += (z - b.z) * k; b.a = uhel(b.a, a, k); }

  // ---- stav od hostitele
  function balik() { return { b: H.boti.filter(b => b.zdr > 0).map(b => [b.id, b.typ, b.druhI, z2(b.x), z2(b.y), z2(b.z), z2(b.a), z2(b.v), z2(b.dup), z2(b.mir), z2(b.kous || 0)]), p: H.parta.map(b => [b.pi, z2(b.x), z2(b.y), z2(b.z), z2(b.a), z2(b.v), z2(b.dup), z2(b.mir), b.lezi > 0 ? 1 : 0]), g: (g => g && [z2(g.x), z2(g.y), z2(g.z), z2(g.a), z2(g.v), z2(g.kous), g.lezi > 0 ? 1 : 0])(H.gran()), z: H.stav().zbyva, c: z2(SVETLO.hod), w: SVETLO.jm }; }
  function stavHry(d) {
    if (d.z !== H.stav().zbyva) { H.prevezmi({ zbyva: d.z }); H.hud(); } SVETLO.hod = Math.abs(SVETLO.hod - d.c) > .3 ? d.c : SVETLO.hod + (d.c - SVETLO.hod) * .1; if (d.w !== SVETLO.jm) SVETLO.nastav(null, d.w, false);
    const je = new Set(); for (const q of d.b) { je.add(q[0]); let b = H.boti.find(w => w.id === q[0]); if (!b) { b = H.zrozeni(q[1], q[3], q[4], q[5], q[2], q[0]); b.a = q[6]; } if (b.zdr <= 0) continue; b.cil_ = q; if (d.z <= 2 && !b.zn) { b.zn = H.znacka('#ff5a36'); b.G.add(b.zn); } } for (const b of H.boti.slice()) if (b.zdr > 0 && !je.has(b.id)) { H.pryc(b); H.boti.splice(H.boti.indexOf(b), 1); }
    for (const q of d.p) { let b = H.parta.find(w => w.pi === q[0]); if (!b) { b = H.telo(-1 - q[0], false, q[1], q[2], q[3], ['uzi', 'ak', 'm870'][q[0]]); Object.assign(b, { partak: true, jmeno: 'Parťák', zdr: 160, stred: 1.1, lezi: 0, bubT: -9, pi: q[0] }); b.zn = H.znacka('#7cc4f0'); b.G.add(b.zn); H.parta.push(b); } b.cil_ = q; b.lezi = q[8]; }
    if (d.g) { let g = H.gran(); if (!g) { g = H.teloPsa(0, d.g[0], d.g[1], d.g[2]); Object.assign(g, { jmeno: 'Gran', zdr: 130, lezi: 0 }); g.zn = H.znacka('#f3b64a'); g.zn.position.y = 1.15; g.G.add(g.zn); H.prevezmi({ gran: g }); } g.cil_ = d.g; g.lezi = d.g[6]; } }
  function loutky(dt) { for (const b of H.boti) if (b.zdr > 0 && b.cil_) { const q = b.cil_; posun(b, q[3], q[4], q[5], q[6], dt); b.v = q[7]; if ((b.dal -= dt) < 0) { b.dal = .3; b.vidiHrace = H.primyPohled(b.x, b.y + (b.pes ? .5 : 1.5), b.z); } if (b.pes) { if (q[10] > b.kous + .4) b.kous = q[10]; if (b.zdr > 0 && Math.random() < dt * .22) H.hafni(b, 1 + (Math.random() * 4 | 0)); H.pozaPsa(b, dt); } else { b.dup = q[8]; b.mir = q[9]; H.poza(b, dt, 0); } }
    for (const b of H.parta) if (b.cil_) { const q = b.cil_; posun(b, q[1], q[2], q[3], q[4], dt); b.v = q[5]; b.dup = q[6]; b.mir = q[7]; H.poza(b, dt, 0); b.G.visible = Math.hypot(b.x - h.x, b.z - h.z) > .75 || Math.abs(h.y - b.y) > 1.2; }
    const g = H.gran(); if (g?.cil_) { const q = g.cil_; posun(g, q[0], q[1], q[2], q[3], dt); g.v = q[4]; if (q[5] > g.kous + .4) g.kous = q[5]; H.pozaPsa(g, dt); g.G.visible = Math.hypot(g.x - h.x, g.z - h.z) > .5; } }

  // ---- pád, vstávání, body
  SIT.padl = od => { posli('padl', od || 0); zeme = N.rez === 'proti' ? 4 : 9; h.nabiji = null; H.hlas(od ? 'Dostal tě ' + jm(od) : 'Jsi na zemi', N.rez === 'proti' ? 'Za chvíli jsi zpátky' : 'Za chvíli vstaneš, kamarád vedle tebe to urychlí'); if (!SIT.klient && N.rez === 'proti' && od && tym(od) !== tym(ja)) bod(tym(od)); panel(); };
  function bod(t) { body[t - 1]++; posli('body', body); panel(); if (body[t - 1] >= DO_KOLIKA) dohrano(); }
  function dohrano() { hraje = false; posli('konec', []); H.konec(); vysledek(); }
  function vysledek() { hraje = false; if (N.rez === 'proti') { const v = body[0] === body[1] ? 0 : body[0] > body[1] ? 1 : 2; $('konecN').textContent = !v ? 'Remíza' : v === tym(ja) ? 'Vyhráli jste' : 'Prohráli jste'; $('konecS').textContent = `${body[0]} : ${body[1]}`; } else $('konecN').textContent = 'Skolili vás'; const z = $('znovu'); z.disabled = SIT.klient; z.textContent = SIT.klient ? 'Znovu to spustí ' + jm(hostitel) : 'Znovu'; }
  let panelS = ''; function panel() { const e = $('spolu'); const L = N.rez === 'proti' ? [`Tým 1: ${body[0]}   Tým 2: ${body[1]}   (do ${DO_KOLIKA})`] : []; for (const [id, q] of sez) if (id !== ja) { const p = hrac(id); L.push(`${q.jm}${N.rez === 'proti' ? ' (' + q.tym + ')' : ''}: ${!p ? 'načítá' : p.ticho ? 'bez spojení' : p.zdr > 0 ? Math.ceil(p.zdr) : 'na zemi'}`); } if (zeme > 0) L.push(`Vstaneš za ${Math.ceil(zeme)} s`); const s = L.join('\n'); if (s !== panelS) { panelS = s; e.textContent = s; } }

  // ---- krok: volá ho hra při každém snímku
  SIT.krok = dt => { if (!hraje) return; const ted = performance.now();
    for (const p of SIT.hraci.values()) { const q = p.cil_; p.ticho = ted - p.kdy > 4000; if (p.ticho) p.lezi = 1;  posun(p, q[0], q[1], q[2], q[3], dt); p.v = q[8]; p.dup += ((p.lezi ? 1 : q[5]) - p.dup) * Math.min(1, dt * 8); p.mir += ((p.lezi ? 0 : 1) - p.mir) * Math.min(1, dt * 8); H.poza(p, dt, q[4]); p.G.visible = Math.hypot(p.x - h.x, p.z - h.z) > .5 || Math.abs(h.y - p.y) > 1.2; }
    if (SIT.klient) loutky(dt);
    if (zeme > 0) { let u = 1; if (N.rez !== 'proti') for (const p of [...SIT.hraci.values(), ...H.parta]) if (!p.lezi && Math.hypot(p.x - h.x, p.z - h.z) < 1.8 && Math.abs(p.y - h.y) < 1.5) u = 3; if ((zeme -= dt * u) <= 0) { zeme = 0; H.pusSmrt(); if (N.rez === 'proti') { const [x, z, a] = SIT.misto(); Object.assign(h, { x, z, y: H.F.podlaha(x, z, 6).y, yaw: a, vx: 0, vz: 0, vy: 0 }); } H.hud(); } }
    if ((tikP -= dt) < 0) { tikP = .066; posli('p', [z2(h.x), z2(h.y), z2(h.z), z2(h.yaw), z2(h.pit), h.dup ? 1 : 0, H.zi(), Math.ceil(h.zdr), z2(h.lez ? 1 : Math.hypot(h.vx, h.vz))]); panel(); }
    if (!SIT.klient && (tikS -= dt) < 0) { tikS = .08; posli('s', balik()); if (N.rez !== 'proti' && h.zdr <= 0 && [...SIT.hraci.values()].every(p => p.lezi)) return dohrano(); }
    // co je rozbité u jednoho, je rozbité u všech
    if ((tikV -= dt) < 0) { tikV = 2.5; const n = []; H.S.veci.forEach((v, i) => { if (v.z <= 0 && !znicene.has(i)) { znicene.add(i); n.push(i); } }); if (n.length) posli('vec', n); }
    for (let k = 0; k < 3 && kRozbiti.length; k++) { const v = H.S.veci[kRozbiti.pop()]; if (v && v.z > 0) H.S.rozbij(v, 0, 0, 0, .2); } };
  addEventListener('pagehide', () => { posli('pryc', 0); room?.leave().catch(() => {}); });
  // schovaná stránka hostitele by zastavila hru všem, proto ji dál pohání časovač ve vlákně
  let W = null, wT = 0; document.addEventListener('visibilitychange', () => { if (document.hidden && SIT.on && hraje) { W ||= new Worker(URL.createObjectURL(new Blob(['let i;onmessage=e=>{clearInterval(i);if(e.data)i=setInterval(()=>postMessage(0),33)}']))); wT = performance.now(); W.onmessage = () => { const t = performance.now(), s = H.slepe; H.slepe = 1; H.snimek(Math.min(.05, (t - wT) / 1000)); H.slepe = s; wT = t; }; W.postMessage(1); } else W?.postMessage(0); });

  // ---- úvodní obrazovka
  const odkaz = () => location.origin + location.pathname + '#hra=' + kod, zHash = () => /^#hra=([a-z0-9]{4,12})$/.exec(location.hash)?.[1];
  function kresli() { const on = !!room, cizi = !on && zHash(); $('sZaloz').hidden = on; $('sZaloz').textContent = cizi ? 'Připojit se do hry' : 'Založit hru pro víc lidí'; $('sJm').disabled = on; $('sUvnitr').hidden = !on; $('sOdkaz').hidden = $('sPosli').hidden = SIT.klient; $('sOdkaz').value = on ? odkaz() : ''; document.body.classList.toggle('klient', on && SIT.klient); document.body.classList.toggle('vic', on || !!cizi); document.body.classList.toggle('uvnitr', on); $('jdi').disabled = !H.hotovo || on && SIT.klient; $('jdi').textContent = !H.hotovo ? 'Načítám' : on && SIT.klient ? hostitel ? 'Hru spustí ' + jm(hostitel) : 'Hledám hru' : on ? `Začít hru (${sez.size})` : cizi ? 'Hrát sám' : 'Začít hru';
    const u = $('sHraci'); u.textContent = ''; for (const [id, q] of sez) { const b = document.createElement('button'); b.textContent = q.jm + (id === ja ? ' (ty)' : '') + (N.rez === 'proti' ? ' · tým ' + q.tym : ''); b.className = N.rez === 'proti' ? 't' + q.tym : ''; b.disabled = N.rez !== 'proti' || SIT.klient && id !== ja; b.addEventListener('click', () => zmenTym(id)); u.append(b); } $('sTip').hidden = N.rez !== 'proti'; for (const b of document.querySelectorAll('[data-rez]')) b.setAttribute('aria-pressed', b.dataset.rez === N.rez); }
  $('sZaloz').addEventListener('click', () => { const k = zHash(); if (k) { let host = false; try { host = sessionStorage.getItem('reka-host') === k; } catch {} vstup(k, host); } else vstup([...crypto.getRandomValues(new Uint8Array(8))].map(b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join(''), true); });
  $('sOdejdi').addEventListener('click', () => odejdi('')); $('sPosli').addEventListener('click', async () => { const u = odkaz(); try { if (navigator.share && H.dotyk) { await navigator.share({ title: 'Leč na chalupě', url: u }); return; } await navigator.clipboard.writeText(u); $('sPosli').textContent = 'Zkopírováno'; setTimeout(() => { $('sPosli').textContent = 'Kopírovat odkaz'; }, 1800); } catch { $('sOdkaz').select(); } });
  for (const b of document.querySelectorAll('[data-rez]')) b.addEventListener('click', () => { if (SIT.klient) return; N.rez = b.dataset.rez; H.volby(); kresli(); });
  addEventListener('hashchange', kresli); const cek = setInterval(() => { if (H.hotovo) { clearInterval(cek); kresli(); } }, 200); kresli(); SIT.H = { sez: () => sez, ja: () => ja, hraje: () => hraje, body: () => body, vstup, odejdi };
})();
