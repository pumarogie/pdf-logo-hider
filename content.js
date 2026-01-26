// PDF Logo Hider - Content Script
// Masks common logo/watermark positions in Firefox's PDF.js viewer

(function() {
  'use strict';

  // Guard against double injection
  if (window.__pdfLogoHiderInjected) {
    console.log('[PDF Logo Hider] Already injected, skipping');
    return;
  }
  window.__pdfLogoHiderInjected = true;

  console.log('[PDF Logo Hider] Content script starting...');

  // Default settings
  let settings = {
    enabled: true,
    opacity: 0.95,
    maskColor: '#ffffff',
    // Heuristic mask regions (percentage of page dimensions)
    regions: [
      { name: 'top-left', x: 0, y: 0, width: 18, height: 12 },
      { name: 'top-right', x: 82, y: 0, width: 18, height: 12 },
      { name: 'bottom-right', x: 88, y: 94, width: 12, height: 6 }
    ]
  };

  // Load settings from storage
  function loadSettings() {
    if (typeof browser !== 'undefined' && browser.storage) {
      browser.storage.local.get(['enabled', 'opacity', 'maskColor']).then((result) => {
        if (result.enabled !== undefined) settings.enabled = result.enabled;
        if (result.opacity !== undefined) settings.opacity = result.opacity;
        if (result.maskColor !== undefined) settings.maskColor = result.maskColor;
        
        console.log('[PDF Logo Hider] Settings loaded:', settings);
        
        // Re-apply masks with new settings
        if (settings.enabled) {
          applyMasksToAllPages();
        } else {
          removeMasksFromAllPages();
        }
      }).catch((err) => {
        console.log('[PDF Logo Hider] Could not load settings:', err);
      });
    }
  }

  // Listen for settings changes
  if (typeof browser !== 'undefined' && browser.storage) {
    browser.storage.onChanged.addListener((changes, area) => {
      if (area === 'local') {
        if (changes.enabled !== undefined) settings.enabled = changes.enabled.newValue;
        if (changes.opacity !== undefined) settings.opacity = changes.opacity.newValue;
        if (changes.maskColor !== undefined) settings.maskColor = changes.maskColor.newValue;

        console.log('[PDF Logo Hider] Settings changed:', settings);

        if (settings.enabled) {
          applyMasksToAllPages();
        } else {
          removeMasksFromAllPages();
        }
      }
    });
  }

  // Create a mask overlay element
  function createMaskOverlay(region, pageWidth, pageHeight) {
    const mask = document.createElement('div');
    mask.className = 'pdf-logo-hider-mask';
    mask.dataset.region = region.name;
    
    // Calculate pixel positions from percentages
    const x = (region.x / 100) * pageWidth;
    const y = (region.y / 100) * pageHeight;
    const width = (region.width / 100) * pageWidth;
    const height = (region.height / 100) * pageHeight;

    mask.style.cssText = `
      position: absolute;
      left: ${x}px;
      top: ${y}px;
      width: ${width}px;
      height: ${height}px;
      background-color: ${settings.maskColor};
      opacity: ${settings.opacity};
      pointer-events: none;
      z-index: 100;
    `;

    return mask;
  }

  // Apply masks to a single page container
  function applyMasksToPage(pageDiv) {
    if (!settings.enabled) return;
    if (!pageDiv) return;
    
    // Remove existing masks first
    removeMasksFromPage(pageDiv);

    // Get page dimensions - try multiple approaches
    const canvas = pageDiv.querySelector('canvas');
    const textLayer = pageDiv.querySelector('.textLayer');
    
    // Get dimensions from the page div itself (most reliable for PDF.js)
    let cssWidth = pageDiv.clientWidth;
    let cssHeight = pageDiv.clientHeight;
    
    // If page div has no size, try canvas
    if ((!cssWidth || !cssHeight) && canvas) {
      cssWidth = canvas.offsetWidth || canvas.width;
      cssHeight = canvas.offsetHeight || canvas.height;
    }
    
    // Skip if we still can't get dimensions
    if (!cssWidth || !cssHeight) {
      console.log('[PDF Logo Hider] Could not determine page dimensions for', pageDiv);
      return;
    }

    console.log(`[PDF Logo Hider] Applying masks to page (${cssWidth}x${cssHeight})`);

    // Create mask container
    const maskContainer = document.createElement('div');
    maskContainer.className = 'pdf-logo-hider-container';
    maskContainer.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 100;
      overflow: hidden;
    `;

    // Add masks for each region
    settings.regions.forEach(region => {
      const mask = createMaskOverlay(region, cssWidth, cssHeight);
      maskContainer.appendChild(mask);
    });

    // Ensure page has relative positioning
    const computedStyle = window.getComputedStyle(pageDiv);
    if (computedStyle.position === 'static') {
      pageDiv.style.position = 'relative';
    }
    
    pageDiv.appendChild(maskContainer);
  }

  // Remove masks from a single page
  function removeMasksFromPage(pageDiv) {
    if (!pageDiv) return;
    const existingContainers = pageDiv.querySelectorAll('.pdf-logo-hider-container');
    existingContainers.forEach(container => container.remove());
  }

  // Apply masks to all currently rendered pages
  function applyMasksToAllPages() {
    // PDF.js uses .page class for page containers
    const pages = document.querySelectorAll('.page');
    console.log(`[PDF Logo Hider] Found ${pages.length} pages`);
    pages.forEach(page => applyMasksToPage(page));
  }

  // Remove masks from all pages
  function removeMasksFromAllPages() {
    const pages = document.querySelectorAll('.page');
    pages.forEach(page => removeMasksFromPage(page));
  }

  // Initialize with MutationObserver (most reliable approach)
  function init() {
    console.log('[PDF Logo Hider] Initializing...');
    
    // Find the viewer container
    const viewerContainer = document.getElementById('viewerContainer') || 
                           document.getElementById('viewer') ||
                           document.body;
    
    console.log('[PDF Logo Hider] Observing:', viewerContainer);

    // Create observer for new pages and canvas renders
    const observer = new MutationObserver((mutations) => {
      let shouldApply = false;
      
      mutations.forEach((mutation) => {
        // Check added nodes
        mutation.addedNodes.forEach((node) => {
          if (node.nodeType === Node.ELEMENT_NODE) {
            // New page added
            if (node.classList?.contains('page')) {
              console.log('[PDF Logo Hider] New page detected');
              setTimeout(() => applyMasksToPage(node), 100);
            }
            // Canvas added to existing page
            else if (node.tagName === 'CANVAS') {
              const pageDiv = node.closest('.page');
              if (pageDiv) {
                console.log('[PDF Logo Hider] Canvas rendered');
                setTimeout(() => applyMasksToPage(pageDiv), 100);
              }
            }
            // Text layer added (another sign page is ready)
            else if (node.classList?.contains('textLayer')) {
              const pageDiv = node.closest('.page');
              if (pageDiv) {
                setTimeout(() => applyMasksToPage(pageDiv), 100);
              }
            }
          }
        });

        // Check for attribute changes on pages (e.g., data-loaded)
        if (mutation.type === 'attributes' && mutation.target.classList?.contains('page')) {
          shouldApply = true;
        }
      });

      if (shouldApply) {
        setTimeout(applyMasksToAllPages, 100);
      }
    });

    // Start observing
    observer.observe(viewerContainer, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['data-loaded', 'data-page-number']
    });

    // Also listen for scroll to handle lazy-loaded pages
    viewerContainer.addEventListener('scroll', () => {
      // Debounced re-apply
      clearTimeout(window.__pdfLogoHiderScrollTimeout);
      window.__pdfLogoHiderScrollTimeout = setTimeout(applyMasksToAllPages, 200);
    }, { passive: true });

    // Apply to any already-rendered pages
    setTimeout(applyMasksToAllPages, 300);
    setTimeout(applyMasksToAllPages, 1000);
    setTimeout(applyMasksToAllPages, 2000);
  }

  // Load settings and initialize
  loadSettings();
  
  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  console.log('[PDF Logo Hider] Content script loaded');

})();
