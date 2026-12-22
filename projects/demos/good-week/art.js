// The drawings of this page: one sitting room, the people in it, the garden. Everything is drawn here, no picture files.
// Measures: a room is 320 wide and 200 high; a person is drawn in centimetres, feet at 0,0, head up (minus y).
const ART = (() => {
  const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
  const l = (d, stroke, w = 1, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
  const o = (x, y, rx, ry, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
  const r = (x, y, w, h, fill, rx = 0, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${more}/>`;
  const g = (inner, more = '') => `<g ${more}>${inner}</g>`;
  const at = (x, y, s, inner, more = '') => `<g transform="translate(${x} ${y}) scale(${s}${typeof s === 'number' ? '' : ''})" ${more}>${inner}</g>`;
  const rnd = seed => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  // ---------- shared paints ----------
  const defs = `<defs>
    <filter id="hand" x="-2%" y="-2%" width="104%" height="104%"><feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="1.25" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="soft" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="2.4"/></filter>
    <pattern id="paper" width="17" height="19" patternUnits="userSpaceOnUse"><path d="M4 9 q2 -4 1 -7 M4.6 6 q3 0 3.6 -2.6 q-3 0 -3.6 2.6 M4.4 7.6 q-3 0 -3.4 -2.6 q3 .2 3.4 2.6 M12.6 18 q2 -4 1 -7 M13.2 15 q3 0 3.4 -2.6 q-3 0 -3.4 2.6 M13 16.6 q-3 0 -3.4 -2.6 q3 .2 3.4 2.6" fill="#dcbf8b" stroke="#dcbf8b" stroke-width=".5" opacity=".62"/></pattern>
    <pattern id="tile" width="9" height="7" patternUnits="userSpaceOnUse"><rect width="9" height="7" fill="#efe9da"/><path d="M0 0H9M0 0V7" stroke="#cfc6b0" stroke-width=".7"/><path d="M1 1.2h5" stroke="#fff" stroke-width=".6" opacity=".8"/></pattern>
    <pattern id="gingham" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fbf4e4"/><path d="M0 2h8M2 0v8" stroke="#e9b53a" stroke-width="3.4" opacity=".5"/></pattern>
    <linearGradient id="wallG" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#e9d3a4"/><stop offset=".35" stop-color="#f5e6c6"/><stop offset="1" stop-color="#efdcb4"/></linearGradient>
    <linearGradient id="sideL" x1="0" x2="1"><stop stop-color="#c9b184"/><stop offset="1" stop-color="#e2cb9b"/></linearGradient>
    <linearGradient id="sideR" x1="1" x2="0"><stop stop-color="#bba274"/><stop offset="1" stop-color="#d8c090"/></linearGradient>
    <linearGradient id="floorG" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#a86f3f"/><stop offset="1" stop-color="#d39a60"/></linearGradient>
    <linearGradient id="skyIn" x1="0" x2="0" y1="0" y2="1"><stop stop-color="#bcd9ea"/><stop offset="1" stop-color="#fdf3d8"/></linearGradient>
    <linearGradient id="cloth" x1="0" x2="1"><stop stop-color="#8b6a2c" stop-opacity=".34"/><stop offset=".3" stop-color="#8b6a2c" stop-opacity="0"/><stop offset=".72" stop-color="#8b6a2c" stop-opacity=".02"/><stop offset="1" stop-color="#6d4c1c" stop-opacity=".42"/></linearGradient>
    <linearGradient id="chair" x1="0" x2="1"><stop stop-color="#c8644a"/><stop offset=".55" stop-color="#b9533c"/><stop offset="1" stop-color="#8f3a2c"/></linearGradient>
    <linearGradient id="curtL" x1="0" x2="1"><stop stop-color="#4f7a68"/><stop offset=".3" stop-color="#7ea38d"/><stop offset=".5" stop-color="#5d8874"/><stop offset=".75" stop-color="#86ab95"/><stop offset="1" stop-color="#5b8571"/></linearGradient>
    <linearGradient id="bodyS" x1="0" x2="1"><stop stop-color="#000" stop-opacity="0"/><stop offset=".55" stop-color="#1c1030" stop-opacity="0"/><stop offset="1" stop-color="#1c1030" stop-opacity=".28"/></linearGradient>
  </defs>`;

  // ---------- people ----------
  // who: skin, blush, hair, cut, top, topDark, legs, shoe
  const shade = c => { const n = parseInt(c.slice(1), 16), f = .78; return '#' + [n >> 16, n >> 8 & 255, n & 255].map((v, i) => Math.round(v * (i === 2 ? .84 : f)).toString(16).padStart(2, '0')).join(''); };
  const light = c => { const n = parseInt(c.slice(1), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v + (255 - v) * .22).toString(16).padStart(2, '0')).join(''); };
  const who = {
    parent: { skin: '#f0c3a0', hair: '#e8e6ec', cut: 'silver', top: '#8d7fc0', legs: '#5a5470', shoe: '#c26a5a', glasses: 1, old: 1 },
    company: { skin: '#e2ab82', hair: '#6d6660', cut: 'short', beard: 1, top: '#e8ae2c', legs: '#4c5868', shoe: '#6b4227' },
    meals: { skin: '#a8683f', hair: '#2f2024', cut: 'bun', top: '#d9694a', apron: '#fbf1dc', legs: '#5b4636', shoe: '#3c2c2c' },
    cleaning: { skin: '#744628', hair: '#241a1c', cut: 'curly', top: '#2f9a8e', legs: '#d9c7a2', shoe: '#f4ede0' },
    shopping: { skin: '#f3c9ab', hair: '#b2512b', cut: 'tail', top: '#c65378', stripe: '#f8dfe2', legs: '#3f5578', shoe: '#e9b53a' },
    transport: { skin: '#dba577', hair: '#26222c', cut: 'cap', top: '#4a7fc4', legs: '#3f4454', shoe: '#6b4227' }
  };

  function head(w, x = 0, y = -146, tilt = 0) {                       // the head is a little larger than life, so a face reads in a small window
    const s = w.skin, d = shade(s), h = w.hair, hd = shade(h), hl = light(h); let back = '', front = '';
    if (w.cut === 'bun') { back = o(2, -18, 7.2, 6.6, h) + o(0, -20, 3.4, 2.4, hl, 'opacity=".5"') + p('M-14 1 C-17 -18 -5 -19 2 -18 C16 -17 17 -4 14 4 Q0 10 -14 1Z', h); front = p('M-13 -2 C-14 -15 -5 -18 2 -17 C11 -16 14 -9 13 0 C11 -6 8 -10 3 -11 C-3 -11 -9 -9 -13 -2Z', h) + l('M-8 -11 Q-2 -15 6 -13', hl, 1, 'opacity=".5"'); }
    if (w.cut === 'short') { back = p('M-13 3 C-17 -16 -6 -19 2 -18 C15 -17 16 -4 13 4Z', hd); front = p('M-13.4 0 C-15 -15 -5 -19 3 -18 C13 -17 15 -7 13 1 C12 -4 11 -7 8 -9 C3 -8 -4 -8 -8 -10 C-11 -8 -12 -4 -13.4 0Z', h) + l('M-7 -14 Q0 -17 8 -13', hl, 1.2, 'opacity=".55"'); }
    if (w.cut === 'curly') { back = [[-11, -4, 5], [-12, -10, 5], [12, -4, 5], [13, -9, 5]].map(c => o(...c, c[2], h)).join(''); front = [[-9, -12, 5.4], [-3, -15.5, 5.8], [4, -16, 5.8], [10, -12.5, 5.4], [0, -11, 4.6], [6, -11, 4.4], [-6, -10.4, 4]].map(c => o(...c, c[2] * .95, h)).join('') + [[-4, -17], [4, -18], [9, -14]].map(c => o(...c, 1.8, 1.1, hl, 'opacity=".45"')).join(''); }
    if (w.cut === 'tail') { back = p('M8 -14 C22 -16 24 -2 19 12 C17 18 13 17 14 12 C17 2 15 -4 8 -6Z', h) + l('M13 -11 C19 -8 19 2 16.5 11', hd, 1.2) + p('M-13 4 C-17 -16 -6 -19 2 -18 C15 -17 16 -6 13 2Z', hd); front = p('M-13.4 3 C-16 -14 -6 -19 2 -18 C12 -17 15 -9 13.4 0 C11 -5 9 -8 4 -10 C0 -6 -8 -5 -11 -3 C-12 -1 -12.6 1 -13.4 3Z', h) + l('M-8 -9 Q-2 -14 6 -14', hl, 1.1, 'opacity=".6"'); }
    if (w.cut === 'cap') { back = p('M-13 3 C-16 -10 -6 -17 2 -17 C15 -17 16 -4 13 4Z', h); front = p('M-14 -6 C-14 -19 -5 -22 2 -21.5 C12 -21 15 -13 14 -6 Q0 -10 -14 -6Z', '#33557f') + p('M-14.4 -6.6 C-18 -6 -21 -4 -20 -2.6 C-13 -5.6 -2 -6.6 5 -8.6Z', '#274466') + l('M0 -21 Q1 -14 0 -8.6', '#274466', .9); }
    if (w.cut === 'silver') { back = p('M-15 6 C-19 -14 -7 -20 1 -19 C16 -19 19 -4 15 6 C12 10 9 8 9 4 L-9 4 C-9 8 -13 10 -15 6Z', '#cfccd8'); front = p('M-14.6 5 C-18 -14 -6 -20 2 -19 C14 -18 18 -7 14.6 5 C13 1 13 -4 10 -8 C4 -5 -2 -11 -5 -11 C-9 -9 -12 -4 -11.6 0 C-12 3 -13 5 -14.6 5Z', h) + l('M-9 -11 C-5 -16 3 -17 8 -13', '#fff', 1.3, 'opacity=".8"') + l('M-12 -6 q-1.6 4 -1 8', '#bdb9ca', .8); }
    if (w.hat) { front += p('M-22 -8 C-14 -13 14 -13 22 -8 C16 -4 -16 -4 -22 -8Z', '#e7c67e') + p('M-12.6 -9 C-12 -22 12 -22 12.6 -9 Q0 -6 -12.6 -9Z', '#f0d390') + p('M-12.6 -9 L-12.2 -12.6 Q0 -9.6 12.2 -12.6 L12.6 -9 Q0 -6 -12.6 -9Z', '#c65378'); }
    const face = p('M-12 -5 C-12.6 4 -8 13.4 0 13.6 C8 13.4 12.6 4 12 -5 C11 -14 -11 -14 -12 -5Z', s) + p('M5 -12 C13 -10 13 4 8 9 C5 12.6 2 13.6 0 13.6 C7 9 9 -2 5 -12Z', d, 'opacity=".34"')
      + o(-12.4, 1, 2.3, 3.2, s) + o(12.4, 1, 2.3, 3.2, d)
      + o(-6.6, 5, 3, 2.2, '#e8674e', 'opacity=".34"') + o(7, 5, 3, 2.2, '#e8674e', 'opacity=".34"')
      + (w.beard ? p('M-12 0 C-11 14 -4 17 0 17 C5 17 11.6 13 12 0 C10 5 7 5.4 4 5 Q0 3.4 -4 5 C-7 5.4 -10 5 -12 0Z', h) + l('M-3.4 7.6 Q0 9.8 3.6 7.6', '#8e3f37', 1.3) : l(w.old ? 'M-4 7 Q0 10 4.4 6.8' : 'M-4 6.8 Q.4 10.6 4.8 6.6', '#8e3f37', 1.3))
      + o(-4.4, -1, 1.25, 1.6, '#2b2030') + o(5, -1, 1.25, 1.6, '#2b2030') + l('M-6.6 -4.8 q2 -1.4 4 -.6 M3 -5.4 q2.2 -.8 4.2 .6', w.old ? '#b9b2bd' : hd, 1) + l('M.4 0 q1.6 2.6 -.6 3.2', d, 1)
      + (w.glasses ? `<g fill="#fff" fill-opacity=".25" stroke="#7c4a3a" stroke-width=".9"><circle cx="-4.6" cy="-.8" r="3.7"/><circle cx="5.2" cy="-.8" r="3.7"/><path d="M-.9 -1.2h2.4M-8.3 -1.4l-3.6 -.8M8.9 -1.4l3.4 -.8" fill="none"/></g>` : '');
    return `<g transform="translate(${x} ${y}) rotate(${tilt})">${back}${p('M-5 8 h10 v13 h-10z', d)}${face}${front}</g>`;
  }
  const hand = (x, y, s, r0 = 4.3) => o(x, y, r0, r0 * .92, s);
  const arm = (w, d, hx, hy, bare = '', sw = 9.6) => l(d, w.top, sw) + (bare ? l(bare, w.skin, 7) : '') + hand(hx, hy, w.skin);
  function torso(w) {
    const t = w.top, d = shade(t);
    return p('M-10 -128 C-17 -127 -21 -123 -21 -116 L-18 -72 Q0 -67 18 -72 L21 -116 C21 -123 17 -127 10 -128 Q0 -120 -10 -128Z', t)
      + (w.stripe ? [-117, -108, -99, -90, -81].map(y => l(`M-19.6 ${y} Q0 ${y + 5} 19.6 ${y}`, w.stripe, 2.6, 'opacity=".9"')).join('') : '')
      + p('M8 -127 C17 -127 21 -123 21 -116 L18 -72 Q12 -70 6 -69 C12 -88 13 -108 8 -127Z', d, 'opacity=".45"')
      + (w.apron ? p('M-9 -117 Q0 -113 9 -117 L11 -96 L15 -92 L16 -50 Q0 -45 -16 -50 L-15 -92 L-11 -96Z', w.apron) + p('M7 -115.4 L9 -117 L11 -96 L15 -92 L16 -50 L8 -48 C10 -70 10 -96 7 -115.4Z', '#c9a77a', 'opacity=".5"') + p('M-8 -80 H8 V-68 Q0 -65 -8 -68Z', '#f0dfbd') + l('M-9 -117 L-8 -127 M9 -117 L8 -127', w.apron, 2) : '')
      + (w.old ? '' : o(-10, -108, 3.2, 3.2, '#fff8e6') + l('M-11.6 -109 h3 q-.2 2.4 -1.5 2.4 q-1.4 0 -1.5 -2.4 M-8.6 -108.6 q1.4 0 .4 1.2', '#3f7a66', .8));
  }
  const legs = w => { const c = w.legs, d = shade(c); return p('M-17 -76 C-18 -50 -15 -30 -15 -6 H-4.6 C-4 -26 -2 -44 0 -60 C2 -44 4 -26 4.6 -6 H15 C15 -30 18 -50 17 -76Z', c) + p('M4 -76 H17 C18 -50 15 -30 15 -6 H10 C11 -30 10 -56 4 -76Z', d, 'opacity=".5"') + p('M-19 0 C-20 -6 -15 -8.4 -11 -8 L-4 -8 V0Z', w.shoe) + p('M19 0 C20 -6 15 -8.4 11 -8 L4 -8 V0Z', shade(w.shoe)); };
  const pot = (x, y, s = 1) => at(x, y, s, p('M-17 -11 H17 L15 4 Q14 7 10 7 H-10 Q-14 7 -15 4Z', '#3d7f9c') + p('M8 -11 H17 L15 4 Q14 7 10 7 H4 Q10 0 8 -11Z', '#275d78') + r(-19, -14, 38, 4.4, '#5b9db8', 2) + p('M-15 -14 C-12 -20 12 -20 15 -14Z', '#4a8ea9') + o(0, -20.4, 3, 2.2, '#e8ae2c') + l('M-12 -6 v6', '#a6d0de', 1.8, 'opacity=".7"'));
  const teapot = (x, y, s = 1) => at(x, y, s, p('M-11 -10 C-15 0 -10 7 0 7 C10 7 15 0 11 -10 C6 -13 -6 -13 -11 -10Z', '#f7ead0') + p('M4 -12 C15 -9 14 5 1 7 C9 2 10 -6 4 -12Z', '#cfae7c', 'opacity=".7"') + l('M11 -4 C17 -4 16 -11 21 -12', '#f0dfbd', 3.2) + l('M-11 -8 C-20 -10 -19 4 -10 3', '#e6d0a6', 2.4) + o(0, -12, 7, 2, '#e6d0a6') + o(0, -14.6, 2.2, 1.9, '#c65378') + g([[-4, -3], [3, -1], [-1, 3]].map(c => o(...c, 1.7, 1.7, '#7ea38d')).join('')));
  const cup = (x, y, s = 1, c = '#fff6e2') => at(x, y, s, o(0, 5, 7.4, 1.7, '#d8c49c') + p('M-5.4 -4 H5.4 C5.4 2 3 5 0 5 C-3 5 -5.4 2 -5.4 -4Z', c) + p('M1.6 -4 H5.4 C5.4 2 3 5 0 5 C2 3 2.4 0 1.6 -4Z', '#b99a68', 'opacity=".45"') + l('M5.2 -2.6 c4 -.6 3.6 4 -1 3.6', c, 1.3) + o(0, -4, 5.4, 1.3, '#a7683a'));
  const bag = (x, y, s = 1) => at(x, y, s, p('M-4 -20 C-8 -34 4 -40 8 -36 C2 -34 4 -24 2 -18Z', '#5c9a58') + p('M2 -18 C2 -32 12 -36 15 -30 C10 -30 9 -22 8 -18Z', '#76b068') + p('M-13 -18 C-18 -36 -11 -40 -8 -38 C-5 -36 -4 -26 -5 -18Z', '#d9984a') + l('M-13 -32 l5 -2 M-13 -27 l6 -2', '#f3cd8a', 1.3) + o(8, -19, 5, 5, '#d5503d') + p('M-17 -19 H16 L14 10 Q0 13 -15 10Z', '#dcb67c') + p('M6 -19 H16 L14 10 Q8 12 2 12 C7 2 8 -8 6 -19Z', '#a87d45', 'opacity=".55"') + l('M-17 -19 l4 3 4 -3 4 3 4 -3 4 3 4 -3 4 3 5 -3', '#c79c5e', 1));
  const broom = () => g(l('M0 -128 L0 -22', '#c58d4d', 3.6) + l('M1 -126 L1 -24', '#8f5f2c', 1) + p('M-7 -24 H7 L12 -2 Q0 2 -12 -2Z', '#e8b94a') + l('M-6 -18 L-9 -2 M-2 -18 L-3 -1 M2 -18 L3 -1 M6 -18 L9 -2', '#b5822c', 1) + r(-8, -26, 16, 5, '#c65378', 2));

  // the five helpers standing, each with the thing they bring
  function helper(kind) {
    const w = who[kind], s = w.skin, base = o(0, 0, 24, 4, '#1a1430', 'opacity=".28"') + legs(w);
    if (kind === 'company') return base + torso(w) + p('M-3.6 -126 L0 -112 L3.6 -126 L2 -128 H-2Z', '#fff4de') + l('M0 -111 V-73', shade(w.top), 1.2) + [-103, -92, -81].map(y => o(2.6, y, 1.2, 1.2, '#7a4f12')).join('') + head(w, 0, -146, -3)
      + arm(w, 'M16.5 -117 C27 -108 26 -98 16 -92', 10, -90) + arm(w, 'M-16.5 -117 C-28 -108 -27 -98 -16 -92', -10, -90) + r(-19, -91, 38, 3.4, '#8f5a30', 1.6) + r(-19, -91, 38, 1.2, '#c08a52', .6) + teapot(-6, -99, .82) + cup(12, -96, .8) + hand(-15, -89, s, 3.8) + hand(16, -89, s, 3.8);
    if (kind === 'meals') return base + torso(w) + head(w, 0, -146, 3)
      + arm(w, 'M16.5 -117 C28 -108 28 -98 20 -92', 18, -91) + arm(w, 'M-16.5 -117 C-28 -108 -28 -98 -20 -92', -18, -91) + pot(0, -89, 1.02) + o(-19, -93, 5.4, 4.4, '#e8ae2c') + o(19, -93, 5.4, 4.4, '#d59a1f');
    if (kind === 'cleaning') return base + at(24, 0, 1, broom()) + torso(w) + l('M-6 -127 L0 -120 L6 -127', shade(w.top), 1.6) + head(w, 0, -146, -4)
      + arm(w, 'M-16.5 -117 C-26 -108 -25 -100 -24 -92', -21, -66, 'M-24 -92 L-21 -68') + arm(w, 'M16.5 -117 C25 -112 28 -108 29 -102', 25, -92, 'M29 -102 L25 -93')
      + at(-22, -30, 1, p('M-13 -20 H13 L10 14 Q0 17 -10 14Z', '#e9a53a') + p('M4 -20 H13 L10 14 Q6 16 1 16 C6 4 6 -8 4 -20Z', '#b3711c', 'opacity=".55"') + o(0, -20, 13, 3, '#fff6e0') + [[-6, -22, 4], [1, -24, 5], [7, -22, 3.6]].map(c => o(...c, c[2] * .8, '#fff')).join('') + l('M-13 -20 C-12 -42 12 -42 13 -20', '#8b7a66', 1.4));
    if (kind === 'shopping') return base + torso(w) + p('M-7 -127 Q0 -119 7 -127 L4 -129 H-4Z', w.skin) + arm(w, 'M-16.5 -117 C-26 -110 -29 -102 -28 -94', -25, -68, 'M-28 -95 L-25 -70') + at(-25, -44, .9, l('M-8 -18 C-8 -30 8 -30 8 -18', '#3f7a66', 2.4) + p('M-14 -19 H14 L12 18 Q0 21 -12 18Z', '#6fa58f') + p('M5 -19 H14 L12 18 Q8 20 2 20 C7 6 8 -6 5 -19Z', '#3f7a66', 'opacity=".55"') + o(-1, 0, 5.5, 5.5, '#fff6e0') + l('M-4 -1.6 h5.4 q-.4 4 -2.7 4 q-2.3 0 -2.7 -4', '#3f7a66', 1.1)) + head(w, 0, -146, 3)
      + bag(17, -92, .95) + arm(w, 'M16.5 -117 C29 -108 29 -92 20 -84', 12, -82, 'M24 -88 Q19 -82 13 -82');
    return base + torso(w) + p('M-4 -127 L0 -116 L4 -127 L10 -128 L3 -106 H-3 L-10 -128Z', '#33557f') + l('M0 -106 V-73', '#33557f', 1.2) + head(w, 0, -146, -2)
      + arm(w, 'M16.5 -117 C27 -108 30 -104 33 -106', 31, -118, 'M33 -106 L31 -117') + at(31, -122, 1, `<circle r="3.6" cy="-2" fill="none" stroke="#d9dbe0" stroke-width="1.5"/>` + r(-1.4, 1, 2.8, 11, '#d9dbe0', 1) + r(1, 7, 3, 1.6, '#d9dbe0') + p('M-3 -5 l-9 4 -2 8 6 1 6 -8z', '#e8ae2c'))
      + arm(w, 'M-16.5 -117 C-27 -108 -27 -98 -18 -92', -12, -91) + p('M-30 -94 C-26 -99 -10 -98 -6 -94 L-9 -52 Q-18 -48 -27 -53Z', '#b9694f') + p('M-14 -97 Q-8 -97 -6 -94 L-9 -52 Q-14 -50 -18 -50 C-13 -64 -12 -82 -14 -97Z', '#7f3d2f', 'opacity=".55"') + hand(-12, -94, s, 4);
  }
  // company sits down: a chair or footstool and a cup
  function sitting(w, extra = '') {
    const c = w.legs, d = shade(c);
    return p('M-17 -62 C-20 -46 -19 -40 -16 -36 L-15 -6 H-5 L-3 -34 H3 L5 -6 H15 L16 -36 C19 -40 20 -46 17 -62Z', c) + p('M5 -60 L17 -62 C20 -46 19 -40 16 -36 L15 -6 H9 L9 -34 C10 -44 9 -52 5 -60Z', d, 'opacity=".5"') + p('M-19 0 C-20 -6 -15 -8.4 -11 -8 L-4 -8 V0Z', w.shoe) + p('M19 0 C20 -6 15 -8.4 11 -8 L4 -8 V0Z', shade(w.shoe)) + g(torso(w), 'transform="translate(0 18) scale(1 .96)"') + extra;
  }
  const cardigan = (c, dy = 0) => ({ ...who.parent, top: c });
  const bust = (w, tilt, front) => g(torso(w) + (w.old ? p('M-5 -128 L0 -108 L5 -128 L2 -130 H-2Z', '#fdf4e4') + l('M0 -108 V-72', shade(w.top), 1.2) + [-100, -90, -80].map(y => o(2.6, y, 1.1, 1.1, '#fdf4e4')).join('') : '') + head(w, 0, -144, tilt), 'transform="translate(0 18)"') + front;
  // the parent: reading alone, with a cup, at the table, ready to go out
  function parent(pose, day = 0) {
    const w = cardigan(['#8d7fc0', '#5f9bb0', '#c27a8a', '#7f9f62', '#8d7fc0', '#d08a4a', '#6c86c0'][day]), s = w.skin;
    if (pose === 'read') return sittingLow(w) + bust(w, 5, arm(w, 'M-17 -99 C-26 -88 -24 -76 -13 -70', -10, -69) + arm(w, 'M17 -99 C26 -88 24 -76 13 -70', 10, -69) + p('M0 -82 C-6 -87 -15 -87 -20 -84 L-18 -62 C-13 -65 -5 -65 0 -61 C5 -65 13 -65 18 -62 L20 -84 C15 -87 6 -87 0 -82Z', '#b9694f') + p('M0 -80 C-6 -84 -14 -85 -18 -82.6 L-16.6 -64 C-11 -66 -5 -66 0 -62Z M0 -80 C6 -84 14 -85 18 -82.6 L16.6 -64 C11 -66 5 -66 0 -62Z', '#fdf4e0') + l('M-14 -79 h9 M-14 -75 h9 M-13 -71 h8 M5 -79 h9 M5 -75 h9 M5 -71 h8', '#c9b48c', .9) + hand(-17, -68, s, 3.8) + hand(17, -68, s, 3.8));
    if (pose === 'chair') return sittingLow(w) + bust(w, -6, arm(w, 'M17 -99 C27 -88 25 -74 14 -68', 9, -67) + arm(w, 'M-17 -99 C-27 -88 -24 -78 -12 -76', -7, -76) + cup(-3, -80, .95));
    if (pose === 'table') return bust(w, 4, arm(w, 'M-17 -99 C-25 -88 -22 -78 -12 -74', -8, -73) + arm(w, 'M17 -99 C25 -88 22 -78 12 -74', 8, -73));
    if (pose === 'out') { const c = { ...w, hat: 1 }; return g(o(0, 0, 22, 4, '#1a1430', 'opacity=".28"') + legs(c) + p('M-20 -112 L-22 -52 Q0 -46 22 -52 L20 -112Z', c.top) + p('M8 -116 L20 -112 L22 -52 Q16 -49 10 -49 C14 -70 13 -96 8 -116Z', shade(c.top), 'opacity=".5"') + torso(c) + p('M-6 -128 L0 -112 L6 -128 L2 -130 H-2Z', '#fdf4e4') + l('M0 -112 V-48', shade(c.top), 1.2) + [-100, -84, -68].map(y => o(3, y, 1.4, 1.4, '#e8ae2c')).join('') + head(c, 0, -146, 3) + arm(c, 'M-16.5 -117 C-27 -106 -25 -94 -14 -88', -9, -87) + arm(c, 'M16.5 -117 C27 -106 26 -90 24 -80', 23, -77) + at(23, -58, 1, l('M-6 -10 C-6 -20 6 -20 6 -10', '#8c3b52', 1.8) + p('M-11 -11 H11 L13 8 Q0 11 -13 8Z', '#c65378') + r(-3, -6, 6, 4, '#e8ae2c', 1)), 'transform="scale(.95)"'); }
    return g(o(0, 0, 22, 4, '#1a1430', 'opacity=".28"') + legs(w) + torso(w) + p('M-5 -128 L0 -108 L5 -128 L2 -130 H-2Z', '#fdf4e4') + l('M0 -108 V-72', shade(w.top), 1.2) + [-100, -90, -80].map(y => o(2.6, y, 1.1, 1.1, '#fdf4e4')).join('') + head(w, 0, -146, -5) + arm(w, 'M16.5 -117 C28 -106 25 -94 13 -90', 8, -89) + arm(w, 'M-16.5 -117 C-28 -106 -24 -96 -12 -94', -7, -94) + cup(-1, -98, .95), 'transform="scale(.95)"');
  }
  const sittingLow = w => p('M-18 -62 C-23 -46 -21 -38 -17 -34 L-14 -7 H-4 L-3 -32 H3 L4 -7 H14 L17 -34 C21 -38 23 -46 18 -62Z', w.legs) + p('M6 -60 L18 -62 C23 -46 21 -38 17 -34 L14 -7 H8 L9 -32 C10 -44 9 -52 6 -60Z', shade(w.legs), 'opacity=".5"') + p('M-18 0 C-19 -6 -14 -9 -10 -8.6 L-3 -8 V0Z', w.shoe) + p('M18 0 C19 -6 14 -9 10 -8.6 L3 -8 V0Z', shade(w.shoe));

  // ---------- the room ----------
  function room(day) {
    const R = rnd(day * 911 + 77), V = [160, 84];
    const boards = Array.from({ length: 27 }, (_, i) => { const b = -56 + i * 16.6, e = V[0] + (b - V[0]) * 2.1; return l(`M${b} 142 L${e} 206`, '#7d4d28', .8, 'opacity=".55"'); }).join('') + Array.from({ length: 16 }, () => { const y = 146 + R() * 48, x = R() * 320, w = 8 + R() * 16; return l(`M${x} ${y} h${w}`, R() > .5 ? '#e3b078' : '#8d5a30', .7, 'opacity=".5"'); }).join('');
    const shell = r(-4, -8, 328, 214, 'url(#wallG)') + r(28, 10, 264, 134, 'url(#paper)')
      + p('M-4 -10 H324 L290 12 H30Z', '#f3e7cb') + l('M30 12.6 H290', '#fff8e8', 2.2) + l('M30 15 H290', '#c9ae79', .8)
      + p('M30 112 H290 V142 H30Z', '#9cb796') + Array.from({ length: 14 }, (_, i) => l(`M${40 + i * 19} 116 V141`, '#7f9e7c', .8)).join('') + r(30, 110, 260, 3.4, '#b9cdb0') + r(30, 139, 260, 4, '#ecdfbf')
      + p('M-4 -9 L30 12 V142 L-4 158Z', 'url(#sideL)') + p('M-4 112.6 L30 110 V142 L-4 158Z', '#7f9d7b') + p('M324 -9 L290 12 V142 L324 158Z', 'url(#sideR)') + p('M324 112.6 L290 110 V142 L324 158Z', '#728f70')
      + p('M30 142 H290 L330 162 V206 H-10 V162Z', 'url(#floorG)') + g(boards, 'clip-path="polygon(0 0)"'.replace('clip-path="polygon(0 0)"', 'clip-path="url(#floorClip)"'));
    // kitchen corner: morning
    const jars = [['#e9b53a', 5], ['#c65378', 4.4], ['#7ea38d', 5]].map(([c, w], i) => r(38 + i * 9, 47.6, w + 2, 9, '#f8f0dc', 1.6) + r(38 + i * 9, 51, w + 2, 5.6, c, 1.2) + r(38.6 + i * 9, 46, w + .8, 2.2, '#8f5a30', .8)).join('');
    const kitchen = r(32, 70, 74, 24, 'url(#tile)') + r(32, 57, 72, 3.2, '#b67a44') + r(32, 60, 72, 1.4, '#7d4d28', 0, 'opacity=".6"') + l('M40 61 v5 M96 61 v5', '#7d4d28', 1.6) + jars
      + o(74, 50.4, 6.4, 6.4, '#f8f0dc') + o(74, 50.4, 4.2, 4.2, '#5b8fb4', 'opacity=".55"') + o(84, 50.6, 6, 6, '#fdf6e6') + o(84, 50.6, 3.8, 3.8, '#c65378', 'opacity=".4"') + r(92, 50, 8, 7, '#c56a45', 1.4) + l('M94 50 q-4 -6 -2 -9 M96 50 q0 -7 2 -10 M97 50 q4 -5 6 -5', '#5c8f58', 1.8)
      + [48, 58, 68, 82].map((x, i) => l(`M${x} 60 v3.4`, '#6b4a2c', .8) + p(`M${x - 3.4} 63 h6.8 c0 4 -1.4 6 -3.4 6 c-2 0 -3.4 -2 -3.4 -6z`, ['#f7ead0', '#7ea38d', '#e9b53a', '#d9694a'][i]) + l(`M${x + 3} 64 c3 0 2.6 3 -.4 3`, ['#f7ead0', '#7ea38d', '#e9b53a', '#d9694a'][i], 1)).join('')
      + o(66, 152, 44, 5, '#2a1830', 'opacity=".3" filter="url(#soft)"') + r(30, 96, 76, 53, '#55897a') + r(30, 96, 76, 6, '#3c6a5d', 0, 'opacity=".7"') + [[33, 23], [58, 23], [83, 21]].map(([x, w]) => r(x, 104, w, 40, '#649a89', 1.5) + r(x + 2.6, 107, w - 5.2, 34, '#588d7d', 1) + o(x + w - 4, 124, 1.3, 1.3, '#efd08a')).join('') + r(30, 146, 76, 4, '#2f4f46')
      + p('M27 91 H108 V96.6 H27Z', '#d9a565') + p('M27 91 H108 V92.8 H27Z', '#f2cf98') + r(27, 96.4, 81, 1.4, '#7a4c25', 0, 'opacity=".55"')
      + r(88, 81, 13, 10, '#ecd9ae', 2) + l('M90 84 h9 M90 87 h7', '#c9a86d', .8) + p('M34 91 C33 84 35 82 38 82 C41 82 43 84 42 91Z', '#c56a45') + l('M36 82 q-3 -6 -5 -7 M38 82 v-9 M40 82 q3 -5 5 -6', '#7a4c25', 1.4)
      + l('M99 104 v22 M93 104 v20', '#fbf4e4', 5) + l('M91 110 h10 M91 116 h10', '#d9694a', 1.2);
    // back window with the garden behind: midday
    const back = r(127, 26, 66, 56, '#fdf6e6', 1.5) + r(130, 29, 60, 48, 'url(#skyIn)') + p('M130 62 C138 54 146 58 152 55 C162 49 172 58 190 52 V77 H130Z', '#8fb48f') + p('M130 70 C142 62 154 68 164 64 C174 61 182 66 190 63 V77 H130Z', '#5f8f6c') + l('M176 70 C174 58 178 50 175 40 M175 52 q6 -5 8 -10', '#8a7a64', 2) + [[172, 40, 9], [181, 41, 7], [176, 35, 8]].map(c => o(...c, c[2] * .6, '#6f9f74')).join('')
      + r(158.6, 29, 2.8, 48, '#fdf6e6') + r(130, 51, 60, 2.4, '#fdf6e6') + r(124, 80, 72, 4, '#fdf6e6', 1) + r(124, 83.4, 72, 1.4, '#a98d5b', 0, 'opacity=".5"')
      + p('M122 24 H140 C140 46 136 62 126 70 L122 78Z', '#f0d492', 'opacity=".92"') + p('M198 24 H180 C180 46 184 62 194 70 L198 78Z', '#f0d492', 'opacity=".92"') + l('M127 26 C127 44 126 58 124 70 M133 26 C133 44 130 58 126 68 M193 26 C193 44 194 58 196 70 M187 26 C187 44 190 58 194 68', '#cda75a', 1, 'opacity=".7"') + r(119, 21.6, 82, 2.6, '#8f5a30', 1.3) + o(119, 23, 2.4, 2.4, '#8f5a30') + o(201, 23, 2.4, 2.4, '#8f5a30');
    // sideboard under the back window
    const board = r(124, 108, 72, 38, '#a7693a', 1.5) + r(122, 105, 76, 4.4, '#c98a4f', 1) + [126, 150, 174].map(x => r(x, 112, 20, 28, '#985c30', 1) + o(x + 10, 125, 1.4, 1.4, '#efd08a')).join('');
    // reading corner: evening
    const spines = ['#c65378', '#e9b53a', '#4a7fc4', '#f3e3c0', '#5c8f7c', '#d9694a', '#8d7fc0', '#33557f', '#e9c98b'];
    const shelf = y => { let x = 224, out = ''; while (x < 255) { const w = 2.6 + R() * 2.4, h = 11 + R() * 5; out += r(x, y - h, w, h, spines[Math.floor(R() * 9)], .5) + l(`M${x + .9} ${y - h + 2} v${h - 4}`, '#fff', .5, 'opacity=".4"'); x += w + .3; if (R() > .86) x += 4; } return out; };
    const books = r(218, 48, 44, 98, '#8f5a30', 1.5) + r(221, 51, 38, 92, '#5f3719') + shelf(70) + shelf(92) + shelf(114) + [70, 92, 114].map(y => r(221, y, 38, 2.6, '#b67a44')).join('') + r(215, 45.4, 50, 3.6, '#b67a44', 1) + p('M230 45.6 C229 40 231 38 235 38 C239 38 241 40 240 45.6Z', '#f7ead0') + l('M233 38 C231 32 226 30 224 32 M235 38 C235 30 236 27 239 25 M237 38 C240 33 244 32 246 34', '#5c8f58', 1.7)
      + g(r(268, 34, 17, 22, '#b67a44', 1) + r(270, 36, 13, 18, '#bfe0e2') + p('M270 48 q4 -3 7 -1 t6 -1 V54 H270Z', '#3d7f9c') + p('M270 44 q5 -4 9 0Z', '#e8c98a'), 'transform="rotate(' + (R() * 5 - 2.5).toFixed(1) + ' 276 45)"') + g(o(276, 71, 7, 8.6, '#8f5a30') + o(276, 71, 5.2, 6.8, '#fbf1dc') + o(276, 69.6, 2.4, 2.7, '#c9a27c') + p('M272 77 q4 -6 8 0z', '#8d7fc0'));
    const rug = o(262, 183, 62, 14, '#7e2f3f') + o(262, 182.4, 57, 12.4, '#b2465a') + o(262, 182.4, 50, 10.4, '#f0d9ae') + o(262, 182.4, 46, 9.2, '#3f7a78') + Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283; return o((262 + Math.cos(a) * 53.6).toFixed(1), (182.4 + Math.sin(a) * 11.4).toFixed(1), 1.4, .8, '#f0c34a'); }).join('');
    const plant = p('M12 168 H32 L29 190 Q22 193 15 190Z', '#d98a5a') + p('M24 168 H32 L29 190 Q26 192 22 192 C26 184 26 176 24 168Z', '#9a5030', 'opacity=".5"') + [[-26, 1], [-10, 1.15], [8, 1.05], [24, .92]].map(([a, s], i) => `<g transform="translate(22 170) rotate(${a}) scale(${s})">` + p('M0 0 C-8 -14 -7 -34 0 -46 C7 -34 8 -14 0 0Z', i % 2 ? '#5c9068' : '#477a58') + l('M0 0 V-40', '#9cc49a', .8) + '</g>').join('');
    const clip = `<clipPath id="floorClip"><path d="M30 142 H290 L330 162 V206 H-10 V162Z"/></clipPath>`;
    return clip + shell + l('M30 14 V142 M290 14 V142', '#a98d5b', .9, 'opacity=".6"') + kitchen + back + board + books + rug + (day % 3 === 1 ? '' : g(plant, 'transform="translate(-4 4)"'));
  }
  const kettle = p('M50 91 C46 84 48 76 58 76 C68 76 70 84 66 91Z', '#e8ae2c') + p('M60 76 C68 77 70 84 66 91 H60 C64 86 64 80 60 76Z', '#a87214', 'opacity=".55"') + l('M66 84 C71 84 70 79 74 78', '#d69c22', 2.6) + l('M51 78 C52 68 64 68 65 78', '#4c3a2a', 1.6) + r(54, 74.4, 8, 2, '#c98c18', 1) + o(58, 73.6, 1.7, 1.5, '#4c3a2a') + l('M52.6 82 q1 -3 3 -3.6', '#fff2c8', 1.2) + r(46, 90, 24, 1.8, '#3b3238', .8);
  // things that stand in front of people
  function front(day) {
    const flowers = [['#f3c531', '#e0a81a'], ['#e98aa0', '#c65378'], ['#f3c531', '#e0a81a'], ['#fff4de', '#e9b53a'], ['#a493d8', '#7a69b8'], ['#f3c531', '#e0a81a'], ['#ef8f6a', '#d9694a']][day];
    const table = o(160, 190, 38, 6, '#22122a', 'opacity=".42" filter="url(#soft)"') + p('M154 170 H166 L170 189 H150Z', '#7d4d28') + p('M123 141 C121 156 120 166 122 176 q5 4 9.6 0 q4.6 4.4 9.4 .6 q4.8 4 9.6 .4 q4.8 3.6 9.6 0 q4.8 3.6 9.6 -.4 q4.6 3.6 9.4 -.6 q4.6 4 9 0 C200 166 199 156 197 141Z', 'url(#gingham)') + p('M123 141 C121 156 120 166 122 176 q5 4 9.6 0 q4.6 4.4 9.4 .6 q4.8 4 9.6 .4 q4.8 3.6 9.6 0 q4.8 3.6 9.6 -.4 q4.6 3.6 9.4 -.6 q4.6 4 9 0 C200 166 199 156 197 141Z', 'url(#cloth)') + l('M136 150 C134 160 136 168 134 175 M150 151 C149 160 151 168 150 176 M170 151 C171 160 169 168 170 176 M185 150 C187 160 184 168 187 175', '#a37c2c', .9, 'opacity=".4"') + o(160, 141, 37.4, 8.6, '#fbf4e4') + o(160, 141, 37.4, 8.6, 'url(#gingham)', 'opacity=".75"') + l('M123 141.6 A37.4 8.6 0 0 0 197 141.6', '#c99a35', .9, 'opacity=".7"');
    const vase = at(160, 138, .9, o(0, 1, 8, 2, '#7d5a1c', 'opacity=".35"') + p('M-4 0 C-8 -6 -5 -11 -3 -14 H3 C5 -11 8 -6 4 0Z', '#5b9db8') + l('M-3 -9 q-1 3 0 6', '#cfe8ee', 1) + l('M-1 -14 C-3 -22 -8 -24 -10 -28 M0 -14 V-32 M1 -14 C4 -22 8 -23 10 -27', '#4f7f52', 1.2) + [[-10, -28], [-7, -24], [0, -33], [-3, -28], [3, -27], [10, -27], [7, -23], [0, -23]].map(([x, y], i) => o(x, y, 3.1, 2.9, flowers[i % 2])).join(''));
    return table + vase;
  }
  const armchair = o(266, 187, 40, 6, '#22122a', 'opacity=".42" filter="url(#soft)"') + p('M239 146 C236 118 243 106 266 106 C289 106 296 118 293 146 V170 H239Z', 'url(#chair)') + p('M246 146 C244 122 250 113 266 113 C282 113 288 122 286 146 V166 H246Z', '#cf7056') + [[256, 126], [276, 126], [266, 122], [266, 134]].map(c => o(...c, 1.4, 1.2, '#8f3a2c')).join('') + p('M244 154 H288 V170 H244Z', '#d87e62') + l('M245 155 H287', '#eba184', 1.4) + l('M242 186 v-6 M290 186 v-6', '#5f3719', 4);
  const chairArms = p('M234 146 C234 138 247 138 247 147 V182 H235Z', '#c25d45') + p('M298 146 C298 138 285 138 285 147 V182 H297Z', '#9c4231') + p('M247 168 H285 V182 H247Z', '#a94a36') + l('M247 169 H285', '#7d2f24', 1.2) + o(240.6, 142.6, 5.4, 3.4, '#dc8468') + o(291.4, 142.6, 5.4, 3.4, '#b8563f');
  const standLamp = l('M297 178 V88', '#5f4326', 2.2) + o(297, 179, 8, 2.2, '#5f4326') + p('M291 62 H303 L310 88 H284Z', '#f6dfa4') + p('M299 62 H303 L310 88 H301Z', '#cfae66', 'opacity=".5"') + r(283.6, 87, 27, 2, '#c99a35', 1) + l('M291 90 v7', '#c99a35', .8) + o(291, 98, 1.2, 1.2, '#c99a35');
  const pendant = g(l('M160 -30 V18', '#3b3238', 1.2) + p('M146 34 C146 22 152 18 160 18 C168 18 174 22 174 34Z', '#d9694a') + p('M162 18 C169 19 174 23 174 34 H166 C168 28 166 22 162 18Z', '#8f3a2c', 'opacity=".55"') + o(160, 34, 14, 2.4, '#ffe9ae') + l('M150 27 q2 -5 6 -6', '#f5b59c', 1.2), 'transform="translate(0 15)"');
  const wallLamp = g(l('M58 -20 V30', '#3b3238', 1.1) + p('M47 42 C47 33 52 30 58 30 C64 30 69 33 69 42Z', '#4f8a78') + p('M60 30 C65 31 69 34 69 42 H63 C64 37 63 33 60 30Z', '#2c5a4c', 'opacity=".6"') + o(58, 42, 11, 2, '#ffe9ae'), 'transform="translate(0 11)"');
  const curtains = p('M-4 -6 H19 C19 40 16 74 8 98 C7 128 10 170 8 206 H-4Z', 'url(#curtL)') + p('M324 -6 H301 C301 40 304 74 312 98 C313 128 310 170 312 206 H324Z', 'url(#curtL)') + l('M3 -4 C4 40 3 70 2 98 M9 -4 C9 40 8 72 4 97 M15 -4 C15 38 12 70 6 97 M3 104 C2 140 5 170 4 204', '#3d6454', 1.2, 'opacity=".6"') + l('M317 -4 C316 40 317 70 318 98 M311 -4 C311 40 312 72 316 97 M305 -4 C305 38 308 70 314 97 M317 104 C318 140 315 170 316 204', '#3d6454', 1.2, 'opacity=".6"') + p('M-4 95 C2 98 6 98 10 95 L9 102 C5 105 1 105 -4 102Z', '#e9b53a') + p('M324 95 C318 98 314 98 310 95 L311 102 C315 105 319 105 324 102Z', '#e9b53a');
  const footstool = o(0, 0, 26, 4, '#1a1430', 'opacity=".28"') + r(-19, -42, 38, 30, '#4f8a78', 7) + r(-19, -42, 38, 10, '#76ab98', 5) + l('M-13 -12 V-1 M13 -12 V-1', '#5f3719', 4);

  // who is where, in each of the three parts of the day (S = size of a person in the room)
  const S = .73;
  function scene(slot, kind, day, alone) {                                    // returns [behind the furniture, before it]
    const w = kind && who[kind], out = kind === 'transport';
    if (slot === 0) return kind ? [at(85, 178, S, parent(out ? 'out' : 'cup', day)) + at(37, 182, S, helper(kind)), ''] : ['', ''];
    if (slot === 1) { if (!kind) return ['', ''];
      const mum = out ? at(134, 178, S, parent('out', day)) : at(143, 180, S, parent('table', day));
      if (kind === 'company') return [mum + at(180, 180, S, bust(w, -5, p('M-3.6 -108 L0 -94 L3.6 -108 L2 -110 H-2Z', '#fff4de') + arm(w, 'M-17 -99 C-25 -88 -22 -78 -12 -74', -9, -73) + arm(w, 'M17 -99 C25 -88 24 -78 14 -74', 10, -73))), cup(150, 141, .72) + cup(176, 142, .72)];
      return [mum + at(out ? 184 : 185, 178, S, helper(kind)), out ? '' : cup(146, 142, .72)]; }
    if (!kind) return ['', alone ? at(266, 184, S, parent('read', day)) : '', 1];   // the parent stands once in a day, where the visit is; alone only on a day without one
    if (out) return ['', at(284, 190, S, parent('out', day)) + at(240, 192, S, helper(kind)), 0];
    if (kind === 'company') return ['', at(266, 184, S, parent('chair', day)), 1, at(232, 194, S, footstool + sitting(w, g(p('M-3.6 -126 L0 -112 L3.6 -126 L2 -128 H-2Z', '#fff4de') + head(w, 0, -146, 5), 'transform="translate(0 18)"') + arm(w, 'M-18 -100 C-28 -88 -25 -76 -13 -72', -9, -71) + arm(w, 'M18 -100 C28 -88 24 -80 12 -78', 7, -77) + cup(3, -81, .95)))];
    return ['', at(270, 184, S, parent('chair', day)), 1, at(233, 194, S, helper(kind))];
  }
  const cat = p('M-9 0 C-13 -10 -8 -20 0 -21 C9 -20 12 -8 9 0Z', '#e2914a') + p('M2 -20 C10 -18 12 -8 9 0 H3 C8 -6 7 -14 2 -20Z', '#a85c22', 'opacity=".5"') + p('M-8 -24 L-8.4 -33 L-3 -29 H3 L8.4 -33 L8 -24 C8 -17 4 -15 0 -15 C-4 -15 -8 -17 -8 -24Z', '#e9a05a') + l('M-3 -29 v3 M0 -29.4 v3.6 M3 -29 v3', '#b5672c', 1) + l('M9 -2 C18 -2 20 -8 16 -14', '#e2914a', 3.4) + l('M-3.6 -23.4 q-1.4 1.4 -2.6 0 M6 -23.4 q-1.4 1.4 -2.6 0', '#4a2a18', .9) + l('M-1 -20.6 q1 1 2 0', '#4a2a18', .8) + p('M-5 -14 C-3 -8 3 -8 5 -14 C3 -4 -3 -4 -5 -14Z', '#fbe6c8');


  // ---------- outside: dusk colours ----------
  const blade = (x, y, a, len, c, w = 3) => `<path d="M0 0 C${w} ${-len * .3} ${w * 1.3} ${-len * .7} ${w * .3} ${-len} C${-w * .4} ${-len * .7} ${-w * .5} ${-len * .3} 0 0Z" fill="${c}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})"/>`;
  const ball = (x, y, s, c = '#f6c62f') => o(x.toFixed(1), y.toFixed(1), s, s * .96, '#c98a12') + o((x - s * .12).toFixed(1), (y - s * .16).toFixed(1), (s * .86).toFixed(1), (s * .82).toFixed(1), c) + o((x - s * .3).toFixed(1), (y - s * .36).toFixed(1), (s * .36).toFixed(1), (s * .3).toFixed(1), '#ffe88a');
  // golden wattle: sickle leaves and round flower heads in bunches along each twig
  const sprig = (R, x, y, a, len) => { let leaves = '', balls = '', stem = `M${x} ${y}`; const n = Math.round(len / 10), rad = a * Math.PI / 180;
    for (let i = 1; i <= n; i++) { const t = i / n, px = x + Math.sin(rad) * len * t, py = y - Math.cos(rad) * len * t + t * t * len * .2; stem += ` L${px.toFixed(1)} ${py.toFixed(1)}`; const side = i % 2 ? 1 : -1;
      leaves += blade(px, py, a + side * (34 + R() * 30), 26 + R() * 14, ['#4f8a6c', '#3c7159', '#74ac8c', '#2f5d4b'][Math.floor(R() * 4)], 4.4);
      for (let k = 0; k < 5; k++) { const q = a - side * (40 + R() * 40), e = q * Math.PI / 180, dd = 5 + k * 3.6; balls += ball(px + Math.sin(e) * dd + (R() - .5) * 4, py - Math.cos(e) * dd + (R() - .5) * 5, 3.1 + R() * 1.7, R() > .35 ? '#f8ca34' : '#efb51c'); } }
    return l(stem, '#5a4634', 1.9) + leaves + balls; };
  const wattle = () => { const R = rnd(4242); return l('M344 -14 C316 20 280 40 236 48 C196 55 160 52 118 66', '#4d3b2c', 6) + l('M306 24 C304 70 312 120 300 176 C296 200 300 222 292 246', '#4d3b2c', 5) + l('M246 47 C240 74 236 96 222 118', '#4d3b2c', 3.6)
      + [[118, 66, -104, 62], [150, 57, -150, 66], [160, 55, -48, 44], [196, 53, -166, 70], [222, 118, -160, 66], [230, 98, -118, 58], [238, 78, 166, 60], [262, 44, -166, 74], [276, 38, -40, 40], [304, 60, -124, 62], [306, 92, 150, 60], [308, 120, -140, 68], [303, 160, 160, 62], [300, 180, -146, 66], [297, 214, 168, 62], [292, 246, -166, 66]].map(c => sprig(R, ...c)).join(''); };
  const gum = () => { const R = rnd(777), leaf = (cx, cy, rx, ry, n) => { let out = ''; for (let k = 0; k < 3; k++) for (let i = 0; i < n; i++) { const a = R() * 6.283, d = Math.sqrt(R()) * (1.05 - k * .13); out += blade(cx + Math.cos(a) * rx * d - k * 4, cy + Math.sin(a) * ry * d - k * 7, 140 + R() * 80, 24 + R() * 17, [['#26454f', '#2c4f55', '#223d49'], ['#3a6668', '#32595d', '#44736f'], ['#5d9187', '#6fa193', '#8ab3a0']][k][Math.floor(R() * 3)], 4.6); } return out; };
    return p('M96 640 C104 520 92 420 104 320 C112 240 96 170 118 90 L132 92 C124 170 140 236 136 320 C134 420 150 520 158 640Z', '#a9a7b4') + p('M126 640 C128 520 118 420 124 320 C130 240 116 170 128 91 L132 92 C124 170 140 236 136 320 C134 420 150 520 158 640Z', '#6f7189') + p('M130 180 C160 140 178 126 206 106 L212 114 C186 136 166 160 136 212Z', '#7d7e94') + l('M106 430 q8 30 4 66 M118 380 q-6 -30 0 -60 M112 540 q6 24 2 50', '#d9d3d0', 5, 'opacity=".55"') + l('M130 420 q6 40 6 90', '#565a75', 4, 'opacity=".6"') + leaf(96, 70, 92, 50, 62) + leaf(196, 92, 50, 34, 34) + leaf(70, 142, 70, 34, 34); };
  // stepping stones across the lawn, and a little grass
  const path = () => { const R = rnd(99); let out = '', x = -30; while (x < 1300) { const w = 58 + R() * 52, y = 12 + R() * 4, k = 6 + R() * 4; out += p(`M${x + 9} ${y} C${x + w * .4} ${y - 4} ${x + w * .7} ${y - 3} ${x + w - 7} ${y} C${x + w + 5} ${y + 5} ${x + w + 3} ${y + 14} ${x + w - 9} ${y + 17} C${x + w * .6} ${y + 20} ${x + w * .3} ${y + 20} ${x + 5} ${y + 17} C${x - 6} ${y + 12} ${x - 4} ${y + 4} ${x + 9} ${y}Z`, '#14312f', 'opacity=".45" transform="translate(0 4)"') + p(`M${x + 9} ${y} C${x + w * .4} ${y - 4} ${x + w * .7} ${y - 3} ${x + w - 7} ${y} C${x + w + 5} ${y + 5} ${x + w + 3} ${y + 14} ${x + w - 9} ${y + 17} C${x + w * .6} ${y + 20} ${x + w * .3} ${y + 20} ${x + 5} ${y + 17} C${x - 6} ${y + 12} ${x - 4} ${y + 4} ${x + 9} ${y}Z`, ['#86a097', '#7a958e', '#93aaa0', '#748f8a'][Math.floor(R() * 4)]) + l(`M${x + 14} ${y + 2} q${w * .3} -3 ${w * .6} -1`, '#c3d1c2', 1.6, 'opacity=".55"'); x += w + 7 + k; }
    for (let i = 0; i < 150; i++) { const gx = R() * 1280, gy = R() > .5 ? 12 + R() * 6 : 38 + R() * 8; out += blade(gx, gy, (R() - .5) * 60, 8 + R() * 7, ['#4f8069', '#3c6e5f', '#6a9a7f'][i % 3], 2); } return out; };
  function planter(day, weekly) {                                      // leaves for every day; wattle flowers above a time that comes back every week
    const R = rnd(day * 53 + 9); let out = '';
    for (let i = 0; i < 74; i++) { const x = 4 + i / 74 * 292 + R() * 5, h = 9 + R() * 13; out += blade(x, 37, (R() - .5) * 74, h, ['#3f7a5e', '#2f5f4c', '#5a9472', '#4a8767'][Math.floor(R() * 4)], 3 + R() * 1.6); }
    for (let i = 0; i < 9; i++) { const x = 10 + R() * 280, y = 18 + R() * 12; out += o(x, y, 2.4, 2.2, ['#c9b9e8', '#e9a3b3', '#f2e6d4'][day % 3]); }
    [50, 150, 250].forEach((c, s) => { if (!weekly[s]) return; let b = ''; for (let i = 0; i < 9; i++) b += blade(c - 34 + i * 8.5, 38, (i - 4) * 11 + R() * 8, 19 + R() * 8, ['#5c9778', '#3c7159'][i % 2], 3); for (let i = 0; i < 19; i++) b += ball(c - 37 + R() * 74, 13 + R() * 17, 3.1 + R() * 1.8); out += `<g class="bloom" data-s="${s}">${b}</g>`; });
    return out;
  }
  const hedge = (seed, w, n, tones) => { const R = rnd(seed); let out = ''; for (let i = 0; i < n; i++) { const x = i / n * w + R() * 14, y = 26 + R() * 14, k = 12 + R() * 13; out += o(x.toFixed(0), y.toFixed(0), k.toFixed(0), (k * .74).toFixed(0), tones[Math.floor(R() * tones.length)]); } for (let i = 0; i < n * 2.2; i++) { const x = R() * w, y = 10 + R() * 26; out += R() > .62 ? l(`M${x.toFixed(0)} ${(y + 10).toFixed(0)} l${((R() - .5) * 6).toFixed(0)} -14`, '#9d8fd0', 2.6) : blade(x, y + 12, (R() - .5) * 90, 9 + R() * 8, ['#4f8069', '#6a9a7f'][i % 2], 2.6); } return out; };
  const door = () => p('M14 196 H118 L128 210 H4Z', '#8b8f9c') + p('M4 210 H128 V218 H4Z', '#5b6076') + r(22, 186, 88, 11, '#a9acb6') + r(22, 193, 88, 4, '#6b7086')
    + r(24, 26, 84, 162, '#efe6d2', 2) + r(28, 30, 76, 158, '#b9ad93', 1) + r(33, 35, 66, 152, '#e5a823', 1.5) + p('M80 35 H99 V187 H86Z', '#b87f12', 'opacity=".4"')
    + r(40, 42, 52, 54, '#7a4d18', 26) + r(42.4, 44.4, 47.2, 49.2, '#ffdf94', 23.6) + p('M44 78 C52 70 58 80 66 74 C74 68 80 78 88 74 C86 88 78 93.6 66 93.6 C54 93.6 46 88 44 78Z', '#7ea38d') + l('M66 44.4 V93.6 M43 68 H89', '#7a4d18', 1.8) + ball(66, 62, 4.6) + ball(58, 66, 3.6) + ball(74, 66, 3.8)
    + r(41, 104, 22, 74, '#cf9318', 2) + r(69, 104, 22, 74, '#c78c14', 2) + l('M42.4 177 V105.4 H62 M70.4 177 V105.4 H90', '#f7cf6b', 1.2) + r(52, 118, 28, 7, '#7a4d18', 2) + r(54, 120, 24, 3, '#3b2410', 1.5) + o(91, 130, 3, 3, '#7a4d18') + o(90.4, 129.4, 1.5, 1.4, '#ffe8b0')
    + r(12, 60, 5, 5, '#33424f') + p('M7 65 H22 L20 82 H9Z', '#ffd98a') + p('M5 66 L14.5 57 L24 66Z', '#33424f') + r(8, 81, 13, 3, '#33424f') + l('M14.5 66 V82', '#b87f12', 1)
    + r(38, 181, 56, 6, '#7e4a45', 1) + p('M108 178 H126 L123 200 H111Z', '#c8744e') + p('M119 178 H126 L123 200 H117Z', '#8c4632', 'opacity=".6"') + [[-38, 20], [-16, 26], [4, 28], [24, 25], [44, 18]].map(([a, h], i) => blade(117, 179, a, h + 8, ['#5c9778', '#3c7159'][i % 2], 4)).join('') + [[108, 158], [115, 150], [124, 156], [120, 146], [128, 164], [111, 166]].map(([x, y]) => ball(x, y, 4)).join('');
  const letterbox = () => o(280, 312, 170, 9, '#071c1e', 'opacity=".5"') + r(252, 120, 56, 194, '#8a6038', 2) + r(284, 120, 24, 194, '#5a3a21') + l('M262 130 V306 M272 134 V300', '#a57a4c', 1.4, 'opacity=".6"')
    + p('M548 40 H556 V96 H548Z', '#a9b6b4') + p('M556 38 C574 32 590 46 606 38 V70 C590 78 574 64 556 70Z', '#d9573f') + p('M556 58 C574 52 590 66 606 58 V70 C590 78 574 64 556 70Z', '#a83c2e', 'opacity=".6"')
    + p('M6 10 H554 L544 128 Q280 136 16 128Z', '#e2a326') + p('M6 10 H554 L551 44 Q280 52 9 44Z', '#f2bd43') + p('M420 10 H554 L544 128 Q470 132 400 132 C430 90 432 50 420 10Z', '#a87312', 'opacity=".38"') + l('M9 46 Q280 54 551 46 M13 88 Q280 96 547 88', '#b67f1c', 2, 'opacity=".75"') + r(0, 0, 560, 17, '#ffd769', 7) + r(0, 9, 560, 8, '#c98f1f', 4) + r(22, 1, 516, 9, '#33200a', 4.5) + [[24, 30], [536, 30], [28, 112], [532, 112]].map(c => o(...c, 3.4, 3.4, '#8a5f14') + o(c[0] - .8, c[1] - 1, 1.4, 1.2, '#ffe9a8')).join('');
  const fence = () => { const R = rnd(55); let back = '', out = ''; for (let x = -20; x < 1300; x += 30) { const h = (R() - .5) * 5, a = ((R() - .5) * 1.6).toFixed(2); out += `<g transform="rotate(${a} ${x + 11} 132)">` + p(`M${x} 132 V${26 + h} L${x + 11} ${11 + h} L${x + 22} ${26 + h} V132Z`, ['#6f958d', '#688d86', '#789e95'][Math.floor(R() * 3)]) + p(`M${x + 11} ${11 + h} L${x + 22} ${26 + h} V132 H${x + 15} V${28 + h}Z`, '#476c69', 'opacity=".55"') + l(`M${x + 4} ${34 + h} V120`, '#a3c0b3', 1, 'opacity=".45"') + '</g>'; }
    back = r(-10, 48, 1300, 9, '#3f6461') + r(-10, 96, 1300, 9, '#3f6461'); for (let i = 0; i < 240; i++) out += blade(R() * 1280, 134, (R() - .5) * 70, 12 + R() * 16, ['#1f4a44', '#2b5d52', '#3b7363'][i % 3], 3); return back + out; };

  return { defs, who, helper, parent, room, front, kettle, armchair, chairArms, standLamp, pendant, wallLamp, curtains, scene, cat, wattle, gum, path, planter, hedge, door, letterbox, fence, at, o, p, l, r, g, S };
})();
