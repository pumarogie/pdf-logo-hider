# PDF Logo Hider

> For when you're studying TUM lecture slides at LMU's library and don't want to start an academic turf war.

## What is this?

A Firefox extension that automatically masks university logos and watermarks from PDFs. Because sometimes you just need to review your lecture notes in peace without broadcasting your institutional allegiances to the entire reading room.

## The Problem

You're sitting in another university's library. You open a PDF. The TUM logo blazes from your screen like a beacon of betrayal. The student next to you notices. Tension rises. A single bead of sweat forms on your forehead.

## The Solution

This extension. It's like sunglasses for your PDFs. Stealth mode for your study sessions. Academic witness protection.

## Features

- **Automatic logo masking** - Opens PDFs in a custom viewer with logos pre-hidden
- **Toggle on/off** - For when you're safely back on home turf
- **Zoom controls** - See those formulas you're definitely going to understand
- **Sharp rendering** - Because blurry PDFs are a crime against education
- **Zero PDF modification** - The original file remains untouched, just like your academic integrity

## Installation

1. Open Firefox
2. Go to `about:debugging#/runtime/this-firefox`
3. Click "Load Temporary Add-on..."
4. Select `manifest.json`
5. Open any PDF and enjoy your newfound anonymity

## Usage

Just open a PDF. That's it. The extension intercepts PDF requests and opens them in the Logo Hider viewer with masks already applied.

**Keyboard shortcuts:**
- `+` / `-` : Zoom in/out
- `0` : Reset zoom
- Arrow keys : Scroll

**Toggle masks:** Use the "Hide Logos" checkbox in the viewer toolbar.

## Configuration

Want to adjust mask positions? Edit the `maskRegions` array in `viewer.js`:

```javascript
const maskRegions = [
  { name: 'top-right', x: 87, y: 1, width: 12, height: 9 }
];
```

Values are percentages of page dimensions. Add more regions as needed for your specific logo-hiding requirements.

## Disclaimer

This extension is for educational purposes and personal convenience only. No universities were harmed in the making of this software. Any resemblance to actual academic rivalries is purely coincidental and also completely intentional.

## Technical Details

- Uses PDF.js for rendering
- Custom viewer at `moz-extension://` URL bypasses Firefox's privileged PDF viewer
- Masks are CSS overlays, not image manipulation
- Works with any PDF URL (http, https, file://)

## License

MIT - Free as in "free to study wherever you want"

---

*Built with love, caffeine, and a healthy respect for library etiquette.*
