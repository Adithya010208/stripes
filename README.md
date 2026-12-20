# t37 — The Last Keeper

the tiger has been missing for eight days. As her keeper, bring her back to her cub before morning traffic starts. This is a fictional rescue story.

Guide quietly at 6–11 m for five seconds to earn a two-note whistle. Once the gold bar fills, the call is saved. At 50 stress or above, quiet the area and stand still within 3–14 m. The keeper whistles automatically. Stay still for two seconds to get the full calming effect. Guiding the tiger through the gate unlocks the reunion scene.

Guide the tiger back to the recovery enclosure in three minutes. Play solo, share rescue duties on one keyboard, or choose a human tiger in versus mode. The arena and welfare mechanics are fictional.

![Expedition rescue](preview.jpg)

## Live demo

Follow the [one-page demo script](DEMO.md) for a short rescue and backup plan. Keep both builds private while the seven model licenses in [CREDITS.txt](CREDITS.txt) remain unverified.

## Forest Search

Mouse look starts automatically in Forest Search and local multiplayer. Move the mouse to turn and look up or down. Press F to free the cursor, then click the forest or press F to resume. M temporarily releases the cursor for the map. If your browser blocks capture, right-drag also works.

The default ranger mission starts at the ridge. Press Y to highlight prints within 19 m for five seconds. A successful scan takes ten seconds to recharge. Press E within 3 m to read a print without using the scanner. The report shows direction, pace and age. The gold area on the map widens as the evidence ages. Tracks last 28 seconds in dry conditions and 14 in rain. Follow the loop in the north woods. The tiger moves between clearings and runs when crowded. Gold shows the last sighting, which can be stale. Press M to check the trail, Y to scan nearby tracks or U to deploy the existing short-range drone. Close to 13 m, use Guide and hold Walk to follow her tracks around the bends. The western turn leads back toward the rescue gate. Use the two crew posts on the way home.

For two people on one keyboard, select **Local multiplayer**. The tiger is on the left and the ranger on the right. The ranger wins by a safe recovery. The tiger wins on a bite or by evading until time expires. The town boundary and welfare limits still apply.

## Play

For a first match, choose **Quick rescue**. Click **Guide**, hold **Walk** until the gap reaches 6 m, then let the tiger move ahead to 9 m. When noise blocks the route, release Walk and click **Send crew**. Use **Map** to move the crew in advance. The white line on the stress bar marks 50, where the tiger stops following. Press **V** to cycle between tiger, lead and split views in rescue modes.

Open the generated `Chase.html` offline in Chrome or Edge with WebGL 2. Alternatively, with Node.js 24 run `npm start` and open [the local game](http://127.0.0.1:8750/). The included browser build needs no package installation.

Choose **Start rescue**. Check the graphics and input indicators and listen for a short audio cue. You can continue muted. Read the three cards, then select **Begin rescue**. The clock starts after the first park frame. Background animals load separately.

If WebGL2 is unavailable, enable graphics acceleration and restart the browser. For a slower machine choose **Performance** before starting. Adaptive and Ultra switch to Performance after three consecutive samples below 25 FPS. Run `node bench6.cjs` after building to measure offline menu readiness in Chrome.

Inside 3 m, the tiger turns, growls and lunges. Retreat immediately to cancel the bite. Hold S while facing her or use Back up. A bite ends the rescue in every timed mode.

The white marker shows your distance from the tiger. Keep it in the green 3–14 m band. If she bolts or needs quiet, release Walk and wait for her to settle.

**Mouse only** — Click Guide once, then hold Walk. Release Walk to stop. Right-drag to turn. Map and Aim toggle with a click. Advanced keeps the match running and offers the drone, tracker, siren, barricade and last-resort intervention. Selecting a tool closes the panel.

**Keyboard** — Hold G while following with W and Left Ctrl. Keep the tiger between 3 and 14 metres away and below 50 stress so she follows the route through the green gate. Release the guide and give her quiet if stress rises.

| Role | Controls |
| --- | --- |
| Rescue lead | WASD move, Left Ctrl quiet, Left Shift sprint, mouse look, O or scroll to aim, left click when eligible and on target, K request veterinary sedation once |
| Guide | G guide the AI tiger, U drone, Y tracker |
| Optional human tiger | Arrows move and turn, Right Shift sprint, Q dash, C hide, Space jump, V change camera, Tab look back |
| Shared | P live tools and instructions, M map, F toggle mouse look, Z fullscreen |

One person can handle both rescue roles. In versus the tiger controls movement instead of following G and wins only by evading until timeout.

## Field map

Press M to open the map. The white arrow shows your heading, and the red line marks the town boundary. Click inside the reserve to place a blue waypoint. Close the map to follow its bearing and straight-line distance. Waypoints clear within 1.8 metres, or use Clear waypoint. The dashed line is a bearing and may cross obstacles. The clock keeps running while you navigate.

**Expedition** — Click Guide once. Hold Walk to follow the bends, release near 6 m and resume around 9 m. Moving too close adds pressure. If crowded, release and use Back up. At each warning, stop, open Map and select the pulsing post. Wait for the crew to arrive before following again. The route passes Grove, Bend, Trail and Gate. Sending the crew ahead leaves the previous post noisy immediately. Press V or click the camera button to cycle between the tiger, over-the-shoulder lead and split view. Zoom returns to first person.

**Quick rescue** — Start closer in tiger view with only Trail and Gate and instant crew transfers. Both routes support solo or shared-keyboard co-op. In versus, a human controls the tiger and crew commands are hidden.

Veterinary assistance is a last resort from 120 seconds elapsed in solo/co-op and available immediately in versus. Early requests before the vet is available cost nothing. Read the exact [match rules](DESIGN.md) before using it.

The clock keeps running while the map or tools panel is open. Free roam, the park tour and tiger inspection are untimed extras outside the competition.


Press **T** to show or hide pressure. Orange marks areas where noise raises stress. Quiet removes seven stress points per second. Noise fades linearly with distance and overlapping sources add together.

| Tool | Effect |
| --- | --- |
| 3 / 4 / 5 / 6 | Dispatch to Grove, Bend, Trail or Gate. Quick rescue uses 3 / 4 for Trail and Gate. |
| U | Hover 6 m ahead for 6 seconds. Observe inside the blue 18 m circle. Keep the tiger outside the 7 m rotor circle for silent observation. |
| Y | Scan within 19 m. A crouching tiger under cover leaves only earlier prints to find. |
| 1 | Sound a 2-second siren at the current location with a 22 m radius. |
| 2 | Place a 12-second barricade 3 m ahead on open ground. Setup makes noise for 2 seconds within 10 m. |

Walk softly with B and let pressure fall between interventions. Bolting sends the tiger away from stronger pressure. In versus, the map shows only a sensed or last known tiger location.

## Match pacing

| Elapsed | What changes |
| --- | --- |
| 0–30 s | Mist and a slower tiger give the team time to find the tiger. |
| 30–120 s | Normal movement. Keep the route to the gate quiet. |
| 120–150 s | The tiger moves faster. Left unguided, the AI follows the western trail to forage near bamboo. |
| 150–180 s | Dawn traffic adds pressure near the west road. The tiger bolts at 85 stress. Guide her east or use the remaining safe intervention. |

Human tiger players keep steering control throughout. A rescue or failure ends the match immediately.

## Match outcomes

See the [design document](DESIGN.md) for exact outcomes, star thresholds and skill measurements. Both builds use its match rules on the results screen.

## Development

Run `npm ci` and then `npm run build` to rebuild the browser files and generate a standalone offline `Chase.html`. Run `npm test` with Google Chrome installed to check all five outcomes, the role-specific briefing and automatic expiry at 180 seconds using a simulated browser clock. Run `node playcheck.cjs` for a complete mouse-only rescue in Chrome with networking disabled and a real clock.

- `src/` contains the editable game and interface.
- `docs/assets/` holds the compressed runtime models and textures used by the build.
- `docs/` contains the browser build. Keep it private until asset redistribution rights are verified.
- See [credits](CREDITS.txt) for asset provenance and licensing notes.

## Ranger model

The local build uses the supplied Survival_Character.fbx. Run Blender in background mode with `-P ranger-export.py -- path/to/Survival_Character.fbx` from this folder, then rebuild. The converted GLB stays local under the existing Git ignore rule. Without it, the build uses the backup ranger. Clothing colors, the hat, motion and rescue equipment are applied at runtime.
