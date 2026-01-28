// PDF Logo Hider - Popup Script (Firefox)

// Default values for TUM logo
const DEFAULTS = {
  maskX: 75,
  maskY: 2,
  maskWidth: 23,
  maskHeight: 12
};

document.addEventListener('DOMContentLoaded', () => {
  const enabledToggle = document.getElementById('enabled');
  const opacitySlider = document.getElementById('opacity');
  const opacityValue = document.getElementById('opacity-value');
  const colorPicker = document.getElementById('color');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');
  
  // Position controls
  const maskXSlider = document.getElementById('maskX');
  const maskXValue = document.getElementById('maskX-value');
  const maskYSlider = document.getElementById('maskY');
  const maskYValue = document.getElementById('maskY-value');
  const maskWidthSlider = document.getElementById('maskWidth');
  const maskWidthValue = document.getElementById('maskWidth-value');
  const maskHeightSlider = document.getElementById('maskHeight');
  const maskHeightValue = document.getElementById('maskHeight-value');
  const resetBtn = document.getElementById('reset-position');

  // Load saved settings
  browser.storage.local.get(['enabled', 'opacity', 'maskColor', 'maskX', 'maskY', 'maskWidth', 'maskHeight']).then((result) => {
    // Set enabled state (default: true)
    const isEnabled = result.enabled !== undefined ? result.enabled : true;
    enabledToggle.checked = isEnabled;
    updateStatus(isEnabled);

    // Set opacity (default: 0.95, stored as 0-1, displayed as 50-100)
    const opacity = result.opacity !== undefined ? result.opacity : 0.95;
    opacitySlider.value = Math.round(opacity * 100);
    opacityValue.textContent = `${Math.round(opacity * 100)}%`;

    // Set color (default: white)
    colorPicker.value = result.maskColor || '#ffffff';
    
    // Set position values
    const maskX = result.maskX !== undefined ? result.maskX : DEFAULTS.maskX;
    const maskY = result.maskY !== undefined ? result.maskY : DEFAULTS.maskY;
    const maskWidth = result.maskWidth !== undefined ? result.maskWidth : DEFAULTS.maskWidth;
    const maskHeight = result.maskHeight !== undefined ? result.maskHeight : DEFAULTS.maskHeight;
    
    maskXSlider.value = maskX;
    maskXValue.textContent = `${maskX}%`;
    maskYSlider.value = maskY;
    maskYValue.textContent = `${maskY}%`;
    maskWidthSlider.value = maskWidth;
    maskWidthValue.textContent = `${maskWidth}%`;
    maskHeightSlider.value = maskHeight;
    maskHeightValue.textContent = `${maskHeight}%`;
  }).catch((error) => {
    console.error('Error loading settings:', error);
  });

  // Handle enabled toggle
  enabledToggle.addEventListener('change', () => {
    const isEnabled = enabledToggle.checked;
    browser.storage.local.set({ enabled: isEnabled });
    updateStatus(isEnabled);
  });

  // Handle opacity slider
  opacitySlider.addEventListener('input', () => {
    const value = opacitySlider.value;
    opacityValue.textContent = `${value}%`;
  });

  opacitySlider.addEventListener('change', () => {
    const opacity = parseInt(opacitySlider.value) / 100;
    browser.storage.local.set({ opacity: opacity });
  });

  // Handle color picker
  colorPicker.addEventListener('change', () => {
    browser.storage.local.set({ maskColor: colorPicker.value });
  });
  
  // Handle position sliders
  maskXSlider.addEventListener('input', () => {
    maskXValue.textContent = `${maskXSlider.value}%`;
  });
  maskXSlider.addEventListener('change', () => {
    browser.storage.local.set({ maskX: parseInt(maskXSlider.value) });
  });
  
  maskYSlider.addEventListener('input', () => {
    maskYValue.textContent = `${maskYSlider.value}%`;
  });
  maskYSlider.addEventListener('change', () => {
    browser.storage.local.set({ maskY: parseInt(maskYSlider.value) });
  });
  
  maskWidthSlider.addEventListener('input', () => {
    maskWidthValue.textContent = `${maskWidthSlider.value}%`;
  });
  maskWidthSlider.addEventListener('change', () => {
    browser.storage.local.set({ maskWidth: parseInt(maskWidthSlider.value) });
  });
  
  maskHeightSlider.addEventListener('input', () => {
    maskHeightValue.textContent = `${maskHeightSlider.value}%`;
  });
  maskHeightSlider.addEventListener('change', () => {
    browser.storage.local.set({ maskHeight: parseInt(maskHeightSlider.value) });
  });
  
  // Handle reset button
  resetBtn.addEventListener('click', () => {
    maskXSlider.value = DEFAULTS.maskX;
    maskXValue.textContent = `${DEFAULTS.maskX}%`;
    maskYSlider.value = DEFAULTS.maskY;
    maskYValue.textContent = `${DEFAULTS.maskY}%`;
    maskWidthSlider.value = DEFAULTS.maskWidth;
    maskWidthValue.textContent = `${DEFAULTS.maskWidth}%`;
    maskHeightSlider.value = DEFAULTS.maskHeight;
    maskHeightValue.textContent = `${DEFAULTS.maskHeight}%`;
    
    browser.storage.local.set({
      maskX: DEFAULTS.maskX,
      maskY: DEFAULTS.maskY,
      maskWidth: DEFAULTS.maskWidth,
      maskHeight: DEFAULTS.maskHeight
    });
  });

  // Update status indicator
  function updateStatus(isEnabled) {
    if (isEnabled) {
      statusDot.classList.add('active');
      statusText.textContent = 'Active';
    } else {
      statusDot.classList.remove('active');
      statusText.textContent = 'Disabled';
    }
  }
});
