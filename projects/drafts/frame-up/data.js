// Centimetres. These are the four invented sample mouldings, not a catalogue.
const FrameData = (() => {
  const profiles = {
    walnut: { name: 'Walnut', face: 2.8, colours: ['#331a12', '#af7344', '#6c3b25', '#42251a', '#cd9365'] },
    black: { name: 'Black', face: 2, colours: ['#111115', '#6c6b69', '#353637', '#1c1d20', '#83817b'] },
    oak: { name: 'Raw oak', face: 3.5, colours: ['#795633', '#f1d5a6', '#bc935c', '#987246', '#f5dfaf'] },
    gold: { name: 'Gold leaf', face: 4.2, colours: ['#634117', '#ffedb3', '#c39649', '#8b632a', '#ffe9a2'] }
  };
  const example = { profile: 'walnut', width: 45, height: 30, mount: 4, glass: 'Glass' };
  const limits = { mount: [0, 12], piece: [1, 300] };
  const sofa = 200;
  const tidy = n => +n.toFixed(1);
  function outside(s) {
    const edge = profiles[s.profile].face + s.mount;
    return [tidy(s.width + 2 * edge), tidy(s.height + 2 * edge)];
  }
  function fitWall(w, h) {
    const floor = h + 27;
    const span = Math.max(sofa + 20, w + 15);
    return { x: -(span - w) / 2, y: -12, span, height: floor + 58, sofaX: (w - sofa) / 2, sofaY: floor };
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
  return { profiles, example, limits, outside, fitWall, tidy, draft, sofa };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = FrameData;
