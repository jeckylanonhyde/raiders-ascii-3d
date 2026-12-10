# Raiders of the Lost Ark, 3D ASCII: design

A first-person 3D remake of the 1982 Atari 2600 game, drawn as coloured
characters. Room plans, exits, item locations and scoring follow the original.

## Architecture

Browser-only. Vite serves ES modules. The rules know nothing about graphics, so
a whole quest can be simulated under Node.

| File | Responsibility |
| --- | --- |
| `main.js` | Startup, frame loop, wiring actions to keys |
| **Rules** | |
| `src/game.js` | State, rooms, movement, lives, inventory, speech |
| `src/rooms.js`, `src/layouts.js` | Exits, colours and hints; wall plans |
| `src/populate.js` | What each room contains on entry |
| `src/creatures.js` | Snakes, thieves, spider, flies, Shining Light |
| `src/actions.js` | Using, dropping and trading items |
| `src/falling.js`, `src/mesas.js` | The cliff; finding mesas in the plan |
| `src/items.js`, `src/dialogue.js` | Item names and help; all spoken lines |
| `src/collision.js` | Circle-vs-square push-out |
| **Presentation** | |
| `src/ascii-renderer.js` | 3D scene to coloured characters (GPU) |
| `src/view.js` | Keeps the 3D scene in step with the game |
| `src/scenery.js`, `src/models.js`, `src/sprites.js` | Rooms; voxel figures; their pixel art |
| `src/hud.js`, `src/input.js` | Text and inventory; keyboard and mouse |
| `src/audio.js`, `src/midi.js` | Effects, music playback; MIDI file reader |
| `vite.config.js` | Build settings |
| `tools/make-music.mjs` | Writes `public/music/*.mid` (`npm run music`) |

`archive/maze/` is the earlier maze game, playable at `/archive/maze/index.html`.

## Data flow (each frame)

`Input` → `Game.update` → queued sounds to `Audio` → `View.update` (rebuilds the
scene when `game.revision` changes, then syncs one mesh per entity) → `Hud.show`
→ `AsciiRenderer.render`.

One tile is 4x4 original pixels; rooms are 36 tiles wide. North is -z.

## Differences from the original

- Clock: a day lasts 2 minutes, not about 4.5.
- The grenade fuse is 6 seconds. The parachute folds itself on landing.
- The man in black never trades loot for bullets to shoot back.
- The temple's closing lines are a door that seals after the secret exit; blowing
  the Entrance Room wall opens it again.
- Bribing the lunatic lasts for the rest of the game.
- Music is original apart from the spirit of it: the film march is copyrighted.

## Trust boundaries and security

- No backend, accounts, stored data or secrets. Input is keyboard and mouse, plus
  MIDI files served from the project's own origin.
- MIDI bytes are read through `DataView`, which bounds-checks; a bad file is
  logged and leaves that track silent.
- All text reaches the page through `textContent`, never as HTML.
- The dev server binds to 127.0.0.1 and serves plain HTTP. **Open:** this does
  not meet the project-wide HTTPS rule.
