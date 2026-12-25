// Pure order rules, shared between the file-open page and the Node check.
(function (root) {
  'use strict';
  const types = ['round', 'slim'];
  const methods = ['swap', 'new'];
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const gallons = 5;
  const maximumPerLine = 12;
  const text = value => String(value || '').replace(/\s+/g, ' ').trim();
  function initial() {
    return {
      swap: { round: 0, slim: 0 },
      new: { round: 0, slim: 0 },
      street: '', landmark: '', drop: '', day: '', time: '', repeat: '', person: ''
    };
  }
  function change(state, method, type, delta) {
    if (!methods.includes(method) || !types.includes(type) || !Number.isInteger(delta)) return;
    state[method][type] = Math.max(0, Math.min(maximumPerLine, state[method][type] + delta));
  }
  function totals(s) {
    const round = s.swap.round + s.new.round;
    const slim = s.swap.slim + s.new.slim;
    const swap = s.swap.round + s.swap.slim;
    const fresh = s.new.round + s.new.slim;
    return { round, slim, swap, fresh, count: round + slim, volume: gallons * (round + slim) };
  }
  function packLine(s, method) {
    return types.filter(t => s[method][t] > 0).map(t => s[method][t] + ' ' + t).join(' and ');
  }
  function message(s) {
    const n = totals(s);
    const lines = ['Hello! Could you confirm a water delivery for me?'];
    const missing = [];
    if (n.swap) lines.push('To refill: ' + packLine(s, 'swap') + ' (' + gallons + ' gal each). I have the matching empties to swap.');
    if (n.fresh) lines.push('New filled containers: ' + packLine(s, 'new') + ' (' + gallons + ' gal each). No empties for these.');
    if (!n.count) missing.push('container shapes, quantities and whether to swap empties or get new containers');
    const fields = [
      ['street', 'Street', 'street'],
      ['landmark', 'Landmark', 'nearby landmark'],
      ['drop', 'Handover', 'gate or upstairs'],
      ['day', 'Preferred day', 'preferred day'],
      ['time', 'Preferred time', 'preferred time'],
      ['repeat', 'Frequency', 'once or every week'],
      ['person', 'Please look for', 'who to look for']
    ];
    for (const [key, label, unsaid] of fields) {
      if (text(s[key])) lines.push(label + ': ' + text(s[key]));
      else missing.push(unsaid);
    }
    lines.push('Daghang salamat!');
    if (missing.length) lines.push('Not said yet: ' + missing.join('; ') + '.');
    return lines.join('\n');
  }
  const api = { types, methods, days, gallons, maximumPerLine, initial, change, totals, message };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RoundData = api;
})(typeof window === 'undefined' ? globalThis : window);
