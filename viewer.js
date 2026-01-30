// PDF Logo Hider - Custom Viewer
// Renders PDFs with automatic logo masking and detection

import * as pdfjsLib from './pdfjs/pdf.min.mjs';

// Set worker path
pdfjsLib.GlobalWorkerOptions.workerSrc = './pdfjs/pdf.worker.min.mjs';

// State
let pdfDoc = null;
let currentScale = 1.5;
let masksEnabled = true;
let maskColor = '#ffffff';
let maskOpacity = 0.95;

// Custom mask position (can be adjusted by user)
let maskX = 75;      // X position (% from left)
let maskY = 2;       // Y position (% from top)
let maskWidth = 23;  // Width (%)
let maskHeight = 12; // Height (%)

// Detected mask regions (will be populated by detector)
let detectedRegions = [];

// Get current mask regions (always use user-defined position from sliders)
function getMaskRegions() {
  // Always use the user-configurable region from popup sliders
  // This ensures slider changes are immediately reflected
  return [
    { name: 'top-right-header', x: maskX, y: maskY, width: maskWidth, height: maskHeight }
  ];
}

// DOM elements
const viewerContainer = document.getElementById('viewer-container');
const loadingEl = document.getElementById('loading');
const loadingText = document.getElementById('loading-text');
const errorEl = document.getElementById('error');
const pageInfo = document.getElementById('page-info');
const zoomLevel = document.getElementById('zoom-level');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const zoomInBtn = document.getElementById('zoom-in');
const zoomOutBtn = document.getElementById('zoom-out');
const downloadBtn = document.getElementById('download-btn');
const masksEnabledCheckbox = document.getElementById('masks-enabled');

// Storage API (works for both Firefox and Chromium)
const storage = typeof browser !== 'undefined' ? browser.storage : chrome.storage;

// Load settings from storage
async function loadSettings() {
  try {
    const result = await storage.local.get(['enabled', 'opacity', 'maskColor', 'maskX', 'maskY', 'maskWidth', 'maskHeight']);
    
    masksEnabled = result.enabled !== false; // default true
    maskOpacity = result.opacity !== undefined ? result.opacity : 0.95;
    maskColor = result.maskColor || '#ffffff';
    
    // Load custom mask position (with defaults for TUM logo)
    maskX = result.maskX !== undefined ? result.maskX : 75;
    maskY = result.maskY !== undefined ? result.maskY : 2;
    maskWidth = result.maskWidth !== undefined ? result.maskWidth : 23;
    maskHeight = result.maskHeight !== undefined ? result.maskHeight : 12;
    
    // Update checkbox state
    if (masksEnabledCheckbox) {
      masksEnabledCheckbox.checked = masksEnabled;
    }
    
    console.log('[PDF Logo Hider] Settings loaded:', { masksEnabled, maskOpacity, maskColor, maskX, maskY, maskWidth, maskHeight });
  } catch (e) {
    console.log('[PDF Logo Hider] Could not load settings, using defaults');
  }
}

// Listen for settings changes from popup
function setupStorageListener() {
  if (storage && storage.onChanged) {
    storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        let needsUpdate = false;
        
        if ('enabled' in changes) {
          masksEnabled = changes.enabled.newValue;
          if (masksEnabledCheckbox) {
            masksEnabledCheckbox.checked = masksEnabled;
          }
          needsUpdate = true;
        }
        if ('opacity' in changes) {
          maskOpacity = changes.opacity.newValue;
          needsUpdate = true;
        }
        if ('maskColor' in changes) {
          maskColor = changes.maskColor.newValue;
          needsUpdate = true;
        }
        if ('maskX' in changes) {
          maskX = changes.maskX.newValue;
          needsUpdate = true;
        }
        if ('maskY' in changes) {
          maskY = changes.maskY.newValue;
          needsUpdate = true;
        }
        if ('maskWidth' in changes) {
          maskWidth = changes.maskWidth.newValue;
          needsUpdate = true;
        }
        if ('maskHeight' in changes) {
          maskHeight = changes.maskHeight.newValue;
          needsUpdate = true;
        }
        
        if (needsUpdate) {
          console.log('[PDF Logo Hider] Settings changed:', { masksEnabled, maskOpacity, maskColor, maskX, maskY, maskWidth, maskHeight });
          updateAllMasks();
        }
      }
    });
  }
}

// Get PDF URL from query parameter
function getPdfUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get('file');
}

// Show error message
function showError(message) {
  loadingEl.style.display = 'none';
  errorEl.style.display = 'block';
  errorEl.textContent = message;
}

// Update loading text
function setLoadingText(text) {
  if (loadingText) {
    loadingText.textContent = text;
  }
}

// Create mask elements for a page
function createMasks(pageWrapper, cssWidth, cssHeight) {
  // Remove existing mask container
  const existingMaskContainer = pageWrapper.querySelector('.mask-container');
  if (existingMaskContainer) {
    existingMaskContainer.remove();
  }
  
  if (!masksEnabled) return;
  
  const maskContainer = document.createElement('div');
  maskContainer.className = 'mask-container';
  
  const regions = getMaskRegions();
  
  regions.forEach(region => {
    const mask = document.createElement('div');
    mask.className = 'mask';
    
    const x = (region.x / 100) * cssWidth;
    const y = (region.y / 100) * cssHeight;
    const width = (region.width / 100) * cssWidth;
    const height = (region.height / 100) * cssHeight;
    
    mask.style.left = x + 'px';
    mask.style.top = y + 'px';
    mask.style.width = width + 'px';
    mask.style.height = height + 'px';
    mask.style.backgroundColor = maskColor;
    mask.style.opacity = maskOpacity;
    
    maskContainer.appendChild(mask);
  });
  
  pageWrapper.appendChild(maskContainer);
}

// Render a single page with high DPI support
async function renderPage(pageNum) {
  const page = await pdfDoc.getPage(pageNum);
  
  const pixelRatio = window.devicePixelRatio || 1;
  const viewport = page.getViewport({ scale: currentScale });
  
  const cssWidth = viewport.width;
  const cssHeight = viewport.height;
  const canvasWidth = Math.floor(cssWidth * pixelRatio);
  const canvasHeight = Math.floor(cssHeight * pixelRatio);
  
  const pageWrapper = document.createElement('div');
  pageWrapper.className = 'page-wrapper';
  pageWrapper.dataset.pageNum = pageNum;
  pageWrapper.style.width = cssWidth + 'px';
  pageWrapper.style.height = cssHeight + 'px';
  
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  canvas.style.width = cssWidth + 'px';
  canvas.style.height = cssHeight + 'px';
  
  pageWrapper.appendChild(canvas);
  
  const scaledViewport = page.getViewport({ scale: currentScale * pixelRatio });
  
  await page.render({
    canvasContext: context,
    viewport: scaledViewport
  }).promise;
  
  // Add text layer for search and selection
  await renderTextLayer(page, pageWrapper, viewport);
  
  createMasks(pageWrapper, cssWidth, cssHeight);
  
  return { pageWrapper, canvas, cssWidth, cssHeight };
}

// Render text layer for a page (enables Ctrl+F search and text selection)
async function renderTextLayer(page, pageWrapper, viewport) {
  try {
    const textContent = await page.getTextContent();
    
    const textLayer = document.createElement('div');
    textLayer.className = 'text-layer';
    
    textContent.items.forEach(item => {
      if (!item.str || item.str.trim() === '') return;
      
      const span = document.createElement('span');
      span.textContent = item.str;
      
      // Get transform matrix: [scaleX, skewX, skewY, scaleY, translateX, translateY]
      const tx = item.transform[4];
      const ty = item.transform[5];
      
      // Calculate font size from transform matrix
      const fontSize = Math.sqrt(item.transform[0] * item.transform[0] + item.transform[1] * item.transform[1]);
      
      // Position the text span
      const left = tx * currentScale;
      const bottom = ty * currentScale;
      const top = viewport.height - bottom;
      
      span.style.left = left + 'px';
      span.style.top = (top - fontSize * currentScale) + 'px';
      span.style.fontSize = (fontSize * currentScale) + 'px';
      
      // Handle rotation if present
      const angle = Math.atan2(item.transform[1], item.transform[0]);
      if (Math.abs(angle) > 0.01) {
        span.style.transform = `rotate(${-angle}rad)`;
      }
      
      textLayer.appendChild(span);
    });
    
    pageWrapper.appendChild(textLayer);
  } catch (e) {
    console.log('[PDF Logo Hider] Could not render text layer:', e);
  }
}

// Render all pages
async function renderAllPages() {
  viewerContainer.innerHTML = '';
  
  const numPages = pdfDoc.numPages;
  
  for (let i = 1; i <= numPages; i++) {
    const { pageWrapper } = await renderPage(i);
    viewerContainer.appendChild(pageWrapper);
  }
  
  pageInfo.textContent = `${numPages} page${numPages > 1 ? 's' : ''}`;
  zoomLevel.textContent = Math.round(currentScale * 100) + '%';
}

// Re-render all pages (after zoom change)
async function reRenderPages() {
  const scrollTop = viewerContainer.scrollTop;
  const scrollRatio = scrollTop / (viewerContainer.scrollHeight || 1);
  
  await renderAllPages();
  
  viewerContainer.scrollTop = scrollRatio * viewerContainer.scrollHeight;
}

// Update masks on all pages
function updateAllMasks() {
  const pageWrappers = viewerContainer.querySelectorAll('.page-wrapper');
  pageWrappers.forEach(wrapper => {
    const cssWidth = parseFloat(wrapper.style.width);
    const cssHeight = parseFloat(wrapper.style.height);
    createMasks(wrapper, cssWidth, cssHeight);
  });
}

// ============================================
// LOGO DETECTION
// ============================================

// Get image data from a canvas
function getCanvasImageData(canvas) {
  const ctx = canvas.getContext('2d');
  return ctx.getImageData(0, 0, canvas.width, canvas.height);
}

// Compare two image regions and return similarity (0-1)
function compareRegions(imgData1, imgData2, x, y, width, height, imgWidth) {
  let matchingPixels = 0;
  let totalPixels = 0;
  
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) {
      const px = x + dx;
      const py = y + dy;
      const idx = (py * imgWidth + px) * 4;
      
      if (idx + 3 < imgData1.data.length && idx + 3 < imgData2.data.length) {
        const r1 = imgData1.data[idx];
        const g1 = imgData1.data[idx + 1];
        const b1 = imgData1.data[idx + 2];
        
        const r2 = imgData2.data[idx];
        const g2 = imgData2.data[idx + 1];
        const b2 = imgData2.data[idx + 2];
        
        // Calculate color distance
        const diff = Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2);
        
        // Consider similar if diff < 30 (threshold)
        if (diff < 30) {
          matchingPixels++;
        }
        totalPixels++;
      }
    }
  }
  
  return totalPixels > 0 ? matchingPixels / totalPixels : 0;
}

// Detect repeating regions across pages (likely logos)
async function detectLogos(canvases) {
  if (canvases.length < 2) {
    console.log('[PDF Logo Hider] Need at least 2 pages for detection');
    return [];
  }
  
  console.log('[PDF Logo Hider] Starting logo detection on', canvases.length, 'pages');
  
  const detected = [];
  const imgData = canvases.map(c => getCanvasImageData(c));
  
  // Use first canvas dimensions
  const width = canvases[0].width;
  const height = canvases[0].height;
  
  // Grid-based comparison (divide page into cells)
  const gridCols = 10;
  const gridRows = 10;
  const cellWidth = Math.floor(width / gridCols);
  const cellHeight = Math.floor(height / gridRows);
  
  // Focus on corner regions (where logos usually appear)
  const cornerCells = [
    // Top-left corner (2x2 cells)
    { col: 0, row: 0 }, { col: 1, row: 0 },
    { col: 0, row: 1 }, { col: 1, row: 1 },
    // Top-right corner (2x2 cells)
    { col: 8, row: 0 }, { col: 9, row: 0 },
    { col: 8, row: 1 }, { col: 9, row: 1 },
    // Bottom-left corner
    { col: 0, row: 8 }, { col: 1, row: 8 },
    { col: 0, row: 9 }, { col: 1, row: 9 },
    // Bottom-right corner
    { col: 8, row: 8 }, { col: 9, row: 8 },
    { col: 8, row: 9 }, { col: 9, row: 9 },
  ];
  
  // Check each corner cell for similarity across pages
  for (const cell of cornerCells) {
    const x = cell.col * cellWidth;
    const y = cell.row * cellHeight;
    
    // Compare cell across all page pairs
    let totalSimilarity = 0;
    let comparisons = 0;
    
    for (let i = 0; i < imgData.length - 1; i++) {
      const similarity = compareRegions(
        imgData[i], imgData[i + 1],
        x, y, cellWidth, cellHeight, width
      );
      totalSimilarity += similarity;
      comparisons++;
    }
    
    const avgSimilarity = totalSimilarity / comparisons;
    
    // If cell is very similar across pages (>85%), it's likely a logo
    if (avgSimilarity > 0.85) {
      // Check if this region has content (not just white/blank)
      const hasContent = checkRegionHasContent(imgData[0], x, y, cellWidth, cellHeight, width);
      
      if (hasContent) {
        // Convert to percentage-based region
        detected.push({
          name: `detected-${cell.col}-${cell.row}`,
          x: (x / width) * 100,
          y: (y / height) * 100,
          width: (cellWidth / width) * 100,
          height: (cellHeight / height) * 100,
          similarity: avgSimilarity
        });
        
        console.log(`[PDF Logo Hider] Detected region at (${cell.col}, ${cell.row}) with ${Math.round(avgSimilarity * 100)}% similarity`);
      }
    }
  }
  
  // Merge adjacent detected regions
  const merged = mergeAdjacentRegions(detected);
  
  console.log('[PDF Logo Hider] Detection complete. Found', merged.length, 'logo regions');
  return merged;
}

// Check if a region has actual content (not blank/white)
function checkRegionHasContent(imgData, x, y, width, height, imgWidth) {
  let nonWhitePixels = 0;
  const threshold = 240; // Consider pixels with any channel < 240 as "content"
  
  for (let dy = 0; dy < height; dy += 2) { // Sample every other pixel for speed
    for (let dx = 0; dx < width; dx += 2) {
      const px = x + dx;
      const py = y + dy;
      const idx = (py * imgWidth + px) * 4;
      
      if (idx + 2 < imgData.data.length) {
        const r = imgData.data[idx];
        const g = imgData.data[idx + 1];
        const b = imgData.data[idx + 2];
        
        if (r < threshold || g < threshold || b < threshold) {
          nonWhitePixels++;
        }
      }
    }
  }
  
  // Consider region has content if >5% non-white pixels
  const totalSampled = (width / 2) * (height / 2);
  return (nonWhitePixels / totalSampled) > 0.05;
}

// Merge adjacent detected regions into larger bounding boxes
function mergeAdjacentRegions(regions) {
  if (regions.length === 0) return [];
  
  // Group regions by corner area
  const corners = {
    topLeft: [],
    topRight: [],
    bottomLeft: [],
    bottomRight: []
  };
  
  regions.forEach(r => {
    if (r.x < 30 && r.y < 30) corners.topLeft.push(r);
    else if (r.x > 70 && r.y < 30) corners.topRight.push(r);
    else if (r.x < 30 && r.y > 70) corners.bottomLeft.push(r);
    else if (r.x > 70 && r.y > 70) corners.bottomRight.push(r);
  });
  
  const merged = [];
  
  // Merge each corner group
  for (const [corner, group] of Object.entries(corners)) {
    if (group.length > 0) {
      const minX = Math.min(...group.map(r => r.x));
      const minY = Math.min(...group.map(r => r.y));
      const maxX = Math.max(...group.map(r => r.x + r.width));
      const maxY = Math.max(...group.map(r => r.y + r.height));
      
      merged.push({
        name: `logo-${corner}`,
        x: minX,
        y: minY,
        width: maxX - minX,
        height: maxY - minY
      });
    }
  }
  
  return merged;
}

// ============================================
// MAIN INITIALIZATION
// ============================================

// Load PDF with detection
async function loadPdf(url) {
  try {
    console.log('[PDF Logo Hider] Loading PDF:', url);
    setLoadingText('Loading PDF...');
    
    const loadingTask = pdfjsLib.getDocument({
      url: url,
      withCredentials: true
    });
    
    pdfDoc = await loadingTask.promise;
    console.log('[PDF Logo Hider] PDF loaded, pages:', pdfDoc.numPages);
    
    // Render first few pages for detection
    setLoadingText('Detecting logos...');
    
    const pagesToAnalyze = Math.min(3, pdfDoc.numPages);
    const canvasesForDetection = [];
    
    // Render pages at lower resolution for faster detection
    for (let i = 1; i <= pagesToAnalyze; i++) {
      const page = await pdfDoc.getPage(i);
      const viewport = page.getViewport({ scale: 0.5 }); // Lower scale for detection
      
      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      
      await page.render({
        canvasContext: canvas.getContext('2d'),
        viewport: viewport
      }).promise;
      
      canvasesForDetection.push(canvas);
    }
    
    // Run logo detection
    detectedRegions = await detectLogos(canvasesForDetection);
    
    if (detectedRegions.length > 0) {
      console.log('[PDF Logo Hider] Using detected regions:', detectedRegions);
    } else {
      console.log('[PDF Logo Hider] No logos detected, using fallback regions');
    }
    
    // Hide loading, render all pages
    loadingEl.style.display = 'none';
    await renderAllPages();
    
    prevBtn.disabled = false;
    nextBtn.disabled = false;
    
  } catch (error) {
    console.error('[PDF Logo Hider] Error loading PDF:', error);
    showError('Failed to load PDF: ' + error.message);
  }
}

// Zoom controls
function setZoom(scale) {
  currentScale = Math.max(0.5, Math.min(4, scale));
  zoomLevel.textContent = Math.round(currentScale * 100) + '%';
  reRenderPages();
}

// Event listeners
zoomInBtn.addEventListener('click', () => setZoom(currentScale + 0.25));
zoomOutBtn.addEventListener('click', () => setZoom(currentScale - 0.25));

prevBtn.addEventListener('click', () => {
  viewerContainer.scrollBy({ top: -window.innerHeight * 0.8, behavior: 'smooth' });
});

nextBtn.addEventListener('click', () => {
  viewerContainer.scrollBy({ top: window.innerHeight * 0.8, behavior: 'smooth' });
});

masksEnabledCheckbox.addEventListener('change', () => {
  masksEnabled = masksEnabledCheckbox.checked;
  // Save to storage
  storage.local.set({ enabled: masksEnabled });
  updateAllMasks();
});

// Download button
downloadBtn.addEventListener('click', () => {
  const pdfUrl = getPdfUrl();
  if (pdfUrl) {
    // Create a temporary link and trigger download
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = pdfUrl.split('/').pop() || 'document.pdf';
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
  if (e.key === '+' || e.key === '=') setZoom(currentScale + 0.25);
  if (e.key === '-') setZoom(currentScale - 0.25);
  if (e.key === '0') setZoom(1.5);
  if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    viewerContainer.scrollBy({ top: -200, behavior: 'smooth' });
  }
  if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    viewerContainer.scrollBy({ top: 200, behavior: 'smooth' });
  }
});

// Initialize
async function init() {
  await loadSettings();
  setupStorageListener();
  
  const pdfUrl = getPdfUrl();
  if (pdfUrl) {
    document.title = 'PDF Logo Hider - ' + pdfUrl.split('/').pop();
    loadPdf(pdfUrl);
  } else {
    showError('No PDF URL provided. Use ?file=URL to open a PDF.');
  }
}

init();
