# PDF Logo Hider

Cover a recurring logo or watermark while reading a PDF in Firefox or Chromium. The extension opens a PDF.js viewer and draws a configurable rectangle over the same region on each page.

**The original file stays intact.** Anyone with the PDF can still see the covered content. Use a dedicated redaction tool for confidential information.

## Load the extension

- **Firefox** — Open `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on** and select the root [manifest](manifest.json).
- **Chromium** — Open the extensions page, enable developer mode and load the [chromium](chromium) folder as an unpacked extension. Enable file URL access to use local files if required.

## Adjust the mask

Open a PDF in the extension viewer, then open the extension popup. Enable masking and adjust the X and Y coordinates, width, height, color and opacity. Check a second page to confirm alignment. Reset the position to restore the default placement.

The extension requests broad access to intercept PDF navigation. Review the manifests and background scripts before installing.
