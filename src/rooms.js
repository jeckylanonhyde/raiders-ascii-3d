import { DEN, ENTRANCE, MAP, MARKET, MESA, SHINING, SPIDER, TEMPLE, TREASURE, WELL } from './layouts.js';

// Exits are openings on an edge (N, S, E, W) spanning tiles from..to along it.
// `depth` is how many wall tiles the opening is carved through. An arrival
// coordinate left out (x for N/S, z for E/W) carries over from the old room.
// `open` limits when the exit exists.

const unblocked = (game) => !game.flags.prisonEscaped;
const SAND = { floor: [0xc85122, 0xa8421c], wall: 0x9f241e, sky: 0x2a0d0a };
const TEMPLE_FLOOR = [0x2c2c3c, 0x1c1c28];

export const ROOMS = {
  entrance: {
    name: 'Entrance Room',
    plan: ENTRANCE,
    colors: { floor: [0x489bd9, 0x3a82bb], wall: 0xcdcdcd, sky: 0x0c2036 },
    hint: 'Grab the whip south of the rock. The east wall looks thin: a grenade, used beside its northern half, might open it. The Marketplace is south.',
    exits: [
      { side: 'S', from: 5, to: 31, room: 'market', z: 1 },
      { side: 'E', from: 5, to: 10, depth: 5, room: 'temple', x: 1.5, z: 7, open: (game) => game.flags.wallBlown },
    ],
  },
  market: {
    name: 'Marketplace',
    plan: MARKET,
    colors: SAND,
    hint: 'Touch the three baskets: grenade (west), revolver (east), key (south). Once every quarter day any basket briefly holds the Head of Ra. To buy, stand on the goods and drop gold, away from the sheikh. South lies the Mesa Field: line up with the torches or fall.',
    exits: [
      { side: 'N', from: 7, to: 30, room: 'entrance', z: 18.8 },
      { side: 'S', from: 2, to: 34, room: 'mesa', z: 0.8 },
    ],
  },
  temple: {
    name: 'Temple Entrance',
    plan: TEMPLE,
    colors: { floor: TEMPLE_FLOOR, wall: 0x86d922, sky: 0x08120a },
    hint: 'A timepiece lies in the middle. North-east: the Spider Room. South-east: the Room of the Shining Light.',
    exits: [
      { side: 'W', from: 5, to: 10, depth: 3, room: 'entrance', x: 30, z: 7 },
      { side: 'W', from: 15, to: 19, depth: 2, room: 'market', x: 32, z: 7 },
      { side: 'E', from: 5, to: 10, depth: 3, room: 'spider', x: 1.5, z: 6.5 },
      { side: 'E', from: 15, to: 19, depth: 2, room: 'shining', x: 5.5, z: 18, open: unblocked },
    ],
  },
  spider: {
    name: 'Spider Room',
    plan: SPIDER,
    colors: { floor: TEMPLE_FLOOR, wall: 0xd5b543, sky: 0x12100a },
    hint: 'The spider guards its nest. Its webs hold you, and bumping a wall wakes it. East leads to the Room of the Shining Light.',
    exits: [
      { side: 'W', from: 5, to: 8, depth: 2, room: 'temple', x: 33.5, z: 7 },
      { side: 'E', from: 8, to: 11, depth: 2, room: 'shining', x: 30.5, z: 18 },
    ],
  },
  shining: {
    name: 'Room of the Shining Light',
    plan: SHINING,
    colors: { floor: TEMPLE_FLOOR, wall: 0x9998ff, sky: 0x0c0c1e },
    hint: 'Break out of the dungeon with the whip or revolver. Then touch nothing! The treasure is east, the Temple Entrance west. No weapon? Now and then a secret way opens in the dungeon floor.',
    exits: [
      { side: 'N', from: 2, to: 34, room: 'spider', z: 18.8 },
      { side: 'E', from: 4, to: 7, depth: 2, room: 'treasure', x: 3.5, z: 8 },
      { side: 'W', from: 9, to: 12, depth: 2, room: 'temple', x: 33, z: 17, open: unblocked },
    ],
  },
  treasure: {
    name: 'Treasure Room',
    plan: TREASURE,
    colors: { floor: [0x4a4030, 0x322b20], wall: 0xcdcdcd, sky: 0x0c0a08 },
    hint: 'Take gold freely, one bag a visit. A treasure appears as well, and changes with the time of day. Taking one angers the Gods: you will leave into the dungeon.',
    exits: [
      {
        side: 'W', from: 4, to: 7, depth: 2, room: 'shining',
        arrive: (game) => (game.flags.godsAngry ? { x: 30.5, z: 18 } : { x: 32.5, z: 9.5 }),
      },
    ],
  },
  mesa: {
    name: 'Mesa Field',
    plan: MESA,
    airy: true,
    colors: { floor: [0xffd84c, 0xe6bd38], wall: 0xffd84c, sky: 0x0a2a8a },
    hint: 'Select the Ankh or Hourglass for a grappling hook: forward and back let it out and in. Press Use when the hook turns green. To walk, select something else. The Map Room is off the far south mesa: leave by its middle, between the torches.',
    exits: [
      { side: 'N', from: 2, to: 34, room: 'market', z: 18.8 },
      { side: 'S', from: 2, to: 34, room: 'map', z: 0.8 },
    ],
  },
  valley: {
    name: 'Valley of Poison',
    plan: MESA,
    bog: true,
    colors: { floor: [0x833008, 0x6b2706], wall: 0x0baf1d, sky: 0x180a04 },
    hint: 'Green bogs slow you down. The man in black steals; shoot him to get it back. Flies put you to sleep. The way out is the north edge, through the eastern bog.',
    exits: [{ side: 'N', from: 22, to: 31, room: 'market', z: 18.8 }],
  },
  map: {
    name: 'Map Room',
    plan: MAP,
    airy: true,
    colors: { floor: [0xffd84c, 0xe6bd38], wall: 0xffd84c, sky: 0x0a2a8a },
    hint: 'Stay on the walkway. Select the Key and step into the green chamber. From its centre, select the Head of Ra and wait for sunrise: the light marks the Ark. Select the Key again before you move! South is the Thieves\' Den.',
    exits: [
      { side: 'N', from: 16, to: 29, room: 'mesa', z: 59 },
      { side: 'S', from: 16, to: 29, room: 'den', z: 0.8 },
    ],
  },
  den: {
    name: "Thieves' Den",
    plan: DEN,
    colors: { floor: TEMPLE_FLOOR, wall: 0x4a4458, sky: 0x08060c },
    hint: 'Every thief here wants something of yours. The Black Market is out the south, a little to the east.',
    exits: [
      { side: 'N', from: 15, to: 21, room: 'map', x: 18, z: 18.5 },
      { side: 'S', from: 26, to: 30, room: 'blackMarket', x: 31, z: 17 },
    ],
  },
  blackMarket: {
    name: 'Black Market',
    plan: MARKET,
    colors: { floor: [0x9f241e, 0x861c18], wall: 0x3a3030, sky: 0x100404 },
    hint: 'The shovel (south) costs two bags of gold, bullets (north) one. Never cross the lunatic\'s path without dropping gold near him first. North-east leads to the Marketplace, south-east to the Thieves\' Den.',
    exits: [
      { side: 'E', from: 3, to: 9, depth: 2, room: 'market', x: 18, z: 18 },
      { side: 'E', from: 14, to: 18, depth: 2, room: 'den', x: 18, z: 18 },
    ],
  },
  well: {
    name: 'Well of the Souls',
    plan: WELL,
    colors: { floor: [0xe19344, 0xc67c34], wall: 0xff982c, sky: 0x201006 },
    hint: 'Dodge the thieves, select the shovel and keep using it on the dirt to the south.',
    exits: [{ side: 'N', from: 22, to: 26, room: 'mesaSide', x: 18, z: 1 }],
  },
  mesaSide: {
    name: 'Side of the Mesa',
    plan: null,
    colors: { floor: [0xffc160, 0xffc160], wall: 0xff982c, sky: 0x402408 },
    hint: 'Open your parachute! Steer left under the branch and into the hole.',
    exits: [],
  },
};
