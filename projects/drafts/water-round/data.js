// The facts and sums of the page. No interface here: the page and check.mjs share this file.
(function (root) {
  'use strict';

  // ---------- the order ----------
  const types = ['round', 'slim'];
  const methods = ['swap', 'new'];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const gallons = 5;
  const maximumPerLine = 12;

  function text(value) {
    return String(value || '').replace(/\s+/g, ' ').trim();
  }

  function initial() {
    return {
      swap: { round: 0, slim: 0 },
      new: { round: 0, slim: 0 },
      street: '',
      landmark: '',
      drop: '',
      day: '',
      time: '',
      repeat: '',
      person: ''
    };
  }

  function change(state, method, type, delta) {
    if (!methods.includes(method) || !types.includes(type) || !Number.isInteger(delta)) return;
    const wanted = state[method][type] + delta;
    state[method][type] = Math.max(0, Math.min(maximumPerLine, wanted));
  }

  function totals(s) {
    const round = s.swap.round + s.new.round;
    const slim = s.swap.slim + s.new.slim;
    const swap = s.swap.round + s.swap.slim;
    const fresh = s.new.round + s.new.slim;
    return { round, slim, swap, fresh, count: round + slim, volume: gallons * (round + slim) };
  }

  function packLine(s, method) {
    return types
      .filter(t => s[method][t] > 0)
      .map(t => s[method][t] + ' ' + t)
      .join(' and ');
  }

  function message(s) {
    const n = totals(s);
    const lines = ['Hello! Could you confirm a water delivery for me?'];
    const missing = [];
    if (n.swap) {
      lines.push('To refill: ' + packLine(s, 'swap') + ' (' + gallons + ' gal each). I have the matching empties to swap.');
    }
    if (n.fresh) {
      lines.push('New filled containers: ' + packLine(s, 'new') + ' (' + gallons + ' gal each). No empties for these.');
    }
    if (!n.count) missing.push('which bottles');
    const fields = [
      ['street', 'Street', 'street'],
      ['landmark', 'Landmark', 'landmark'],
      ['drop', 'Hand over', 'gate or upstairs'],
      ['person', 'Please look for', 'who to look for'],
      ['day', 'Preferred day', 'preferred day'],
      ['time', 'Preferred time', 'preferred time'],
      ['repeat', 'How often', 'once or every week']
    ];
    for (const [key, label, unsaid] of fields) {
      if (text(s[key])) lines.push(label + ': ' + text(s[key]));
      else missing.push(unsaid);
    }
    lines.push('Daghang salamat!');
    if (missing.length) lines.push('Not said yet: ' + missing.join(', ') + '.');
    return lines.join('\n');
  }

  // ---------- the kerb: where every bottle stands, in metres ----------
  const bottle = {
    round: { wide: 0.27, step: 0.30 },
    slim: { wide: 0.36, step: 0.37 }
  };
  const rowDepth = [-1.76, -1.50, -1.24];
  const rows = rowDepth.length;
  const groupGap = 0.10;
  const closest = 0.5;

  // Three rows, each a third of a step further right, so that every cap can be counted.
  // squeeze 1 is the comfortable distance; at 0.5 the bottles stand shoulder to shoulder.
  function groupWidth(type, shown, squeeze) {
    const b = bottle[type];
    const step = b.step * squeeze;
    const columns = Math.ceil(shown / rows);
    return (columns - 1) * step + Math.min(shown - 1, rows - 1) * step / rows + b.wide;
  }

  function measure(groups, limit, squeeze, labelWidth) {
    let total = -groupGap;
    for (const g of groups) {
      g.shown = Math.min(limit, g.count);
      g.width = Math.max(labelWidth, groupWidth(g.type, g.shown, squeeze));
      total += g.width + groupGap;
    }
    return total;
  }

  // Shows every bottle while there is room. First the bottles move closer together. Only when
  // that is not enough do all groups get the same limit; the chalk number is always the true count.
  function arrange(s, room, labelWidth) {
    const groups = [];
    for (const method of methods) {
      for (const type of types) {
        if (s[method][type]) groups.push({ method, type, count: s[method][type] });
      }
    }
    let squeeze = 1;
    let limit = maximumPerLine;
    let total = measure(groups, limit, squeeze, labelWidth);
    while (total > room && squeeze > closest) {
      squeeze = Math.max(closest, squeeze - 0.05);
      total = measure(groups, limit, squeeze, labelWidth);
    }
    while (total > room && limit > 1) {
      limit -= 1;
      total = measure(groups, limit, squeeze, labelWidth);
    }
    let x = 0;
    for (const g of groups) {
      const b = bottle[g.type];
      const step = b.step * squeeze;
      g.x = x;
      g.slots = [];
      for (let i = 0; i < g.shown; i++) {
        const row = i % rows;
        g.slots.push({
          x: x + b.wide / 2 + Math.floor(i / rows) * step + row * step / rows,
          y: rowDepth[row],
          row
        });
      }
      x += g.width + groupGap;
    }
    return { groups, total: Math.max(0, total), fits: total <= room };
  }

  // ---------- the cycle: a wheel turns exactly as far as it rolls ----------
  const cycle = {
    wheel: 0.33,
    gear: 0.45,
    crank: 0.165,
    crankStart: 1.9,
    axle: { x: 0.42, z: 0.36 },
    hip: { x: 0.13, z: 0.885 },
    thigh: 0.40,
    sole: { x: 0.055, z: 0.50 }
  };

  function wheelTurn(metres) {
    return metres / cycle.wheel;
  }

  // Angles run anticlockwise from straight down, as seen from the kerb side.
  function leg(crankAngle) {
    const c = cycle;
    const pedal = {
      x: c.axle.x + c.crank * Math.sin(crankAngle),
      z: c.axle.z - c.crank * Math.cos(crankAngle)
    };
    const dx = pedal.x - c.hip.x;
    const dz = pedal.z - c.hip.z;
    const reach = Math.hypot(dx, dz);
    const lower = Math.hypot(c.sole.x, c.sole.z);
    const bend = Math.acos((c.thigh * c.thigh + reach * reach - lower * lower) / (2 * c.thigh * reach));
    const thigh = Math.atan2(dx, -dz) + bend;
    const knee = {
      x: c.hip.x + c.thigh * Math.sin(thigh),
      z: c.hip.z - c.thigh * Math.cos(thigh)
    };
    const shin = Math.atan2(pedal.x - knee.x, knee.z - pedal.z) - Math.atan2(c.sole.x, c.sole.z);
    return { pedal, knee, thigh, shin };
  }

  function pose(metres) {
    const wheel = wheelTurn(metres);
    const near = cycle.crankStart - wheel * cycle.gear;
    const far = near + Math.PI;
    return { wheel, near, far, nearLeg: leg(near), farLeg: leg(far) };
  }

  const api = {
    types, methods, days, gallons, maximumPerLine, initial, change, totals, message,
    bottle, groupGap, groupWidth, arrange, cycle, wheelTurn, leg, pose
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RoundData = api;
})(typeof window === 'undefined' ? globalThis : window);
