// PDF Logo Hider - Background Script
// Intercepts PDF requests and redirects to custom viewer

console.log('[PDF Logo Hider] Background script starting...');

// Get extension's viewer URL
const viewerUrl = browser.runtime.getURL('viewer.html');

// Check if URL is a PDF
function isPdfUrl(url) {
  if (!url) return false;
  const lowerUrl = url.toLowerCase();
  return lowerUrl.endsWith('.pdf') || lowerUrl.includes('.pdf?') || lowerUrl.includes('.pdf#');
}

// Check if URL is already our viewer
function isViewerUrl(url) {
  return url && url.startsWith(viewerUrl);
}

// Redirect PDF requests to our viewer
function handleBeforeRequest(details) {
  const url = details.url;
  
  // Skip if already our viewer or not a PDF
  if (isViewerUrl(url) || !isPdfUrl(url)) {
    return {};
  }
  
  console.log('[PDF Logo Hider] Intercepting PDF:', url);
  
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
