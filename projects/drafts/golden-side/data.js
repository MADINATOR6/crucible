/* All example dimensions are metres; site and time sources are in five-lines.md. */
const STUDY = {
  sites: {
    sydney: { label: 'Sydney, NSW', latitude: -33.86, longitude: 151.21, zone: 'Australia/Sydney' },
    cebu: { label: 'Mactan, Cebu', latitude: 10.32, longitude: 123.98, zone: 'Asia/Manila' }
  },
  sample: { site: 'sydney', bearing: 90, minutes: 510, date: '2027-03-21' },
  compass: ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west'],
  compassShort: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  strip: { from: 300, to: 1260 },
  questions: [
    { id: 'area', kind: 'text', label: 'Suburb or area', say: 'Area', miss: 'area', hint: 'no street address needed' },
    { id: 'rooms', kind: 'many', label: 'What should be photographed?', say: 'Please photograph', miss: 'rooms', options: ['Outside', 'Living room', 'Kitchen', 'Bedrooms', 'Bathroom', 'Garden'] },
    { id: 'day', kind: 'text', label: 'Which day would suit for the photos?', say: 'Day for the photos', miss: 'day for the photos', hint: 'e.g. a weekday next week' },
    { id: 'keys', label: 'Who opens the door?', say: 'Access', miss: 'who opens the door', options: ['I will be there', 'The agent has keys', 'Still to arrange'] },
    { id: 'extras', kind: 'many', alone: 'Nothing extra', label: 'Anything extra?', say: 'Extras', miss: 'extras', options: ['Photos at dusk', 'Floor plan', 'Nothing extra'] }
  ],
  light: { sampleStep: 15, minElevation: 4, minFacing: 0.12, targetElevation: 19 }
};
if (typeof module !== 'undefined') module.exports = STUDY;
