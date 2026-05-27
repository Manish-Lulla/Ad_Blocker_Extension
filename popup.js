const features = [
    'adBlocker', 'youtubeAdSkip', 'bypassAdblockDetection',
    'removeTrackers', 'unlockContent', 'fixScrolling',
    'removeBlur', 'darkMode', 'removeTimers', 'removeVideoWalls',
    'removeCookieBanners', 'removePopups', 'removeFixedElements',
    'muteAutoplay', 'smoothScroll'
];

let currentTabId = null;

// Get current tab
chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    if (tabs[0]?.id) currentTabId = tabs[0].id;

    // Show site name
    try {
        const url = new URL(tabs[0].url);
        const siteLabel = document.getElementById('siteLabel');
        if (siteLabel) siteLabel.textContent = url.hostname.replace('www.', '');
    } catch (e) {}

    // Load global toggle state + all feature states
    chrome.storage.sync.get(['globalEnabled', ...features], (data) => {
        const isEnabled = data.globalEnabled ?? true;
        updateMasterUI(isEnabled);

        // Load feature toggles
        features.forEach(feature => {
            const checkbox = document.getElementById(feature);
            if (!checkbox) return;
            checkbox.checked = data[feature] ?? true;

            checkbox.addEventListener('change', () => {
                const updated = { [feature]: checkbox.checked };
                chrome.storage.sync.set(updated);
                sendToTab({ type: 'UPDATE_SETTINGS', settings: updated });
            });
        });
    });
});

// Master toggle clicked
document.getElementById('masterToggle')?.addEventListener('change', function () {
    const isEnabled = this.checked;

    // Save to storage permanently
    chrome.storage.sync.set({ globalEnabled: isEnabled }, () => {
        updateMasterUI(isEnabled);

        // Tell all existing tabs
        sendToTab({ type: 'GLOBAL_TOGGLE', enabled: isEnabled });
    });
});

function updateMasterUI(isEnabled) {
    const masterToggle = document.getElementById('masterToggle');
    const masterStatus = document.getElementById('masterStatus');
    const featurePanel = document.getElementById('featurePanel');
    const disabledPanel = document.getElementById('disabledPanel');

    if (masterToggle) masterToggle.checked = isEnabled;

    if (masterStatus) {
        masterStatus.textContent = isEnabled ? '● ON' : '● OFF';
        masterStatus.className = `master-status ${isEnabled ? 'on' : 'off'}`;
    }

    if (featurePanel) featurePanel.style.display = isEnabled ? 'block' : 'none';
    if (disabledPanel) disabledPanel.style.display = isEnabled ? 'none' : 'flex';
}

function sendToTab(message) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]?.id) {
            chrome.tabs.sendMessage(tabs[0].id, message).catch(() => {});
        }
    });
}