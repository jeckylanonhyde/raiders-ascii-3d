import { addManInBlack, addShiningLight, addSnake, addSpider, addSwarm, addThieves } from './creatures.js';

const PICKUP_REACH = 0.95;

function addPickup(game, id, x, z, onTake) {
  if (id !== 'coins' && game.taken.has(id)) return;
  game.add({
    kind: 'item', item: id, x, z, y: 0.5, spin: true,
    update(game, self) {
      const near = game.distanceTo(self) < PICKUP_REACH;
      if (near && !self.refused) {
        if (game.give(id)) {
          game.remove(self);
          onTake?.(game);
          return;
        }
      }
      self.refused = near; // step away before trying again
    },
  });
}

function addGoods(game, item, price, x, z) {
  game.add({ kind: 'item', item, price, x, z, y: 0.15 });
}

function addSheikh(game, kind, x, z, subject = kind) {
  game.add({
    kind, x, z, half: 0.6,
    update(game, self) {
      if (game.distanceTo(self) < 4) game.speak(subject);
    },
  });
}

function addBasket(game, kind, x, z, contents, onTouch) {
  game.add({
    kind, x, z, half: 0.4,
    update(game, self) {
      if (game.distanceTo(self) > 1.15) {
        self.refused = null;
        return;
      }
      onTouch?.(game);
      const id = contents(game);
      if (game.taken.has(id) || self.refused === id) return;
      if (!game.give(id)) self.refused = id;
    },
  });
}

/** What each room contains when Indy walks in. */
export const POPULATE = {
  entrance(game) {
    addSnake(game, 10, 11);
    addPickup(game, 'whip', 17, 18.3);
    if (game.fuse?.roomId === 'entrance') game.add({ kind: 'grenade', x: 30, z: 8 });
  },

  market(game) {
    addSheikh(game, 'sheikhBlack', 18, 1.8);
    addSheikh(game, 'sheikhWhite', 18, 13.4);
    addGoods(game, 'flute', 1, 18, 4.6);
    addGoods(game, 'parachute', 1, 18, 16.2);
    const snake = (game) => addSnake(game, 33, 2);
    // Any basket briefly holds the Head of Ra instead.
    const orRa = (id) => (game) => (game.time % 64 < 6 && !game.taken.has('headOfRa') ? 'headOfRa' : id);
    addBasket(game, 'basketGreen', 8.5, 7.5, orRa('grenade'), snake);
    addBasket(game, 'basketYellow', 27, 11, orRa('revolver'), snake);
    addBasket(game, 'basketPurple', 25, 18.3, orRa('key'), snake);
    for (const x of [7, 13, 23, 29]) game.add({ kind: 'torch', x, z: 19.4 });
  },

  temple(game) {
    addPickup(game, 'timepiece', 18, 10);
  },

  spider(game) {
    addSpider(game);
    addSwarm(game, 24, 12);
  },

  shining(game) {
    addShiningLight(game);
  },

  treasure(game) {
    addPickup(game, 'coins', 18, 8, (game) => {
      addSnake(game, 31, 3);
      // Which treasure is offered depends on the time of day.
      const cycle = ['hourglass', 'ankh', 'chai', 'hourglass', 'ankh', 'hourglass', 'chai', 'ankh'];
      const id = cycle[Math.floor(game.time / 32)];
      const [x, z] = { ankh: [27, 3], hourglass: [18, 11], chai: [18, 15] }[id];
      addPickup(game, id, x, z, (game) => {
        game.flags.godsAngry = true;
        game.speak('godsAngry');
      });
    });
  },

  mesa(game) {
    for (const x of [16.6, 19.4]) game.add({ kind: 'torch', x, z: 59.4 });
  },

  valley(game) {
    addManInBlack(game);
    addSwarm(game, 18, 30);
  },

  den(game) {
    addThieves(game, [3.5, 7, 10.5, 14, 17], 3, 33, 'key');
    for (const x of [25.5, 30.5]) game.add({ kind: 'torch', x, z: 19.4 });
  },

  blackMarket(game) {
    addSheikh(game, 'sheikhGreen', 18, 1.8, 'bulletSheikh');
    addSheikh(game, 'sheikhGreen', 18, 15.2, 'shovelSheikh');
    addGoods(game, 'bullets', 1, 18, 4.6);
    addGoods(game, 'shovel', 2, 18, 18);
    addBasket(game, 'basketPurple', 25.5, 12.5, (game) => (game.time >= 64 ? 'grenade' : 'key'));
    if (game.flags.bribed) return;
    game.add({
      kind: 'lunatic', x: 10, z: 8,
      update(game, self, dt) {
        self.z += Math.sign(game.player.z - self.z) * Math.min(3 * dt, Math.abs(game.player.z - self.z));
        if (game.distanceTo(self) < 8) game.speak('lunatic');
        if (Math.abs(game.player.x - self.x) < 0.8) game.kill('The raving lunatic got you.');
      },
    });
  },

  well(game) {
    addThieves(game, [4, 7, 10, 13], 7, 27, 'shovel');
    game.add({ kind: 'dirt', x: 15, z: 18.8, dug: 0, scale: 1 });
  },
};
