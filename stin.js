// Povrchy bez světelné mapy: kov, dřevo, plast, pokožka, srst a látka mají vlastní kresbu i lesk
window.STIN = (jas = 0) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...SVETLO.u, j: { value: jas } },
  vertexShader: `attribute vec3 color; attribute float povrch; varying vec3 vC, vN, vP, vO; varying float vM;
    void main() { vC = color; vM = povrch; vO = position; vN = normalize(mat3(modelMatrix) * normal); vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
  fragmentShader: SVETLO.GLSL + `uniform float j; varying vec3 vC, vN, vP, vO; varying float vM;
    float h3(vec3 p) { p = fract(p * vec3(.1031, .1130, .1370)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
    float sum(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    void main() {
      vec3 n = normalize(vN), o = normalize(cameraPosition - vP), L = vec3(-.45, .545, .71), c = vC; if (dot(n, o) < 0.) n = -n;
      float d = length(cameraPosition - vP), bl = smoothstep(9., 2.5, d), sp = .04, tv = 12., odr = 0., obal = .15;
      if (vM < .5) { float a = sum(vO * 13.), b = sum(vO * vec3(420., 420., 420.)); n = normalize(n + (vec3(a, sum(vO * 13. + 7.), sum(vO * 13. + 19.)) - .5) * .38); c *= .84 + .3 * a + bl * .22 * (b - .5); sp = .02; }
      else if (vM < 1.5) { float r = sum(vO * vec3(160., 160., 9.)), w = sum(vO * 38.); c *= (.82 + .3 * r) * .5; c = mix(c, c * 1.7 + .05, smoothstep(.72, .95, w) * .5); sp = .75 + .35 * r; tv = 58.; odr = j > 0. ? .26 : .42; sp *= .8; c = mix(c, c * .6, smoothstep(.3, .75, sum(vO * vec3(21., 21., 7.))) * .45); }
      else if (vM < 2.5) { float w = sum(vO * vec3(26., 26., 5.)), r = sin(vO.y * 300. + vO.x * 130. + w * 17.) * .5 + .5; c *= .66 + .36 * r * w + .34 * w; c = mix(c, c * .45, smoothstep(.8, .96, sum(vO * vec3(260., 260., 16.))) * .6); sp = .32; tv = 34.; odr = .09; }
      else if (vM < 3.5) { c *= .88 + .24 * sum(vO * 700.) * bl; sp = .2; tv = 20.; odr = .06; }
      else if (vM < 4.5) { float a = sum(vO * 46.); c *= .93 + .14 * a; c.r *= 1.03; sp = .1; tv = 16.; obal = .32; }
      else if (vM > 6.5) { sp = .85; tv = 70.; odr = .34 * (.35 + .65 * pow(1. - max(0., dot(n, o)), 2.)); c *= .97 + .05 * sum(vO * 9.); c = mix(c, c * .8 + vec3(.03, .025, .02), smoothstep(.45, .9, sum(vO * 5.)) * .35); }
      else if (vM > 5.5) { // srst ohaře: hnědé plotny s měkkým okrajem, bílá prokvetlá drobnými skvrnami
        float s = sum(vO * vec3(95., 95., 95.)), q = sum(vO * vec3(260., 260., 45.)), f = sum(vO * 7.5 + 3.) * .62 + sum(vO * 19.) * .28 + q * .1, m = sqrt(max(0., vC.r)), pl = smoothstep(f - .045, f + .045, m * 1.12), te = smoothstep(.6, .74, sum(vO * 74.)) * (.45 + .4 * m);
        vec3 hn = vec3(.095, .036, .014) * (.75 + .6 * s), bi = vec3(.72, .66, .56) * (.82 + .24 * q); c = mix(mix(bi, hn * 1.7, te), hn, pl); n = normalize(n + (vec3(s, sum(vO * 95. + 5.), q) - .5) * .42); sp = .1 + .1 * pl; tv = 14.; }
      else { float s = sum(vO * vec3(95., 95., 95.)), q = sum(vO * vec3(300., 300., 60.)); n = normalize(n + (vec3(s, sum(vO * 95. + 5.), q) - .5) * .5); c *= .7 + .36 * s + .24 * q; sp = .05; tv = 9.; if (j > 0.) { float k = sum(vO * vec3(34., 34., 24.)), m = sum(vO * vec3(30., 30., 22.) + 11.); c = mix(c, c * vec3(1.55, 1.4, 1.15), smoothstep(.52, .56, k)); c = mix(c, c * .45, smoothstep(.57, .61, m)); c *= .85 + .3 * step(.5, fract(dot(vO, vec3(260., 260., 90.)))); c *= .8 + .35 * sum(vO * vec3(18., 40., 12.)); } }
      float s = max(0., dot(n, L) * (1. - obal) + obal), kraj = pow(1. - max(0., dot(n, o)), 3.), z = pow(max(0., dot(n, normalize(L + o))), tv);
      vec3 r = reflect(-o, n), okoli = mix(vec3(.2, .17, .12), vec3(.75, .88, 1.05), smoothstep(-.35, .45, r.y + .12 * sum(vP * 2.)));
      // j = 0: postava ve světě, jas podle toho, kde stojí; jinak zbraň v ruce s pevným jasem
      vec3 J = vec3(j), lam = vec3(0.); if (j == 0.) { float uv = uvnitrJ(vP); J = mix(1.5 * uVen, .24 * uVni, uv); if (uv < .5) J *= mix(1., .55, krytoJ(vP)); lam = lampyJ(vP, n, uv); }
      vec3 v = c * (vec3(.55, .6, .68) * (1. + .5 * n.y) + vec3(1.9, 1.7, 1.4) * s) + okoli * odr * (.12 + .5 * kraj) + vec3(1.5, 1.4, 1.2) * z * sp + kraj * vec3(.1, .12, .14) * (vM > 4.5 ? 1.6 : 1.);
      gl_FragColor = vec4(v * J + (c + .15 * z * sp + okoli * odr * .2) * lam, 1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      if (j == 0.) { ` + SVETLO.MLHA + ` }
    }` });
