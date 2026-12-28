# Openworld-Game

**Marine Drive** is an offline, single-player, open-world racing game set on the Mumbai waterfront. Built for desktop Chrome or Edge with WebGL 2, a keyboard and a mouse.

## Start playing

[Download Marine Drive.html](https://github.com/Geeky-ash/Openworld-Game/raw/refs/heads/main/Marine%20Drive.html) and open the saved file in Chrome or Edge. The game contains its own models, textures, fonts, map and sound effects. No download or server is needed after you have the file. If you received a ZIP, extract it first.

**Free roam** starts you near Wankhede. Press **F** while stopped and then **E** to talk to Meera on the promenade. Take a delivery or try the six-target challenge on the beach.

**Stadiums** • Press **J** at the Free Roam starting point to step onto the Wankhede pitch. The same shortcut works near Brabourne when you are walking or stopped in your car. From anywhere, press **M** and choose **Enter Wankhede Stadium** or **Enter Brabourne Stadium**. To enter from the street, walk or drive through one of the four tunnels at each stadium. Look for yellow lines on the minimap. Follow a green **EXIT** sign to leave or press **E** while on foot inside to return to your car.

**Race series** has three point-to-point races. Line up on the left carriageway and pass through the gold gates in order. Tap the steering keys to change lanes. At speed, releasing the steering gently aligns the car with the road. Pass slower traffic and use nitro on clear stretches. The final race runs after dark. Win all three to earn the Marine Drive champion title.

## Controls

| Action | Key |
| --- | --- |
| Accelerate, brake or reverse, steer | W, S, A, D or arrows |
| Nitro, handbrake, horn | Shift, Space, H |
| Exit a slow or stationary car, enter nearby car | F |
| Move, sprint, jump | WASD, Shift, Space |
| Look around | Click the scene and move the mouse. Left and right arrows also turn on foot |
| Talk to someone nearby | E with weapon holstered |
| Enter nearby stadium in Free Roam, return to car from inside on foot | J, E |
| Equip pistol, equip SMG, holster, reload | 1, 2, Q, R |
| Aim, fire | Hold right mouse button, left mouse button |
| Chase, bonnet or aerial view | C |
| Day or night | N |
| Map, race series, garage | M, T, G |
| Return to the car, recover at last race checkpoint | X |
| Pause, resume | P. Esc releases the mouse or closes menus |

The pause menu includes graphics settings under **Controls**. Choose **Performance** for a lower rendering resolution and fewer shadows. The upper-right buttons in the menus switch the time of day, toggle sound and enter fullscreen.

## Progress

Win one distinct race for the Apex RS and two for the Storm V8. The garage has six paint finishes and three engine upgrades. Cash, completed races, best winning times, jobs, car selection, paint, engine level and settings are saved in the browser. Reopen the same file in the same browser profile. Moving the file, private browsing or clearing site data may start a fresh save. Current position and active events reset when you close the game.

Traffic impacts cost health. Firing in the streets or knocking over pedestrians triggers a pursuit. Put distance between you and the police to lose the alert. Getting caught or wrecking the car costs up to ₹500 of in-game cash. Travel from the map ends active events and pursuits.

## Scope

The playable district follows approximately 3.85 km of the seafront corridor and includes adjacent streets, the promenade and beach. OpenStreetMap provided street geometry and many building footprints. The heights, façades, lane widths, skyline, landscaping and stadiums are interpretations. Both cricket fields and their entrance tunnels are open to explore. Other building interiors, grandstands and the rest of Mumbai are outside the game. Traffic and NPC interactions are simplified. Small visual overlaps or abrupt camera changes can occur near obstacles. Use **X** if you get stuck.

## Project

The editable game lives under `src` and `assets`. Runtime code uses Three.js and Web Audio. To rebuild with Node.js, run `npm ci` followed by `npm run build` from the project folder. No model downloads are required. With desktop Chrome installed, `npm test` runs the Playwright interface and simulation checks. Tests use a separate temporary browser profile. See [CREDITS.md](CREDITS.md) for map, model, texture and license information.
