// Things that move. Each has a kind, a position and an update(game, self, dt).

function approach(self, target, distance) {
  const dx = target.x - self.x;
  const dz = target.z - self.z;
  const length = Math.hypot(dx, dz);
  if (length < 1e-6) return;
  const step = Math.min(1, distance / length);
  self.x += dx * step;
  self.z += dz * step;
}

const charmed = (game) => game.item === 'flute';

export function addSnake(game, x, z) {
  if (game.find('snake')) return;
  game.sounds.push('hiss');
  game.add({
    kind: 'snake', x, z,
    update(game, self, dt) {
      approach(self, game.player, 1.9 * dt);
      if (game.distanceTo(self) < 4) game.speak('snake');
      if (game.distanceTo(self) < 0.7 && !charmed(game)) game.kill('Snakes. Why did it have to be snakes?');
    },
    onShot(game, self) {
      game.remove(self);
      game.sounds.push('hit');
    },
  });
}

export function addSwarm(game, x, z) {
  game.add({
    kind: 'flies', x, z, y: 0.7, rest: 2,
    update(game, self, dt) {
      self.rest -= dt;
      if (self.rest > 0) return;
      approach(self, game.player, 2.4 * dt);
      if (game.distanceTo(self) > 0.8) return;
      self.rest = 8;
      self.x = x;
      self.z = z;
      if (charmed(game)) return;
      game.asleep = 1 + game.random() * 3;
      game.sounds.push('buzz');
      game.say('Tsetse flies! You cannot move...', game.asleep);
      game.speak('flies');
    },
  });
}

/** Thieves that run back and forth along their rows. */
export function addThieves(game, rows, left, right, wants) {
  rows.forEach((z, i) => {
    let direction = i % 2 ? 1 : -1;
    let rest = 0;
    game.add({
      kind: 'thief', z,
      x: left + 1 + game.random() * (right - left - 2),
      update(game, self, dt) {
        self.x += direction * (2 + ((i * 2) % 5)) * dt;
        if (self.x < left || self.x > right) direction = self.x < left ? 1 : -1;
        rest -= dt;
        if (rest > 0 || game.distanceTo(self) > 0.9) return;
        rest = 3;
        if (game.steal(wants)) game.speak('thief');
      },
    });
  });
}

export function addManInBlack(game) {
  game.add({
    kind: 'manInBlack', x: 18, z: 45, loot: null, away: 0,
    update(game, self, dt) {
      if (self.loot) {
        self.away += dt;
        self.x += (self.x < game.player.x ? -1 : 1) * 4 * dt;
        if (self.away < 6) return;
        Object.assign(self, { loot: null, away: 0, x: 18, z: game.player.z < 30 ? 50 : 10 });
        return;
      }
      approach(self, game.player, 2.6 * dt);
      if (game.distanceTo(self) >= 0.9) return;
      self.loot = game.steal('coins');
      if (self.loot) game.speak('manInBlack');
    },
    onShot(game, self) {
      if (self.loot) {
        game.give(self.loot);
        game.speak('recovered');
        game.points.thief = -4;
      }
      Object.assign(self, { loot: null, away: 0, x: 18, z: game.player.z < 30 ? 50 : 10 });
      game.sounds.push('hit');
    },
  });
}

export function addSpider(game) {
  const home = { x: 18, z: 6 };
  let angry = 0;
  let reload = 3;
  game.add({
    kind: 'spider', ...home,
    onBump() {
      angry = Math.max(angry, 2);
    },
    update(game, self, dt) {
      angry -= dt;
      reload -= dt;
      approach(self, angry > 0 ? game.player : home, (angry > 0 ? 4 : 1.5) * dt);
      if (game.distanceTo(self) < 1.2) {
        game.kill('The spider got you.');
        return;
      }
      if (reload > 0) return;
      reload = 2.5;
      const distance = game.distanceTo(self);
      game.add({
        kind: 'web', x: self.x, z: self.z, left: 14,
        dx: (game.player.x - self.x) / distance,
        dz: (game.player.z - self.z) / distance,
        update(game, web, dt) {
          web.x += web.dx * 6 * dt;
          web.z += web.dz * 6 * dt;
          web.left -= 6 * dt;
          if (game.distanceTo(web) < 0.7) {
            game.asleep = 1;
            angry = 3;
            game.speak('web');
            game.remove(web);
          } else if (web.left <= 0) game.remove(web);
        },
      });
    },
  });
}

/** The guardian of the dungeons. Touching it, or any wall, sends Indy back. */
export function addShiningLight(game) {
  const home = { x: 18, z: 3 };
  const inDungeon = ({ x, z }) => z > 14.6 && (x < 10.4 || x > 25.6);

  function imprison(game) {
    Object.assign(game.player, { x: game.player.x < 18 ? 5.5 : 30.5, z: 18 });
    if (game.broken.size) {
      game.broken.clear();
      game.revision++;
    }
    game.say('Thrown into the dungeon!');
    game.speak('dungeon');
    game.sounds.push('warp');
  }

  game.add({
    kind: 'light', ...home, y: 0.5,
    onBump(game) {
      if (!inDungeon(game.player) && !nearBreach(game)) imprison(game);
    },
    onWallShot(game, column, row) {
      const dungeonWall = (row === 15 && (column < 10 || column > 25)) || (row > 15 && (column === 9 || column === 26));
      if (!dungeonWall) return;
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const c = column + dc;
          const r = row + dr;
          if (r >= 15 && r < 20 && c >= 2 && c <= 33) game.broken.add(`${c},${r}`);
        }
      }
      game.revision++;
      game.sounds.push('hit');
    },
    update(game, self, dt) {
      approach(self, inDungeon(game.player) ? home : game.player, 2 * dt);
      if (game.distanceTo(self) < 0.9) {
        imprison(game);
        Object.assign(self, home);
      }
    },
  });

  // Squeezing through a hole you blasted may graze its edges.
  function nearBreach(game) {
    return [...game.broken].some((key) => {
      const [c, r] = key.split(',').map(Number);
      return Math.hypot(c + 0.5 - game.player.x, r + 0.5 - game.player.z) < 1.6;
    });
  }

  // The secret exit: the west corner of each dungeon, now and then.
  for (const x of [3, 28]) {
    game.add({
      kind: 'secretExit', x, z: 19.3, hidden: true,
      update(game, self) {
        self.hidden = game.time % 64 > 16;
        if (self.hidden || game.distanceTo(self) > 0.8) return;
        Object.assign(game.player, { x: 18, z: 17 });
        game.flags.prisonEscaped = true;
        game.points.prison = -13;
        game.say('A secret way out! But the temple door has sealed behind you.');
      },
    });
  }
}
