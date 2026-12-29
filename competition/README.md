# Marine Drive • Midnight Rush

[Play in your browser](https://geeky-ash.github.io/Openworld-Game/)

Race the clock through Mumbai traffic, collect sparks and light the Queen’s Necklace one district at a time.

## How to play

Auto-acceleration is on. Move one lane per tap with A/D or the left and right arrows. Hold S or the down arrow to brake. Press P or Escape to pause. Touchscreens have on-screen controls. A modern mobile or desktop browser with Canvas 2D is enough.

Collect two cyan diamonds, then steer through the gold arch. A missed arch preserves your charge. A collision costs one charge, speed and your streak. Light six districts in 90 seconds. Tap Play Again for a new route.

- Diamonds give 100 points each.
- Passing close to traffic gives 150 points and a burst of speed.
- A delivery gives 1,000 points plus 250 for each prior delivery in the unbroken streak.
- Finish early for 100 points per remaining second, rounded up.

Your best score stays in your browser. The game has no accounts, ads, external API calls or payments.

## Credits and development

Built in ChatGPT with Codex as a separate competition game. The route is an arcade interpretation of Mumbai. All vehicle art, city scenery and effects are generated in JavaScript for this game. Audio cues use Web Audio synthesis. Barlow typefaces © 2017 The Barlow Project Authors, [SIL Open Font License 1.1](barlow-OFL.txt).

Open index.html directly for local play. From the repository root, run `node tools/midnight.cjs` after installing the repository dependencies and Chrome. To test hosting, supply the public URL as an argument. The gh-pages branch contains the competition directory only.
