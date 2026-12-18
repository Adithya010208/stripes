# T37 — Vandalur Chase

Guide T37 back to the recovery enclosure in three minutes. Play solo, share rescue duties on one keyboard, or choose a human tiger in versus mode. The arena and welfare mechanics are fictional.

![Expedition rescue](preview.jpg)

## Live demo

Follow the [one-page demo script](DEMO.md) for a short rescue and backup plan. Keep both builds private while the seven model licenses in [CREDITS.txt](CREDITS.txt) remain unverified.

## Play

Open the generated `Chase.html` offline in Chrome or Edge with WebGL 2. Alternatively, with Node.js 24 run `npm start` and open [the local game](http://127.0.0.1:8750/). The included browser build needs no package installation.

Choose **Start rescue**. Check the graphics and input indicators and listen for a short audio cue. You can continue muted. Read the three cards, then select **Begin rescue**. The clock starts after the first park frame. Background animals load separately.

If WebGL2 is unavailable, enable graphics acceleration and restart the browser. For a slower machine choose **Performance** before starting. Adaptive and Ultra switch to Performance after three consecutive samples below 25 FPS. Run `node bench6.cjs` after building to measure offline menu readiness in Chrome.

The white marker shows your distance from T37. Keep it in the green 3–14 m band. If he bolts or needs quiet, release Walk and wait for him to settle.

**Mouse only** — Click Guide once, then hold Walk. Release Walk to stop. Right-drag to turn. Map and Zoom toggle with a click. Advanced keeps the match running and offers the drone, tracker, siren, barricade and last-resort intervention. Selecting a tool closes the panel.

**Keyboard** — Hold G while following with Up and B. Keep T37 between 3 and 14 metres away and below 50 stress so he follows the route through the green gate. Release the guide and give him quiet if stress rises.

| Role | Controls |
| --- | --- |
| Rescue lead | Arrows move and turn, J/L strafe, B quiet walk, N sprint, right-drag look, wheel zoom, K request veterinary sedation once |
| Guide | G guide the AI tiger, U drone, Y tracker |
| Optional human tiger | WASD move, Shift sprint, Q dash, C hide, Space jump, V change camera, Tab look back |
| Shared | P live tools and instructions, M toggle mouse look, Z fullscreen |

One person can handle both rescue roles. In versus the tiger controls movement instead of following G and wins only by evading until timeout.

## Calm Map

**Expedition (default)** — Click Guide once. Hold Walk to follow the bends, release near 6 m and resume around 9 m. Moving too close adds pressure. If crowded, release and use Back up. At each warning, stop, open Map and select the pulsing post. Wait for the crew to arrive before following again. The route passes Grove, Bend, Trail and Gate. Sending the crew ahead leaves the previous post noisy immediately. Press V or click the camera button to cycle between T37, over-the-shoulder lead and split view. Zoom returns to first person.

**Quick rescue** — Start closer in split view with only Trail and Gate and instant crew transfers. Both routes support solo or shared-keyboard co-op. In versus, a human controls T37 and crew commands are hidden.

Veterinary assistance is a last resort from 120 seconds elapsed in solo/co-op and available immediately in versus. Early requests before the vet is available cost nothing. Read the exact [match rules](DESIGN.md) before using it.

The clock keeps running while the map or tools panel is open. Free roam, the park tour and tiger inspection are untimed extras outside the competition.


Press **T** to show or hide pressure. Orange marks areas where noise raises stress. Quiet removes seven stress points per second. Noise fades linearly with distance and overlapping sources add together.

| Tool | Effect |
| --- | --- |
| 3 / 4 / 5 / 6 | Dispatch to Grove, Bend, Trail or Gate. Quick rescue uses 3 / 4 for Trail and Gate. |
| U | Hover 6 m ahead for 6 seconds. Observe inside the blue 18 m circle. Keep T37 outside the 7 m rotor circle for silent observation. |
| Y | Scan within 19 m. A crouching tiger under cover leaves only earlier prints to find. |
| 1 | Sound a 2-second siren at the current location with a 22 m radius. |
| 2 | Place a 12-second barricade 3 m ahead on open ground. Setup makes noise for 2 seconds within 10 m. |

Walk softly with B and let pressure fall between interventions. Bolting sends T37 away from stronger pressure. In versus, the map shows only a sensed or last known tiger location.

## Match pacing

| Elapsed | What changes |
| --- | --- |
| 0–30 s | Mist and a slower tiger give the team time to find T37. |
| 30–120 s | Normal movement. Keep the route to the gate quiet. |
| 120–150 s | T37 moves faster. Left unguided, the AI follows the western trail to forage near bamboo. |
| 150–180 s | Dawn traffic adds pressure near the west road. T37 bolts at 85 stress. Guide him east or use the remaining safe intervention. |

Human tiger players keep steering control throughout. A rescue or failure ends the match immediately.

## Match outcomes

See the [design document](DESIGN.md) for exact outcomes, star thresholds and skill measurements. Both builds use its match rules on the results screen.

## Development

Run `npm ci` and then `npm run build` to rebuild the browser files and generate a standalone offline `Chase.html`. Run `npm test` with Google Chrome installed to check all five outcomes, the role-specific briefing and automatic expiry at 180 seconds using a simulated browser clock. Run `node playcheck.cjs` for a complete mouse-only rescue in Chrome with networking disabled and a real clock.

- `src/` contains the editable game and interface.
- `docs/assets/` holds the compressed runtime models and textures used by the build.
- `docs/` contains the browser build. Keep it private until asset redistribution rights are verified.
- See [credits](CREDITS.txt) for asset provenance and licensing notes.

## Optional rescue lead
Run npm run build to generate the latest local version from source. The built-in ranger carries a veterinary dart rifle. An optional locally licensed docs/assets/rescueLead.glb with a ValveBiped skeleton enables the detailed character and two-handed ready pose. The rifle is cosmetic and the existing single-use veterinary rules apply. The optional model is excluded from the public update.
