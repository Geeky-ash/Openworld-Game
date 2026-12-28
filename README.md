# ![Marine Drive · Mumbai, India. A red Coast GT on the waterfront.](docs/screenshots/marine-drive.jpg)

<p align="center">
  <strong>Race from Nariman Point to Girgaon Chowpatty, or park by the sea and explore on foot.</strong><br>
  Marine Drive is a single-player, open-world driving game set along 3.85 km of Mumbai’s waterfront.
</p>

<p align="center">
  <a href="https://github.com/Geeky-ash/Openworld-Game/archive/refs/heads/main.zip"><img src="docs/download.svg" width="230" alt="Download Marine Drive as a ZIP"></a>
</p>

<p align="center">
  Extract the ZIP and open <code>Marine Drive.html</code> in desktop <strong>Chrome</strong> or <strong>Edge</strong>.<br>
  Play offline with a keyboard and mouse. The game needs WebGL 2 and includes all its assets.
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> &nbsp; · &nbsp;
  <a href="#free-roam">Free roam</a> &nbsp; · &nbsp;
  <a href="#race-series">Race series</a> &nbsp; · &nbsp;
  <a href="#controls">Controls</a> &nbsp; · &nbsp;
  <a href="#development">Development</a>
</p>

## Screenshots

| [![A red Coast GT at 223 km/h on the seafront road in daylight](docs/screenshots/art-deco-sprint.jpg)](docs/screenshots/art-deco-sprint.jpg) | [![Three cars racing past the streetlights at Nariman Point after dark](docs/screenshots/queens-necklace.jpg)](docs/screenshots/queens-necklace.jpg) |
| --- | --- |
| **Art Deco Sprint** · Chasing the first gate | **Queen’s Necklace** · Taking the lead after dark |
| [![The player walking beside Meera on the palm-lined promenade at sunset](docs/screenshots/promenade.jpg)](docs/screenshots/promenade.jpg) | [![The player on the grass facing the cricket pitch and blue stands at Wankhede](docs/screenshots/wankhede.jpg)](docs/screenshots/wankhede.jpg) |
| **Promenade** · Meeting Meera by the sea | **Wankhede Stadium** · Walking onto the pitch |
| [![The city map showing seven destinations along the bay and both stadium entrances](docs/screenshots/city-map.jpg)](docs/screenshots/city-map.jpg) | [![The garage showing the Coast GT, six paint choices and engine upgrades](docs/screenshots/garage.jpg)](docs/screenshots/garage.jpg) |
| **City map** · Seven stops along the coast | **Garage** · The Coast GT in Vermilion |

## Free roam

Choose **Free Roam** to start near Wankhede Stadium. Hold <kbd>W</kbd> to drive north with the Arabian Sea on your left, or try one of these stops.

- **Wankhede and Brabourne** — Press <kbd>J</kbd> at the starting point to step onto the Wankhede pitch. The same key works near either stadium when you’re on foot or stopped in your car. For the scenic route, follow the yellow lines on the minimap and walk or drive through one of four tunnels at each ground. Follow a green **EXIT** sign to leave, or press <kbd>E</kbd> on foot inside to return to your car.
- **The promenade** — Stop, press <kbd>F</kbd> to get out, then <kbd>E</kbd> to talk to Meera. Take a delivery across the district or try to hit all six targets in 50 seconds at the beach range.
- **The city map** — Press <kbd>M</kbd> to travel. The numbered stops drop you by the road. Under **Enter Stadium on Foot**, choose either ground to go straight to the field. Fast travel ends active events and pursuits.

## Race series

Press <kbd>T</kbd> to pick a race. Beat both rivals and pass through every gold gate in order on the left carriageway. Save nitro for a clear straight.

| Race | Route | Gates | First prize |
| --- | --- | ---: | ---: |
| **01 · Art Deco Sprint** | Nariman Point → Wankhede | 6 | ₹2,500 |
| **02 · Southbound** | Chowpatty → Churchgate | 10 | ₹4,800 |
| **03 · Queen’s Necklace** | Full waterfront after dark | 13 | ₹7,800 |

Your first win unlocks the **Apex RS**. Win a second distinct race to unlock the **Storm V8**, then win all three to become **Marine Drive champion**. Press <kbd>G</kbd> to visit the garage, choose from six paint finishes and buy up to three engine upgrades.

## Controls

| Driving | On foot | Both |
| --- | --- | --- |
| <kbd>W</kbd> <kbd>S</kbd> Accelerate, brake or reverse | <kbd>WASD</kbd> Move | <kbd>M</kbd> City map |
| <kbd>A</kbd> <kbd>D</kbd> Steer | <kbd>Shift</kbd> Sprint | <kbd>C</kbd> Change camera |
| <kbd>Shift</kbd> Nitro | <kbd>Space</kbd> Jump | <kbd>N</kbd> Day or night |
| <kbd>Space</kbd> Handbrake | <kbd>E</kbd> Talk or return from the pitch | <kbd>J</kbd> Enter nearby stadium |
| <kbd>H</kbd> Horn | <kbd>F</kbd> Enter nearby car | <kbd>X</kbd> Recover car or checkpoint |
| <kbd>F</kbd> Exit when slow or stopped | <kbd>←</kbd> <kbd>→</kbd> Turn | <kbd>P</kbd> Pause or resume |

Click the scene and move the mouse to look around. Press <kbd>Esc</kbd> to release the mouse or close a menu. The arrow keys also work for driving.

<details>
<summary><strong>Weapons, pursuits and damage</strong></summary>

Equip the pistol with <kbd>1</kbd> or the SMG with <kbd>2</kbd>. Hold the right mouse button to aim and left-click to fire. Press <kbd>R</kbd> to reload and <kbd>Q</kbd> to holster before talking to someone.

Firing in the street or hitting pedestrians triggers a police pursuit. Put distance between you and the police to lose the alert. Traffic collisions cost health. Getting caught or wrecking your car costs up to ₹500 in game cash.

</details>

<details>
<summary><strong>Saving, graphics and troubleshooting</strong></summary>

- **Saves** stay in the browser profile you used to open the file. Cash, race wins, best winning times, completed jobs, vehicle, paint, upgrades and settings carry over. Your position and current event reset on exit. Moving the file, clearing browser data or using a private window can start a fresh save.
- **If the game won’t start**, extract the archive first and open [Marine Drive.html](Marine%20Drive.html) locally. Check that hardware acceleration is enabled in your browser and restart it.
- **For smoother play**, open **Pause → Controls → Graphics** and choose **Performance**. The menu buttons in the upper right control lighting, sound and fullscreen.
- **If you get stuck**, press <kbd>X</kbd> to recover. During a race this takes you to the last checkpoint and adds two seconds once the race is underway.

</details>

## Development

The checked-in HTML is ready to play. To rebuild from source, install Node.js with npm and run these commands from the project root.

```sh
npm ci
npm run build
npm test
```

The build bundles the [Three.js and Web Audio code](https://github.com/Geeky-ash/Openworld-Game/tree/main/src) with the [models, textures, fonts and map](https://github.com/Geeky-ash/Openworld-Game/tree/main/assets) in a standalone HTML file. The [Playwright checks](https://github.com/Geeky-ash/Openworld-Game/tree/main/tools) use desktop Chrome with a temporary profile to test menus, racing, saved progress and all eight stadium gates.

To package the game with this guide, its screenshots and the asset credits, run `python tools/release.py` with Python 3.

**About the map** · Street geometry and many building footprints come from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The skyline, façades, road widths and stadiums are artistic interpretations. The playable district includes the promenade, beach, nearby streets, stadium tunnels and cricket fields. The grandstands and other building interiors are outside the playable area.

[Asset credits and licenses](CREDITS.md) · [Map data](assets/map.json) · [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/)
