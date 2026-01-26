// PDF Logo Hider - Popup Script

document.addEventListener('DOMContentLoaded', () => {
  const enabledToggle = document.getElementById('enabled');
  const opacitySlider = document.getElementById('opacity');
  const opacityValue = document.getElementById('opacity-value');
  const colorPicker = document.getElementById('color');
  const statusDot = document.getElementById('status-dot');
  const statusText = document.getElementById('status-text');

  // Load saved settings
  browser.storage.local.get(['enabled', 'opacity', 'maskColor']).then((result) => {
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
