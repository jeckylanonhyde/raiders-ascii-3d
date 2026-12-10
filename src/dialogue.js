// Everything anyone says. Lines in a list are spoken in turn; `pause` is how
// many seconds must pass before the same subject comes up again.

const once = Infinity;

export const INTRO = `Egypt, 1936.

The Lost Ark of the Covenant lies hidden in the Well of the Souls,
beneath one of the mesas outside Cairo. Any army that carries it
before them is invincible, and others are already digging.

Find the Map Room. Hold the right object at sunrise, and the
light will show you which mesa hides the Ark.

You have three lives, a bag of gold and a felt hat.
Good luck, Dr. Jones.`;

export const DIALOGUE = {
  // Arriving somewhere for the first time
  entrance: { who: 'Indy', pause: once, lines: ['My whip must be behind that rock. And something is hissing. Please be a leaky pipe.'] },
  market: { who: 'Indy', pause: once, lines: ['A marketplace. Three baskets, two sheikhs, and one bag of gold. Choose wisely, Jones.'] },
  temple: { who: 'Indy', pause: once, lines: ['The Temple of the Ancients. Nobody has walked here in three thousand years.'] },
  spider: { who: 'Indy', pause: once, lines: ['That is a very large spider. I will just... keep off the walls.'] },
  shining: { who: 'Indy', pause: once, lines: ['A dungeon. Naturally. If these walls are as old as they look, the whip should do it.'] },
  treasure: { who: 'Indy', pause: once, lines: ['All that gold. The inscription says, take coin and go in peace. Take more, and answer to the Gods.'] },
  mesa: { who: 'Indy', pause: once, lines: ['Long way down. Any one of these mesas could hold the Ark.'] },
  valley: { who: 'Indy', pause: once, lines: ['The Valley of Poison. The way out is north. Do not stop to admire the bogs.'] },
  map: { who: 'Indy', pause: once, lines: ['The Map Room! The whole Mesa Field in miniature. It is waiting for the sun.'] },
  den: { who: 'Indy', pause: once, lines: ['A den of thieves. Hands in pockets, head down, walk fast.'] },
  blackMarket: { who: 'Indy', pause: once, lines: ['The Black Market. If it is stolen, cursed or sharp, they sell it here.'] },
  well: { who: 'Indy', pause: once, lines: ['The Well of the Souls. Now where did I put that shovel?'] },
  mesaSide: { who: 'Indy', pause: 30, lines: ['Aaaaah! There is a hole under that branch!', 'Not again!', 'I have got to stop doing this!'] },

  // People
  sheikhBlack: {
    who: 'Black Sheikh', pause: 25,
    lines: [
      'A magic flute, effendi! Snakes adore it. Lay your gold upon it.',
      'Do not crowd me, friend. I sell to those who keep a respectful distance.',
      'There is another market, a darker one. For the symbol of life, I might show you the way.',
    ],
  },
  sheikhWhite: {
    who: 'White Sheikh', pause: 25,
    lines: [
      'You go to the mesas? Then you need a parachute. No refunds. Nobody has ever asked.',
      'One bag of gold, or the ground for free. Your choice.',
      'They say a branch grows from the side of each mesa. They say look beneath it.',
    ],
  },
  bulletSheikh: { who: 'Sheikh', pause: 25, lines: ['Bullets. Three for a bag. I ask no questions.', 'The man in black pays well for bullets too.'] },
  shovelSheikh: { who: 'Sheikh', pause: 25, lines: ['A shovel, two bags of gold. Expensive? So is digging with your hands.', 'You dig for old things? Be sure of where. The earth here has a temper.'] },
  sold: { who: 'Sheikh', pause: 0, lines: ['A pleasure. May you live to use it.', 'A fine choice. Go with luck.'] },
  insulted: { who: 'Sheikh', pause: 0, lines: ['You dare lay hands on me? Your gold will soothe my honour.'] },
  chai: { who: 'Black Sheikh', pause: 0, lines: ['The symbol of life! Close your eyes, friend. When you open them... you were never here.'] },
  lunatic: { who: 'Raving Lunatic', pause: 12, lines: ['MINE! The line is MINE! None shall cross!', 'Shiny? Have you brought me a shiny?', 'They laugh. They all laugh. Come closer and laugh!'] },
  bribed: { who: 'Raving Lunatic', pause: 0, lines: ['Shiny! Shiny! The line is yours! All yours!'] },

  // Trouble
  snake: { who: 'Indy', pause: 20, lines: ['Snakes. It had to be snakes.', 'I hate these things.', 'Nice snake. Good snake. Stay, snake.'] },
  thief: { who: 'Thief', pause: 6, lines: ['Too slow, Doctor!', 'Finders, keepers!', 'You will not be needing this!'] },
  manInBlack: { who: 'Man in Black', pause: 6, lines: ['Your pockets were far too heavy, Doctor.', 'So generous of you, Doctor.'] },
  recovered: { who: 'Indy', pause: 0, lines: ['I believe that is mine.'] },
  flies: { who: 'Indy', pause: 8, lines: ['Tsetse flies... so... sleepy...'] },
  web: { who: 'Indy', pause: 8, lines: ['Stuck! Come on, come on...'] },
  dungeon: { who: 'Indy', pause: 10, lines: ['Back in the dungeon. Touch nothing, Jones. Nothing!', 'I am starting to know this cell.'] },
  fuse: { who: 'Indy', pause: 0, lines: ['Time to be somewhere else!'] },
  wall: { who: 'Indy', pause: once, lines: ['That should have opened a door.'] },

  // Progress
  headOfRa: { who: 'Indy', pause: once, lines: ['The Head of Ra! The Map Room will know what to do with this.'] },
  godsAngry: { who: 'Voice of the Gods', pause: 0, lines: ['YOU TAKE WHAT IS OURS. THEN YOU SHALL LEAVE BY OUR DOOR.'] },
  reveal: { who: 'Indy', pause: once, lines: ['There! The light! That is the mesa. Remember it, Jones.'] },
  wrongMesa: { who: 'Indy', pause: 0, lines: ['Nothing but sand. Wrong mesa... and the floor is moving.'] },
  digging: { who: 'Indy', pause: once, lines: ['I have hit something. Keep digging!'] },
  yar: { who: 'Indy', pause: 0, lines: ['What in the... is that a Yar?'] },
  lastLife: { who: 'Indy', pause: 0, lines: ['One life left. I will have to make it a good one.'] },
};
