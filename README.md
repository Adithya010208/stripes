# T37 — Vandalur Chase

A three-minute local split-screen game for two people on one desktop. The tiger wins by staying awake until time expires. Three direct dart hits win the round for the rescue commander. The arena and rescue mechanics are fictional.

![Split-screen match](preview.jpg)

## Play

With Node.js 24 installed, run `npm start` from the project folder and open [the game](http://127.0.0.1:8750/) in Chrome or Edge with WebGL 2 enabled. The included browser build runs without installing packages. Choose **Play versus** or explore the park in free roam.

| Player | Controls |
| --- | --- |
| Tiger | WASD move, Shift sprint, Q dash, C crouch, Space jump, V change camera, Tab look back |
| Commander | Arrows move and turn, J/L strafe, N sprint, B slow walk, mouse aim, left click fire, right click scope, H precision, U drone, Y tracker |
| Shared | P pause and sensitivity, M switch aiming mode, Z fullscreen |

Crouch near trees off the trail for 0.6 seconds to break drone tracking. The scanner can still find recent tracks. Rain shortens their lifetime. The commander must slow down to shoot.

## Development

Run `npm ci` and then `npm run build` to rebuild the browser files and generate a standalone offline `Chase.html`. Run `npm test` with Google Chrome installed to check both match outcomes.

- `src/` contains the editable game and interface.
- `docs/assets/` holds the original runtime models and textures used by the build.
- `docs/` is ready for static hosting, including GitHub Pages using the branch's /docs folder.
- See [credits](CREDITS.txt) for asset provenance and licensing notes.
