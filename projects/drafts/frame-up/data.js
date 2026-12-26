// Centimetres. These are the four invented sample mouldings, not a catalogue.
const FrameData = (() => {
  const profiles = {
    walnut: { name: 'Walnut', face: 2.8 },
    black: { name: 'Black', face: 2 },
    oak: { name: 'Raw oak', face: 3.5 },
    gold: { name: 'Gold leaf', face: 4.2 }
  };
  const example = { profile: 'walnut', width: 45, height: 30, mount: 4, glass: 'Glass' };
  // The wall in the picture has room for pieces up to 200 by 150.
  const limits = { mount: [0, 12], piece: [1, 300], width: [1, 200], height: [1, 150] };
  const sofa = 200;
  // The room was rendered with the middle of the picture this far above the sofa back.
  const centre = 44;
  // A frame never hangs lower than this above the sofa back.
  const air = 12;
  const widest = Math.max(...Object.values(profiles).map(p => p.face));
  const tidy = n => +n.toFixed(1);

  function outside(s) {
    const edge = profiles[s.profile].face + s.mount;
    return [tidy(s.width + 2 * edge), tidy(s.height + 2 * edge)];
  }

  // How far a tall frame is hung above the usual height, so that it clears the sofa.
  function lift(h) {
    return tidy(Math.max(0, h / 2 + air - centre));
  }

  // The room around a frame, measured from the frame's top left corner.
  function fitWall(w, h) {
    const floor = h / 2 + lift(h) + centre;
    const span = Math.max(sofa + 20, w + 15);
    return { x: -(span - w) / 2, span, sofaX: (w - sofa) / 2, sofaY: floor };
  }

  // The space kept free around a piece: its widest mount in the widest moulding.
  function reach(s) {
    const edge = widest + limits.mount[1];
    return [tidy(s.width + 2 * edge), tidy(s.height + 2 * edge)];
  }

  function clampMount(n) {
    return Math.min(limits.mount[1], Math.max(limits.mount[0], Math.round(n * 2) / 2));
  }

  // The middle stays, so a corner pulled outwards by (dx, dy) cm widens the mount by their mean.
  function pull(start, dx, dy, sideX, sideY) {
    return clampMount(start + (dx * sideX + dy * sideY) / 2);
  }

  // A tap on a corner: one centimetre more, and from the widest back to none.
  function step(mount) {
    return mount >= limits.mount[1] ? 0 : clampMount(mount + 1);
  }

  // A photo keeps its own proportions; its long side takes the example's 45 cm.
  function likePhoto(w, h) {
    const long = Math.max(example.width, example.height);
    const k = long / Math.max(w, h);
    return [Math.max(1, tidy(w * k)), Math.max(1, tidy(h * k))];
  }

  function draft(s, picked) {
    const rows = [];
    const missing = [];
    const add = (key, title, value, fallback) => {
      if (picked.has(key)) rows.push(title + ': ' + value + '.');
      else missing.push(fallback);
    };
    add('kind', 'Piece', s.kind, 'piece type');
    add('width', 'Piece width', s.width + ' cm', 'width');
    add('height', 'Piece height', s.height + ' cm', 'height');
    add('profile', 'Moulding', profiles[s.profile].name, 'moulding');
    add('mount', 'Mount', s.mount ? s.mount + ' cm on each side' : 'no mount', 'mount');
    add('glass', 'Glazing', s.glass, 'glass');
    if (['width', 'height', 'profile', 'mount'].every(k => picked.has(k))) {
      rows.push('Rough outer size: ' + outside(s).join(' × ') + ' cm.');
    }
    add('date', 'Needed', s.date, 'date needed');
    add('photo', 'Photo', 'chosen on my device; not attached to this text', 'photo');
    if (missing.length) rows.push('Not said yet: ' + missing.join(', ') + '.');
    return ['Hello, could you give me a rough framing quote?', ...rows].join('\n');
  }

  return { profiles, example, limits, outside, lift, fitWall, reach, clampMount, pull, step, likePhoto, tidy, draft, sofa, centre, air };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FrameData;
