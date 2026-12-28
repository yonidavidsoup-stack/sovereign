# Publishing on game portals

`npm run build` writes a self-contained `dist/` folder (about 1.3 MB) that uses relative paths and makes no outside requests.

## itch.io

Zip the contents of `dist`, create a project of kind "HTML", upload the zip and tick "This file will be played in the browser". 1280 x 720 with the fullscreen button suits the game.

## Poki

Poki picks the games it publishes, so this starts with a submission from the owner's own developer account. In the code:

1. Load Poki's SDK script in `index.html`, before the game script. `src/portal.ts` finds `window.PokiSDK` and reports loading and play.
2. Add ad breaks at natural pauses, such as after an age advance, and mute sound while they run. This is not built yet.
3. Test in their inspector, including on a phone.

Read the current terms before signing, above all on exclusivity: it may affect keeping the public demo and an itch.io page.
