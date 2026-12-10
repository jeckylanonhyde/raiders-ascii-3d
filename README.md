# Raiders of the Lost Ark, 3D ASCII

A first-person 3D remake of the 1982 Atari 2600 adventure, drawn entirely in
coloured ASCII characters. It keeps the original's rooms, items, traps and
scoring, and adds MIDI music, sound effects and dialogue.

## Play

Needs [Node.js](https://nodejs.org) 22 or newer.

```sh
npm install
npm run dev
```

Open the address it prints, usually <http://127.0.0.1:5173/>.

| Control | Action |
| --- | --- |
| WASD or arrows, mouse | Move, look |
| Click or Space | Use the selected item |
| Q or right-click | Drop it (also how you pay for things) |
| Wheel, E or 1-6 | Select an item |
| H / M | Room hints / mute |

Your goal is to find which mesa hides the Ark, and dig it up. The original is
famously cryptic, so use the hints.

## Other commands

- `npm run build` writes a version for any web server to `dist/`.
- `npm run preview` serves that build locally.
- `npm run music` regenerates the tunes in `public/music/`. To use your own,
  replace the `.mid` files there.

See [DESIGN.md](DESIGN.md) for how it works. An earlier maze game is in
`archive/maze/`, at `/archive/maze/index.html` while the dev server runs.

## Credits

Made with [Three.js](https://threejs.org) and [Vite](https://vite.dev). Room
layouts and rules were worked out from the
[Raiders2600](https://github.com/joshuanwalker/Raiders2600) reverse-engineering
project. The original game was designed by Howard Scott Warshaw for Atari.

This is an unofficial fan project, not affiliated with or endorsed by Atari,
Lucasfilm or Disney.
