import { fallBeside, seesYar } from './falling.js';
import { SAUCER, mesaAt } from './mesas.js';

const FUSE_SECONDS = 6;
const SHOT_SPEED = 30;
const DIGS = 8;

function shoot(game, yaw, reach) {
  game.add({
    kind: 'shot',
    x: game.player.x,
    z: game.player.z,
    dx: -Math.sin(yaw),
    dz: -Math.cos(yaw),
    left: reach,
    update: updateShot,
  });
}

function updateShot(game, shot, dt) {
  const steps = Math.ceil((SHOT_SPEED * dt) / 0.25);
  const step = (SHOT_SPEED * dt) / steps;
  for (let i = 0; i < steps; i++) {
    shot.x += shot.dx * step;
    shot.z += shot.dz * step;
    shot.left -= step;
    const target = game.entities.find(
      (entity) => entity.onShot && Math.hypot(entity.x - shot.x, entity.z - shot.z) < 0.9
    );
    if (target) target.onShot(game, target);
    const column = Math.floor(shot.x);
    const row = Math.floor(shot.z);
    const wall = game.isSolid(column, row);
    if (wall) game.entities.forEach((entity) => entity.onWallShot?.(game, column, row));
    if (target || wall || shot.left <= 0) {
      game.remove(shot);
      return;
    }
  }
}

const USES = {
  whip(game, yaw) {
    game.sounds.push('whip');
    shoot(game, yaw, 3.5);
  },
  revolver(game, yaw) {
    if (game.bullets === 0) {
      game.say('Click. No bullets left.');
      return;
    }
    game.bullets--;
    game.sounds.push('shot');
    shoot(game, yaw, 40);
  },
  grenade(game) {
    if (game.fuse) return;
    const { x, z } = game.player;
    game.fuse = {
      left: FUSE_SECONDS,
      roomId: game.roomId,
      opensWall: game.roomId === 'entrance' && x > 28.5 && z < 13,
    };
    game.lose(game.selected);
    game.add({ kind: 'grenade', x, z });
    game.say('The fuse is lit. RUN to the next room!', FUSE_SECONDS);
    game.speak('fuse');
  },
  parachute(game) {
    if (game.roomId !== 'mesaSide') game.say('Save it for a fall.');
    else if (!game.drop.chute) {
      game.drop.chute = true;
      game.points.parachute = 3;
      game.say('Steer with left and right.', 2);
    }
  },
  ankh(game) {
    if (game.hook) swing(game);
    else if (game.roomId === 'treasure') game.say('The Gods forbid it here.');
    else {
      game.points.ankh = 9;
      game.enter('mesa', 18, 24.5);
      game.mesa = SAUCER;
      game.sounds.push('warp');
    }
  },
  hourglass(game) {
    if (game.hook) swing(game);
  },
  shovel(game) {
    const dirt = game.roomId === 'well' && game.find('dirt');
    if (!dirt || game.distanceTo(dirt) > 2.6) {
      game.say('Nothing to dig here.');
      return;
    }
    game.sounds.push('dig');
    dirt.dug++;
    dirt.scale = 1 - dirt.dug / (DIGS + 1);
    if (dirt.dug === 4) game.speak('digging');
    if (dirt.dug < DIGS) return;
    if (game.mesa === game.arkMesa) game.finish(true);
    else {
      fallBeside(game);
      game.speak('wrongMesa');
    }
  },
};

function swing(game) {
  const { x, z } = game.hook;
  Object.assign(game.player, { x, z });
  game.sounds.push('whip');
  const landed = mesaAt(x, z);
  if (landed >= 0) {
    game.mesa = landed;
    return;
  }
  game.fall = { x: Math.max(2.5, Math.min(33.5, x)), z: Math.max(0.5, Math.min(59.5, z)) };
  fallBeside(game);
}

/** Uses the selected item. */
export function useItem(game, yaw) {
  if (game.phase !== 'play') {
    game.advance();
    return;
  }
  if (game.dying > 0 || game.asleep > 0) return;
  USES[game.item]?.(game, yaw);
}

/** Drops the selected item, which is also how Indy pays for things. */
export function dropItem(game) {
  if (game.phase !== 'play' || game.dying > 0 || !game.item) return;
  const goods = game.entities.find(
    (entity) => entity.price && Math.hypot(entity.x - game.player.x, entity.z - game.player.z) < 1.3
  );
  if (game.item === 'coins' && goods && game.has(goods.item)) {
    game.say('You already have that.');
    return;
  }

  const id = game.lose(game.selected);
  if (id === 'parachute' && game.drop) game.drop.chute = false;
  if (id === 'chai') dropChai(game, goods);
  if (id === 'coins') dropCoins(game, goods);
}

function dropChai(game, goods) {
  if (goods?.item === 'flute') {
    game.enter('blackMarket', 4.3, 8);
    game.speak('chai');
    game.sounds.push('warp');
  } else if (seesYar(game)) {
    game.points.yar = 5;
    game.add({ kind: 'yar', x: game.player.x, z: -1.5, row: game.drop.row + 2 });
    game.speak('yar');
  }
}

function dropCoins(game, goods) {
  const lunatic = game.find('lunatic');
  if (lunatic && game.player.x < 14.5) {
    game.flags.bribed = true;
    game.remove(lunatic);
    game.speak('bribed');
    return;
  }
  if (!goods) return;

  const insulted = game.entities.some((e) => e.kind.startsWith('sheikh') && game.distanceTo(e) < 1.35);
  if (insulted) {
    game.say('You stood too close: the sheikh keeps your gold.');
    game.speak('insulted');
    return;
  }
  goods.paid = (goods.paid ?? 0) + 1;
  if (goods.paid < goods.price) {
    game.say(`That is ${goods.paid} of ${goods.price} bags of gold.`);
    return;
  }
  goods.paid = 0;
  game.speak('sold');
  if (goods.item === 'bullets') {
    game.bullets = Math.min(6, game.bullets + 3);
    game.say(`You have ${game.bullets} bullets.`);
    game.sounds.push('pickup');
  } else game.give(goods.item);
}
