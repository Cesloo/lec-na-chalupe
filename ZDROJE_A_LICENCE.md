# Zdroje třetích stran

- `three.min.js`: three.js r147, licence MIT, https://github.com/mrdoob/three.js
- `trystero.min.js`: Trystero 0.27.0, licence MIT, https://github.com/dmotz/trystero
- `z_*.mp3` zbraně: ostřih z The Free Firearm Sound Library, CC0, https://opengameart.org/content/the-free-firearm-sound-library
- `z_*.mp3` verze 11: výstřely revolveru, dvouhlavňovky, .50 BMG, vzduchovky a s tlumičem složené z téže knihovny (CC0); mechanika, tětiva, pila, voda, oheň, déšť, potok, hrom a ptáci jsou vytvořené výpočtem
- `z_k_*.mp3` kroky: Kenney Impact Sounds, CC0, https://kenney.nl/assets/impact-sounds
- `pos_*.json`, `pos_*.webp`, `pohyb.json`: postavy, psi a zachycený pohyb z Microsoft Rocketbox Avatar Library, licence MIT, https://github.com/microsoft/Microsoft-Rocketbox (oblečení, srst a barvy upravené). Text licence:

```
MIT License

Copyright (c) 2020 Microsoft

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

```

## Kůra stromů, listy podrostu (od verze 10)

Obrázky `kura_b.webp`, `kura_s.webp` a část `podrost.webp` jsou upravené z balíku [ez-tree](https://github.com/dgreenheck/ez-tree) 1.1.0, licence MIT:

```
MIT License

Copyright (c) 2024 Daniel Greenheck

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

```

## Zvuky psů (od verze 14)

Soubory `z_p_*.mp3` jsou upravené (sestříhané, vyrovnaná hlasitost) z nahrávek s licencí CC0 (volné dílo), autoři na Freesound: iccleste, v23, JoMungus, Wdomino, JovianSounds, kwahmah_02, haulaway, colinpoh, qubodup, Glitchedtones, mikewest, randbsoundbites, esperri, renprowler, kyles, AGFX, ritaclare, binxa, abhisheky948, mpfeiffer, giddster. Převzato z veřejných repozitářů Anth1337/HW13, cyberced21/project-serotonin a DanielKinsman/whos-a-good-boy.

## Povrchy (od verze 16)

Obrázky `t_*.webp` (palubky, smrk, krov, modřín, buk, staré dřevo, podlaha, zaklopení, beton, látka, len, koberec, dlažba) a `p_0.webp` až `p_11.webp` jsou zmenšené a barevně upravené z fotografií povrchů Poly Haven (polyhaven.com), licence CC0 (volné dílo): hinoki_planks, coated_pine, coated_pine_02, oak_wood_planks, oak_veneer_01, rough_wood, wood_floor, concrete_wall_008, caban, curly_teddy_natural, painted_plaster_wall, plastered_wall, grey_plaster_02, garage_floor, green_metal_rust, rusty_metal_04, oriented_strand_board, plywood, rough_plaster_03, blue_metal_plate, white_plaster_02. Staženo ze zrcadla github.com/zuujis-cc0 (repozitáře polyhaven-textures-*).

Tvar auta v garáži je vlastní, nakreslený v `auto.js`. Škoda a Karoq jsou ochranné známky společnosti Škoda Auto, hra s ní nemá nic společného.

## Hvězdy (od verze 17)

Soubor `hvezdy.json` (polohy, jasnosti a barvy hvězd do 5,7 magnitudy) je vybraný a přepočítaný z balíčku d3-celestial 0.7.35 (github.com/ofrohn/d3-celestial), licence BSD 3-Clause:

```
Copyright (c) 2015, Olaf Frohn
All rights reserved.

Redistribution and use in source and binary forms, with or without modification, are permitted provided that the following conditions are met:

1. Redistributions of source code must retain the above copyright notice, this list of conditions and the following disclaimer.

2. Redistributions in binary form must reproduce the above copyright notice, this list of conditions and the following disclaimer in the documentation and/or other materials provided with the distribution.

3. Neither the name of the copyright holder nor the names of its contributors may be used to endorse or promote products derived from this software without specific prior written permission.

THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS" AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
```

## Zbraně a spojení (od verze 18)

Tvary všech zbraní jsou vlastní, nakreslené v kódu. Názvy zbraní a filmů patří jejich vlastníkům, hra s nimi nemá nic společného. Seznam her a náhradní spojení jdou přes veřejné zkušební MQTT prostředníky EMQX a HiveMQ, do hry se z nich nic nepřebírá.

## Vlastní obrázky

Povrchy země, kamene a šindele (`t_dvur`, `t_prijezd`, `t_gp1` až `t_gp4`, `t_godula_zed`, `t_hlina`, `t_trava`, `t_sterk`, `t_sindel`, `t_spara`, `t_listi2`), úvodní obrázek `titul.jpg`, panoramata `pano_*`, předpočítané světlo `lm_*` a mapa `mapa.webp` jsou vlastní. Vznikly výpočtem nebo vykreslením z modelu hry, nejsou to fotografie a nic se do nich nepřevzalo. Písmo úvodní stránky se načítá ze služby Google Fonts (licence OFL).

## Příroda a zvěř (od verze 19)

Větve, listy a jehličí (`vetve.webp`) jsou od verze 19 vlastní, vymodelované a vykreslené skriptem `zdroje/zdroj19/pec`. Potok, veverka a pták jsou nakreslené v kódu, houkání sovy (`z_sova1`, `z_sova2`) je vlastní syntéza.

Srna, laň a jelen (`zver.json`, `zver_srna*.webp`, `zver_jelen*.webp`) jsou upravené modely Roe deer a Red deer ze sady [Fur Loop](https://github.com/offbyone1/fur-loop), licence CC0 1.0 (volné dílo). Kostry a pohyby v ní pocházejí z [Ultimate Animated Animal Pack](https://quaternius.com/packs/ultimateanimatedanimals.html), autor Quaternius, CC0. Laň je přepočítaná ze srny. Děkujeme.
