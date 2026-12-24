/* All example dimensions are metres; site and time sources are in five-lines.md. */
const STUDY = {
  sites: {
    sydney: { label: 'Sydney, NSW', latitude: -33.86, longitude: 151.21, zone: 'Australia/Sydney' },
    cebu: { label: 'Mactan, Cebu', latitude: 10.32, longitude: 123.98, zone: 'Asia/Manila' }
  },
  sample: { site: 'sydney', bearing: 90, minutes: 510, date: '2027-03-21' },
  compass: ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'],
  compassShort: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  roomWindows: [
    { name: 'Living', side: 'front', offset: 0 },
    { name: 'Bedroom', side: 'right', offset: 90 },
    { name: 'Kitchen', side: 'rear', offset: 180 }
  ],
  rooms: ['Living', 'Kitchen', 'Bedroom', 'Bathroom', 'Other rooms'],
  keys: ['I can meet you', 'Agent has keys', 'Please arrange access'],
  extras: ['Garden', 'Twilight exterior', 'Floor plan', 'No extras'],
  house: { halfWidth: 5.3, halfDepth: 3.2, wall: 3.1, ridge: 4.95, overhang: 0.35 },
  light: { sampleStep: 15, minElevation: 4, minFacing: 0.12, targetElevation: 19 }
};
