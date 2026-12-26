# Talisman Maker

Live site: https://peterkuo.github.io/talisman-maker/  
App directory: https://peterkuo.github.io/webApps/

Talisman Maker is an offline-first static web app for crafting traditional-style paper talismans—whether for playful venting (*Banish Drama*, *Banish Bugs*, *No Overtime*) or heartfelt blessings (*Safe Surgery*, *Ace the Exam*, *Safe Travels*). Everything is rendered procedurally in HTML5 Canvas with paper fibers, brush strokes, and a carved vermilion seal—no external fonts, no CDN, and no uploads.

## Features

- **Ceremonial Look, Playful or Heartfelt Content**: Authentic joss paper, crimson gold-flecked paper, and Xuan rice paper palettes paired with cinnabar, pine-soot ink, or gold strokes.
- **3 Mood Categories + Custom Text**: Quick templates for *Vent & Banish*, *Peace & Bless*, and *Good Luck*, plus custom vertical calligraphy and an optional side dedication.
- **Silent Burning Ritual**: Trigger an animated ember-and-ash burn effect from the bottom up, finishing with an activation seal. Silent by default and non-destructive—your original text can always be restored.
- **Share & High-Res Exports**: Share the PNG directly via Web Share (with automatic download fallback), or export standard paper PNG (`720×1440`), transparent ink PNG, `9:16` phone wallpaper (`1080×1920`), or an A4 printable sheet with trim guides.
- **18 Languages & Offline Single-File HTML**: Automatic primary-language detection with manual override in Help (`?`), plus a downloadable portable `offline.html`.

## Privacy & Analytics

- All text, rendering, burning effects, and PNG exports run 100% locally in your browser. Nothing is uploaded.
- Only online visits to the official GitHub Pages entry send a single cookieless page-view count to GoatCounter (no URL parameters, custom wishes, or offline usage).

## Author & License

I write under the pen name TaiOne, which sounds like Taiwan. If these little tools make your day a bit easier, I hope they'll bring Taiwan a little closer to your heart.

Licensed under the [MIT License](./LICENSE).

## Local Development

```sh
node tools/icons.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs
```
