// Náhradní cesta mezi hráči a seznam založených her: malý klient MQTT přes veřejné prostředníky.
// Zprávy místnosti jsou zašifrované klíčem z kódu hry, seznam her je veřejný.
(function () {
  'use strict';
  const ADR = () => window.MOST_URL ? [].concat(window.MOST_URL) : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'], PR = 'lnc18/', te = new TextEncoder(), td = new TextDecoder();
  const odb = new Map(), spoje = []; let zapnuto = false, zmena = null;
  const delka = n => { const o = []; do { let b = n % 128; n = n >> 7; if (n) b |= 128; o.push(b); } while (n); return o; }, str = s => { const b = te.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
  const paket = (typ, telo) => { const d = delka(telo.length), o = new Uint8Array(1 + d.length + telo.length); o[0] = typ; o.set(d, 1); o.set(telo, 1 + d.length); return o; };
  function spoj(url, i) {
    const s = spoje[i] = { ok: false, ws: null, pokus: spoje[i]?.pokus || 0 }; let ws, buf = new Uint8Array(0), ping, hlidka; try { ws = s.ws = new WebSocket(url, 'mqtt'); } catch { return; } ws.binaryType = 'arraybuffer';
    hlidka = setTimeout(() => { if (!s.ok) ws.close(); }, 12000);
    ws.onopen = () => { const id = 'lnc' + [...crypto.getRandomValues(new Uint8Array(9))].map(b => (b % 36).toString(36)).join(''); ws.send(paket(0x10, [...str('MQTT'), 4, 2, 0, 40, ...str(id)])); };
    ws.onmessage = e => { const n = new Uint8Array(e.data); const v = new Uint8Array(buf.length + n.length); v.set(buf); v.set(n, buf.length); buf = v;
      for (;;) { let l = 0, m = 1, k = 1, b; if (buf.length < 2) return; do { if (k >= buf.length) return; b = buf[k++]; l += (b & 127) * m; m *= 128; } while (b & 128 && k < 5); if (l > 200000) { ws.close(); return; } if (buf.length < k + l) return; const typ = buf[0] >> 4, t = buf.subarray(k, k + l); buf = buf.slice(k + l);
        if (typ === 2) { if (t[1]) { ws.close(); return; } s.ok = true; s.pokus = 0; for (const f of odb.keys()) prihlas(s, f); ping = setInterval(() => { if (ws.readyState === 1) ws.send(new Uint8Array([0xc0, 0])); }, 20000); zmena?.(); }
        else if (typ === 3 && l > 2) { const tl = t[0] << 8 | t[1], tema = td.decode(t.subarray(2, 2 + tl)), data = t.slice(2 + tl); for (const [f, cb] of odb) if (f === tema || f.endsWith('+') && tema.startsWith(f.slice(0, -1))) { try { cb(data, tema.slice(f.length - 1)); } catch (x) { console.warn('most', x); } } } } };
    ws.onerror = () => {}; ws.onclose = () => { clearInterval(ping); clearTimeout(hlidka); s.ok = false; zmena?.(); if (zapnuto && spoje[i] === s) { s.pokus++; setTimeout(() => { if (zapnuto && spoje[i] === s) spoj(url, i); }, Math.min(30000, 1500 * 2 ** s.pokus)); } };
  }
  const prihlas = (s, f) => s.ws.send(paket(0x82, [0, 1, ...str(f), 0]));
  const zapni = () => { if (zapnuto) return; zapnuto = true; ADR().forEach(spoj); };
  const vypni = () => { if (!zapnuto || odb.size || drzi) return; zapnuto = false; for (const s of spoje.splice(0)) s.ws?.close(); }; let drzi = 0;
  const odeber = (tema, cb) => { const f = PR + tema; odb.set(f, cb); zapni(); for (const s of spoje) if (s?.ok) prihlas(s, f); return () => { odb.delete(f); for (const s of spoje) if (s?.ok) s.ws.send(paket(0xa2, [0, 2, ...str(f)])); setTimeout(vypni, 400); }; };
  const vysli = (tema, data) => { const t = str(PR + tema), o = new Uint8Array(t.length + data.length); o.set(t); o.set(data, t.length); const p = paket(0x30, o); for (const s of spoje) if (s?.ok && s.ws.bufferedAmount < 60000) s.ws.send(p); };
  // místnost: šifrované zprávy, každá jen jednou, i když přijde přes oba prostředníky
  async function mistnost(kod, ja, prijem) {
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', te.encode('lec-na-chalupe-18:' + kod))), tema = 'm/' + [...h.slice(0, 12)].map(b => b.toString(16).padStart(2, '0')).join(''), klic = await crypto.subtle.importKey('raw', h.slice(16), 'AES-GCM', false, ['encrypt', 'decrypt']);
    const videl = new Set(); let n = 0, fronta = Promise.resolve(), vfr = Promise.resolve(), konec = false;
    const zrus = odeber(tema, d => { if (d.length < 29 || d.length > 60000) return; fronta = fronta.then(async () => { let o; try { o = JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, klic, d.slice(12)))); } catch { return; } const id = o.o + ':' + o.n; if (konec || o.o === ja || typeof o.o !== 'string' || videl.has(id)) return; videl.add(id); if (videl.size > 1500) for (const q of [...videl].slice(0, 700)) videl.delete(q); prijem(o); }).catch(e => console.warn('most', e)); });
    return { posli: o => { const t = te.encode(JSON.stringify({ ...o, o: ja, n: ++n })); vfr = vfr.then(async () => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, klic, t)), d = new Uint8Array(12 + c.length); d.set(iv); d.set(c, 12); vysli(tema, d); }).catch(() => {}); return vfr; }, konec: () => { vfr.then(() => { konec = true; zrus(); }); } };
  }
  // seznam her
  const ohlas = o => { vysli('h/' + o.k, te.encode(JSON.stringify(o))); }, seznam = cb => odeber('h/+', (d, k) => { if (d.length > 6000) return; let o; try { o = JSON.parse(td.decode(d)); } catch { return; } if (o && o.k === k && /^[a-z0-9]{4,12}$/.test(k)) cb(o); });
  window.MOST = { zapni: () => { drzi = 1; zapni(); }, pust: () => { drzi = 0; vypni(); }, mistnost, ohlas, seznam, jede: () => spoje.some(s => s?.ok), naZmenu: f => { zmena = f; } };
})();
