// PDF Logo Hider - Custom Viewer
// Renders PDFs with automatic logo masking

import * as pdfjsLib from './pdfjs/pdf.min.mjs';

// Set worker path
pdfjsLib.GlobalWorkerOptions.workerSrc = './pdfjs/pdf.worker.min.mjs';

// State
let pdfDoc = null;
let currentScale = 1.5; // Start at 150% for better readability
let masksEnabled = true;

// Mask regions (percentage-based) - SMALLER and more targeted
const maskRegions = [
  // Top-right corner only for TUM logo (small rectangle)
  { name: 'top-right', x: 87, y: 1, width: 12, height: 9 }
];

// DOM elements
const viewerContainer = document.getElementById('viewer-container');
const loadingEl = document.getElementById('loading');
const errorEl = document.getElementById('error');
const pageInfo = document.getElementById('page-info');
const zoomLevel = document.getElementById('zoom-level');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const zoomInBtn = document.getElementById('zoom-in');
const zoomOutBtn = document.getElementById('zoom-out');
const masksEnabledCheckbox = document.getElementById('masks-enabled');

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
  
  maskRegions.forEach(region => {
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
    
    maskContainer.appendChild(mask);
  });
  
  pageWrapper.appendChild(maskContainer);
}

// Render a single page with high DPI support
async function renderPage(pageNum) {
  const page = await pdfDoc.getPage(pageNum);
  
  // Get device pixel ratio for sharp rendering
  const pixelRatio = window.devicePixelRatio || 1;
  
  // Calculate viewport at current scale
  const viewport = page.getViewport({ scale: currentScale });
  
  // CSS dimensions (what user sees)
  const cssWidth = viewport.width;
  const cssHeight = viewport.height;
  
  // Canvas dimensions (actual pixels for sharp rendering)
  const canvasWidth = Math.floor(cssWidth * pixelRatio);
  const canvasHeight = Math.floor(cssHeight * pixelRatio);
  
  // Create page wrapper
  const pageWrapper = document.createElement('div');
  pageWrapper.className = 'page-wrapper';
  pageWrapper.dataset.pageNum = pageNum;
  pageWrapper.style.width = cssWidth + 'px';
  pageWrapper.style.height = cssHeight + 'px';
  
  // Create canvas
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  
  // Set actual canvas size (high resolution)
  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  
  // Set CSS size (display size)
  canvas.style.width = cssWidth + 'px';
  canvas.style.height = cssHeight + 'px';
  
  pageWrapper.appendChild(canvas);
  
  // Render PDF page to canvas at high resolution
  const scaledViewport = page.getViewport({ scale: currentScale * pixelRatio });
  
  await page.render({
    canvasContext: context,
    viewport: scaledViewport
  }).promise;
  
  // Add masks (use CSS dimensions, not canvas dimensions)
  createMasks(pageWrapper, cssWidth, cssHeight);
  
  return pageWrapper;
}

// Render all pages
async function renderAllPages() {
  viewerContainer.innerHTML = '';
  
  const numPages = pdfDoc.numPages;
  
  for (let i = 1; i <= numPages; i++) {
    const pageWrapper = await renderPage(i);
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
  
  // Restore scroll position proportionally
  viewerContainer.scrollTop = scrollRatio * viewerContainer.scrollHeight;
}

// Update masks on all pages
function updateMasks() {
  const pageWrappers = viewerContainer.querySelectorAll('.page-wrapper');
  pageWrappers.forEach(wrapper => {
    const cssWidth = parseFloat(wrapper.style.width);
    const cssHeight = parseFloat(wrapper.style.height);
    createMasks(wrapper, cssWidth, cssHeight);
  });
}

// Load PDF
async function loadPdf(url) {
  try {
    console.log('[PDF Logo Hider] Loading PDF:', url);
    
    // Load the PDF
    const loadingTask = pdfjsLib.getDocument({
      url: url,
      withCredentials: true
    });
    
    pdfDoc = await loadingTask.promise;
    console.log('[PDF Logo Hider] PDF loaded, pages:', pdfDoc.numPages);
    
    // Hide loading, render pages
    loadingEl.style.display = 'none';
    await renderAllPages();
    
    // Enable navigation buttons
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
  updateMasks();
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
const pdfUrl = getPdfUrl();
if (pdfUrl) {
  document.title = 'PDF Logo Hider - ' + pdfUrl.split('/').pop();
  loadPdf(pdfUrl);
} else {
  showError('No PDF URL provided. Use ?file=URL to open a PDF.');
}
