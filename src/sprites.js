// Pixel art, one character per pixel ('.' is empty), shown as 3D blocks in the
// world and as icons in the inventory.

export const PALETTE = {
  k: '#3d3550', w: '#f4f4f4', g: '#9a9a9a', p: '#ff8fc8', r: '#e0352b', b: '#a0622d',
  y: '#ffd23f', o: '#ff8c1a', G: '#4fd65a', B: '#4f8dff', c: '#7fe9ff', m: '#d06bff', d: '#6b4520',
};

const sheikh = (hat, robe) => [
  `..${hat.repeat(6)}..`, '.wwwwwwww.', `.${hat.repeat(8)}.`, '.wwwwwwww.',
  '..pppppp..', '..pkppkp..', '..pppppp..', '...pppp...',
  ...Array(8).fill(`.${robe.repeat(8)}.`), robe.repeat(10), robe.repeat(10),
];

const basket = (weave) => [
  `..${weave.repeat(5)}..`,
  ...[0, 1, 2, 3, 4].map((i) => (i % 2 ? `${weave}w`.repeat(4) + weave : `${`w${weave}`.repeat(4)}w`)),
  `.${weave.repeat(7)}.`,
];

export const SPRITES = {
  // Items
  coins: ['..yyy..', '...y...', '..yyy..', '.yyoyy.', 'yyoyoyy', 'yyyoyyy', '.yyyyy.'],
  whip: ['rr......', '.rr.....', '..r.....', '..rr....', '...r..r.', '...rrrrr', '....rr.r', '.......r'],
  flute: ['yy......', 'yyy.....', '.oyy....', '..yoy...', '...yyy..', '....oyy.', '.....yyy', '......yy'],
  grenade: ['..gg...', '..ggg..', '.GGGGg.', 'GGGGG.g', 'GGGGG..', 'GGGGG..', '.GGG...'],
  key: ['.yy.....', 'y..y....', 'y..yyyyy', 'y..y.y.y', '.yy..y.y'],
  revolver: ['.gggggggg', 'ggggggggg', '.ggg.....', '.bbg.....', '.bb......', 'bbb......'],
  headOfRa: ['...y...', '..yyy..', '.yyoyy.', 'yyoroyy', '.yyoyy.', '..yyy..', '...y...'],
  parachute: ['ccwcc', 'ccwcc', 'wwwww', 'ccwcc', 'ccwcc'],
  timepiece: ['..yy..', '...y..', '.yyyy.', 'ywwkwy', 'ywkkwy', 'ywwwwy', '.yyyy.'],
  ankh: ['..ccc..', '.cc.cc.', '..ccc..', 'ccccccc', '...c...', '...c...', '..ccc..'],
  chai: ['BB.B...', '.B.BBBB', '.B....B', '.B..B.B', 'BB..BBB'],
  hourglass: ['ppppppp', '.p...p.', '..pyp..', '...y...', '..pyp..', '.pyyyp.', 'ppppppp'],
  shovel: ['......gg', '......gg', '.....b..', '....b...', '...b....', 'ggb.....', 'gggg....', 'gggg....'],
  bullets: ['..y..', 'y...y', '.....', 'y...y', '..y..'],

  // Characters
  indy: [
    '...bbbb...', '..bbbbbb..', '.bbbbbbbb.', '...pppp...', '...pkpk...', '...pppp...',
    '..oooooo..', '.oooooooo.', '.oowwwwoo.', '.oowwwwoo.', '.p.wwww.p.', '...dddd...',
    '...bbbb...', '...b..b...', '...b..b...', '..dd..dd..',
  ],
  sheikhBlack: sheikh('k', 'k'),
  sheikhWhite: sheikh('r', 'w'),
  sheikhGreen: sheikh('G', 'b'),
  lunatic: ['GGGGGG..', '.GGGGGGG', '..pppppp', '..rppprp', '.pppppp.', '.prrrrp.', '..pppp..', 'wwwwww..', '.wwwwww.', '..wwwwww', '.wwwwww.', '.wwwwww.', 'wwwwwwww'],
  thief: ['...kkkk...', '..kkkkkk..', 'kkkkkkkkkk', '..wkwwkw..', '..pppppp..', '.gggggggg.', 'gggggggggg', 'wwwwwwwwww', 'gggggggggg', 'wwwwwwwwww', '.gggggggg.', '..kk..kk..', '.kkk..kkk.'],
  manInBlack: ['...mmmm...', '...mmmm...', '.mmmmmmmm.', '...kkkk...', '...rkrk...', '..kkkkkk..', '.kkkkkkkk.', 'kkkkkkkkkk', 'kkkkkkkkkk', 'kkkkkkkkkk', '.kkkkkkkk.', '.kkkkkkkk.', '.kkkkkkkk.', '.kkkkkkkk.', '..kk..kk..', '.kkk..kkk.'],
  snake: ['.......GG.', '......GrGG', '......GGGr', 'GG...GG...', '.GGGGG....', '..GGG.....', 'GGGGGGGG..'],
  spider: ['w..w..w..w', '.w.w..w.w.', '..wwwwww..', 'w.wrwwrw.w', '.wwwwwwww.', '..wwwwww..', '.wwwwwwww.', 'w..w..w..w', 'w.w....w.w'],
  web: ['w...w', '.w.w.', '..w..', '.w.w.', 'w...w'],
  flies: ['o...o..', '..o...o', 'o..o...', '..o..o.', '.o...o.'],
  yar: ['y......y', 'yy.rr.yy', '.yyrryy.', '..yrry..', '.yy..yy.', '.y....y.'],
  basketGreen: basket('G'),
  basketYellow: basket('y'),
  basketPurple: basket('m'),

  // The Ark: two winged figures over a golden chest
  ark: ['.oo......oo.', 'ooo.o..o.ooo', '.oooo..oooo.', '..oo....oo..', 'yyyyyyyyyyyy', '.oyoyoyoyoy.', '.yyyyyyyyyy.', '.yoooooooyy.', '.yyyyyyyyyy.', 'yy........yy'],
};
