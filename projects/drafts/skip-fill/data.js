// Local model. Dimensions are sample bounding boxes in metres, not measured customer waste.
(function (root) {
  'use strict';
  const items = [
    { id: 'chair', name: 'Armchair', plural: 'armchairs', group: 'Household', dims: [1, 0.8, 0.75] },
    { id: 'boxes', name: 'Boxes', plural: 'box bundles', singular: 'box bundle', group: 'Household', dims: [1, 0.8, 0.5] },
    { id: 'timber', name: 'Offcuts', plural: 'offcut bundles', singular: 'offcut bundle', group: 'Household', dims: [1.5, 0.5, 0.4] },
    { id: 'bricks', name: 'Bricks', plural: 'brick piles', singular: 'brick pile', group: 'Heavy', dims: [1, 0.5, 0.5] },
    { id: 'soil', name: 'Soil', plural: 'soil piles', singular: 'soil pile', group: 'Heavy', dims: [1, 1, 0.5] }
  ];
  const sizes = [2, 4, 6, 8];
  // The four silhouettes are illustrative rather than dimensioned engineering drawings.
  const silhouettes = { 2: [0.91, 0.84], 4: [0.95, 0.91], 6: [0.98, 0.96], 8: [1, 1] };
  const sample = ['boxes', 'timber', 'chair'];
  const byId = Object.fromEntries(items.map(item => [item.id, item]));
  const litres = id => Math.round(byId[id].dims.reduce((v, n) => v * n, 1000));
  const m3 = n => String(Number((n / 1000).toFixed(2)));
  const volume = ids => ids.reduce((v, id) => v + litres(id), 0);
  const size = total => total ? sizes.find(v => v * 1000 >= total) || null : null;
  function describe(ids) {
    const counts = {};
    ids.forEach(id => { counts[id] = (counts[id] || 0) + 1; });
    return Object.keys(counts).map(id => {
      const item = byId[id];
      return counts[id] + ' ' + (counts[id] === 1 ? item.singular || item.name.toLowerCase() : item.plural);
    }).join(', ');
  }
  function draft(ids, details) {
    const lines = ['Hello, could you give me a rough skip quote?'];
    const missing = [];
    const total = volume(ids);
    if (ids.length) {
      lines.push('My load: ' + describe(ids) + ' (roughly ' + m3(total) + ' m³).');
      const suggested = size(total);
      lines.push(suggested ? 'By space alone, the planner suggests ' + suggested + ' m³. Please confirm the size.' : 'This is over 8 m³. Could you suggest a larger or split load?');
    } else {
      missing.push('what goes in and how much');
    }
    const heavy = ids.filter(id => byId[id].group === 'Heavy');
    if (heavy.length) {
      lines.push('Heavy material: ' + describe(heavy) + '. Could you check the weight and whether it needs a separate bin?');
    } else if (details.noHeavy) {
      lines.push('Heavy material: none.');
    } else {
      missing.push('whether there are heavy items');
    }
    if (details.ask.trim()) {
      lines.push('Please advise separately about: ' + details.ask.trim() + '.');
    } else {
      missing.push('anything to check separately');
    }
    if (details.spot.trim()) {
      lines.push('Skip location: ' + details.spot.trim() + '.');
    } else {
      missing.push('where the skip can stand');
    }
    if (details.day.trim()) {
      lines.push('Preferred day: ' + details.day.trim() + '.');
    } else {
      missing.push('preferred day');
    }
    if (details.photos) {
      lines.push('Photos: ' + details.photos + '.');
    } else {
      missing.push('photos');
    }
    if (missing.length) {
      lines.push('Not said yet: ' + missing.join('; ') + '.');
    }
    return lines.join('\n\n');
  }
  const model = { items, byId, size, sizes, sample, volume, litres, m3, silhouettes, describe, draft };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = model;
  } else {
    root.SkipModel = model;
  }
})(typeof window === 'undefined' ? globalThis : window);
