// All times are minutes past midnight, in the sample gym's local time.
const GYM = {
  days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  shortDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
  initial: { day: 0, hour: 7 },
  show: { day: 0, hour: 18 },
  hourCount: 24,
  windowMinutes: 60,
  sessions: [
    { days: [0, 2, 4], start: 435, length: 30, title: 'Floor intro', host: 'floor coach' },
    { days: [1, 3], start: 390, length: 30, title: 'Club circuit', host: 'session coach' },
    { days: [0, 1, 2, 3, 4], start: 735, length: 30, title: 'Lunchtime lift', host: 'session coach' },
    { days: [0, 2], start: 1080, length: 45, title: 'Strength club', host: 'evening coach' },
    { days: [1, 3, 4], start: 1050, length: 30, title: 'Gym walk-through', host: 'desk host' },
    { days: [5], start: 555, length: 30, title: 'Weekend welcome', host: 'desk host' },
    { days: [6], start: 600, length: 45, title: 'Sunday circuit', host: 'session coach' }
  ],
  experience: ['New to a gym', 'Have trained on my own', 'Have taken group sessions', 'Returning after a break'],
  visits: ['A tour first', 'Try a session', 'Meet a coach before choosing']
};
