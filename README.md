# Clockwork

[Play in your browser](https://clockwork-blood.vercel.app/) · [Download the offline game and film](https://github.com/iarmankhan/clockwork/releases/tag/v0.3.1)

Assemble an open mechanical wristwatch in five pieces and wind it to life. The finished watch can keep local time.

[![Clockwork with the watch assembled](public/bench.png)](https://clockwork-blood.vercel.app/)

## At the bench

Drag each part to its glowing pivot, or tap the part and then the pivot. Slide the crown vertically or press it three times. Enter advances each step. After assembly, choose **Use local time** to set the hands to the time on your device.

**Orbit** lets you drag to turn the case. **Inspect** hides the tray and brings the movement closer. Tap any detail to magnify it, then tap again to pull back. Escape returns to the bench.

## How it works

- [Blood](https://github.com/anomalyco/blood) compiles the [movement](engine/mechanism.blood) to WebAssembly. It defines the pivots, tooth profiles, gear ratios and phases, validates placement, tracks winding through a state transition and calculates the hands and balance motion.
- [Three.js](https://threejs.org/) and JavaScript construct the case, bridges and gear meshes, run the interaction loop and draw the watch with custom WebGL shaders. Geometry is generated locally. There are no downloaded 3D models.
- A [Blood synthesizer](audio/main.blood) generates the mechanical sounds and the original stereo score offline. The browser plays the rendered effects.
- The [camera tracks](engine/cinema.blood) are also in Blood. The [tweezers](tweezers.js) centre each part over its pivot, lower it, then release it. The [studio renderer](studio.js) adds contact shadows and depth of field. The film fits the hour, minute and seconds hands individually, then reveals a curved PLIXY.TECH inscription on the crystal. The playable version keeps the three hands together as the fifth tray item. The film renderer samples the scene at fixed times, captures Chromium frames and encodes the result with FFmpeg.

This is a kinetic illustration. The gear train uses touching pitch circles and opposite rotations. The [hairspring](balance.js) flexes between a fixed stud and a moving collet. The pallet lever and escape wheel follow the balance phase. The escape wheel has no mechanical connection to the gear train. The mainspring is stylized, and the watch runs indefinitely after winding. It doesn't simulate torque, friction or power loss.

## Run locally

Use Node.js 22.12 or newer, npm and a WebGL 2 browser. The repository includes compiled WebAssembly and audio so you can play without a compiler.

```sh
npm ci
npm test
npm run dev
```

Run `npm run build` for static hosting under any directory, or `npm run portable` for a self-contained `Clockwork.html`. The latter runs from disk without a server.

## Rebuild the movement, sound and film

The original build used Blood 0.0.19, Clang and LLD 19 on Linux. For WebAssembly, set `CC` and `BLOOD_WASM_LD` to your Clang and wasm-ld executables if needed. FFmpeg needs the AAC and libx264 encoders.

```sh
./build-engine.sh
./audio/render.sh
npm test
npx playwright install chromium
node film.mjs --proof
npm run film
```

Set `CHROME` to an existing Chrome executable to use that instead. The proof renders a contact sheet. The full film uses three headless browsers and writes 654 frames under `film.frames/` plus a 21.8-second 1080 × 1440 MP4. Allow at least 1 GB of free space.

## Credits

Inspired by the tactile interaction in [Tino’s Patch Six](https://patch-six.tino.works/) and the explanations in [Bartosz Ciechanowski’s Mechanical Watch](https://ciechanow.ski/mechanical-watch/). Original source is under the [MIT license](LICENSE). See [third-party notices](public/THIRD-PARTY.txt) for Three.js and the bundled fonts.
