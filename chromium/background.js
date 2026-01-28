// PDF Logo Hider - Background Service Worker (Chromium/Manifest V3)
// Intercepts PDF navigation and redirects to custom viewer

console.log('[PDF Logo Hider] Service worker starting...');

// Get extension's viewer URL
const viewerUrl = chrome.runtime.getURL('viewer.html');

// Check if extension is enabled (reads from storage every time to handle service worker restarts)
async function isExtensionEnabled() {
  try {
    const result = await chrome.storage.local.get(['enabled']);
    // Default to true if not set
    return result.enabled !== false;
  } catch (error) {
    console.error('[PDF Logo Hider] Error checking enabled state:', error);
    return true; // Default to enabled on error
  }
}

// Check if URL is a PDF
function isPdfUrl(url) {
  if (!url) return false;
  // Check for .pdf extension (with optional query/hash)
  return /\.pdf($|\?|#)/i.test(url);
}

// Check if URL is already our viewer
function isViewerUrl(url) {
  return url && url.startsWith(viewerUrl);
}

// Redirect to our viewer
function redirectToViewer(tabId, pdfUrl) {
  if (isViewerUrl(pdfUrl)) return;
  
  console.log('[PDF Logo Hider] Redirecting PDF to viewer:', pdfUrl);
  const redirectUrl = viewerUrl + '?file=' + encodeURIComponent(pdfUrl);
  chrome.tabs.update(tabId, { url: redirectUrl });
}

// Listen for navigation to PDF files
chrome.webNavigation.onBeforeNavigate.addListener(async (details) => {
  // Only handle main frame navigation
  if (details.frameId !== 0) return;
  
  // Check storage for enabled state (handles service worker restarts)
  const enabled = await isExtensionEnabled();
  if (!enabled) {
    console.log('[PDF Logo Hider] Extension disabled, skipping redirect');
    return;
  }
  
  if (isPdfUrl(details.url) && !isViewerUrl(details.url)) {
    console.log('[PDF Logo Hider] PDF navigation detected:', details.url);
    redirectToViewer(details.tabId, details.url);
  }
});

// Also listen for completed navigation (backup for some edge cases)
chrome.webNavigation.onCompleted.addListener(async (details) => {
  if (details.frameId !== 0) return;
  
  // Check storage for enabled state (handles service worker restarts)
  const enabled = await isExtensionEnabled();
  if (!enabled) return;
  
  if (isPdfUrl(details.url) && !isViewerUrl(details.url)) {
    console.log('[PDF Logo Hider] PDF loaded, redirecting:', details.url);
    redirectToViewer(details.tabId, details.url);
  }
});

// Handle browser action click - open current tab's PDF in viewer
chrome.action.onClicked.addListener(async (tab) => {
  if (tab.url && isPdfUrl(tab.url) && !isViewerUrl(tab.url)) {
    redirectToViewer(tab.id, tab.url);
  } else {
    // If not on a PDF, show a message
    console.log('[PDF Logo Hider] Not a PDF page');
  }
});

console.log('[PDF Logo Hider] Service worker ready');
console.log('[PDF Logo Hider] Viewer URL:', viewerUrl);
