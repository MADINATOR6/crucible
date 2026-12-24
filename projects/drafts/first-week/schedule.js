// All times are minutes past midnight, in the sample gym's local time.
const GYM = {
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  shortDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  example: [[0, 7], [0, 18], [1, 17], [2, 7], [4, 12], [5, 9]],
  show: [2, 18],
  most: 4,               // free hours a day that the pin can carry
  hourCount: 24,
  windowMinutes: 60,
  sessions: [
    { days: [0, 2, 4], start: 435, length: 30, title: 'Floor intro', short: 'Floor intro', colour: '#f6c21c', host: 'floor coach' },
    { days: [1, 3], start: 390, length: 30, title: 'Club circuit', short: 'Circuit', colour: '#2f9e5b', host: 'session coach' },
    { days: [0, 1, 2, 3, 4], start: 735, length: 30, title: 'Lunchtime lift', short: 'Lunch lift', colour: '#2b6fd6', host: 'session coach' },
    { days: [0, 2], start: 1080, length: 45, title: 'Strength club', short: 'Strength', colour: '#d8302b', host: 'evening coach' },
    { days: [1, 3, 4], start: 1050, length: 30, title: 'Gym tour', short: 'Gym tour', colour: '#f4f1ea', host: 'desk host' },
    { days: [5], start: 555, length: 30, title: 'Weekend welcome', short: 'Welcome', colour: '#f08a24', host: 'desk host' },
    { days: [6], start: 600, length: 45, title: 'Sunday circuit', short: 'Circuit', colour: '#2f9e5b', host: 'session coach' }
  ],
  questions: [
    { id: 'before', label: 'Have you trained before?', say: 'So far', miss: 'what you have done so far', options: ['New to a gym', 'On my own', 'In classes', 'Coming back after a break'] },
    { id: 'first', label: 'What would you like first?', say: 'First visit', miss: 'what you would like first', options: ['A look around', 'Try a class', 'Meet a coach'] },
    { id: 'unsure', kind: 'text', label: 'Anything you are unsure about?', say: 'Unsure about', miss: 'anything you are unsure about', hint: 'e.g. not knowing where to start' }
  ]
};
const WEEK = {
  // the session that fits wholly into the free hour, or null
  session: (day, hour) => GYM.sessions.find(s => s.days.includes(day) && s.start >= hour * 60 && s.start + s.length <= hour * 60 + GYM.windowMinutes) || null,
  hour: h => (h % 12 || 12) + (h % 24 < 12 ? ' am' : ' pm'),
  span: h => { const a = WEEK.hour(h), b = WEEK.hour((h + 1) % 24); return (a.slice(-2) === b.slice(-2) ? a.slice(0, -3) : a) + ' to ' + b; },
  clock: m => { const h = Math.floor(m / 60), r = m % 60; return (h % 12 || 12) + ':' + String(r).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); },
  // which classes start within this hour, and on which days
  runs: h => GYM.sessions.filter(s => WEEK.session(s.days[0], h) === s).map(s => [s.title, s.days.map(d => GYM.shortDays[d]).join(', ').replace(/, ([^,]*)$/, ' and $1')]),
  sort: list => [...list].sort((a, b) => a[0] - b[0] || a[1] - b[1]),
  line: list => WEEK.sort(list).map(([d, h]) => GYM.days[d] + ' ' + WEEK.span(h)).join(', '),
  fromAngle: rad => ((Math.round(rad / (Math.PI * 2) * GYM.hourCount) % 24) + 24) % 24   // 0 at the top is midnight, clockwise
};
if (typeof module !== 'undefined') module.exports = { GYM, WEEK };
