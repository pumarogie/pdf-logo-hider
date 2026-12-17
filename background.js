// PDF Logo Hider - Background Script (Firefox)
// Intercepts PDF requests and redirects to custom viewer

console.log('[PDF Logo Hider] Background script starting...');

// Get extension's viewer URL
const viewerUrl = browser.runtime.getURL('viewer.html');

// Extension enabled state (default: true)
// For Firefox, we use in-memory state but ensure it's always synced with storage
let isEnabled = true;
let settingsLoaded = false;

// Load settings from storage (called on startup and ensures state is synced)
async function loadSettings() {
  try {
    const result = await browser.storage.local.get(['enabled']);
    // Default to true if not set
    isEnabled = result.enabled !== false;
    settingsLoaded = true;
    console.log('[PDF Logo Hider] Settings loaded, enabled:', isEnabled);
  } catch (error) {
    console.error('[PDF Logo Hider] Error loading settings:', error);
    settingsLoaded = true;
  }
}

// Listen for settings changes from popup (real-time sync)
browser.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && 'enabled' in changes) {
    isEnabled = changes.enabled.newValue;
    console.log('[PDF Logo Hider] Enabled state changed:', isEnabled);
  }
});

// Load settings immediately on startup
loadSettings();

// Check if URL is a PDF
function isPdfUrl(url) {
  try {
    const parsed = new URL(url);
    return ['http:', 'https:', 'file:'].includes(parsed.protocol)
      && /\.pdf$/i.test(parsed.pathname);
  } catch {
    return false;
  }
}

// Check if URL is already our viewer
function isViewerUrl(url) {
  return url && url.startsWith(viewerUrl);
}

// Redirect PDF requests to our viewer
function handleBeforeRequest(details) {
  // Skip if extension is disabled
  if (!isEnabled) {
    console.log('[PDF Logo Hider] Extension disabled, skipping redirect');
    return {};
  }
  
  const url = details.url;
  
  // Skip if already our viewer or not a PDF
  if (isViewerUrl(url) || !isPdfUrl(url)) {
    return {};
  }
  
  
  // Redirect to our viewer
  const redirectUrl = viewerUrl + '?file=' + encodeURIComponent(url);
  return { redirectUrl: redirectUrl };
}

// Listen for main frame navigation to PDFs
browser.webRequest.onBeforeRequest.addListener(
  handleBeforeRequest,
  {
    urls: ['*://*/*.pdf', '*://*/*.pdf?*', '*://*/*.pdf#*', '*://*/*.PDF', '*://*/*.PDF?*', '*://*/*.PDF#*'],
    types: ['main_frame']
  },
  ['blocking']
);

// Also handle file:// URLs if permission granted
try {
  browser.webRequest.onBeforeRequest.addListener(
    handleBeforeRequest,
    {
      urls: ['file:///*.pdf', 'file:///*.PDF'],
      types: ['main_frame']
    },
    ['blocking']
  );
} catch (e) {
  console.log('[PDF Logo Hider] Could not register file:// listener:', e.message);
}

// Browser action click - open current PDF in viewer (fallback)
browser.browserAction.onClicked.addListener(function(tab) {
  if (tab.url && isPdfUrl(tab.url)) {
    const redirectUrl = viewerUrl + '?file=' + encodeURIComponent(tab.url);
    browser.tabs.update(tab.id, { url: redirectUrl });
  }
});

console.log('[PDF Logo Hider] Background script ready');
console.log('[PDF Logo Hider] Viewer URL:', viewerUrl);
