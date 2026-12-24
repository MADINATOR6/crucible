/* Local-clock illumination for the two example reference sites. */
const Sun = (() => {
  const rad = Math.PI / 180;
  const day = 86400000;
  const mod = (num, total) => ((num % total) + total) % total;

  function context(siteKey, date) {
    const site = STUDY.sites[siteKey];
    const timestamp = new Date(date + 'T12:00:00Z');
    const year = timestamp.getUTCFullYear();
    const ordinal = Math.floor((timestamp - Date.UTC(year, 0, 1)) / day) + 1;
    const days = Math.round((Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / day);
    // At noon UTC, both reference sites are still on the same local calendar day.
    const localHour = new Intl.DateTimeFormat('en-GB', {
      timeZone: site.zone,
      hour: '2-digit',
      hour12: false
    }).formatToParts(timestamp).find(part => part.type === 'hour').value;
    const offset = Number(localHour) - 12;
    return { site, days, ordinal, offset };
  }

  function at(ctx, minutes) {
    const f = 2 * Math.PI / ctx.days * (ctx.ordinal - 1 + (minutes / 60 - 12) / 24);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(f) - 0.032077 * Math.sin(f)
      - 0.014615 * Math.cos(2 * f) - 0.040849 * Math.sin(2 * f));
    const dec = 0.006918 - 0.399912 * Math.cos(f) + 0.070257 * Math.sin(f)
      - 0.006758 * Math.cos(2 * f) + 0.000907 * Math.sin(2 * f)
      - 0.002697 * Math.cos(3 * f) + 0.00148 * Math.sin(3 * f);
    const hour = (mod(minutes + eq + 4 * ctx.site.longitude - 60 * ctx.offset, 1440) / 4 - 180) * rad;
    const lat = ctx.site.latitude * rad;
    const east = -Math.cos(dec) * Math.sin(hour);
    const north = Math.cos(lat) * Math.sin(dec) - Math.sin(lat) * Math.cos(dec) * Math.cos(hour);
    const up = Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(hour);
    return { east, north, up, elevation: Math.asin(up) / rad, azimuth: mod(Math.atan2(east, north) / rad, 360) };
  }

  function facing(sun, bearing) {
    return sun.east * Math.sin(bearing * rad) + sun.north * Math.cos(bearing * rad);
  }

  function daySamples(ctx) {
    const all = [];
    for (let minutes = 0; minutes < 1440; minutes += STUDY.light.sampleStep) {
      const sun = at(ctx, minutes);
      if (sun.elevation >= STUDY.light.minElevation) all.push({ minutes, sun });
    }
    return all;
  }

  function windowFor(samples, bearing) {
    const options = samples.filter(point => facing(point.sun, bearing) > STUDY.light.minFacing);
    if (!options.length) return null;
    const score = ({sun}) => facing(sun, bearing) / (1 + Math.abs(sun.elevation - STUDY.light.targetElevation) / 42);
    const best = options.reduce((a, b) => score(a) >= score(b) ? a : b);
    const idx = options.indexOf(best);
    let left = idx;
    let right = idx;
    for (let i = 0; i < 4; i++) {
      const l = options[left - 1];
      const r = options[right + 1];
      const canL = l && l.minutes === options[left].minutes - STUDY.light.sampleStep;
      const canR = r && r.minutes === options[right].minutes + STUDY.light.sampleStep;
      if (!canL && !canR) break;
      if (canL && (!canR || score(l) > score(r))) left--;
      else right++;
    }
    return { start: options[left].minutes, end: options[right].minutes, best: best.minutes };
  }

  function clock(minutes) {
    const hour = Math.floor(minutes / 60);
    const mins = String(minutes % 60).padStart(2, '0');
    return (hour % 12 || 12) + ':' + mins + (hour < 12 ? ' am' : ' pm');
  }

  function span(win) {
    if (!win) return 'No direct window';
    if (win.start === win.end) return 'Around ' + clock(win.start);
    const start = clock(win.start);
    const end = clock(win.end);
    const sameHalf = start.slice(-2) === end.slice(-2);
    return (sameHalf ? start.slice(0, -3) : start) + '–' + end;
  }

  function order(samples, bearing) {
    return STUDY.roomWindows.map(room => ({
      ...room,
      window: windowFor(samples, bearing + room.offset)
    })).sort((a, b) => (a.window?.best ?? 1600) - (b.window?.best ?? 1600));
  }

  function direction(bearing) {
    return STUDY.compass[Math.round(mod(bearing, 360) / 45) % 8];
  }

  return { at, context, daySamples, windowFor, span, facing, clock, order, direction, mod, rad };
})();
