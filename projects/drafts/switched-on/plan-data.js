'use strict';

// Invented sample floor-plan data, not a specification for electrical work.
const planData = {
  unitsPerMetre: 64,
  view: { width: 620, height: 480 },
  rooms: [
    { id: 'living', name: 'Living room', box: [53, 46, 275, 384], target: [196, 273] },
    { id: 'bedroom', name: 'Bedroom', box: [336, 46, 225, 204], target: [420, 177] },
    { id: 'study', name: 'Study', box: [336, 258, 225, 172], target: [427, 336] }
  ],
  types: {
    light: { singular: 'light', plural: 'lights' },
    point: { singular: 'power point', plural: 'power points' }
  },
  example: [
    { room: 'living', type: 'light', x: 201, y: 215 },
    { room: 'bedroom', type: 'light', x: 424, y: 155 }
  ],
  storeys: ['', 'One storey', 'Two storeys', 'Three or more storeys', 'Not sure'],
  photos: ['', 'I can provide room photos', 'No room photos available'],
  missing: {
    rooms: 'rooms and fitting quantities',
    storeys: 'storeys',
    board: 'switchboard age',
    photos: 'room photos'
  }
};
