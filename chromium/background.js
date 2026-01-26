// PDF Logo Hider - Background Service Worker (Chromium/Manifest V3)
// Intercepts PDF navigation and redirects to custom viewer

console.log('[PDF Logo Hider] Service worker starting...');

// Get extension's viewer URL
const viewerUrl = chrome.runtime.getURL('viewer.html');

// Check if URL is a PDF
function isPdfUrl(url) {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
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
chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  // Only handle main frame navigation
  if (details.frameId !== 0) return;
  
  if (isPdfUrl(details.url) && !isViewerUrl(details.url)) {
    console.log('[PDF Logo Hider] PDF navigation detected:', details.url);
    redirectToViewer(details.tabId, details.url);
  }
});

// Also listen for completed navigation (backup for some edge cases)
chrome.webNavigation.onCompleted.addListener((details) => {
  if (details.frameId !== 0) return;
  
  if (isPdfUrl(details.url) && !isViewerUrl(details.url)) {
    console.log('[PDF Logo Hider] PDF loaded, redirecting:', details.url);
    redirectToViewer(details.tabId, details.url);
  }
});

// Handle browser action click - open current tab's PDF in viewer
chrome.action.onClicked.addListener((tab) => {
  if (tab.url && isPdfUrl(tab.url) && !isViewerUrl(tab.url)) {
    redirectToViewer(tab.id, tab.url);
  } else {
    // If not on a PDF, show a message
    console.log('[PDF Logo Hider] Not a PDF page');
  }
});

// Check existing tabs on startup
chrome.tabs.query({}, (tabs) => {
  console.log('[PDF Logo Hider] Checking', tabs.length, 'existing tabs...');
  for (const tab of tabs) {
    if (tab.url && isPdfUrl(tab.url) && !isViewerUrl(tab.url)) {
      console.log('[PDF Logo Hider] Found existing PDF tab:', tab.id);
      // Don't auto-redirect existing tabs, let user click the icon
    }
  }
});

console.log('[PDF Logo Hider] Service worker ready');
console.log('[PDF Logo Hider] Viewer URL:', viewerUrl);
