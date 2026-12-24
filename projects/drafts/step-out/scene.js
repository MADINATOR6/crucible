// An axonometric scale model. x is across the house; z is out into the yard.
const SCENE = (() => {
  const view = { x: 0, y: -44, width: 680, height: 565 };
  const boardTints = ['#df9a64', '#e5a572', '#d79360', '#e9ac79', '#d89968', '#e4a273'];

  function p(x, z, h = 0) {
    return [167 + 55 * x + 35 * z, 250 - 16 * x + 23 * z - 62 * h];
  }
  function xy(pair) {
    return pair.map(value => Number(value.toFixed(2))).join(',');
  }
  function polygon(points, fill, extra = '') {
    return '<polygon points="' + points.map(xy).join(' ') + '" fill="' + fill + '" ' + extra + '/>';
  }
  function line(a, b, colour, weight = 1, extra = '') {
    return '<path d="M' + xy(a) + 'L' + xy(b) + '" fill="none" stroke="' + colour + '" stroke-width="' + weight + '" ' + extra + '/>';
  }
  function circle(x, y, r, fill) {
    return '<circle cx="' + x.toFixed(2) + '" cy="' + y.toFixed(2) + '" r="' + r + '" fill="' + fill + '"/>';
  }
  function plane(x1, z1, x2, z2, height, fill) {
    return polygon([p(x1,z1,height),p(x2,z1,height),p(x2,z2,height),p(x1,z2,height)], fill);
  }
  function faceX(x, z1, z2, low, high, fill) {
    return polygon([p(x,z1,low),p(x,z2,low),p(x,z2,high),p(x,z1,high)], fill);
  }
  function faceZ(z, x1, x2, low, high, fill) {
    return polygon([p(x1,z,low),p(x2,z,low),p(x2,z,high),p(x1,z,high)], fill);
  }
  function ground(z) {
    return -DECK.yard.initialDrop - DECK.yard.fallPerMetre * z;
  }
  function g(x,z,offset = 0) {
    return p(x,z,ground(z) + offset);
  }
  function random(seed) {
    let state = seed;
    return () => {
      state = (Math.imul(1664525,state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }
  function island() {
    const left = -1.8;
    const right = 5.55;
    const front = 4.9;
    const back = -1.2;
    const a = g(left,back);
    const b = g(right,back);
    const c = g(right,front);
    const d = g(left,front);
    const shift = ([x,y], dy, dx = 0) => [x + dx,y + dy];
    const shadow = polygon([a,b,c,d].map(point => shift(point,30,8)), '#abbfb5','opacity=".48"');
    let html = shadow;
    html += polygon([a,d,shift(d,18),shift(a,18)], '#947861');
    html += polygon([d,c,shift(c,18),shift(d,18)], '#aa8e70');
    html += polygon([a,d,shift(d,5),shift(a,5)], '#63825b');
    html += polygon([d,c,shift(c,5),shift(d,5)], '#789466');
    html += polygon([a,b,c,d], '#adc58e');
    const rng = random(1911);
    for (let i = 0; i < 350; i += 1) {
      const z = back + rng() * (front - back);
      const x = left + rng() * (right - left);
      const [u,v] = g(x,z);
      html += line([u,v],[u + 2 + rng() * 4,v - 0.7],'#65815d',0.8,'opacity=".38"');
    }
    for (let i = 0; i < 65; i += 1) {
      const f = rng();
      const [u,v] = i % 2 ? g(left,back + f * (front - back)) : g(left + f * (right - left),front);
      html += line([u,v + 8 + rng() * 6],[u + 2.3,v + 8 + rng() * 6], '#745e4b',0.8,'opacity=".65"');
    }
    return html;
  }
  function house() {
    const low = -0.19;
    const high = 2.30;
    const left = -0.33;
    const right = 5.13;
    const rear = -1.10;
    let html = faceX(left,rear,0,low,high,'#39584d');
    html += faceZ(0,left,right,low,high,'#628675');
    for (let h = 0; h < high; h += 0.15) {
      html += line(p(left,0,h),p(right,0,h),'#405f54',1.25);
      html += line(p(left,0,h + 0.012),p(right,0,h + 0.012),'#9baa97',0.65);
      html += line(p(left,rear,h),p(left,0,h),'#243e38',1);
    }
    // Glazed sliding door, sill, mullion and a reading of the trees in the glass.
    html += faceZ(0.025,1.12,3.91,0,2.11,'#d7d6bc');
    html += faceZ(0.045,1.21,3.82,0.05,2.04,'#263e3b');
    html += faceZ(0.055,1.27,2.45,0.10,1.99,'#506e69');
    html += faceZ(0.055,2.54,3.76,0.10,1.99,'#7f9d8d');
    html += polygon([p(1.28,.058,1.80),p(1.28,.058,.48),p(2.44,.058,1.28),p(2.44,.058,1.99),p(1.56,.058,1.99)],'#77928a');
    html += polygon([p(2.56,.058,.40),p(3.75,.058,1.19),p(3.75,.058,1.61),p(2.56,.058,.81)],'#aac0aa');
    html += line(p(1.28,.06,.43),p(2.44,.06,.43),'#3e5c53',1.2);
    html += line(p(2.55,.06,.43),p(3.75,.06,.43),'#678577',1.2);
    html += line(p(2.39,.07,.89),p(2.39,.07,1.14),'#ede1bf',2.2);
    html += plane(1.05,-.02,4.00,.14,0.032,'#d1c8a7');
    // Weathered zinc roof with raised seams and a folded, light-catching fascia.
    html += polygon([p(-.55,-1.34,2.55),p(5.35,-1.34,2.55),p(5.35,.25,2.38),p(-.55,.25,2.38)],'#9fae9e');
    for (let x = -.50; x < 5.35; x += .166) {
      html += line(p(x,-1.34,2.55),p(x,.25,2.38),'#65796d',1.5);
      html += line(p(x + .02,-1.34,2.55),p(x + .02,.25,2.38),'#c7cec0',1);
    }
    html += faceZ(.25,-.55,5.35,2.27,2.38,'#bac4b1');
    html += polygon([p(-.55,-1.34,2.55),p(-.55,.25,2.38),p(-.55,.25,2.27),p(-.55,-1.34,2.44)],'#53665c');
    html += line(p(-.23,.045,2.26),p(-.23,.045,.04),'#344e44',3.8);
    html += line(p(-.24,.055,2.23),p(-.24,.055,.05),'#a4b2a1',1.1);
    html += faceZ(.075,.28,.49,1.43,1.68,'#29453b');
    html += faceZ(.09,.32,.45,1.47,1.62,'#f1c97a');
    return html;
  }
  function tree() {
    const [u,v] = g(5.02,3.38);
    let html = '<g transform="translate(' + xy([u,v]) + ')">';
    html += '<ellipse cx="-17" cy="4" rx="35" ry="8" fill="#839d74" transform="rotate(-14)"/>';
    html += '<path d="M-4 1 Q-6 -45 -2 -67 L-18 -96 L-1 -75 L4 -113 L5 -76 L27 -100 L6 -69 Q1 -40 3 0Z" fill="#786e56"/>';
    html += '<path d="M0 -6 Q-4 -39 2 -70 L3 -83" fill="none" stroke="#c7b18a" stroke-width="2"/>';
    const rng = random(722);
    const greens = ['#436752','#537b60','#6a8c69','#799971','#88a177','#adc095'];
    const clusters = [[-16,-91,23,19],[-5,-114,22,17],[15,-104,25,17],[28,-93,18,17],[-19,-76,17,13],[13,-81,23,17]];
    for (const [cx,cy,rx,ry] of clusters) {
      for (let i = 0; i < 36; i += 1) {
        const angle = rng() * Math.PI * 2;
        const radius = Math.sqrt(rng());
        const x = cx + Math.cos(angle) * radius * rx;
        const y = cy + Math.sin(angle) * radius * ry;
        const length = 5 + rng() * 8;
        const fill = greens[Math.floor(rng() * greens.length)];
        html += '<path d="M' + xy([x,y]) + 'q' + xy([length * .8,-length * .38]) + ' ' + xy([length,-length]) + 'q' + xy([-length * .8,length * .1]) + ' ' + xy([-length,length]) + 'Z" fill="' + fill + '"/>';
      }
    }
    return html + '</g>';
  }
  function timberPost(x,z,top) {
    const bottom = ground(z);
    return faceX(x-.055,z-.055,z+.055,bottom,top,'#78533d') + faceZ(z+.055,x-.055,x+.055,bottom,top,'#9a6a4b');
  }
  function railSegment(a,b) {
    const height = 0.94;
    const mix = (t) => [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    let html = '';
    const count = Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]) / .15);
    for (let i = 0; i <= count; i += 1) {
      const pt = mix(i / count);
      html += line(p(...pt,.10),p(...pt,height),'#3e4a3e',1.5);
    }
    html += line(p(...a,.10),p(...b,.10),'#394439',2);
    html += line(p(...a,height),p(...b,height),'#3f4e40',4);
    html += line(p(...a,height+.024),p(...b,height+.024),'#a3a186',1.2);
    return html;
  }
  function chairAndTable() {
    // A sling chair and a small enamel mug establish domestic scale.
    let html = plane(3.51,.34,4.32,1.09,.025,'rgba(36,55,45,.18)');
    for (const x of [3.55,4.22]) {
      html += line(p(x,.35,.05),p(x,.96,.49),'#5d503b',2.7);
      html += line(p(x,1.01,.05),p(x,.30,1.00),'#665038',3.2);
    }
    html += polygon([p(3.57,.33,.97),p(4.20,.33,.97),p(4.20,.63,.40),p(3.57,.63,.40)],'#e1d5a2');
    html += polygon([p(3.57,.63,.40),p(4.20,.63,.40),p(4.20,.94,.46),p(3.57,.94,.46)],'#dfc986');
    for (const x of [3.69,3.86,4.03]) {
      html += line(p(x,.33,.97),p(x,.63,.40),'#b99758',1.65);
      html += line(p(x,.63,.40),p(x,.94,.46),'#af8f50',1.65);
    }
    html += line(p(3.55,.30,1.00),p(4.22,.30,1.00),'#695541',2.4);
    html += line(p(3.55,.96,.48),p(4.22,.96,.48),'#866446',2.3);
    for (const x of [2.97,3.30]) {
      html += line(p(x,.70,.03),p(x,.70,.47),'#536350',2);
    }
    const [tx,ty] = p(3.14,.70,.48);
    html += '<ellipse cx="' + tx + '" cy="' + (ty + 2) + '" rx="13" ry="5.6" fill="#65705b"/>';
    html += '<ellipse cx="' + tx + '" cy="' + ty + '" rx="13" ry="5.6" fill="#a1a888"/>';
    html += '<path d="M' + xy([tx-3,ty-7]) + 'h5v5q-2.5 2 -5 0Z" fill="#d8cba2"/>';
    return html;
  }
  function deck(m) {
    const z = m.depth;
    const w = m.width;
    let html = polygon([g(-.35,.15),g(w,.15),g(w+.18,z+.3),g(.15,z+.40)],'#658064','opacity=".75"');
    for (const x of [.14,w/2,w-.15]) {
      html += timberPost(x,z-.14,-.14);
    }
    html += faceZ(z-.08,.05,w-.05,-.22,-.10,'#886342');
    html += faceX(0,.02,z,-.14,0,'#a66d46');
    html += faceZ(z,0,w,-.14,0,'#b97b50');
    html += line(p(0,z,-.12),p(w,z,-.12),'#976244',1);
    html += plane(0,0,w,z,0,'#8d613f');
    const rng = random(628);
    const pitch = DECK.yard.boardPitch;
    for (let n = 0; n * pitch < z; n += 1) {
      const a = n * pitch;
      const b = Math.min(z,a + DECK.yard.boardWidth);
      html += plane(0,a,w,b,DECK.yard.boardThickness,boardTints[n % boardTints.length]);
      const start = rng() * 2.9;
      html += line(p(start,a+.03,.020),p(start+.28+rng()*.8,a+.035,.020),'#ac794e',.6,'opacity=".68"');
    }
    const shaded = Math.min(z, DECK.yard.shadedDepth);
    html += plane(0,0,w,shaded,.022,'rgba(41,61,53,0.31)');
    // Stair runs across the slope; the count is the number of drops to lawn.
    for (let i = m.steps - 1; i >= 1; i -= 1) {
      const x1 = -i * .26;
      const x2 = x1 + .26;
      const top = -i * m.drop / m.steps;
      html += faceX(x1,z-1.02,z,top-.11,top,'#986749');
      html += faceZ(z,x1,x2,top-.11,top,'#aa7450');
      html += plane(x1,z-1.02,x2,z,top,'#dc9661');
      html += line(p(x1,z-1.02,top),p(x1,z,top),'#f3bc87',1.3);
    }
    if (m.rail) html += railSegment([w,0],[w,z]);
    html += chairAndTable();
    if (m.rail) {
      html += railSegment([0,z],[w,z]);
      if (z > 1.3) html += railSegment([0,0],[0,z-1.06]);
    }
    return html;
  }
  function shrub(x,z) {
    const [u,v] = g(x,z);
    let html = '';
    const rng = random(Math.round((x + 7) * z * 19));
    for (let i = 0; i < 23; i += 1) {
      const tip = [u - 14 + rng()*28,v - 8 - rng()*13];
      html += polygon([[u-1,v],[tip[0]-2,tip[1]+4],tip,[u+2,v]],i%2 ? '#648565' : '#829b65');
    }
    return html;
  }
  const backdrop = island() + tree() + house();
  function artwork(m) {
    return backdrop + '<g id="live-deck">' + deck(m) + '</g>' + shrub(-1.54,3.82) + shrub(4.96,4.32);
  }
  function grip(m) {
    return p(2.65,m.depth,.03);
  }
  return { view, artwork, grip, deck };
})();
