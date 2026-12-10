import { SAUCER } from './mesas.js';

const BOTTOM = 20; // rows down the cliff
const SIDEWAYS = 4.5;
const CHUTE_SPEED = 1.7;

/** The cliff face: rows count downward, x runs left to right. */
export const CLIFF = {
  hole: { left: 2, right: 6, top: 14.5, bottom: 18.5 },
  branch: { left: 2, right: 12, top: 10, bottom: 13 },
};

/** Starts a fall down the side of a mesa. */
export function fallBeside(game) {
  game.enter('mesaSide', 18, 1);
  game.drop = { row: 1, speed: 2, chute: false };
  game.turnTo = 0;
  game.sounds.push('fall');
}

/** Moves Indy down the cliff; left and right steer once the parachute is open. */
export function steerFall(game, dt, { move }) {
  const { player, drop } = game;
  if (drop.chute) {
    drop.row += CHUTE_SPEED * dt;
    player.x = Math.max(2.5, Math.min(33.5, player.x + move.right * SIDEWAYS * dt));
  } else {
    drop.speed += 4 * dt;
    drop.row += drop.speed * dt;
  }

  const { hole, branch } = CLIFF;
  if (drop.chute && player.x < branch.right && drop.row > branch.top && drop.row < branch.bottom) {
    closeChute(game);
    game.say('The branch tore your parachute!');
  }
  if (drop.chute && player.x < hole.right && drop.row > hole.top && drop.row < hole.bottom) {
    closeChute(game);
    game.points.mesaLanding = 3;
    game.enter('well', 18, 1.5);
    return;
  }
  if (drop.row < BOTTOM) return;

  const landed = drop.chute;
  if (landed) closeChute(game);
  game.enter('valley', game.fall.x, game.fall.z);
  if (!landed) game.kill('You fell to your death.');
}

function closeChute(game) {
  game.drop.chute = false;
  const index = game.inventory.indexOf('parachute');
  if (index >= 0) game.lose(index);
}

/** The hidden flyer, for those who let go of the Chai below the saucer mesa. */
export function seesYar(game) {
  return game.roomId === 'mesaSide' && game.mesa === SAUCER;
}
